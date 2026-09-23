import React, { useRef, useState } from 'react';
import './WaveformSeekBar.css';

interface WaveformSeekBarProps {
  peaks: number[];
  duration: number;
  currentTime: number;
  accentColor: string;
  onSeek: (time: number) => void;
}

export const WaveformSeekBar: React.FC<WaveformSeekBarProps> = ({
  peaks,
  duration,
  currentTime,
  accentColor,
  onSeek
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragRatio, setDragRatio] = useState(0);

  const progressRatio = duration > 0
    ? (isDragging ? dragRatio : Math.min(1, currentTime / duration))
    : 0;

  const seekFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el || duration <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    setDragRatio(ratio);
    onSeek(ratio * duration);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (duration <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    seekFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    seekFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const activeBarCount = Math.round(progressRatio * peaks.length);

  return (
    <div
      ref={containerRef}
      className="waveform-seekbar"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {peaks.map((peak, index) => (
        <div
          key={index}
          className="waveform-bar"
          style={{
            height: `${Math.round(peak * 100)}%`,
            background: index < activeBarCount ? accentColor : 'rgba(255, 255, 255, 0.18)'
          }}
        />
      ))}
    </div>
  );
};
