import type { Song, PlayerState } from '@/types';
import { Capacitor } from '@capacitor/core';
import { mediaSessionService } from './mediaSessionService';
import { notificationService } from './notificationService';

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
    originalQueue: []
  };
  private listeners: Set<(state: PlayerState) => void> = new Set();
  private maxHistorySize = 100;
  private lastPlaybackSecond = -1;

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
        () => this.pause()
      );
    });
  }

  private initializeAudio() {
    this.audio = new Audio();
    this.audio.volume = this.state.volume;
    this.audio.preload = 'metadata';
    this.audio.setAttribute('playsinline', 'true');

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

    // Add current song to history before changing
    if (this.state.currentSong) {
      this.addToHistory(this.state.currentSong);
    }

    this.state.currentSong = song;
    this.state.currentTime = 0;
    this.state.duration = 0;
    this.lastPlaybackSecond = -1;

    try {
      await this.tryPlaySongSources(this.resolvePlayableSources(song.path));
      this.state.isPlaying = true;
      
      // Update media session and notification
      this.updateMediaControls();
      
      this.notifyListeners();
    } catch (error) {
      console.error('Error playing song:', error);
      this.state.isPlaying = false;
      this.notifyListeners();
    }
  }

  private resolvePlayableSources(path: string): string[] {
    const normalizedPath = path.trim();
    if (!normalizedPath) {
      return [];
    }

    const sources = new Set<string>();
    const addSource = (value: string | null | undefined) => {
      if (value && value.trim().length > 0) {
        sources.add(value.trim());
      }
    };

    const shouldConvertNativePath = Capacitor.isNativePlatform() && (
      normalizedPath.startsWith('/') ||
      normalizedPath.startsWith('file://') ||
      normalizedPath.startsWith('content://')
    );

    if (shouldConvertNativePath) {
      try {
        addSource(Capacitor.convertFileSrc(normalizedPath));
      } catch (error) {
        console.warn('Failed to convert native path for playback:', normalizedPath, error);
      }
    }

    addSource(normalizedPath);
    return Array.from(sources);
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
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error('Unable to play the selected song.');
  }

  private updateMediaControls() {
    if (!this.state.currentSong) return;

    // Update media session metadata (lock screen)
    mediaSessionService.updateMetadata(this.state.currentSong);
    mediaSessionService.updatePlaybackState(this.state);

    // Show notification with controls
    void notificationService.showMediaNotification({
      song: this.state.currentSong,
      isPlaying: this.state.isPlaying,
      duration: this.state.duration,
      currentTime: this.state.currentTime
    });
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

  setQueue(queue: Song[], startIndex: number = 0) {
    this.state.queue = [...queue];
    this.state.originalQueue = [...queue];
    this.state.queueIndex = startIndex;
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
      nextIndex = Math.floor(Math.random() * this.state.queue.length);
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
    this.notifyListeners();
  }

  toggleRepeat() {
    const modes: ('none' | 'all' | 'one')[] = ['none', 'all', 'one'];
    const currentIndex = modes.indexOf(this.state.repeat);
    this.state.repeat = modes[(currentIndex + 1) % modes.length];
    this.notifyListeners();
  }

  private handleSongEnd() {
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
}

export const audioPlayerService = new AudioPlayerService();
