import React from 'react';
import { IonButton, IonIcon } from '@ionic/react';
import { play, pause } from 'ionicons/icons';
import { useProfile } from '@/contexts/ProfileContext';

interface PlayButtonProps {
  isPlaying: boolean;
  onClick: () => void;
  size?: 'small' | 'default' | 'large';
}

export const PlayButton: React.FC<PlayButtonProps> = ({ isPlaying, onClick, size = 'default' }) => {
  const { accentColor } = useProfile();
  
  const sizeClasses = {
    small: { width: '40px', height: '40px', iconSize: '1.2rem' },
    default: { width: '56px', height: '56px', iconSize: '1.6rem' },
    large: { width: '72px', height: '72px', iconSize: '2rem' }
  };

  const { width, height, iconSize } = sizeClasses[size];

  return (
    <IonButton
      fill="solid"
      onClick={onClick}
      style={{
        '--background': accentColor.value,
        '--border-radius': '50%',
        width,
        height,
        '--box-shadow': `0 8px 32px ${accentColor.value}66`
      } as any}
    >
      <IonIcon icon={isPlaying ? pause : play} style={{ fontSize: iconSize, color: 'white' }} />
    </IonButton>
  );
};
