import React, { useRef, useState } from 'react';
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

const SWIPE_THRESHOLD = 60;
const SWIPE_DEAD_ZONE = 8;

const MiniPlayer: React.FC = () => {
  const history = useHistory();
  const { state, togglePlay, next, previous, stop } = usePlayer();
  const { accentColor } = useProfile();
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  const [isDismissing, setIsDismissing] = useState(false);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);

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

  const handleNavigate = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    history.push('/now-playing');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.mini-controls')) {
      return;
    }
    dragStart.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    if (Math.abs(dx) > SWIPE_DEAD_ZONE || Math.abs(dy) > SWIPE_DEAD_ZONE) {
      setDragOffset({ x: dx, y: dy });
    }
  };

  const handlePointerUp = () => {
    if (!dragStart.current) return;
    dragStart.current = null;

    if (!dragOffset) return;
    const { x: dx, y: dy } = dragOffset;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (absY > absX && dy > SWIPE_THRESHOLD) {
      suppressClickRef.current = true;
      setIsDismissing(true);
      setDragOffset({ x: dx, y: dy + 200 });
      setTimeout(() => stop(), 180);
      return;
    }

    if (absX > absY && absX > SWIPE_THRESHOLD) {
      suppressClickRef.current = true;
      if (dx < 0) {
        next();
      } else {
        previous();
      }
    }

    setDragOffset(null);
  };

  // Drag offset is applied via CSS custom properties (not a raw `transform`) so it
  // composes with the desktop centering transform instead of overriding it.
  const dragStyle = (dragOffset
    ? {
        '--drag-x': `${dragOffset.x}px`,
        '--drag-y': `${Math.max(0, dragOffset.y)}px`,
        opacity: Math.max(0.3, 1 - (Math.abs(dragOffset.x) + Math.abs(dragOffset.y)) / 300),
        transition: isDismissing ? 'transform 0.18s ease, opacity 0.18s ease' : 'none'
      }
    : {
        '--drag-x': '0px',
        '--drag-y': '0px',
        opacity: 1,
        transition: 'transform 0.2s ease, opacity 0.2s ease'
      }) as unknown as React.CSSProperties;

  return (
    <div
      className="mini-player"
      style={{
        background: `linear-gradient(135deg, rgba(20, 20, 25, 0.98) 0%, rgba(30, 30, 35, 0.98) 100%)`,
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        ...dragStyle
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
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
          onClick={handleNavigate}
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
          onClick={handleNavigate}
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
            onClick={handleNavigate}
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
