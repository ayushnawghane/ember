import React, { useRef, useState } from 'react';
import { motion, useDragControls, type PanInfo } from 'framer-motion';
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

const DRAG_THRESHOLD = 80;
const VELOCITY_THRESHOLD = 500;

const MiniPlayer: React.FC = () => {
  const history = useHistory();
  const { state, togglePlay, next, previous, stop } = usePlayer();
  const { accentColor } = useProfile();
  const dragControls = useDragControls();
  const suppressClickRef = useRef(false);
  const [isDismissing, setIsDismissing] = useState(false);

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

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.mini-controls')) return;
    dragControls.start(e);
  };

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const { x, y } = info.offset;
    const { x: vx, y: vy } = info.velocity;
    const absX = Math.abs(x);
    const absY = Math.abs(y);

    if (absY > absX && (y > DRAG_THRESHOLD || vy > VELOCITY_THRESHOLD)) {
      suppressClickRef.current = true;
      setIsDismissing(true);
      setTimeout(() => stop(), 180);
      return;
    }

    if (absX > absY && (absX > DRAG_THRESHOLD || Math.abs(vx) > VELOCITY_THRESHOLD)) {
      suppressClickRef.current = true;
      if (x < 0) {
        next();
      } else {
        previous();
      }
    }
  };

  return (
    <motion.div
      className="mini-player"
      initial={{ y: 100, opacity: 0 }}
      animate={isDismissing ? { y: 200, opacity: 0 } : { y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
      drag={!isDismissing}
      dragListener={false}
      dragControls={dragControls}
      dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }}
      dragElastic={0.6}
      onPointerDown={startDrag}
      onDragEnd={handleDragEnd}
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
          className={`mini-artwork ${state.isPlaying ? 'playing' : ''}`}
          style={{ '--accent-color': accentColor.value } as React.CSSProperties & Record<string, string>}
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
          <motion.div whileTap={{ scale: 0.9 }} style={{ display: 'inline-flex' }}>
            <IonButton
              fill="clear"
              size="small"
              onClick={togglePlay}
              className="mini-play-btn"
              style={{ color: accentColor.value, '--accent-color': accentColor.value } as React.CSSProperties & Record<string, string>}
            >
              <IonIcon icon={state.isPlaying ? pause : play} />
            </IonButton>
          </motion.div>

          <motion.div whileTap={{ scale: 0.9 }} style={{ display: 'inline-flex' }}>
            <IonButton
              fill="clear"
              size="small"
              onClick={next}
              className="mini-skip-btn"
              style={{ color: accentColor.value }}
            >
              <IonIcon icon={playSkipForward} />
            </IonButton>
          </motion.div>

          <motion.div whileTap={{ scale: 0.9 }} style={{ display: 'inline-flex' }}>
            <IonButton
              fill="clear"
              size="small"
              onClick={handleNavigate}
              className="mini-expand-btn"
            >
              <IonIcon icon={chevronUp} />
            </IonButton>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

export default MiniPlayer;
