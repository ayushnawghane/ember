import type { Song } from '@/types';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import type { LocalNotificationsPlugin as CapacitorLocalNotificationsPlugin } from '@capacitor/local-notifications';
import { CapacitorMusicControls, type CapacitorMusicControlsInfo } from 'capacitor-music-controls-plugin';

interface MediaNotificationConfig {
  song: Song;
  isPlaying: boolean;
  duration: number;
  currentTime: number;
}

interface ControlsEventPayload {
  message?: string;
  position?: number;
}

class NotificationService {
  private notificationId = 1;
  private localNotificationsInitialized = false;
  private localActionsRegistered = false;
  private nativeActionsRegistered = false;
  private nativeControlsCreated = false;
  private nativeControlsDuration = 0;
  private nativeControlsAvailable = Capacitor.isNativePlatform();
  private nativeControlsEventSuppressedUntil = 0;
  private activeSongId: string | null = null;
  private cachedNativeCoverKey: string | null = null;
  private cachedNativeCoverPath: string | null = null;
  private callbacks: {
    onPlayPause?: () => void;
    onPlay?: () => void;
    onPause?: () => void;
    onNext?: () => void;
    onPrevious?: () => void;
    onStop?: () => void;
    onSeek?: (positionSeconds: number) => void;
  } = {};
  private LocalNotifications: CapacitorLocalNotificationsPlugin | null = null;

  async initialize() {
    // Android 13+ requires the runtime POST_NOTIFICATIONS permission before ANY
    // notification (including the native music-controls plugin's) can display.
    // Without this, the media notification/mini-player silently never appears.
    await this.ensureAndroidNotificationPermission();

    if (this.nativeControlsAvailable) {
      await this.registerNativeActionListeners();
      return;
    }
    await this.initializeLocalNotifications();
  }

  private async ensureAndroidNotificationPermission() {
    if (Capacitor.getPlatform() !== 'android') {
      return;
    }

    try {
      const module = await import('@capacitor/local-notifications');
      const LocalNotifications = module.LocalNotifications;
      const status = await LocalNotifications.checkPermissions();
      if (status.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
    } catch (error) {
      console.warn('Failed to request notification permission:', error);
    }
  }

  async showMediaNotification(config: MediaNotificationConfig) {
    // Keep lock-screen metadata in sync across platforms.
    this.updateMediaSession(config);

    if (this.nativeControlsAvailable) {
      await this.showNativeMediaControls(config);
      return;
    }

    await this.showLocalFallbackNotification(config);
  }

  async updateMediaNotification(config: MediaNotificationConfig) {
    await this.showMediaNotification(config);
  }

  async hideMediaNotification() {
    if (this.nativeControlsCreated) {
      try {
        await CapacitorMusicControls.destroy();
      } catch (error) {
        console.warn('Failed to destroy native media controls:', error);
      }
      this.nativeControlsCreated = false;
      this.activeSongId = null;
      this.nativeControlsDuration = 0;
    }

    if (!this.LocalNotifications) return;

    try {
      await this.LocalNotifications.cancel({ notifications: [{ id: this.notificationId }] });
    } catch (error) {
      console.error('Failed to hide notification:', error);
    }
  }

  setupNotificationActions(
    onPlayPause: () => void,
    onNext: () => void,
    onPrevious: () => void,
    onStop: () => void,
    onPlay?: () => void,
    onPause?: () => void,
    onSeek?: (positionSeconds: number) => void
  ) {
    this.callbacks = { onPlayPause, onPlay, onPause, onNext, onPrevious, onStop, onSeek };
    if (this.nativeControlsAvailable) {
      void this.registerNativeActionListeners();
      return;
    }
    void this.maybeRegisterLocalActionTypes();
  }

  private async showNativeMediaControls(config: MediaNotificationConfig) {
    try {
      if (!this.nativeActionsRegistered) {
        await this.registerNativeActionListeners();
      }

      const duration = Math.max(0, Math.floor(config.duration));
      const elapsed = Math.max(0, Math.min(duration || Number.MAX_SAFE_INTEGER, Math.floor(config.currentTime)));
      const sameSong = this.nativeControlsCreated && this.activeSongId === config.song.id;
      const requiresAndroidRecreate = sameSong &&
        Capacitor.getPlatform() === 'android' &&
        duration !== this.nativeControlsDuration;

      if (sameSong && !requiresAndroidRecreate) {
        this.suppressNativeControlEvents();
        // Reports the current position (not just play/pause) so the OS notification's
        // scrubber reflects real progress and keeps auto-advancing between updates,
        // on both platforms.
        CapacitorMusicControls.updateElapsed({
          elapsed,
          isPlaying: config.isPlaying
        });
        return;
      }

      if (requiresAndroidRecreate) {
        try {
          await CapacitorMusicControls.destroy();
        } catch (error) {
          console.warn('Failed to refresh native media controls:', error);
        } finally {
          this.nativeControlsCreated = false;
        }
      }

      const resolvedCover = await this.resolveNativeCover(config.song);

      const options: CapacitorMusicControlsInfo = {
        track: config.song.title || '',
        artist: config.song.artist || '',
        album: config.song.album || '',
        isPlaying: config.isPlaying,
        dismissable: false,
        hasPrev: true,
        hasNext: true,
        hasClose: true,
        hasScrubbing: true,
        playIcon: '',
        pauseIcon: '',
        prevIcon: '',
        nextIcon: '',
        closeIcon: '',
        notificationIcon: '',
        ticker: this.buildNativeTicker(config.song.title, elapsed, duration),
        duration,
        elapsed
      };
      if (resolvedCover) {
        options.cover = resolvedCover;
      }

      this.suppressNativeControlEvents();
      await CapacitorMusicControls.create(options);
      this.nativeControlsCreated = true;
      this.activeSongId = config.song.id;
      this.nativeControlsDuration = duration;
    } catch (error) {
      console.warn('Native media controls unavailable, using local notification fallback:', error);
      this.nativeControlsAvailable = false;
      await this.showLocalFallbackNotification(config);
    }
  }

  private buildNativeTicker(title: string, elapsed: number, duration: number): string {
    const safeTitle = title || 'Unknown title';
    if (duration > 0) {
      return `Now playing "${safeTitle}" (${this.formatTime(elapsed)}/${this.formatTime(duration)})`;
    }
    return `Now playing "${safeTitle}"`;
  }

  private async resolveNativeCover(song: Song): Promise<string | undefined> {
    const coverArt = song.coverArt;
    if (!coverArt) return undefined;

    const normalized = coverArt.trim();
    if (!normalized) return undefined;

    if (
      normalized.startsWith('http://') ||
      normalized.startsWith('https://') ||
      normalized.startsWith('ftp://') ||
      normalized.startsWith('file://')
    ) {
      return normalized;
    }

    if (normalized.startsWith('content://')) {
      // Android notification plugin cannot decode content:// image URIs reliably.
      return undefined;
    }

    if (normalized.startsWith('data:image/')) {
      return await this.cacheNativeCoverDataUri(song.id, normalized);
    }

    if (normalized.startsWith('/')) {
      return `file://${normalized}`;
    }

    return undefined;
  }

  private async cacheNativeCoverDataUri(songId: string, dataUri: string): Promise<string | undefined> {
    const cacheKey = `${songId}:${dataUri.length}`;
    if (this.cachedNativeCoverKey === cacheKey && this.cachedNativeCoverPath) {
      return this.cachedNativeCoverPath;
    }

    const separator = dataUri.indexOf(',');
    if (separator <= 0) {
      return undefined;
    }

    const header = dataUri.slice(0, separator).toLowerCase();
    const base64Payload = dataUri.slice(separator + 1).trim();
    if (!base64Payload) {
      return undefined;
    }

    const extension = this.getDataUriImageExtension(header);
    const cachePath = `covers/${songId}.${extension}`;

    try {
      await Filesystem.writeFile({
        path: cachePath,
        data: base64Payload,
        directory: Directory.Cache,
        recursive: true
      });
      const uriResult = await Filesystem.getUri({
        path: cachePath,
        directory: Directory.Cache
      });

      const uri = uriResult.uri?.trim();
      if (!uri) {
        return undefined;
      }

      const fileUri = uri.startsWith('file://') ? uri : `file://${uri}`;
      this.cachedNativeCoverKey = cacheKey;
      this.cachedNativeCoverPath = fileUri;
      return fileUri;
    } catch (error) {
      console.warn('Failed to cache artwork for native notification:', error);
      return undefined;
    }
  }

  private getDataUriImageExtension(header: string): string {
    if (header.includes('image/png')) {
      return 'png';
    }
    if (header.includes('image/webp')) {
      return 'webp';
    }
    return 'jpg';
  }

  private async registerNativeActionListeners() {
    if (this.nativeActionsRegistered || !this.nativeControlsAvailable) {
      return;
    }

    try {
      if (Capacitor.getPlatform() === 'android') {
        document.addEventListener('controlsNotification', this.handleAndroidControlEvent);
      } else {
        await CapacitorMusicControls.addListener('controlsNotification', (payload: ControlsEventPayload) => {
          this.handleControlMessage(payload.message, payload.position);
        });
      }

      this.nativeActionsRegistered = true;
    } catch (error) {
      console.warn('Failed to register native media action listeners:', error);
      this.nativeControlsAvailable = false;
    }
  }

  private handleAndroidControlEvent = (event: Event) => {
    const controlsEvent = event as Event & ControlsEventPayload;
    this.handleControlMessage(controlsEvent.message, controlsEvent.position);
  };

  private handleControlMessage(message?: string, position?: number) {
    if (this.isSuppressedNativePlaybackEvent(message)) {
      return;
    }

    switch (message) {
      case 'music-controls-play':
        this.callbacks.onPlay?.();
        break;
      case 'music-controls-pause':
        this.callbacks.onPause?.();
        break;
      case 'music-controls-toggle-play-pause':
        this.callbacks.onPlayPause?.();
        break;
      case 'music-controls-next':
        this.callbacks.onNext?.();
        break;
      case 'music-controls-previous':
        this.callbacks.onPrevious?.();
        break;
      case 'music-controls-seek-to':
        // position arrives in milliseconds from the native scrubber.
        if (typeof position === 'number') {
          this.callbacks.onSeek?.(position / 1000);
        }
        break;
      case 'music-controls-stop':
      case 'music-controls-destroy':
        this.callbacks.onStop?.();
        void this.hideMediaNotification();
        break;
      default:
        break;
    }
  }

  // Short window to swallow an immediate OS echo of our own state push, without
  // eating a genuine second tap on the notification (a 1.2s window was too wide
  // and made the controls feel unresponsive to quick taps).
  private suppressNativeControlEvents(windowMs: number = 350) {
    this.nativeControlsEventSuppressedUntil = Date.now() + windowMs;
  }

  private isSuppressedNativePlaybackEvent(message?: string): boolean {
    if (!message) {
      return false;
    }

    if (Date.now() >= this.nativeControlsEventSuppressedUntil) {
      return false;
    }

    return (
      message === 'music-controls-play' ||
      message === 'music-controls-pause' ||
      message === 'music-controls-toggle-play-pause'
    );
  }

  private async initializeLocalNotifications() {
    try {
      const module = await import('@capacitor/local-notifications');
      this.LocalNotifications = module.LocalNotifications;
    } catch {
      return;
    }

    if (this.localNotificationsInitialized || !this.LocalNotifications) return;

    try {
      const permission = await this.LocalNotifications.requestPermissions();
      if (permission.display === 'granted') {
        this.localNotificationsInitialized = true;
      }
    } catch (error) {
      console.warn('Failed to initialize local notifications:', error);
    }
  }

  private async showLocalFallbackNotification(config: MediaNotificationConfig) {
    if (!this.localNotificationsInitialized) {
      await this.initializeLocalNotifications();
    }
    await this.maybeRegisterLocalActionTypes();

    if (!this.LocalNotifications || !this.localNotificationsInitialized) return;

    try {
      await this.LocalNotifications.schedule({
        notifications: [{
          id: this.notificationId,
          title: config.song.title,
          body: this.buildNotificationBody(config),
          largeBody: this.buildNotificationLargeBody(config),
          iconColor: '#FF3B5C',
          ongoing: true,
          autoCancel: false,
          sound: undefined,
          actionTypeId: this.getActionTypeId(config.isPlaying),
          extra: {
            songId: config.song.id,
            isPlaying: config.isPlaying
          },
          schedule: { at: new Date() },
          attachments: this.getNotificationAttachments(config.song.coverArt)
        }]
      });
    } catch (error) {
      console.error('Failed to show fallback notification:', error);
    }
  }

  private async maybeRegisterLocalActionTypes() {
    if (Capacitor.getPlatform() === 'web') {
      return;
    }
    if (!this.LocalNotifications || !this.localNotificationsInitialized || this.localActionsRegistered) {
      return;
    }

    try {
      await this.LocalNotifications.registerActionTypes({
        types: [
          {
            id: 'media-controls-playing',
            actions: [
              {
                id: 'previous',
                title: 'Previous',
                requiresAuthentication: false,
                foreground: true
              },
              {
                id: 'play-pause',
                title: 'Pause',
                requiresAuthentication: false,
                foreground: true
              },
              {
                id: 'next',
                title: 'Next',
                requiresAuthentication: false,
                foreground: true
              },
              {
                id: 'stop',
                title: 'Stop',
                requiresAuthentication: false,
                foreground: true
              }
            ]
          },
          {
            id: 'media-controls-paused',
            actions: [
              {
                id: 'previous',
                title: 'Previous',
                requiresAuthentication: false,
                foreground: true
              },
              {
                id: 'play-pause',
                title: 'Play',
                requiresAuthentication: false,
                foreground: true
              },
              {
                id: 'next',
                title: 'Next',
                requiresAuthentication: false,
                foreground: true
              },
              {
                id: 'stop',
                title: 'Stop',
                requiresAuthentication: false,
                foreground: true
              }
            ]
          }
        ]
      });

      this.localActionsRegistered = true;
      await this.LocalNotifications.addListener('localNotificationActionPerformed', (notification: { actionId: string }) => {
        switch (notification.actionId) {
          case 'play-pause':
            this.callbacks.onPlayPause?.();
            break;
          case 'next':
            this.callbacks.onNext?.();
            break;
          case 'previous':
            this.callbacks.onPrevious?.();
            break;
          case 'stop':
            this.callbacks.onStop?.();
            break;
          default:
            break;
        }
      });
    } catch (error) {
      console.error('Failed to setup local notification actions:', error);
    }
  }

  private buildNotificationBody(config: MediaNotificationConfig): string {
    const artist = config.song.artist || 'Unknown Artist';
    const album = config.song.album || 'Unknown Album';
    const durationLine = this.buildDurationLine(config);
    if (!durationLine) {
      return `${artist} - ${album}`;
    }
    return `${artist} - ${album} | ${durationLine}`;
  }

  private buildNotificationLargeBody(config: MediaNotificationConfig): string {
    const artist = config.song.artist || 'Unknown Artist';
    const album = config.song.album || 'Unknown Album';
    const durationLine = this.buildDurationLine(config);
    if (!durationLine) {
      return `${artist}\n${album}`;
    }
    return `${artist}\n${album}\n${durationLine}`;
  }

  private buildDurationLine(config: MediaNotificationConfig): string | null {
    const duration = Math.max(0, Math.floor(config.duration));
    if (duration <= 0) {
      return null;
    }
    const elapsed = Math.max(0, Math.min(duration, Math.floor(config.currentTime)));
    return `${this.formatTime(elapsed)} / ${this.formatTime(duration)}`;
  }

  private formatTime(totalSeconds: number): string {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  private getNotificationAttachments(coverArt?: string) {
    if (!coverArt) return undefined;
    if (coverArt.startsWith('content://') || coverArt.startsWith('blob:') || coverArt.startsWith('data:')) {
      return undefined;
    }
    return [{ id: 'album-art', url: coverArt }];
  }

  private getActionTypeId(isPlaying: boolean): string {
    return isPlaying ? 'media-controls-playing' : 'media-controls-paused';
  }

  private updateMediaSession(config: MediaNotificationConfig) {
    if (!('mediaSession' in navigator)) {
      return;
    }

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: config.song.title,
        artist: config.song.artist,
        album: config.song.album,
        artwork: config.song.coverArt ? [
          { src: config.song.coverArt, sizes: '512x512' }
        ] : []
      });

      navigator.mediaSession.playbackState = config.isPlaying ? 'playing' : 'paused';
    } catch {
      // Media Session API might not be available in this environment.
    }
  }
}

export const notificationService = new NotificationService();
