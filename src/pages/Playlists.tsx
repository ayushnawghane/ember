import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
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
import { arrowBack, add, list, trash, play, musicalNote, shareOutline, downloadOutline } from 'ionicons/icons';
import { useHistory } from 'react-router';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { FilePicker } from '@capawesome/capacitor-file-picker';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { decodeBase64ToUtf8 } from '@/utils/encoding';
import { contentStagger, contentItem } from '@/utils/motionVariants';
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

const parseM3ULines = (content: string): string[] => {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));
};

const getBaseName = (path: string): string => {
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    // Leave as-is if it isn't URI-encoded.
  }
  return decoded.replace(/\\/g, '/').split('/').pop()?.toLowerCase().trim() || '';
};

const matchSongForLine = (line: string, songs: Song[]): Song | undefined => {
  const trimmedLine = line.trim();
  if (!trimmedLine) return undefined;

  const exact = songs.find((song) => song.path === trimmedLine);
  if (exact) return exact;

  const lineBaseName = getBaseName(trimmedLine);
  if (!lineBaseName) return undefined;
  return songs.find((song) => getBaseName(song.path) === lineBaseName);
};

const Playlists: React.FC = () => {
  const history = useHistory();
  const { songs, playlists, createPlaylist, deletePlaylist, addToPlaylist, getPlaylistSongs } = useLibrary();
  const { playQueue } = usePlayer();
  const { accentColor } = useProfile();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [showImportNameAlert, setShowImportNameAlert] = useState(false);
  const [pendingImportSongs, setPendingImportSongs] = useState<Song[]>([]);
  const [pendingImportSkipped, setPendingImportSkipped] = useState(0);
  const [pendingImportName, setPendingImportName] = useState('');
  const navigateToNowPlayingRef = useRef(false);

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

  const handleImportPlaylist = async () => {
    setImportMessage(null);

    try {
      const result = await FilePicker.pickFiles({ limit: 1, readData: true });
      const file = result.files[0];
      if (!file) return;

      const lowerName = file.name.toLowerCase();
      if (!lowerName.endsWith('.m3u') && !lowerName.endsWith('.m3u8')) {
        setImportMessage('Please choose an M3U playlist file.');
        return;
      }

      let content: string | null = null;
      if (file.data) {
        content = decodeBase64ToUtf8(file.data);
      } else if (file.blob) {
        content = await file.blob.text();
      } else if (file.path) {
        const read = await Filesystem.readFile({ path: file.path, encoding: Encoding.UTF8 });
        content = typeof read.data === 'string' ? read.data : null;
      }

      if (!content) {
        setImportMessage('Unable to read the selected file.');
        return;
      }

      const lines = parseM3ULines(content);
      if (lines.length === 0) {
        setImportMessage('This M3U file has no songs listed.');
        return;
      }

      const matchedSongs: Song[] = [];
      const matchedIds = new Set<string>();
      for (const line of lines) {
        const match = matchSongForLine(line, songs);
        if (match && !matchedIds.has(match.id)) {
          matchedIds.add(match.id);
          matchedSongs.push(match);
        }
      }

      if (matchedSongs.length === 0) {
        setImportMessage('None of the songs in that playlist were found in your library.');
        return;
      }

      setPendingImportSongs(matchedSongs);
      setPendingImportSkipped(lines.length - matchedSongs.length);
      setPendingImportName(sanitizeFileName(file.name.replace(/\.m3u8?$/i, '')));
      setShowImportNameAlert(true);
    } catch (error) {
      if (error instanceof Error && error.message.toLowerCase().includes('cancel')) {
        return;
      }
      console.error('Error importing playlist:', error);
      setImportMessage('Unable to import playlist. Please try again.');
    }
  };

  const handleConfirmImport = (data: { name?: string }) => {
    const name = data.name?.trim() || pendingImportName || 'Imported Playlist';
    const importedSongs = pendingImportSongs;
    const skipped = pendingImportSkipped;

    void (async () => {
      const playlist = await createPlaylist(name);
      for (const song of importedSongs) {
        await addToPlaylist(playlist.id, song.id);
      }
      const skippedNote = skipped > 0 ? ` (${skipped} not found)` : '';
      setImportMessage(`Imported ${importedSongs.length} song(s) into "${name}"${skippedNote}`);
    })();

    setPendingImportSongs([]);
    setPendingImportSkipped(0);
  };

  return (
    <IonPage className="playlists-page">
      <IonHeader className="playlists-header">
        <IonToolbar className="playlists-toolbar">
          <IonButton slot="start" fill="clear" onClick={() => history.goBack()}>
            <IonIcon icon={arrowBack} className="back-icon" />
          </IonButton>
          <IonTitle className="header-title">Playlists</IonTitle>
          <IonButton slot="end" fill="clear" onClick={() => void handleImportPlaylist()}>
            <IonIcon icon={downloadOutline} className="back-icon" />
          </IonButton>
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
          <motion.div className="playlist-grid" initial="hidden" animate="visible" variants={contentStagger}>
            {playlists.map(playlist => {
              const playlistSongs = getPlaylistSongs(playlist.id);
              const playlistCover = playlistSongs.find((song) => !!song.coverArt)?.coverArt;
              const totalDuration = playlistSongs.reduce((acc, song) => acc + song.duration, 0);

              return (
                <motion.div
                  key={playlist.id}
                  className="playlist-tile"
                  variants={contentItem}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setSelectedPlaylist(playlist)}
                >
                  <div
                    className="playlist-tile-art"
                    style={{
                      backgroundImage: playlistCover ? `url(${playlistCover})` : accentColor.gradient
                    }}
                  >
                    {!playlistCover && <IonIcon icon={musicalNote} className="playlist-tile-fallback-icon" />}
                    <div className="playlist-tile-overlay" />
                    <button
                      className="playlist-tile-play-btn"
                      disabled={playlistSongs.length === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayPlaylist(playlist);
                      }}
                    >
                      <IonIcon icon={play} />
                    </button>
                  </div>
                  <h3 className="playlist-tile-title">{playlist.name}</h3>
                  <p className="playlist-tile-meta">
                    {playlistSongs.length} songs • {formatDuration(totalDuration)}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        <IonFab vertical="bottom" horizontal="end" slot="fixed" className="create-playlist-fab">
          <IonFabButton
            onClick={() => setShowCreateModal(true)}
            style={{ '--background': accentColor.value } as React.CSSProperties & Record<string, string>}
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
                style={{ '--background': accentColor.value } as React.CSSProperties & Record<string, string>}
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

        <IonModal
          isOpen={!!selectedPlaylist}
          onDidDismiss={() => {
            setSelectedPlaylist(null);
            if (navigateToNowPlayingRef.current) {
              navigateToNowPlayingRef.current = false;
              history.push('/now-playing');
            }
          }}
          className="playlist-detail-modal"
        >
          {selectedPlaylist && (
            <>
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
                          navigateToNowPlayingRef.current = true;
                          playQueue(playlistSongs, index);
                          setSelectedPlaylist(null);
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
            </>
          )}
        </IonModal>

        <IonToast
          isOpen={!!exportError}
          onDidDismiss={() => setExportError(null)}
          message={exportError || ''}
          duration={2500}
          position="bottom"
          color="danger"
        />

        <IonAlert
          isOpen={showImportNameAlert}
          onDidDismiss={() => setShowImportNameAlert(false)}
          header="Name Imported Playlist"
          message={
            pendingImportSkipped > 0
              ? `${pendingImportSongs.length} song(s) matched your library (${pendingImportSkipped} not found).`
              : `${pendingImportSongs.length} song(s) matched your library.`
          }
          inputs={[
            { name: 'name', type: 'text', value: pendingImportName, placeholder: 'Playlist name' }
          ]}
          buttons={[
            { text: 'Cancel', role: 'cancel' },
            { text: 'Import', handler: handleConfirmImport }
          ]}
        />

        <IonToast
          isOpen={!!importMessage}
          onDidDismiss={() => setImportMessage(null)}
          message={importMessage || ''}
          duration={2800}
          position="bottom"
          color="dark"
        />
      </IonContent>
    </IonPage>
  );
};

export default Playlists;
