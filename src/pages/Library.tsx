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
  IonList,
  IonItem,
  IonLabel,
  IonThumbnail,
  IonSearchbar,
  IonSegment,
  IonSegmentButton
} from '@ionic/react';
import { musicalNote, add, play, list, scan } from 'ionicons/icons';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useHistory } from 'react-router';
import { SongListItem } from '@/components';
import type { Song } from '@/types';
import './Library.css';

const Library: React.FC = () => {
  const history = useHistory();
  const { songs, playlists } = useLibrary();
  const { state: playerState, playQueue } = usePlayer();
  const { profile, accentColor } = useProfile();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'songs' | 'playlists'>('songs');

  const filteredSongs = songs.filter(song =>
    song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    song.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
    song.album.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handlePlaySong = (song: Song, index: number) => {
    playQueue(filteredSongs, index);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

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
        </IonToolbar>
      </IonHeader>

      <IonContent className="library-content">
        <IonSearchbar
          value={searchQuery}
          onIonChange={e => setSearchQuery(e.detail.value || '')}
          placeholder="Search songs, artists, albums"
          className="search-bar"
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
              <div className="empty-state">
                <IonIcon icon={musicalNote} className="empty-icon" />
                <h3>No songs yet</h3>
                <p>Scan your device to find your music</p>
                <IonButton
                  routerLink="/scan"
                  style={{ '--background': accentColor.value } as any}
                >
                  Scan Library
                </IonButton>
              </div>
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
              <div className="empty-state">
                <IonIcon icon={list} className="empty-icon" />
                <h3>No playlists yet</h3>
                <p>Create your first playlist</p>
              </div>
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
