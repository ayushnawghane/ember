import React from 'react';
import { IonThumbnail, IonIcon } from '@ionic/react';
import { musicalNote } from 'ionicons/icons';
import { useProfile } from '@/contexts/ProfileContext';

interface AlbumArtProps {
  src?: string;
  alt?: string;
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

export const AlbumArt: React.FC<AlbumArtProps> = ({ 
  src, 
  alt = 'Album Art', 
  size = 'medium',
  className = ''
}) => {
  const { accentColor } = useProfile();
  
  const sizeMap = {
    small: '48px',
    medium: '64px',
    large: '280px'
  };

  const dimension = sizeMap[size];

  if (src) {
    return (
      <IonThumbnail
        className={className}
        style={{
          '--size': dimension,
          borderRadius: size === 'large' ? '24px' : '12px',
          overflow: 'hidden'
        }}
      >
        <img src={src} alt={alt} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </IonThumbnail>
    );
  }

  return (
    <div
      className={className}
      style={{
        width: dimension,
        height: dimension,
        borderRadius: size === 'large' ? '24px' : '12px',
        background: accentColor.gradient,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <IonIcon 
        icon={musicalNote} 
        style={{ 
          fontSize: size === 'large' ? '4rem' : size === 'medium' ? '1.6rem' : '1.2rem',
          color: 'white',
          opacity: 0.9
        }} 
      />
    </div>
  );
};
