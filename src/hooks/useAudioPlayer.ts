import { useState, useEffect, useRef, useCallback } from 'react';
import { usePlayer } from '@/contexts/PlayerContext';

interface UseAudioPlayerReturn {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  progress: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  skipForward: (seconds?: number) => void;
  skipBackward: (seconds?: number) => void;
}

export function useAudioPlayer(): UseAudioPlayerReturn {
  const { state, togglePlay, seek, setVolume } = usePlayer();
  const [progress, setProgress] = useState(0);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    if (state.duration > 0) {
      setProgress((state.currentTime / state.duration) * 100);
    }
  }, [state.currentTime, state.duration]);

  const skipForward = useCallback((seconds: number = 10) => {
    const newTime = Math.min(state.currentTime + seconds, state.duration);
    seek(newTime);
  }, [state.currentTime, state.duration, seek]);

  const skipBackward = useCallback((seconds: number = 10) => {
    const newTime = Math.max(state.currentTime - seconds, 0);
    seek(newTime);
  }, [state.currentTime, seek]);

  return {
    isPlaying: state.isPlaying,
    currentTime: state.currentTime,
    duration: state.duration,
    volume: state.volume,
    progress,
    play: () => !state.isPlaying && togglePlay(),
    pause: () => state.isPlaying && togglePlay(),
    toggle: togglePlay,
    seek,
    setVolume,
    skipForward,
    skipBackward
  };
}

export function useAudioVisualizer(audioElement: HTMLAudioElement | null): number[] {
  const [dataArray, setDataArray] = useState<number[]>(new Array(64).fill(0));
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    if (!audioElement) return;

    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyzer = audioContext.createAnalyser();
      const source = audioContext.createMediaElementSource(audioElement);
      
      source.connect(analyzer);
      analyzer.connect(audioContext.destination);
      
      analyzer.fftSize = 128;
      analyzerRef.current = analyzer;

      const bufferLength = analyzer.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const animate = () => {
        animationRef.current = requestAnimationFrame(animate);
        analyzer.getByteFrequencyData(dataArray);
        setDataArray(Array.from(dataArray));
      };

      animate();

      return () => {
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
        }
        audioContext.close();
      };
    } catch (error) {
      console.warn('Audio visualization not supported:', error);
      return undefined;
    }
  }, [audioElement]);

  return dataArray;
}
