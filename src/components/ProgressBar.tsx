import React from 'react';
import { IonRange } from '@ionic/react';
import { useProfile } from '@/contexts/ProfileContext';

interface ProgressBarProps {
  current: number;
  total: number;
  onChange: (value: number) => void;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ current, total, onChange }) => {
  const { accentColor } = useProfile();
  
  const formatTime = (seconds: number): string => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{ width: '100%' }}>
      <IonRange
        value={current}
        min={0}
        max={total || 100}
        onIonChange={(e) => onChange(e.detail.value as number)}
        style={{
          '--bar-background': 'rgba(255, 255, 255, 0.1)',
          '--bar-background-active': accentColor.value,
          '--bar-height': '4px',
          '--knob-size': '16px',
          '--knob-background': 'white',
          '--knob-box-shadow': '0 2px 8px rgba(0, 0, 0, 0.3)',
          padding: 0
        } as any}
      />
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginTop: '4px',
        fontSize: '0.75rem',
        color: 'rgba(255, 255, 255, 0.5)'
      }}>
        <span>{formatTime(current)}</span>
        <span>{formatTime(total)}</span>
      </div>
    </div>
  );
};
