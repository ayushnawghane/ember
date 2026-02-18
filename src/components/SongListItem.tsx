import React, { useState } from 'react';
import { IonIcon, IonActionSheet, IonToast } from '@ionic/react';
import { 
  play, 
  playSkipForward,
  list,
  heart,
  heartOutline
} from 'ionicons/icons';
import type { Song } from '@/types';
import { AlbumArt } from './AlbumArt';
import { useProfile } from '@/contexts/ProfileContext';
import { usePlayer } from '@/contexts/PlayerContext';

interface SongListItemProps {
  song: Song;
  index: number;
  songs: Song[];
  isActive?: boolean;
  showAddToPlaylist?: boolean;
}

export const SongListItem: React.FC<SongListItemProps> = ({ 
  song, 
  index, 
  songs, 
  isActive = false,
  showAddToPlaylist = false
}) => {
  const { accentColor } = useProfile();
  const { 
    playQueue, 
    addToQueue, 
    playNext, 
    state 
  } = usePlayer();
  
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);

  const handleClick = () => {
    playQueue(songs, index);
  };

  const handleAddToQueue = () => {
    addToQueue(song);
    setToastMessage(`"${song.title}" added to queue`);
    setShowToast(true);
    setShowActionSheet(false);
  };

  const handlePlayNext = () => {
    playNext(song);
    setToastMessage(`"${song.title}" will play next`);
    setShowToast(true);
    setShowActionSheet(false);
  };

  const handleToggleFavorite = () => {
    setIsFavorite(!isFavorite);
    setToastMessage(isFavorite ? 'Removed from favorites' : 'Added to favorites');
    setShowToast(true);
    setShowActionSheet(false);
  };

  const handleLongPress = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setShowActionSheet(true);
  };

  // Action sheet buttons
  const actionSheetButtons = [
    {
      text: 'Play Next',
      icon: playSkipForward,
      handler: handlePlayNext
    },
    {
      text: 'Add to Queue',
      icon: list,
      handler: handleAddToQueue
    },
    {
      text: isFavorite ? 'Remove from Favorites' : 'Add to Favorites',
      icon: isFavorite ? heart : heartOutline,
      handler: handleToggleFavorite
    },
    {
      text: 'Cancel',
      role: 'cancel'
    }
  ];

  return (
    <>
      <div
        onClick={handleClick}
        onContextMenu={handleLongPress}
        onTouchStart={(e) => {
          // Long press detection for mobile
          const timer = setTimeout(() => handleLongPress(e), 500);
          const clearTimer = () => clearTimeout(timer);
          e.currentTarget.addEventListener('touchend', clearTimer, { once: true });
          e.currentTarget.addEventListener('touchmove', clearTimer, { once: true });
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '12px 16px',
          borderRadius: '12px',
          background: isActive ? `${accentColor.value}1A` : 'transparent',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          marginBottom: '4px',
          userSelect: 'none'
        }}
        onMouseEnter={(e) => {
          if (!isActive) {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
          }
        }}
        onMouseLeave={(e) => {
          if (!isActive) {
            e.currentTarget.style.background = 'transparent';
          }
        }}
      >
        <AlbumArt src={song.coverArt} size="small" />
        
        <div style={{ flex: 1, marginLeft: '12px', overflow: 'hidden' }}>
          <div style={{
            fontSize: '0.95rem',
            fontWeight: 600,
            color: 'white',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            marginBottom: '2px'
          }}>
            {song.title}
          </div>
          <div style={{
            fontSize: '0.8rem',
            color: 'rgba(255, 255, 255, 0.5)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {song.artist} • {song.album}
          </div>
        </div>

        {/* Queue indicator */}
        {state.queue.some(s => s.id === song.id) && state.currentSong?.id !== song.id && (
          <IonIcon
            icon={list}
            style={{
              fontSize: '1rem',
              color: accentColor.value,
              marginRight: '8px',
              opacity: 0.7
            }}
          />
        )}

        <IonIcon
          icon={play}
          style={{
            fontSize: '1.3rem',
            color: accentColor.value,
            opacity: isActive ? 1 : 0,
            transition: 'opacity 0.2s ease'
          }}
        />
      </div>

      {/* Action Sheet */}
      <IonActionSheet
        isOpen={showActionSheet}
        onDidDismiss={() => setShowActionSheet(false)}
        header={song.title}
        buttons={actionSheetButtons}
      />

      {/* Toast Notification */}
      <IonToast
        isOpen={showToast}
        onDidDismiss={() => setShowToast(false)}
        message={toastMessage}
        duration={2000}
        position="bottom"
        color="dark"
      />
    </>
  );
};
