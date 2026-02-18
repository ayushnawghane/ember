import React, { useEffect, useState } from 'react';
import {
  IonPage,
  IonContent,
  IonButton,
  IonIcon,
  IonRange,
  IonText
} from '@ionic/react';
import {
  chevronDown,
  play,
  pause,
  playSkipForward,
  playSkipBack,
  shuffle,
  repeat,
  repeatOutline,
  list
} from 'ionicons/icons';
import { useHistory } from 'react-router';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import './NowPlaying.css';

const NowPlaying: React.FC = () => {
  const history = useHistory();
  const { state, togglePlay, seek, next, previous, toggleShuffle, toggleRepeat } = usePlayer();
  const { accentColor } = useProfile();
  const [currentTime, setCurrentTime] = useState(0);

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
      <div
        className="background-blur"
        style={{
          backgroundImage: state.currentSong.coverArt
            ? `url(${state.currentSong.coverArt})`
            : accentColor.gradient
        }}
      />
      
      <IonContent className="now-playing-content" fullscreen>
        <div className="now-playing-header">
          <IonButton fill="clear" onClick={() => history.goBack()}>
            <IonIcon icon={chevronDown} className="back-icon" />
          </IonButton>
          <IonText className="now-playing-label">Now Playing</IonText>
          <IonButton fill="clear" routerLink="/queue">
            <IonIcon icon={list} className="queue-icon" />
            {state.queue.length > state.queueIndex + 1 && (
              <span className="queue-badge">{state.queue.length - state.queueIndex - 1}</span>
            )}
          </IonButton>
        </div>

        <div className="album-artwork">
          <div
            className={`artwork-container ${state.isPlaying ? 'playing' : ''}`}
            style={{
              boxShadow: `0 20px 60px ${accentColor.value}40`
            }}
          >
            {state.currentSong.coverArt ? (
              <img src={state.currentSong.coverArt} alt={state.currentSong.title} />
            ) : (
              <div
                className="default-artwork"
                style={{ background: accentColor.gradient }}
              >
                <div className="vinyl-grooves"></div>
              </div>
            )}
          </div>
        </div>

        <div className="song-info">
          <h1 className="song-title">{state.currentSong.title}</h1>
          <p className="song-artist">{state.currentSong.artist}</p>
        </div>

        <div className="progress-section">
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

        <div className="controls-section">
          <IonButton
            fill="clear"
            onClick={toggleShuffle}
            className={`control-btn shuffle-btn ${state.shuffle ? 'active' : ''}`}
          >
            <IonIcon icon={shuffle} />
          </IonButton>

          <div className="main-controls">
            <IonButton
              fill="clear"
              onClick={previous}
              className="control-btn skip-btn"
            >
              <IonIcon icon={playSkipBack} />
            </IonButton>

            <IonButton
              fill="solid"
              onClick={togglePlay}
              className="play-btn"
              style={{ '--background': accentColor.value } as any}
            >
              <IonIcon icon={state.isPlaying ? pause : play} />
            </IonButton>

            <IonButton
              fill="clear"
              onClick={next}
              className="control-btn skip-btn"
            >
              <IonIcon icon={playSkipForward} />
            </IonButton>
          </div>

          <IonButton
            fill="clear"
            onClick={toggleRepeat}
            className={`control-btn repeat-btn ${state.repeat !== 'none' ? 'active' : ''}`}
          >
            <IonIcon icon={state.repeat === 'one' ? repeat : repeatOutline} />
          </IonButton>
        </div>

        {/* Up Next Section */}
        {state.queue[state.queueIndex + 1] && (
          <div className="up-next-section" onClick={() => history.push('/queue')}>
            <div className="up-next-label">Up Next</div>
            <div className="up-next-song">
              <span className="up-next-title">{state.queue[state.queueIndex + 1].title}</span>
              <span className="up-next-artist">{state.queue[state.queueIndex + 1].artist}</span>
            </div>
            {state.queue.length - state.queueIndex - 2 > 0 && (
              <div className="up-next-count">+{state.queue.length - state.queueIndex - 2} more</div>
            )}
          </div>
        )}

        <div className="dynamic-island">
          <div className="island-content">
            <div
              className="island-art"
              style={{
                background: state.currentSong.coverArt
                  ? `url(${state.currentSong.coverArt})`
                  : accentColor.gradient
              }}
            />
            <div className="island-info">
              <span className="island-title">{state.currentSong.title}</span>
            </div>
            <IonButton
              fill="clear"
              onClick={togglePlay}
              className="island-play-btn"
            >
              <IonIcon icon={state.isPlaying ? pause : play} />
            </IonButton>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default NowPlaying;
