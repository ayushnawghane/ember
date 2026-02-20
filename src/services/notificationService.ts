import type { Song } from '@/types';

interface MediaNotificationConfig {
  song: Song;
  isPlaying: boolean;
  duration: number;
  currentTime: number;
}

class NotificationService {
  private notificationId = 1;
  private isInitialized = false;
  private actionsRegistered = false;
  private callbacks: {
    onPlayPause?: () => void;
    onNext?: () => void;
    onPrevious?: () => void;
    onStop?: () => void;
  } = {};
  private LocalNotifications: any = null;

  async initialize() {
    try {
      const module = await import('@capacitor/local-notifications');
      this.LocalNotifications = module.LocalNotifications;
    } catch (e) {
      console.log('LocalNotifications not available, using Media Session API fallback');
      return;
    }

    if (this.isInitialized) return;

    try {
      const permission = await this.LocalNotifications.requestPermissions();
      if (permission.display === 'granted') {
        this.isInitialized = true;
        console.log('Notification service initialized');
      }
    } catch (error) {
      console.warn('Failed to initialize notifications:', error);
    }
  }

  async showMediaNotification(config: MediaNotificationConfig) {
    // Keep lock-screen / control center metadata in sync regardless of
    // local notification capability.
    this.updateMediaSession(config);

    if (!this.isInitialized) {
      await this.initialize();
    }
    this.maybeRegisterActionTypes();

    if (!this.LocalNotifications || !this.isInitialized) return;

    try {
      await this.LocalNotifications.schedule({
        notifications: [{
          id: this.notificationId,
          title: config.song.title,
          body: this.buildNotificationBody(config.song),
          largeBody: `${config.song.artist}\n${config.song.album}`,
          iconColor: '#8B5CF6',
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
      console.error('Failed to show notification:', error);
    }
  }

  private buildNotificationBody(song: Song): string {
    const artist = song.artist || 'Unknown Artist';
    const album = song.album || 'Unknown Album';
    return `${artist} - ${album}`;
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
    if ('mediaSession' in navigator) {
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
      } catch (e) {
        // Media Session API might not be supported by this webview/browser build.
      }
    }
  }

  async updateMediaNotification(config: MediaNotificationConfig) {
    await this.showMediaNotification(config);
  }

  async hideMediaNotification() {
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
    onStop: () => void
  ) {
    this.callbacks = { onPlayPause, onNext, onPrevious, onStop };
    this.maybeRegisterActionTypes();
  }

  private maybeRegisterActionTypes() {
    if (!this.LocalNotifications || !this.isInitialized || this.actionsRegistered) {
      return;
    }

    try {
      this.LocalNotifications.registerActionTypes({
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

      this.actionsRegistered = true;
      this.LocalNotifications.addListener('localNotificationActionPerformed', (notification: { actionId: string }) => {
        const actionId = notification.actionId;

        switch (actionId) {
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
        }
      });
    } catch (error) {
      console.error('Failed to setup notification actions:', error);
    }
  }
}

export const notificationService = new NotificationService();
