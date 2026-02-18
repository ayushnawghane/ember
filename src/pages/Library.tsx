import React, { useState } from 'react';
import {
  IonPage,
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButton,
  IonIcon,
  IonFab,
  IonFabButton,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonList,
  IonItem,
  IonThumbnail
} from '@ionic/react';
import { musicalNote, add, list, scan, folderOpen } from 'ionicons/icons';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useHistory } from 'react-router';
import { SongListItem, AdvancedSearch, EmptyState } from '@/components';
import type { Song } from '@/types';
import './Library.css';

const Library: React.FC = () => {
  const routerHistory = useHistory();
  const { songs, playlists } = useLibrary();
  const { state: playerState } = usePlayer();
  const { profile, accentColor } = useProfile();
  const [activeTab, setActiveTab] = useState<'songs' | 'playlists'>('songs');
  const [filteredSongs, setFilteredSongs] = useState<Song[]>(songs);

  // Update filtered songs when library changes
  React.useEffect(() => {
    setFilteredSongs(songs);
  }, [songs]);

  return (
    <IonPage className="library-page">
      <IonHeader className="library-header">
        <IonToolbar>
          <IonTitle className="header-title">
            <span className="greeting">Hi, {profile?.name || 'Guest'}</span>
          </IonTitle>
          <IonButton slot="end" fill="clear" routerLink="/scan">
            <IonIcon icon={scan} className="scan-icon" />
          </IonButton>
          <IonButton slot="end" fill="clear" routerLink="/folders">
            <IonIcon icon={folderOpen} className="folder-icon" />
          </IonButton>
        </IonToolbar>
      </IonHeader>

      <IonContent className="library-content">
        {/* Advanced Search */}
        <AdvancedSearch 
          songs={songs} 
          onFilterChange={setFilteredSongs}
        />

        <IonSegment
          value={activeTab}
          onIonChange={e => setActiveTab(e.detail.value as 'songs' | 'playlists')}
          className="library-tabs"
        >
          <IonSegmentButton value="songs">
            <IonIcon icon={musicalNote} />
            <IonLabel>Songs</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="playlists">
            <IonIcon icon={list} />
            <IonLabel>Playlists</IonLabel>
          </IonSegmentButton>
        </IonSegment>

        {activeTab === 'songs' && (
          <div className="songs-section">
            {filteredSongs.length === 0 ? (
              <EmptyState
                icon={musicalNote}
                title="No songs found"
                message={songs.length === 0 ? "Scan your device to find your music" : "No songs match your search"}
                actionLabel={songs.length === 0 ? "Scan Library" : undefined}
                onAction={songs.length === 0 ? () => routerHistory.push('/scan') : undefined}
              />
            ) : (
              <div className="songs-list">
                {filteredSongs.map((song, index) => (
                  <SongListItem
                    key={song.id}
                    song={song}
                    index={index}
                    songs={filteredSongs}
                    isActive={playerState.currentSong?.id === song.id}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'playlists' && (
          <div className="playlists-section">
            {playlists.length === 0 ? (
              <EmptyState
                icon={list}
                title="No playlists yet"
                message="Create your first playlist to organize your music"
              />
            ) : (
              <IonList className="playlists-list">
                {playlists.map(playlist => (
                  <IonItem
                    key={playlist.id}
                    className="playlist-item"
                    button
                    routerLink={`/playlists/${playlist.id}`}
                  >
                    <IonThumbnail slot="start" className="playlist-thumbnail">
                      <div className="default-cover" style={{ background: accentColor.gradient }}>
                        <IonIcon icon={list} />
                      </div>
                    </IonThumbnail>
                    <IonLabel className="playlist-info">
                      <h3 className="playlist-name">{playlist.name}</h3>
                      <p className="playlist-count">{playlist.songs.length} songs</p>
                    </IonLabel>
                  </IonItem>
                ))}
              </IonList>
            )}
          </div>
        )}

        <IonFab vertical="bottom" horizontal="end" slot="fixed" className="scan-fab">
          <IonFabButton routerLink="/scan" style={{ '--background': accentColor.value } as any}>
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>
      </IonContent>
    </IonPage>
  );
};

export default Library;
