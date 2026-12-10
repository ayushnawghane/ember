import type { Song, PlayerState } from '@/types';
import { Capacitor } from '@capacitor/core';
import { Filesystem } from '@capacitor/filesystem';
import { FolderScanner } from '@/plugins/folderScanner';
import { mediaSessionService } from './mediaSessionService';
import { notificationService } from './notificationService';
import { equalizerService } from './equalizerService';
import { storageService } from './storage';
import { getWaveform, rmsToGainDb } from './waveformService';
import { getWebAudioBlob } from './webAudioStore';

class AudioPlayerService {
  private audio: HTMLAudioElement | null = null;
  private state: PlayerState = {
    isPlaying: false,
    currentSong: null,
    currentTime: 0,
    duration: 0,
    volume: 0.8,
    repeat: 'none',
    shuffle: false,
    queue: [],
    queueIndex: 0,
    history: [],
    originalQueue: [],
    sleepTimerEndAt: null
  };
  private listeners: Set<(state: PlayerState) => void> = new Set();
  private maxHistorySize = 100;
  private lastPlaybackSecond = -1;
  private suppressNextNotificationSync = false;
  private activeObjectUrl: string | null = null;
  private androidMediaPermissionGranted = false;
  private shuffledPlayedIndices: Set<number> = new Set();
  private sleepTimerIntervalId: ReturnType<typeof setInterval> | null = null;
  private sleepTimerOriginalVolume: number | null = null;
  private static readonly SLEEP_TIMER_FADE_MS = 60000;
  private equalizerAttached = false;

  constructor() {
    this.initializeAudio();
    this.initializeMediaSession();
  }

  private initializeMediaSession() {
    // Initialize media session for lock screen controls
    mediaSessionService.initialize({
      onPlay: () => this.play(),
      onPause: () => this.pause(),
      onNext: () => this.next(),
      onPrevious: () => this.previous(),
      onSeek: (time) => {
        if (time > 0) {
          // Seek forward
          this.seek(Math.min(this.state.currentTime + time, this.state.duration));
        } else {
          // Seek backward
          this.seek(Math.max(this.state.currentTime + time, 0));
        }
      }
    });

    // Initialize notification controls after plugin permissions are resolved.
    void notificationService.initialize().finally(() => {
      notificationService.setupNotificationActions(
        () => this.togglePlay(),
        () => this.next(),
        () => this.previous(),
        () => {
          void this.stopFromNotification();
        },
        () => {
          void this.play();
        },
        () => this.pause(),
        (positionSeconds) => this.seek(positionSeconds)
      );
    });
  }

  private initializeAudio() {
    this.audio = new Audio();
    this.audio.volume = this.state.volume;
    this.audio.preload = 'metadata';
    this.audio.setAttribute('playsinline', 'true');

    // Equalizer/AudioContext attachment is deferred to the first playSong() call
    // rather than done here — creating the AudioContext at app boot opens a live
    // native audio player stream immediately (visible in `adb shell dumpsys audio`
    // as a new AAudio player on every app launch, even with nothing playing), which
    // looks to Android's background-audio hardening like the app already has an
    // active media session before the user did anything, and gets flagged for
    // background-playback muting.

    this.audio.addEventListener('timeupdate', () => {
      this.state.currentTime = this.audio?.currentTime || 0;
      const currentSecond = Math.floor(this.state.currentTime);
      if (currentSecond !== this.lastPlaybackSecond) {
        this.lastPlaybackSecond = currentSecond;
        mediaSessionService.updatePlaybackState(this.state);
      }
      this.notifyListeners();
    });

    this.audio.addEventListener('loadedmetadata', () => {
      this.state.duration = this.audio?.duration || 0;
      this.updateMediaControls();
      this.notifyListeners();
    });

    this.audio.addEventListener('play', () => {
      this.state.isPlaying = true;
      this.updateMediaControls();
      this.notifyListeners();
    });

    this.audio.addEventListener('pause', () => {
      this.state.isPlaying = false;
      this.updateMediaControls();
      this.notifyListeners();
    });

    this.audio.addEventListener('ended', () => {
      this.handleSongEnd();
    });

    this.audio.addEventListener('error', (e) => {
      console.error('Audio error:', e);
      this.state.isPlaying = false;
      this.notifyListeners();
    });
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener({ ...this.state }));
  }

  subscribe(listener: (state: PlayerState) => void): () => void {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => this.listeners.delete(listener);
  }

  async playSong(song: Song) {
    if (!this.audio) return;

    // Deferred from app startup to here — see initializeAudio() for why.
    if (!this.equalizerAttached) {
      equalizerService.attach(this.audio);
      void equalizerService.init();
      this.equalizerAttached = true;
    }

    const normalizedSong = this.normalizeSongForPlayback(song);

    // Add current song to history before changing
    if (this.state.currentSong) {
      this.addToHistory(this.state.currentSong);
    }

    this.state.currentSong = normalizedSong;
    this.state.currentTime = 0;
    this.state.duration = 0;
    this.lastPlaybackSecond = -1;
    this.releaseActiveObjectUrl();
    // Reset to unity gain immediately so the previous track's normalization
    // doesn't briefly carry over while this track's loudness is analyzed.
    equalizerService.setTrackGain(0);

    try {
      await this.ensureAndroidPlaybackPermission();
      await this.ensureAndroidContentAccess(normalizedSong.path);
      const playbackPath = await this.prepareAndroidPlaybackSource(normalizedSong.path);
      const sources = this.resolvePlayableSources(playbackPath);
      if (!Capacitor.isNativePlatform()) {
        const webBlob = await getWebAudioBlob(normalizedSong.id);
        if (webBlob) {
          this.activeObjectUrl = URL.createObjectURL(webBlob);
          sources.unshift(this.activeObjectUrl);
        }
      }
      await this.tryPlaySongSources(sources);
      this.state.isPlaying = true;

      // Update media session and notification
      this.updateMediaControls();

      this.notifyListeners();
      void this.applyNormalizationForCurrentSong(normalizedSong);
    } catch (error) {
      console.error('Error playing song:', error);
      this.state.isPlaying = false;
      this.notifyListeners();
    }
  }

  // Analyzes the track's loudness (reusing the waveform decode) and applies a
  // corrective gain, if normalization is enabled. Runs after playback has
  // already started so it never delays the start of a song.
  private async applyNormalizationForCurrentSong(song: Song) {
    if (!equalizerService.isNormalizationEnabled()) {
      return;
    }

    try {
      const result = await getWaveform(song.id, this.getCurrentAudioSrc());
      // Bail if the user has since skipped to a different song.
      if (this.state.currentSong?.id !== song.id) {
        return;
      }
      equalizerService.setTrackGain(result.rms !== null ? rmsToGainDb(result.rms) : 0);
    } catch (error) {
      console.warn('Failed to analyze track loudness for normalization:', error);
    }
  }

  private normalizeSongForPlayback(song: Song): Song {
    const normalizedPath = this.normalizeAndroidPathForPlayback(song.path);
    if (normalizedPath === song.path) {
      return song;
    }
    return {
      ...song,
      path: normalizedPath
    };
  }

  private normalizeAndroidPathForPlayback(path: string): string {
    const normalizedPath = path.trim();
    if (!normalizedPath || !Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
      return normalizedPath;
    }

    const contentUriFromLocalhost = this.extractContentUriFromCapacitorLocalUrl(normalizedPath);
    const normalizedContentUri = contentUriFromLocalhost || (normalizedPath.startsWith('content://')
      ? normalizedPath
      : null);

    if (normalizedContentUri) {
      return normalizedContentUri;
    }

    const absolutePathFromFileUrl = this.extractAbsolutePathFromCapacitorFileUrl(normalizedPath);
    if (absolutePathFromFileUrl) {
      return absolutePathFromFileUrl;
    }

    return normalizedPath;
  }

  private extractContentUriFromCapacitorLocalUrl(path: string): string | null {
    const marker = '/_capacitor_content_/';
    const markerIndex = path.indexOf(marker);
    if (markerIndex === -1) {
      return null;
    }

    const encodedPath = path.slice(markerIndex + marker.length).replace(/^\/+/, '');
    if (!encodedPath) {
      return null;
    }

    return `content://${this.safeDecodeUriValue(encodedPath)}`;
  }

  private extractAbsolutePathFromCapacitorFileUrl(path: string): string | null {
    const marker = '/_capacitor_file_/';
    const markerIndex = path.indexOf(marker);
    if (markerIndex === -1) {
      return null;
    }

    const encodedPath = path.slice(markerIndex + marker.length).replace(/^\/+/, '');
    if (!encodedPath) {
      return null;
    }

    const decodedPath = this.safeDecodeUriValue(encodedPath);
    return decodedPath.startsWith('/') ? decodedPath : `/${decodedPath}`;
  }

  private async ensureAndroidContentAccess(path: string): Promise<void> {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
      return;
    }

    const normalizedPath = path.trim();
    const contentUri = normalizedPath.startsWith('content://')
      ? normalizedPath
      : this.extractContentUriFromCapacitorLocalUrl(normalizedPath);

    if (!contentUri) {
      return;
    }

    try {
      const result = await FolderScanner.persistDirectoryAccess({ directoryUri: contentUri });
      if (!result.granted) {
        console.warn('Could not persist Android URI access for playback:', contentUri);
      }
    } catch (error) {
      console.warn('Failed to persist Android URI access for playback:', contentUri, error);
    }
  }

  private async ensureAndroidPlaybackPermission(): Promise<void> {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
      return;
    }

    if (!this.androidMediaPermissionGranted) {
      try {
        const currentPermission = await Filesystem.checkPermissions();
        if (currentPermission.publicStorage === 'granted') {
          this.androidMediaPermissionGranted = true;
        } else {
          const requestedPermission = await Filesystem.requestPermissions();
          this.androidMediaPermissionGranted = requestedPermission.publicStorage === 'granted';
        }

        if (!this.androidMediaPermissionGranted) {
          console.warn('Android media playback permission was not granted.');
        }
      } catch (error) {
        console.warn('Failed to ensure Android playback permission:', error);
      }
    }
  }

  private async prepareAndroidPlaybackSource(path: string): Promise<string> {
    const normalizedPath = this.normalizeAndroidPathForPlayback(path);
    if (!normalizedPath) {
      return normalizedPath;
    }

    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
      return normalizedPath;
    }

    try {
      const result = await FolderScanner.preparePlaybackSource({ source: normalizedPath });
      const preparedSource = result.path || result.uri;
      if (preparedSource && preparedSource.trim().length > 0) {
        return this.normalizeAndroidPathForPlayback(preparedSource);
      }
    } catch (error) {
      console.warn('Failed to prepare Android playback source:', normalizedPath, error);
    }

    return normalizedPath;
  }

  private resolvePlayableSources(path: string): string[] {
    const normalizedPath = this.normalizeAndroidPathForPlayback(path);
    if (!normalizedPath) {
      return [];
    }

    const sources = new Set<string>();
    const addSource = (value: string | null | undefined) => {
      if (value && value.trim().length > 0) {
        sources.add(value.trim());
      }
    };

    const addNativeSource = (nativePath: string) => {
      const trimmedPath = nativePath.trim();
      if (!trimmedPath) {
        return;
      }

      if (Capacitor.isNativePlatform()) {
        try {
          addSource(Capacitor.convertFileSrc(trimmedPath));
        } catch (error) {
          console.warn('Failed to convert native path for playback:', trimmedPath, error);
        }
      }

      addSource(trimmedPath);
    };

    if (normalizedPath.startsWith('content://')) {
      // Prefer SAF content URIs on modern Android where direct file access may be denied.
      addNativeSource(normalizedPath);
      const absolutePath = this.resolveAbsolutePathFromContentUri(normalizedPath);
      if (absolutePath) {
        addNativeSource(absolutePath);
      }
      return Array.from(sources);
    }

    if (normalizedPath.startsWith('/') || normalizedPath.startsWith('file://')) {
      addNativeSource(normalizedPath);
      return Array.from(sources);
    }

    addSource(normalizedPath);
    return Array.from(sources);
  }

  private safeDecodeUriValue(value: string): string {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  private resolveAbsolutePathFromContentUri(contentUri: string): string | null {
    if (!contentUri.startsWith('content://')) {
      return null;
    }

    const decodedUri = this.safeDecodeUriValue(contentUri);
    const matches = [
      decodedUri.match(/\/document\/primary:([^?#]+)/i),
      decodedUri.match(/\/tree\/primary:([^?#]+)/i),
      decodedUri.match(/primary:([^?#]+)/i)
    ];

    for (const match of matches) {
      const relativePath = match?.[1];
      if (!relativePath) {
        continue;
      }
      const normalizedRelativePath = relativePath
        .replace(/^\/+/, '')
        .replace(/\\/g, '/');
      if (!normalizedRelativePath) {
        continue;
      }
      return `/storage/emulated/0/${normalizedRelativePath}`.replace(/\/+/g, '/');
    }

    return null;
  }

  private async tryPlaySongSources(sources: string[]): Promise<void> {
    if (!this.audio || sources.length === 0) {
      throw new Error('No playable source found for selected song.');
    }

    let lastError: unknown = null;

    for (const source of sources) {
      try {
        this.audio.src = source;
        this.audio.currentTime = 0;
        this.audio.load();
        await this.audio.play();
        return;
      } catch (error) {
        lastError = error;
        console.warn('Playback source failed:', source, error);

        if (this.shouldTryBlobFallback(source)) {
          try {
            await this.playViaBlobUrl(source);
            return;
          } catch (blobError) {
            lastError = blobError;
            console.warn('Playback blob fallback failed:', source, blobError);
          }
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error('Unable to play the selected song.');
  }

  private shouldTryBlobFallback(source: string): boolean {
    if (!Capacitor.isNativePlatform()) {
      return false;
    }

    return (
      source.startsWith('content://') ||
      source.startsWith('file://') ||
      source.startsWith('/') ||
      source.includes('/_capacitor_content_/') ||
      source.includes('/_capacitor_file_/')
    );
  }

  private async playViaBlobUrl(source: string): Promise<void> {
    if (!this.audio) {
      throw new Error('Audio element not initialized.');
    }

    const fetchUrl = this.resolveFetchableNativeSource(source);

    const response = await fetch(fetchUrl);
    if (!response.ok) {
      throw new Error(`Failed to read audio source (${response.status}).`);
    }

    const blob = await response.blob();
    if (blob.size === 0) {
      throw new Error('Audio source resolved to an empty file.');
    }

    this.releaseActiveObjectUrl();
    this.activeObjectUrl = URL.createObjectURL(blob);
    this.audio.src = this.activeObjectUrl;
    this.audio.currentTime = 0;
    this.audio.load();
    await this.audio.play();
  }

  private resolveFetchableNativeSource(source: string): string {
    if (!Capacitor.isNativePlatform()) {
      return source;
    }

    const normalizedSource = this.normalizeAndroidPathForPlayback(source);

    if (
      normalizedSource.startsWith('content://') ||
      normalizedSource.startsWith('file://') ||
      normalizedSource.startsWith('/')
    ) {
      return Capacitor.convertFileSrc(normalizedSource);
    }

    return normalizedSource;
  }

  private releaseActiveObjectUrl() {
    if (!this.activeObjectUrl) {
      return;
    }

    URL.revokeObjectURL(this.activeObjectUrl);
    this.activeObjectUrl = null;
  }

  private updateMediaControls() {
    if (!this.state.currentSong) return;

    // Update media session metadata (lock screen)
    mediaSessionService.updateMetadata(this.state.currentSong);
    mediaSessionService.updatePlaybackState(this.state);

    if (this.suppressNextNotificationSync) {
      this.suppressNextNotificationSync = false;
      return;
    }

    // Show notification with controls
    void notificationService.showMediaNotification({
      song: this.state.currentSong,
      isPlaying: this.state.isPlaying,
      duration: this.state.duration,
      currentTime: this.state.currentTime
    });
  }

  private async stopFromNotification() {
    if (!this.audio) return;

    this.suppressNextNotificationSync = true;
    if (!this.audio.paused) {
      this.audio.pause();
    } else {
      this.state.isPlaying = false;
      mediaSessionService.updatePlaybackState(this.state);
      this.notifyListeners();
      this.suppressNextNotificationSync = false;
    }

    await notificationService.hideMediaNotification();
  }

  async play() {
    if (!this.audio || !this.state.currentSong) return;

    try {
      await this.audio.play();
      this.state.isPlaying = true;
      this.updateMediaControls();
      this.notifyListeners();
    } catch (error) {
      console.error('Error playing:', error);
    }
  }

  pause() {
    if (!this.audio) return;
    this.audio.pause();
    this.state.isPlaying = false;
    this.updateMediaControls();
    this.notifyListeners();
  }

  togglePlay() {
    if (this.state.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  // Fully stop playback and clear the current song (e.g. swiping away the mini player).
  stop() {
    if (this.audio) {
      this.audio.pause();
    }
    this.releaseActiveObjectUrl();
    this.state.isPlaying = false;
    this.state.currentSong = null;
    this.state.currentTime = 0;
    this.state.duration = 0;
    mediaSessionService.clearMetadata();
    void notificationService.hideMediaNotification();
    this.notifyListeners();
  }

  seek(time: number) {
    if (!this.audio) return;
    this.audio.currentTime = time;
    this.state.currentTime = time;
    mediaSessionService.updatePlaybackState(this.state);
    this.notifyListeners();
  }

  setVolume(volume: number) {
    if (!this.audio) return;
    this.audio.volume = Math.max(0, Math.min(1, volume));
    this.state.volume = this.audio.volume;
    this.notifyListeners();
  }

  // Sleep timer: pauses playback after `minutes`, fading volume out over the final minute.
  startSleepTimer(minutes: number) {
    this.clearSleepTimer();

    this.sleepTimerOriginalVolume = this.state.volume;
    this.state.sleepTimerEndAt = Date.now() + minutes * 60000;
    this.sleepTimerIntervalId = setInterval(() => this.tickSleepTimer(), 1000);
    this.notifyListeners();
  }

  cancelSleepTimer() {
    this.clearSleepTimer();
    this.notifyListeners();
  }

  private tickSleepTimer() {
    if (this.state.sleepTimerEndAt === null || !this.audio || this.sleepTimerOriginalVolume === null) {
      return;
    }

    const remainingMs = this.state.sleepTimerEndAt - Date.now();

    if (remainingMs <= 0) {
      this.pause();
      this.clearSleepTimer();
      this.notifyListeners();
      return;
    }

    if (remainingMs <= AudioPlayerService.SLEEP_TIMER_FADE_MS) {
      const fadeProgress = remainingMs / AudioPlayerService.SLEEP_TIMER_FADE_MS;
      const fadedVolume = Math.max(0, this.sleepTimerOriginalVolume * fadeProgress);
      this.audio.volume = fadedVolume;
      this.state.volume = fadedVolume;
    }

    this.notifyListeners();
  }

  private clearSleepTimer() {
    if (this.sleepTimerIntervalId !== null) {
      clearInterval(this.sleepTimerIntervalId);
      this.sleepTimerIntervalId = null;
    }
    if (this.sleepTimerOriginalVolume !== null && this.audio) {
      this.audio.volume = this.sleepTimerOriginalVolume;
      this.state.volume = this.sleepTimerOriginalVolume;
    }
    this.sleepTimerOriginalVolume = null;
    this.state.sleepTimerEndAt = null;
  }

  setQueue(queue: Song[], startIndex: number = 0) {
    this.state.queue = [...queue];
    this.state.originalQueue = [...queue];
    this.state.queueIndex = startIndex;
    this.shuffledPlayedIndices.clear();
    if (queue[startIndex]) {
      this.playSong(queue[startIndex]);
    }
  }

  // Add song to the end of the queue
  addToQueue(song: Song) {
    this.state.queue.push(song);
    this.notifyListeners();
  }

  // Add multiple songs to the end of the queue
  addMultipleToQueue(songs: Song[]) {
    this.state.queue.push(...songs);
    this.notifyListeners();
  }

  // Insert song after the current song (Play Next)
  playNext(song: Song) {
    const insertIndex = this.state.queueIndex + 1;
    this.state.queue.splice(insertIndex, 0, song);
    this.notifyListeners();
  }

  // Remove song from queue by index
  removeFromQueue(index: number) {
    if (index >= 0 && index < this.state.queue.length) {
      // If removing current song, move to next
      if (index === this.state.queueIndex) {
        this.next();
      }
      this.state.queue.splice(index, 1);
      
      // Adjust queueIndex if needed
      if (index < this.state.queueIndex) {
        this.state.queueIndex--;
      }
      this.notifyListeners();
    }
  }

  // Clear entire queue except current song
  clearQueue() {
    if (this.state.currentSong) {
      // Keep only the current song in queue
      this.state.queue = [this.state.currentSong];
      this.state.queueIndex = 0;
    } else {
      this.state.queue = [];
      this.state.queueIndex = 0;
    }
    this.notifyListeners();
  }

  // Reorder queue by moving song from one index to another
  reorderQueue(fromIndex: number, toIndex: number) {
    if (fromIndex < 0 || fromIndex >= this.state.queue.length) return;
    if (toIndex < 0 || toIndex >= this.state.queue.length) return;

    const [movedSong] = this.state.queue.splice(fromIndex, 1);
    this.state.queue.splice(toIndex, 0, movedSong);

    // Update queueIndex if affected
    if (fromIndex === this.state.queueIndex) {
      this.state.queueIndex = toIndex;
    } else if (fromIndex < this.state.queueIndex && toIndex >= this.state.queueIndex) {
      this.state.queueIndex--;
    } else if (fromIndex > this.state.queueIndex && toIndex <= this.state.queueIndex) {
      this.state.queueIndex++;
    }

    this.notifyListeners();
  }

  // Get upcoming songs (everything after current)
  getUpcomingSongs(): Song[] {
    return this.state.queue.slice(this.state.queueIndex + 1);
  }

  // Add song to history
  private addToHistory(song: Song) {
    // Remove if already exists to avoid duplicates
    this.state.history = this.state.history.filter(s => s.id !== song.id);
    // Add to beginning
    this.state.history.unshift(song);
    // Limit history size
    if (this.state.history.length > this.maxHistorySize) {
      this.state.history = this.state.history.slice(0, this.maxHistorySize);
    }
    this.notifyListeners();
  }

  // Get recently played songs
  getHistory(): Song[] {
    return [...this.state.history];
  }

  // Clear history
  clearHistory() {
    this.state.history = [];
    this.notifyListeners();
  }

  // Play from history
  async playFromHistory(historyIndex: number) {
    if (historyIndex >= 0 && historyIndex < this.state.history.length) {
      const song = this.state.history[historyIndex];
      await this.playSong(song);
    }
  }

  next() {
    if (this.state.queue.length === 0) return;

    let nextIndex: number;

    if (this.state.shuffle) {
      const shuffledIndex = this.getNextShuffledIndex();
      if (shuffledIndex === -1) {
        this.state.isPlaying = false;
        this.state.currentTime = this.state.duration;
        this.updateMediaControls();
        this.notifyListeners();
        return;
      }
      nextIndex = shuffledIndex;
    } else {
      nextIndex = this.state.queueIndex + 1;
      if (nextIndex >= this.state.queue.length) {
        if (this.state.repeat === 'all') {
          nextIndex = 0;
        } else {
          this.state.isPlaying = false;
          this.state.currentTime = this.state.duration;
          this.updateMediaControls();
          this.notifyListeners();
          return;
        }
      }
    }

    this.state.queueIndex = nextIndex;
    this.playSong(this.state.queue[nextIndex]);
  }

  // Pick the next shuffled index, playing every song once before repeating any.
  // Returns -1 when the queue is exhausted and repeat is not set to 'all'.
  private getNextShuffledIndex(): number {
    const queueLength = this.state.queue.length;
    this.shuffledPlayedIndices.add(this.state.queueIndex);

    let remaining = Array.from({ length: queueLength }, (_, i) => i)
      .filter(i => !this.shuffledPlayedIndices.has(i));

    if (remaining.length === 0) {
      if (this.state.repeat !== 'all') {
        return -1;
      }
      this.shuffledPlayedIndices.clear();
      remaining = Array.from({ length: queueLength }, (_, i) => i)
        .filter(i => i !== this.state.queueIndex || queueLength === 1);
    }

    return remaining[Math.floor(Math.random() * remaining.length)];
  }

  previous() {
    // If we're more than 3 seconds into the song, restart it
    if (this.state.currentTime > 3) {
      this.seek(0);
      return;
    }

    if (this.state.queue.length === 0) return;

    let prevIndex = this.state.queueIndex - 1;
    if (prevIndex < 0) {
      if (this.state.repeat === 'all') {
        prevIndex = this.state.queue.length - 1;
      } else {
        prevIndex = 0;
      }
    }

    this.state.queueIndex = prevIndex;
    this.playSong(this.state.queue[prevIndex]);
  }

  toggleShuffle() {
    this.state.shuffle = !this.state.shuffle;
    this.shuffledPlayedIndices.clear();
    this.notifyListeners();
  }

  toggleRepeat() {
    const modes: ('none' | 'all' | 'one')[] = ['none', 'all', 'one'];
    const currentIndex = modes.indexOf(this.state.repeat);
    this.state.repeat = modes[(currentIndex + 1) % modes.length];
    this.notifyListeners();
  }

  private handleSongEnd() {
    if (this.state.currentSong) {
      void storageService.incrementPlayCount(this.state.currentSong.id);
    }

    if (this.state.repeat === 'one') {
      this.seek(0);
      this.play();
    } else {
      this.next();
    }
  }

  getState(): PlayerState {
    return { ...this.state };
  }

  // The resolved, fetchable URL the <audio> element is actually using right now
  // (post content:// / SAF / blob resolution) — useful for things like waveform decoding.
  getCurrentAudioSrc(): string | null {
    if (!this.audio) return null;
    return this.audio.currentSrc || this.audio.src || null;
  }
}

export const audioPlayerService = new AudioPlayerService();
