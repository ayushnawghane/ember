import type { Song, PlayerState } from '@/types';

class MediaSessionService {
  private mediaSession: MediaSession | null = null;
  private callbacks: {
    onPlay?: () => void;
    onPause?: () => void;
    onNext?: () => void;
    onPrevious?: () => void;
    onSeek?: (time: number) => void;
  } = {};

  initialize(callbacks: {
    onPlay?: () => void;
    onPause?: () => void;
    onNext?: () => void;
    onPrevious?: () => void;
    onSeek?: (time: number) => void;
  }) {
    if (!('mediaSession' in navigator)) {
      console.warn('Media Session API not supported');
      return;
    }

    this.mediaSession = navigator.mediaSession;
    this.callbacks = callbacks;

    this.setupActionHandlers();
    console.log('Media session initialized');
  }

  private setupActionHandlers() {
    if (!this.mediaSession) return;

    // Play action
    this.mediaSession.setActionHandler('play', () => {
      this.callbacks.onPlay?.();
    });

    // Pause action
    this.mediaSession.setActionHandler('pause', () => {
      this.callbacks.onPause?.();
    });

    // Next track
    this.mediaSession.setActionHandler('nexttrack', () => {
      this.callbacks.onNext?.();
    });

    // Previous track
    this.mediaSession.setActionHandler('previoustrack', () => {
      this.callbacks.onPrevious?.();
    });

    // Seek forward
    this.mediaSession.setActionHandler('seekforward', (details) => {
      // Default seek 10 seconds
      this.callbacks.onSeek?.(details.seekOffset || 10);
    });

    // Seek backward
    this.mediaSession.setActionHandler('seekbackward', (details) => {
      this.callbacks.onSeek?.(-(details.seekOffset || 10));
    });

    // Seek to position (for progress bar scrubbing)
    this.mediaSession.setActionHandler('seekto', (details) => {
      if (details.seekTime !== undefined) {
        this.callbacks.onSeek?.(details.seekTime);
      }
    });

    // Stop (if supported)
    try {
      this.mediaSession.setActionHandler('stop', () => {
        this.callbacks.onPause?.();
      });
    } catch (e) {
      // Stop might not be supported on all browsers
    }
  }

  updateMetadata(song: Song) {
    if (!this.mediaSession) return;

    const artworkType = song.coverArt?.startsWith('data:image/')
      ? song.coverArt.slice(5, song.coverArt.indexOf(';'))
      : undefined;
    const artwork = song.coverArt
      ? [
          { src: song.coverArt, sizes: '96x96', type: artworkType },
          { src: song.coverArt, sizes: '128x128', type: artworkType },
          { src: song.coverArt, sizes: '192x192', type: artworkType },
          { src: song.coverArt, sizes: '256x256', type: artworkType },
          { src: song.coverArt, sizes: '384x384', type: artworkType },
          { src: song.coverArt, sizes: '512x512', type: artworkType }
        ]
      : [];

    this.mediaSession.metadata = new MediaMetadata({
      title: song.title,
      artist: song.artist,
      album: song.album,
      artwork
    });
  }

  updatePlaybackState(state: PlayerState) {
    if (!this.mediaSession) return;

    this.mediaSession.playbackState = state.isPlaying ? 'playing' : 'paused';

    // Update position state for progress bar on lock screen
    if ('setPositionState' in this.mediaSession) {
      try {
        (this.mediaSession as any).setPositionState({
          duration: state.duration,
          playbackRate: 1,
          position: state.currentTime
        });
      } catch (e) {
        console.warn('Failed to update position state:', e);
      }
    }
  }

  clearMetadata() {
    if (!this.mediaSession) return;
    
    this.mediaSession.metadata = null;
    this.mediaSession.playbackState = 'none';
  }
}

export const mediaSessionService = new MediaSessionService();
