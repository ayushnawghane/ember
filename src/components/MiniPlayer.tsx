import React from 'react';
import { IonButton, IonIcon } from '@ionic/react';
import { 
  play, 
  pause, 
  playSkipForward,
  chevronUp
} from 'ionicons/icons';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useHistory } from 'react-router';
import { AlbumArt } from './AlbumArt';
import './MiniPlayer.css';

const MiniPlayer: React.FC = () => {
  const history = useHistory();
  const { state, togglePlay, next } = usePlayer();
  const { accentColor } = useProfile();

  if (!state.currentSong) {
    return null;
  }

  const coverSource = state.currentSong.coverArt ||
    state.queue.find((song) => song.id === state.currentSong?.id)?.coverArt;
  const effectiveDuration = state.duration > 0 ? state.duration : state.currentSong.duration;
  const progress = effectiveDuration > 0
    ? (state.currentTime / effectiveDuration) * 100 
    : 0;

  const formatTime = (seconds: number) => {
    const safeSeconds = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div 
      className="mini-player"
      style={{ 
        background: `linear-gradient(135deg, rgba(20, 20, 25, 0.98) 0%, rgba(30, 30, 35, 0.98) 100%)`,
        borderTop: '1px solid rgba(255, 255, 255, 0.05)'
      }}
    >
      {/* Progress Bar */}
      <div className="mini-progress-container">
        <div 
          className="mini-progress-bar"
          style={{ 
            width: `${progress}%`,
            background: accentColor.value
          }}
        />
      </div>

      <div className="mini-player-content">
        {/* Album Art */}
        <div 
          className="mini-artwork"
          onClick={() => history.push('/now-playing')}
        >
          <AlbumArt
            src={coverSource}
            alt={state.currentSong.title}
            size="small"
            className="mini-album-art"
          />
        </div>

        {/* Song Info */}
        <div 
          className="mini-info"
          onClick={() => history.push('/now-playing')}
        >
          <h4 className="mini-title">{state.currentSong.title}</h4>
          <p className="mini-artist">{state.currentSong.artist}</p>
          {effectiveDuration > 0 && (
            <p className="mini-time">
              {formatTime(state.currentTime)} / {formatTime(effectiveDuration)}
            </p>
          )}
        </div>

        {/* Controls */}
        <div className="mini-controls">
          <IonButton
            fill="clear"
            size="small"
            onClick={togglePlay}
            className="mini-play-btn"
            style={{ color: accentColor.value }}
          >
            <IonIcon icon={state.isPlaying ? pause : play} />
          </IonButton>
          
          <IonButton
            fill="clear"
            size="small"
            onClick={next}
            className="mini-skip-btn"
            style={{ color: accentColor.value }}
          >
            <IonIcon icon={playSkipForward} />
          </IonButton>

          <IonButton
            fill="clear"
            size="small"
            onClick={() => history.push('/now-playing')}
            className="mini-expand-btn"
          >
            <IonIcon icon={chevronUp} />
          </IonButton>
        </div>
      </div>
    </div>
  );
};

export default MiniPlayer;
