import React from 'react';
import { IonButton, IonIcon } from '@ionic/react';
import { shuffle, repeat, repeatOutline, playSkipBack, playSkipForward } from 'ionicons/icons';
import { useProfile } from '@/contexts/ProfileContext';
import { PlayButton } from './PlayButton';

interface PlayerControlsProps {
  isPlaying: boolean;
  isShuffled: boolean;
  repeatMode: 'none' | 'all' | 'one';
  onPlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onShuffle: () => void;
  onRepeat: () => void;
}

export const PlayerControls: React.FC<PlayerControlsProps> = ({
  isPlaying,
  isShuffled,
  repeatMode,
  onPlayPause,
  onPrevious,
  onNext,
  onShuffle,
  onRepeat
}) => {
  const { accentColor } = useProfile();

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 32px'
    }}>
      <IonButton
        fill="clear"
        onClick={onShuffle}
        style={{ '--color': isShuffled ? accentColor.value : 'rgba(255, 255, 255, 0.7)' } as any}
      >
        <IonIcon icon={shuffle} style={{ fontSize: '1.4rem' }} />
      </IonButton>

      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <IonButton
          fill="clear"
          onClick={onPrevious}
          style={{ '--color': 'rgba(255, 255, 255, 0.7)' } as any}
        >
          <IonIcon icon={playSkipBack} style={{ fontSize: '1.8rem' }} />
        </IonButton>

        <PlayButton isPlaying={isPlaying} onClick={onPlayPause} size="large" />

        <IonButton
          fill="clear"
          onClick={onNext}
          style={{ '--color': 'rgba(255, 255, 255, 0.7)' } as any}
        >
          <IonIcon icon={playSkipForward} style={{ fontSize: '1.8rem' }} />
        </IonButton>
      </div>

      <IonButton
        fill="clear"
        onClick={onRepeat}
        style={{ '--color': repeatMode !== 'none' ? accentColor.value : 'rgba(255, 255, 255, 0.7)' } as any}
      >
        <IonIcon icon={repeatMode === 'one' ? repeat : repeatOutline} style={{ fontSize: '1.4rem' }} />
      </IonButton>
    </div>
  );
};
