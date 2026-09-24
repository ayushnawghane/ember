import React, { useMemo, useState } from 'react';
import { 
  IonPage, 
  IonContent, 
  IonHeader, 
  IonToolbar, 
  IonTitle,
  IonButton,
  IonIcon,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  IonThumbnail
} from '@ionic/react';
import { 
  arrowBack,
  folder,
  folderOpen,
  musicalNote,
  chevronForward,
  play
} from 'ionicons/icons';
import { useHistory } from 'react-router';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { searchService, type FolderNode } from '@/services/searchService';
import type { Song } from '@/types';
import './FolderView.css';

const FolderView: React.FC = () => {
  const routerHistory = useHistory();
  const { songs } = useLibrary();
  const { playQueue } = usePlayer();
  const { accentColor } = useProfile();
  const [currentPath, setCurrentPath] = useState<string[]>([]);

  // Build folder structure
  const folderStructure = useMemo(() => {
    return searchService.getFolderStructure(songs);
  }, [songs]);

  // Navigate to a folder
  const navigateToFolder = (folderName: string) => {
    setCurrentPath([...currentPath, folderName]);
  };

  // Navigate up
  const navigateUp = () => {
    if (currentPath.length > 0) {
      setCurrentPath(currentPath.slice(0, -1));
    } else {
      routerHistory.goBack();
    }
  };

  // Get current folder node
  const getCurrentFolder = (): FolderNode => {
    let current = folderStructure;
    for (const folderName of currentPath) {
      const child = current.children.find(c => c.name === folderName);
      if (child) {
        current = child;
      } else {
        break;
      }
    }
    return current;
  };

  const currentFolder = getCurrentFolder();

  // Play all songs in current folder
  const playFolder = () => {
    const allSongs = getAllSongsInFolder(currentFolder);
    if (allSongs.length > 0) {
      playQueue(allSongs, 0);
    }
  };

  // Get all songs recursively in a folder
  const getAllSongsInFolder = (node: FolderNode): Song[] => {
    let result = [...node.songs];
    for (const child of node.children) {
      result = [...result, ...getAllSongsInFolder(child)];
    }
    return result;
  };

  // Get total song count in a folder
  const getSongCount = (node: FolderNode): number => {
    let count = node.songs.length;
    for (const child of node.children) {
      count += getSongCount(child);
    }
    return count;
  };

  return (
    <IonPage className="folder-view-page">
      <IonHeader className="folder-header">
        <IonToolbar>
          <IonButton slot="start" fill="clear" onClick={navigateUp}>
            <IonIcon icon={arrowBack} className="back-icon" />
          </IonButton>
          <IonTitle className="header-title">
            {currentPath.length === 0 ? 'Folders' : currentFolder.name}
          </IonTitle>
          {(currentFolder.songs.length > 0 || currentFolder.children.length > 0) && (
            <IonButton slot="end" fill="clear" onClick={playFolder}>
              <IonIcon icon={play} />
            </IonButton>
          )}
        </IonToolbar>
      </IonHeader>

      <IonContent className="folder-content">
        {/* Breadcrumb */}
        {currentPath.length > 0 && (
          <div className="breadcrumb">
            <span className="breadcrumb-item" onClick={() => setCurrentPath([])}>
              Root
            </span>
            {currentPath.map((folder, index) => (
              <span key={index} className="breadcrumb-item">
                <IonIcon icon={chevronForward} className="breadcrumb-separator" />
                {folder}
              </span>
            ))}
          </div>
        )}

        {/* Folder Statistics */}
        <div className="folder-stats">
          <IonBadge className="folder-stat-badge folder-stat-badge-solid">
            {currentFolder.children.length} folder{currentFolder.children.length !== 1 ? 's' : ''}
          </IonBadge>
          <IonBadge className="folder-stat-badge">
            {getSongCount(currentFolder)} song{getSongCount(currentFolder) !== 1 ? 's' : ''}
          </IonBadge>
        </div>

        {/* Subfolders */}
        {currentFolder.children.length > 0 && (
          <div className="folders-section">
            <h3 className="section-title">Folders</h3>
            <IonList className="folder-list">
              {currentFolder.children.map((child) => (
                <IonItem
                  key={child.path}
                  className="folder-item"
                  button
                  onClick={() => navigateToFolder(child.name)}
                >
                  <IonThumbnail slot="start" className="folder-icon">
                    <div 
                      className="folder-icon-inner"
                      style={{ background: accentColor.gradient }}
                    >
                      <IonIcon icon={folder} />
                    </div>
                  </IonThumbnail>
                  <IonLabel className="folder-info">
                    <h4 className="folder-name">{child.name}</h4>
                    <p className="folder-count">
                      {getSongCount(child)} songs
                    </p>
                  </IonLabel>
                  <IonIcon icon={chevronForward} slot="end" className="folder-arrow" />
                </IonItem>
              ))}
            </IonList>
          </div>
        )}

        {/* Songs in current folder */}
        {currentFolder.songs.length > 0 && (
          <div className="songs-section">
            <h3 className="section-title">Songs</h3>
            <IonList className="songs-list">
              {currentFolder.songs.map((song, index) => (
                <IonItem
                  key={song.id}
                  className="song-item"
                  button
                  onClick={() => playQueue(currentFolder.songs, index)}
                >
                  <IonThumbnail slot="start" className="song-thumbnail-small">
                    {song.coverArt ? (
                      <img src={song.coverArt} alt={song.title} />
                    ) : (
                      <div 
                        className="default-cover-small" 
                        style={{ background: accentColor.gradient }}
                      >
                        <IonIcon icon={musicalNote} />
                      </div>
                    )}
                  </IonThumbnail>
                  <IonLabel className="song-info">
                    <h4 className="song-title">{song.title}</h4>
                    <p className="song-artist">{song.artist}</p>
                  </IonLabel>
                </IonItem>
              ))}
            </IonList>
          </div>
        )}

        {/* Empty State */}
        {currentFolder.children.length === 0 && currentFolder.songs.length === 0 && (
          <div className="empty-folder">
            <IonIcon icon={folderOpen} className="empty-icon" />
            <h3>This folder is empty</h3>
            <p>No music files found in this directory</p>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default FolderView;
