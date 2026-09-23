import React, { useState } from 'react';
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
  IonThumbnail,
  IonModal,
  IonInput,
  IonFab,
  IonFabButton,
  IonAlert,
  IonToast
} from '@ionic/react';
import { arrowBack, add, list, trash, play, musicalNote, shareOutline } from 'ionicons/icons';
import { useHistory } from 'react-router';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import type { Playlist, Song } from '@/types';
import './Playlists.css';

const sanitizeFileName = (name: string): string => {
  const sanitized = name.trim().replace(/[\\/:*?"<>|]/g, '_');
  return sanitized.length > 0 ? sanitized : 'playlist';
};

const buildM3UContent = (songs: Song[]): string => {
  const lines = ['#EXTM3U'];
  for (const song of songs) {
    lines.push(`#EXTINF:${Math.round(song.duration)},${song.artist} - ${song.title}`);
    lines.push(song.path);
  }
  return lines.join('\n');
};

const Playlists: React.FC = () => {
  const history = useHistory();
  const { playlists, createPlaylist, deletePlaylist, getPlaylistSongs } = useLibrary();
  const { playQueue } = usePlayer();
  const { accentColor } = useProfile();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleCreatePlaylist = async () => {
    if (newPlaylistName.trim()) {
      await createPlaylist(newPlaylistName.trim());
      setNewPlaylistName('');
      setShowCreateModal(false);
    }
  };

  const handlePlaylistNameInput = (value?: string | null) => {
    setNewPlaylistName(value || '');
  };

  const handleDeletePlaylist = async () => {
    if (selectedPlaylist) {
      await deletePlaylist(selectedPlaylist.id);
      setSelectedPlaylist(null);
      setShowDeleteAlert(false);
    }
  };

  const handlePlayPlaylist = (playlist: Playlist) => {
    const playlistSongs = getPlaylistSongs(playlist.id);
    if (playlistSongs.length > 0) {
      playQueue(playlistSongs, 0);
      history.push('/now-playing');
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    return `${mins} min`;
  };

  const handleExportPlaylist = async (playlist: Playlist) => {
    setExportError(null);
    const playlistSongs = getPlaylistSongs(playlist.id);
    if (playlistSongs.length === 0) {
      setExportError('This playlist has no songs to export.');
      return;
    }

    const fileName = `${sanitizeFileName(playlist.name)}.m3u`;
    const content = buildM3UContent(playlistSongs);

    try {
      if (Capacitor.isNativePlatform()) {
        await Filesystem.writeFile({
          path: fileName,
          data: content,
          directory: Directory.Cache,
          encoding: Encoding.UTF8
        });
        const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
        await Share.share({
          title: playlist.name,
          url: uri
        });
      } else {
        const blob = new Blob([content], { type: 'audio/x-mpegurl' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = fileName;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      if (error instanceof Error && error.message.toLowerCase().includes('cancel')) {
        return;
      }
      console.error('Error exporting playlist:', error);
      setExportError('Unable to export playlist. Please try again.');
    }
  };

  return (
    <IonPage className="playlists-page">
      <IonHeader className="playlists-header">
        <IonToolbar className="playlists-toolbar">
          <IonButton slot="start" fill="clear" onClick={() => history.goBack()}>
            <IonIcon icon={arrowBack} className="back-icon" />
          </IonButton>
          <IonTitle className="header-title">Playlists</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="playlists-content" fullscreen>
        {playlists.length === 0 ? (
          <div className="empty-state">
            <IonIcon icon={list} className="empty-icon" />
            <h3>No Playlists Yet</h3>
            <p>Create your first playlist to organize your music</p>
          </div>
        ) : (
          <IonList className="playlists-list">
            {playlists.map(playlist => {
              const playlistSongs = getPlaylistSongs(playlist.id);
              const playlistCover = playlistSongs.find((song) => !!song.coverArt)?.coverArt;
              const totalDuration = playlistSongs.reduce((acc, song) => acc + song.duration, 0);
              
              return (
                <IonItem
                  key={playlist.id}
                  className="playlist-card"
                  button
                  onClick={() => setSelectedPlaylist(playlist)}
                >
                  <IonThumbnail slot="start" className="playlist-thumbnail-large">
                    {playlistCover ? (
                      <img src={playlistCover} alt={playlist.name} />
                    ) : (
                      <div className="playlist-cover-default" style={{ background: accentColor.gradient }}>
                        <IonIcon icon={musicalNote} />
                      </div>
                    )}
                  </IonThumbnail>
                  <IonLabel className="playlist-details">
                    <h3 className="playlist-title">{playlist.name}</h3>
                    <p className="playlist-meta">
                      {playlistSongs.length} songs • {formatDuration(totalDuration)}
                    </p>
                  </IonLabel>
                  <IonButton
                    fill="clear"
                    slot="end"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayPlaylist(playlist);
                    }}
                    disabled={playlistSongs.length === 0}
                    className="play-playlist-btn"
                  >
                    <IonIcon icon={play} />
                  </IonButton>
                </IonItem>
              );
            })}
          </IonList>
        )}

        <IonFab vertical="bottom" horizontal="end" slot="fixed">
          <IonFabButton
            onClick={() => setShowCreateModal(true)}
            style={{ '--background': accentColor.value } as any}
          >
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>

        <IonModal
          isOpen={showCreateModal}
          onDidDismiss={() => setShowCreateModal(false)}
          className="create-playlist-modal"
        >
          <div className="modal-content">
            <h2>Create Playlist</h2>
            <IonInput
              value={newPlaylistName}
              onIonInput={(e) => handlePlaylistNameInput(e.detail.value)}
              placeholder="Playlist name"
              autofocus
              className="playlist-name-input"
              maxlength={50}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && newPlaylistName.trim()) {
                  void handleCreatePlaylist();
                }
              }}
            />
            <div className="modal-actions">
              <IonButton fill="clear" onClick={() => setShowCreateModal(false)}>
                Cancel
              </IonButton>
              <IonButton
                onClick={handleCreatePlaylist}
                disabled={!newPlaylistName.trim()}
                style={{ '--background': accentColor.value } as any}
              >
                Create
              </IonButton>
            </div>
          </div>
        </IonModal>

        <IonAlert
          isOpen={showDeleteAlert}
          onDidDismiss={() => setShowDeleteAlert(false)}
          header="Delete Playlist"
          message={`Are you sure you want to delete "${selectedPlaylist?.name}"?`}
          buttons={[
            {
              text: 'Cancel',
              role: 'cancel'
            },
            {
              text: 'Delete',
              role: 'destructive',
              handler: handleDeletePlaylist
            }
          ]}
        />

        {selectedPlaylist && (
          <IonModal
            isOpen={!!selectedPlaylist}
            onDidDismiss={() => setSelectedPlaylist(null)}
            className="playlist-detail-modal"
          >
            <div className="playlist-detail-header">
              <IonButton fill="clear" onClick={() => setSelectedPlaylist(null)}>
                <IonIcon icon={arrowBack} />
              </IonButton>
              <IonTitle>{selectedPlaylist.name}</IonTitle>
              <IonButton
                fill="clear"
                onClick={() => void handleExportPlaylist(selectedPlaylist)}
              >
                <IonIcon icon={shareOutline} />
              </IonButton>
              <IonButton
                fill="clear"
                onClick={() => setShowDeleteAlert(true)}
                color="danger"
              >
                <IonIcon icon={trash} />
              </IonButton>
            </div>
            <IonContent>
              {(() => {
                const playlistSongs = getPlaylistSongs(selectedPlaylist.id);
                return playlistSongs.length === 0 ? (
                  <div className="empty-playlist">
                    <IonIcon icon={musicalNote} />
                    <p>This playlist is empty</p>
                  </div>
                ) : (
                  <IonList className="playlist-songs">
                    {playlistSongs.map((song, index) => (
                      <IonItem
                        key={song.id}
                        button
                        onClick={() => {
                          playQueue(playlistSongs, index);
                          history.push('/now-playing');
                        }}
                      >
                        <IonThumbnail slot="start">
                          {song.coverArt ? (
                            <img src={song.coverArt} alt={song.title} />
                          ) : (
                            <div className="song-cover-default" style={{ background: accentColor.gradient }}>
                              <IonIcon icon={musicalNote} />
                            </div>
                          )}
                        </IonThumbnail>
                        <IonLabel>
                          <h3>{song.title}</h3>
                          <p>{song.artist}</p>
                        </IonLabel>
                      </IonItem>
                    ))}
                  </IonList>
                );
              })()}
            </IonContent>
          </IonModal>
        )}

        <IonToast
          isOpen={!!exportError}
          onDidDismiss={() => setExportError(null)}
          message={exportError || ''}
          duration={2500}
          position="bottom"
          color="danger"
        />
      </IonContent>
    </IonPage>
  );
};

export default Playlists;
