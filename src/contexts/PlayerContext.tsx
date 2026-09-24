import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { Song, PlayerState } from '@/types';
import { audioPlayerService } from '@/services/audioPlayer';

interface PlayerContextType {
  state: PlayerState;
  playSong: (song: Song) => void;
  playQueue: (songs: Song[], startIndex?: number) => void;
  togglePlay: () => void;
  stop: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  next: () => void;
  previous: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  // Queue management
  addToQueue: (song: Song) => void;
  addMultipleToQueue: (songs: Song[]) => void;
  playNext: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  getUpcomingSongs: () => Song[];
  // History
  getHistory: () => Song[];
  clearHistory: () => void;
  playFromHistory: (index: number) => Promise<void>;
  // Sleep timer
  startSleepTimer: (minutes: number) => void;
  cancelSleepTimer: () => void;
  getCurrentAudioSrc: () => string | null;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PlayerState>({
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
  });

  useEffect(() => {
    const unsubscribe = audioPlayerService.subscribe((newState) => {
      setState(newState);
    });
    return unsubscribe;
  }, []);

  const playSong = (song: Song) => {
    audioPlayerService.playSong(song);
  };

  const playQueue = (songs: Song[], startIndex: number = 0) => {
    audioPlayerService.setQueue(songs, startIndex);
  };

  const togglePlay = () => {
    audioPlayerService.togglePlay();
  };

  const stop = () => {
    audioPlayerService.stop();
  };

  const seek = (time: number) => {
    audioPlayerService.seek(time);
  };

  const setVolume = (volume: number) => {
    audioPlayerService.setVolume(volume);
  };

  const next = () => {
    audioPlayerService.next();
  };

  const previous = () => {
    audioPlayerService.previous();
  };

  const toggleShuffle = () => {
    audioPlayerService.toggleShuffle();
  };

  const toggleRepeat = () => {
    audioPlayerService.toggleRepeat();
  };

  // Queue management methods
  const addToQueue = (song: Song) => {
    audioPlayerService.addToQueue(song);
  };

  const addMultipleToQueue = (songs: Song[]) => {
    audioPlayerService.addMultipleToQueue(songs);
  };

  const playNext = (song: Song) => {
    audioPlayerService.playNext(song);
  };

  const removeFromQueue = (index: number) => {
    audioPlayerService.removeFromQueue(index);
  };

  const clearQueue = () => {
    audioPlayerService.clearQueue();
  };

  const reorderQueue = (fromIndex: number, toIndex: number) => {
    audioPlayerService.reorderQueue(fromIndex, toIndex);
  };

  const getUpcomingSongs = (): Song[] => {
    return audioPlayerService.getUpcomingSongs();
  };

  // History methods
  const getHistory = (): Song[] => {
    return audioPlayerService.getHistory();
  };

  const clearHistory = () => {
    audioPlayerService.clearHistory();
  };

  const playFromHistory = async (index: number) => {
    await audioPlayerService.playFromHistory(index);
  };

  // Sleep timer
  const startSleepTimer = (minutes: number) => {
    audioPlayerService.startSleepTimer(minutes);
  };

  const cancelSleepTimer = () => {
    audioPlayerService.cancelSleepTimer();
  };

  const getCurrentAudioSrc = (): string | null => {
    return audioPlayerService.getCurrentAudioSrc();
  };

  return (
    <PlayerContext.Provider value={{
      state,
      playSong,
      playQueue,
      togglePlay,
      stop,
      seek,
      setVolume,
      next,
      previous,
      toggleShuffle,
      toggleRepeat,
      // Queue management
      addToQueue,
      addMultipleToQueue,
      playNext,
      removeFromQueue,
      clearQueue,
      reorderQueue,
      getUpcomingSongs,
      // History
      getHistory,
      clearHistory,
      playFromHistory,
      // Sleep timer
      startSleepTimer,
      cancelSleepTimer,
      getCurrentAudioSrc
    }}>
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (context === undefined) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
};
