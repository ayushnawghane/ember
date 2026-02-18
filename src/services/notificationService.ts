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
  private callbacks: {
    onPlayPause?: () => void;
    onNext?: () => void;
    onPrevious?: () => void;
    onStop?: () => void;
  } = {};
  private LocalNotifications: any = null;

  async initialize() {
    // Try to dynamically import the module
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
    if (!this.LocalNotifications || !this.isInitialized) {
      // Use Media Session API as fallback
      this.updateMediaSession(config);
      return;
    }

    try {
      await this.LocalNotifications.schedule({
        notifications: [{
          id: this.notificationId,
          title: config.song.title,
          body: `${config.song.artist} • ${config.song.album}`,
          largeBody: `${config.song.artist}\n${config.song.album}`,
          smallIcon: 'ic_stat_icon',
          iconColor: '#8B5CF6',
          ongoing: true,
          autoCancel: false,
          sound: undefined,
          actionTypeId: 'media-controls',
          extra: {
            songId: config.song.id,
            isPlaying: config.isPlaying
          },
          schedule: { at: new Date() },
          attachments: config.song.coverArt ? [
            { id: 'album-art', url: config.song.coverArt }
          ] : undefined
        }]
      });
    } catch (error) {
      console.error('Failed to show notification:', error);
      // Fallback to Media Session
      this.updateMediaSession(config);
    }
  }

  private updateMediaSession(config: MediaNotificationConfig) {
    // Fallback to Media Session API for browsers
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: config.song.title,
          artist: config.song.artist,
          album: config.song.album,
          artwork: config.song.coverArt ? [
            { src: config.song.coverArt, sizes: '512x512', type: 'image/png' }
          ] : []
        });

        navigator.mediaSession.playbackState = config.isPlaying ? 'playing' : 'paused';
      } catch (e) {
        // Media Session API might not be supported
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

    if (!this.LocalNotifications) {
      // Setup Media Session API actions as fallback
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.setActionHandler('play', onPlayPause);
          navigator.mediaSession.setActionHandler('pause', onPlayPause);
          navigator.mediaSession.setActionHandler('nexttrack', onNext);
          navigator.mediaSession.setActionHandler('previoustrack', onPrevious);
          navigator.mediaSession.setActionHandler('stop', onStop);
        } catch (e) {
          // Some actions might not be supported
        }
      }
      return;
    }

    try {
      this.LocalNotifications.registerActionTypes({
        types: [
          {
            id: 'media-controls',
            actions: [
              {
                id: 'previous',
                title: 'Previous',
                requiresAuthentication: false,
                foreground: true
              },
              {
                id: 'play-pause',
                title: 'Play/Pause',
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
