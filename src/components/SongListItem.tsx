import React, { useState } from 'react';
import { IonIcon, IonActionSheet, IonToast, IonAlert } from '@ionic/react';
import {
  play,
  playSkipForward,
  list,
  heart,
  heartOutline,
  checkmarkCircle,
  ellipseOutline,
  createOutline
} from 'ionicons/icons';
import type { Song } from '@/types';
import { AlbumArt } from './AlbumArt';
import { useProfile } from '@/contexts/ProfileContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useLibrary } from '@/contexts/LibraryContext';

interface SongListItemProps {
  song: Song;
  index: number;
  songs: Song[];
  isActive?: boolean;
  showAddToPlaylist?: boolean;
  isSelecting?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (songId: string) => void;
}

export const SongListItem: React.FC<SongListItemProps> = ({
  song,
  index,
  songs,
  isActive = false,
  isSelecting = false,
  isSelected = false,
  onToggleSelect
}) => {
  const { accentColor } = useProfile();
  const {
    playQueue,
    addToQueue,
    playNext,
    state
  } = usePlayer();
  const { isFavorite: checkIsFavorite, toggleFavorite, updateSong } = useLibrary();

  const [showActionSheet, setShowActionSheet] = useState(false);
  const [showEditAlert, setShowEditAlert] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const isFavorite = checkIsFavorite(song.id);

  const handleClick = () => {
    if (isSelecting) {
      onToggleSelect?.(song.id);
      return;
    }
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
    void toggleFavorite(song.id);
    setToastMessage(isFavorite ? 'Removed from favorites' : 'Added to favorites');
    setShowToast(true);
    setShowActionSheet(false);
  };

  const handleSaveEdit = (data: { title?: string; artist?: string; album?: string }) => {
    const title = data.title?.trim();
    const artist = data.artist?.trim();
    const album = data.album?.trim();
    void updateSong(song.id, {
      title: title || song.title,
      artist: artist || 'Unknown Artist',
      album: album || 'Unknown Album'
    });
    setToastMessage('Song info updated');
    setShowToast(true);
  };

  const handleLongPress = (e: React.MouseEvent | React.TouchEvent) => {
    if (isSelecting) {
      return;
    }
    e.preventDefault();
    setShowActionSheet(true);
  };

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
      text: 'Edit Info',
      icon: createOutline,
      handler: () => setShowEditAlert(true)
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
          if (isSelecting) {
            return;
          }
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
          background: isSelecting
            ? (isSelected ? `${accentColor.value}22` : 'rgba(255, 255, 255, 0.03)')
            : (isActive ? `${accentColor.value}1A` : 'transparent'),
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          marginBottom: '4px',
          userSelect: 'none'
        }}
        onMouseEnter={(e) => {
          if (!isActive && !isSelecting) {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
          }
        }}
        onMouseLeave={(e) => {
          if (!isActive && !isSelecting) {
            e.currentTarget.style.background = 'transparent';
          }
        }}
      >
        {isSelecting && (
          <IonIcon
            icon={isSelected ? checkmarkCircle : ellipseOutline}
            style={{
              fontSize: '1.3rem',
              color: isSelected ? accentColor.value : 'rgba(255, 255, 255, 0.45)',
              marginRight: '10px'
            }}
          />
        )}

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
            {song.artist} - {song.album}
          </div>
        </div>

        {!isSelecting && state.queue.some(s => s.id === song.id) && state.currentSong?.id !== song.id && (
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
            opacity: isSelecting ? 0 : (isActive ? 1 : 0),
            transition: 'opacity 0.2s ease'
          }}
        />
      </div>

      <IonActionSheet
        isOpen={!isSelecting && showActionSheet}
        onDidDismiss={() => setShowActionSheet(false)}
        header={song.title}
        buttons={actionSheetButtons}
      />

      <IonAlert
        isOpen={showEditAlert}
        onDidDismiss={() => setShowEditAlert(false)}
        header="Edit Song Info"
        inputs={[
          { name: 'title', type: 'text', value: song.title, placeholder: 'Title' },
          { name: 'artist', type: 'text', value: song.artist, placeholder: 'Artist' },
          { name: 'album', type: 'text', value: song.album, placeholder: 'Album' }
        ]}
        buttons={[
          { text: 'Cancel', role: 'cancel' },
          { text: 'Save', handler: handleSaveEdit }
        ]}
      />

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
