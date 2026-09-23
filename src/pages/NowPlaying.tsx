import React, { useEffect, useState } from 'react';
import {
  IonPage,
  IonContent,
  IonButton,
  IonIcon,
  IonRange,
  IonText,
  IonToast
} from '@ionic/react';
import {
  chevronDown,
  play,
  pause,
  playSkipForward,
  playSkipBack,
  list,
  heart,
  repeat,
  repeatOutline,
  shuffle,
  share
} from 'ionicons/icons';
import { useHistory } from 'react-router';
import { Share } from '@capacitor/share';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useLibrary } from '@/contexts/LibraryContext';
import './NowPlaying.css';

const NowPlaying: React.FC = () => {
  const history = useHistory();
  const { state, togglePlay, seek, next, previous, toggleShuffle, toggleRepeat } = usePlayer();
  const { accentColor } = useProfile();
  const { isFavorite, toggleFavorite } = useLibrary();
  const [currentTime, setCurrentTime] = useState(0);
  const [showShareToast, setShowShareToast] = useState(false);
  const isLiked = state.currentSong ? isFavorite(state.currentSong.id) : false;

  useEffect(() => {
    setCurrentTime(state.currentTime);
  }, [state.currentTime]);

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: CustomEvent) => {
    const value = e.detail.value as number;
    seek(value);
    setCurrentTime(value);
  };

  const handleShare = async () => {
    if (!state.currentSong) return;
    const text = `${state.currentSong.title} - ${state.currentSong.artist}`;
    const shareText = `I'm listening to ${text} on Aura Music`;
    try {
      await Share.share({
        title: state.currentSong.title,
        text: shareText
      });
    } catch (error) {
      if (error instanceof Error && error.message.toLowerCase().includes('cancel')) {
        return;
      }
      try {
        await navigator.clipboard.writeText(shareText);
        setShowShareToast(true);
      } catch (clipboardError) {
        console.error('Error sharing song:', error, clipboardError);
      }
    }
  };

  if (!state.currentSong) {
    return (
      <IonPage className="now-playing-page">
        <IonContent className="now-playing-content">
          <div className="no-song">
            <IonText>No song playing</IonText>
            <IonButton routerLink="/library">Go to Library</IonButton>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage className="now-playing-page">
      {/* Full Screen Background Image */}
      <div
        className="fullscreen-artwork"
        style={{
          backgroundImage: state.currentSong.coverArt
            ? `url(${state.currentSong.coverArt})`
            : accentColor.gradient
        }}
      />
      
      {/* Dark Gradient Overlay */}
      <div className="gradient-overlay" />
      
      <IonContent className="now-playing-content" fullscreen>
        {/* Header */}
        <div className="now-playing-header">
          <IonButton fill="clear" onClick={() => history.goBack()} className="header-btn">
            <IonIcon icon={chevronDown} />
          </IonButton>
          <IonButton
            fill="clear"
            className="header-btn"
            onClick={() => state.currentSong && void toggleFavorite(state.currentSong.id)}
          >
            <IonIcon icon={heart} style={{ color: isLiked ? accentColor.value : 'white' }} />
          </IonButton>
        </div>

        {/* Floating Action Buttons - Right Side */}
        <div className="floating-actions">
          <IonButton
            fill="clear"
            onClick={toggleShuffle}
            className={`floating-btn ${state.shuffle ? 'active' : ''}`}
            style={{ '--accent-color': accentColor.value } as any}
          >
            <IonIcon icon={shuffle} />
          </IonButton>
          <IonButton
            fill="clear"
            onClick={toggleRepeat}
            className={`floating-btn ${state.repeat !== 'none' ? 'active' : ''}`}
            style={{ '--accent-color': accentColor.value } as any}
          >
            <IonIcon icon={state.repeat === 'one' ? repeat : repeatOutline} />
          </IonButton>
          <IonButton fill="clear" className="floating-btn" onClick={() => void handleShare()}>
            <IonIcon icon={share} />
          </IonButton>
          <IonButton fill="clear" routerLink="/queue" className="floating-btn queue-btn">
            <IonIcon icon={list} />
            {state.queue.length > state.queueIndex + 1 && (
              <span className="queue-badge">{state.queue.length - state.queueIndex - 1}</span>
            )}
          </IonButton>
        </div>

        {/* Bottom Controls Section */}
        <div className="bottom-controls">
          {/* Song Info */}
          <div className="song-info-container">
            <h1 className="song-title">{state.currentSong.title}</h1>
            <p className="song-artist">{state.currentSong.artist}</p>
          </div>

          {/* Progress Bar */}
          <div className="progress-container">
            <IonRange
              value={currentTime}
              min={0}
              max={state.duration || 100}
              onIonChange={handleSeek}
              className="progress-bar"
              style={{ '--bar-background-active': accentColor.value } as any}
            />
            <div className="time-display">
              <IonText className="current-time">{formatTime(currentTime)}</IonText>
              <IonText className="total-time">{formatTime(state.duration)}</IonText>
            </div>
          </div>

          {/* Main Controls */}
          <div className="main-controls">
            <IonButton
              fill="clear"
              onClick={previous}
              className="control-btn skip-btn"
              style={{ color: accentColor.value }}
            >
              <IonIcon icon={playSkipBack} />
            </IonButton>

            <IonButton
              fill="solid"
              onClick={togglePlay}
              className="play-btn"
              style={{ '--background': accentColor.value }}
            >
              <IonIcon icon={state.isPlaying ? pause : play} />
            </IonButton>

            <IonButton
              fill="clear"
              onClick={next}
              className="control-btn skip-btn"
              style={{ color: accentColor.value }}
            >
              <IonIcon icon={playSkipForward} />
            </IonButton>
          </div>
        </div>
      </IonContent>

      <IonToast
        isOpen={showShareToast}
        onDidDismiss={() => setShowShareToast(false)}
        message="Copied song info to clipboard"
        duration={2000}
        position="bottom"
        color="dark"
      />
    </IonPage>
  );
};

export default NowPlaying;
