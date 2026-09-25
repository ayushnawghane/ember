import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import {
  IonPage,
  IonContent,
  IonButton,
  IonIcon,
  IonText,
  IonToast,
  IonActionSheet,
  IonModal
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
  share,
  moon,
  documentTextOutline,
  close
} from 'ionicons/icons';
import { useHistory } from 'react-router';
import { Share } from '@capacitor/share';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useLibrary } from '@/contexts/LibraryContext';
import { getLyricsForSong, type LyricLine } from '@/services/lyricsService';
import { extractDominantColor, buildAccentGradient } from '@/services/colorExtractionService';
import { getWaveform } from '@/services/waveformService';
import { WaveformSeekBar } from '@/components';
import { TapScale } from '@/utils/motion';
import { contentStagger, contentItem } from '@/utils/motionVariants';
import type { ColorOption } from '@/types';
import './NowPlaying.css';

const FLAT_WAVEFORM = new Array(60).fill(0.3);

const NowPlaying: React.FC = () => {
  const history = useHistory();
  const {
    state,
    togglePlay,
    seek,
    next,
    previous,
    toggleShuffle,
    toggleRepeat,
    startSleepTimer,
    cancelSleepTimer,
    getCurrentAudioSrc
  } = usePlayer();
  const { profile, accentColor } = useProfile();
  const { isFavorite, toggleFavorite } = useLibrary();
  const [currentTime, setCurrentTime] = useState(0);
  const [showShareToast, setShowShareToast] = useState(false);
  const [showSleepTimerSheet, setShowSleepTimerSheet] = useState(false);
  const [lyrics, setLyrics] = useState<LyricLine[] | null | 'loading'>('loading');
  const [showLyricsModal, setShowLyricsModal] = useState(false);
  const [showNoLyricsToast, setShowNoLyricsToast] = useState(false);
  const [dynamicColor, setDynamicColor] = useState<string | null>(null);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>(FLAT_WAVEFORM);
  const lyricLineRefs = useRef<Array<HTMLParagraphElement | null>>([]);
  const isLiked = state.currentSong ? isFavorite(state.currentSong.id) : false;
  const dynamicThemeEnabled = profile?.dynamicTheme !== false;
  const activeAccent: ColorOption = (dynamicThemeEnabled && dynamicColor)
    ? { name: 'Dynamic', value: dynamicColor, gradient: buildAccentGradient(dynamicColor) }
    : accentColor;
  const sleepTimerActive = state.sleepTimerEndAt !== null;
  const sleepTimerRemainingLabel = (() => {
    if (!state.sleepTimerEndAt) return null;
    const remainingSec = Math.max(0, Math.round((state.sleepTimerEndAt - Date.now()) / 1000));
    const mins = Math.floor(remainingSec / 60);
    const secs = remainingSec % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  })();

  // Swipe-down-to-dismiss: drag the whole screen down past a threshold (or flick
  // it fast enough) to go back, matching the gesture from Apple Music/Spotify.
  const dragY = useMotionValue(0);
  const dragOpacity = useTransform(dragY, [0, 280], [1, 0.4]);
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 650) {
      history.goBack();
    }
  };

  useEffect(() => {
    setCurrentTime(state.currentTime);
  }, [state.currentTime]);

  useEffect(() => {
    if (!dynamicThemeEnabled || !state.currentSong?.coverArt) {
      setDynamicColor(null);
      return;
    }
    let cancelled = false;
    void extractDominantColor(state.currentSong.coverArt).then((color) => {
      if (!cancelled) {
        setDynamicColor(color);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [state.currentSong, dynamicThemeEnabled]);

  useEffect(() => {
    // Clear the previous song's waveform immediately so it doesn't linger
    // on screen while the new one loads.
    setWaveformPeaks(FLAT_WAVEFORM);
  }, [state.currentSong]);

  useEffect(() => {
    if (!state.currentSong || state.duration <= 0) {
      return;
    }
    let cancelled = false;
    // Wait for duration to be set (loadedmetadata) so getCurrentAudioSrc() reflects
    // this song's resolved source, not a stale one from the previous track.
    void getWaveform(state.currentSong.id, getCurrentAudioSrc()).then((result) => {
      if (!cancelled) {
        setWaveformPeaks(result.peaks);
      }
    });
    return () => {
      cancelled = true;
    };
    // getCurrentAudioSrc is intentionally excluded: it's a fresh accessor every
    // render, not captured state, and including it would re-run this on every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentSong, state.duration]);

  useEffect(() => {
    if (!state.currentSong) {
      setLyrics(null);
      return;
    }
    let cancelled = false;
    setLyrics('loading');
    void getLyricsForSong(state.currentSong).then((result) => {
      if (!cancelled) {
        setLyrics(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [state.currentSong]);

  const isSyncedLyrics = Array.isArray(lyrics) && lyrics.length > 0 && lyrics[0].time >= 0;
  const activeLyricIndex = isSyncedLyrics && Array.isArray(lyrics)
    ? lyrics.reduce((activeIdx, line, idx) => (line.time <= currentTime ? idx : activeIdx), -1)
    : -1;

  useEffect(() => {
    if (activeLyricIndex >= 0) {
      lyricLineRefs.current[activeLyricIndex]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLyricIndex]);

  const handleOpenLyrics = () => {
    if (lyrics === 'loading') return;
    if (!lyrics) {
      setShowNoLyricsToast(true);
      return;
    }
    setShowLyricsModal(true);
  };

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleShare = async () => {
    if (!state.currentSong) return;
    const text = `${state.currentSong.title} - ${state.currentSong.artist}`;
    const shareText = `I'm listening to ${text} on Ember Music`;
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
            <IonButton routerLink="/tabs/library">Go to Library</IonButton>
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
      
      {/* Ambient Glow — soft bloom of the active accent color, for a cinematic feel */}
      <div
        className="ambient-glow"
        style={{
          background: `radial-gradient(ellipse 70% 55% at 50% 28%, ${activeAccent.value}59 0%, ${activeAccent.value}00 70%)`
        }}
      />

      {/* Dark Gradient Overlay */}
      <div className="gradient-overlay" />

      {/* Subtle grain texture to break up the flat gradient */}
      <div className="grain-overlay" />

      <IonContent className="now-playing-content" fullscreen>
        <motion.div
          className="now-playing-drag-surface"
          style={{ y: dragY, opacity: dragOpacity }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.55 }}
          onDragEnd={handleDragEnd}
          variants={contentStagger}
          initial="hidden"
          animate="visible"
        >
          {/* Header */}
          <motion.div className="now-playing-header" variants={contentItem}>
            <TapScale>
              <IonButton fill="clear" onClick={() => history.goBack()} className="header-btn">
                <IonIcon icon={chevronDown} />
              </IonButton>
            </TapScale>
            <div className="header-right">
              <TapScale>
                <IonButton
                  fill="clear"
                  className={`header-btn ${sleepTimerActive ? 'active' : ''}`}
                  style={{ '--accent-color': activeAccent.value } as any}
                  onClick={() => setShowSleepTimerSheet(true)}
                >
                  <IonIcon icon={moon} />
                  {sleepTimerRemainingLabel && (
                    <span className="timer-badge">{sleepTimerRemainingLabel}</span>
                  )}
                </IonButton>
              </TapScale>
              <TapScale>
                <IonButton
                  fill="clear"
                  className="header-btn"
                  onClick={() => state.currentSong && void toggleFavorite(state.currentSong.id)}
                >
                  <motion.div animate={isLiked ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.35 }}>
                    <IonIcon icon={heart} style={{ color: isLiked ? activeAccent.value : 'white' }} />
                  </motion.div>
                </IonButton>
              </TapScale>
            </div>
          </motion.div>

          {/* Floating Action Buttons - Right Side */}
          <motion.div className="floating-actions" variants={contentItem}>
            <TapScale>
              <IonButton
                fill="clear"
                onClick={toggleShuffle}
                className={`floating-btn ${state.shuffle ? 'active' : ''}`}
                style={{ '--accent-color': activeAccent.value } as any}
              >
                <IonIcon icon={shuffle} />
              </IonButton>
            </TapScale>
            <TapScale>
              <IonButton
                fill="clear"
                onClick={toggleRepeat}
                className={`floating-btn ${state.repeat !== 'none' ? 'active' : ''}`}
                style={{ '--accent-color': activeAccent.value } as any}
              >
                <IonIcon icon={state.repeat === 'one' ? repeat : repeatOutline} />
              </IonButton>
            </TapScale>
            <TapScale>
              <IonButton
                fill="clear"
                className={`floating-btn ${lyrics && lyrics !== 'loading' ? 'active' : ''}`}
                style={{ '--accent-color': activeAccent.value } as any}
                onClick={handleOpenLyrics}
              >
                <IonIcon icon={documentTextOutline} />
              </IonButton>
            </TapScale>
            <TapScale>
              <IonButton fill="clear" className="floating-btn" onClick={() => void handleShare()}>
                <IonIcon icon={share} />
              </IonButton>
            </TapScale>
            <TapScale>
              <IonButton fill="clear" routerLink="/tabs/queue" className="floating-btn queue-btn">
                <IonIcon icon={list} />
                {state.queue.length > state.queueIndex + 1 && (
                  <span className="queue-badge">{state.queue.length - state.queueIndex - 1}</span>
                )}
              </IonButton>
            </TapScale>
          </motion.div>

          {/* Bottom Controls Section */}
          <motion.div className="bottom-controls" variants={contentItem}>
            {/* Song Info */}
            <AnimatePresence mode="wait">
              <motion.div
                key={state.currentSong.id}
                className="song-info-container"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                <h1 className="song-title">{state.currentSong.title}</h1>
                <p className="song-artist">{state.currentSong.artist}</p>
              </motion.div>
            </AnimatePresence>

            {/* Waveform Seek Bar */}
            <div className="progress-container">
              <WaveformSeekBar
                peaks={waveformPeaks}
                duration={state.duration}
                currentTime={currentTime}
                accentColor={activeAccent.value}
                onSeek={(time) => {
                  seek(time);
                  setCurrentTime(time);
                }}
              />
              <div className="time-display">
                <IonText className="current-time">{formatTime(currentTime)}</IonText>
                <IonText className="total-time">{formatTime(state.duration)}</IonText>
              </div>
            </div>

            {/* Main Controls */}
            <div className="main-controls">
              <TapScale>
                <IonButton
                  fill="clear"
                  onClick={previous}
                  className="control-btn skip-btn"
                  style={{ color: activeAccent.value }}
                >
                  <IonIcon icon={playSkipBack} />
                </IonButton>
              </TapScale>

              <TapScale>
                <IonButton
                  fill="solid"
                  onClick={togglePlay}
                  className="play-btn"
                  style={{ '--background': activeAccent.value, '--accent-color': activeAccent.value } as any}
                >
                  <IonIcon icon={state.isPlaying ? pause : play} />
                </IonButton>
              </TapScale>

              <TapScale>
                <IonButton
                  fill="clear"
                  onClick={next}
                  className="control-btn skip-btn"
                  style={{ color: activeAccent.value }}
                >
                  <IonIcon icon={playSkipForward} />
                </IonButton>
              </TapScale>
            </div>
          </motion.div>
        </motion.div>
      </IonContent>

      <IonToast
        isOpen={showShareToast}
        onDidDismiss={() => setShowShareToast(false)}
        message="Copied song info to clipboard"
        duration={2000}
        position="bottom"
        color="dark"
      />

      <IonToast
        isOpen={showNoLyricsToast}
        onDidDismiss={() => setShowNoLyricsToast(false)}
        message="No lyrics found for this song"
        duration={2000}
        position="bottom"
        color="dark"
      />

      <IonModal
        isOpen={showLyricsModal}
        onDidDismiss={() => setShowLyricsModal(false)}
        className="lyrics-modal"
        initialBreakpoint={0.75}
        breakpoints={[0, 0.75, 1]}
      >
        <div className="lyrics-modal-content">
          <div className="lyrics-modal-header">
            <div>
              <h3>{state.currentSong.title}</h3>
              <p>{state.currentSong.artist}</p>
            </div>
            <IonButton fill="clear" onClick={() => setShowLyricsModal(false)}>
              <IonIcon icon={close} />
            </IonButton>
          </div>
          <div className="lyrics-modal-body">
            {Array.isArray(lyrics) && lyrics.map((line, index) => (
              <p
                key={index}
                ref={(el) => { lyricLineRefs.current[index] = el; }}
                className={`lyrics-line ${isSyncedLyrics && index === activeLyricIndex ? 'active' : ''}`}
              >
                {line.text}
              </p>
            ))}
          </div>
        </div>
      </IonModal>

      <IonActionSheet
        isOpen={showSleepTimerSheet}
        onDidDismiss={() => setShowSleepTimerSheet(false)}
        header="Sleep Timer"
        subHeader={sleepTimerRemainingLabel ? `${sleepTimerRemainingLabel} remaining` : undefined}
        buttons={[
          ...[5, 10, 15, 30, 45, 60].map((minutes) => ({
            text: `${minutes} minutes`,
            handler: () => startSleepTimer(minutes)
          })),
          ...(sleepTimerActive ? [{
            text: 'Turn Off Timer',
            role: 'destructive' as const,
            handler: () => cancelSleepTimer()
          }] : []),
          {
            text: 'Cancel',
            role: 'cancel' as const
          }
        ]}
      />
    </IonPage>
  );
};

export default NowPlaying;
