import React, { useState } from 'react';
import { motion } from 'framer-motion';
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
import './SongListItem.css';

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
      <motion.div
        className={`song-row ${isActive && !isSelecting ? 'active' : ''} ${isSelecting && isSelected ? 'selected' : ''}`}
        style={{ '--accent-color': accentColor.value } as React.CSSProperties}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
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
      >
        {isSelecting && (
          <IonIcon
            icon={isSelected ? checkmarkCircle : ellipseOutline}
            className={`song-row-select-icon ${isSelected ? 'selected' : ''}`}
          />
        )}

        <AlbumArt src={song.coverArt} size="small" />

        <div className="song-row-info">
          <div className="song-row-title">{song.title}</div>
          <div className="song-row-subtitle">{song.artist} - {song.album}</div>
        </div>

        {!isSelecting && state.queue.some(s => s.id === song.id) && state.currentSong?.id !== song.id && (
          <IonIcon icon={list} className="song-row-queue-icon" />
        )}

        <IonIcon
          icon={play}
          className={`song-row-play-icon ${!isSelecting && isActive ? 'visible' : ''}`}
        />
      </motion.div>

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
