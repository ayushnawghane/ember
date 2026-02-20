import React, { useState } from 'react';
import {
  IonPage,
  IonContent,
  IonHeader,
  IonToolbar,
  IonButton,
  IonIcon,
  IonLabel,
  IonList,
  IonItem,
  IonThumbnail,
  useIonViewWillEnter
} from '@ionic/react';
import { 
  musicalNote, 
  play, 
  scan, 
  search,
  trendingUp,
  time,
  heart,
  settings
} from 'ionicons/icons';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useHistory } from 'react-router';
import { SongListItem, AdvancedSearch, EmptyState, MiniPlayer } from '@/components';
import type { Song } from '@/types';
import './Library.css';

const Library: React.FC = () => {
  const routerHistory = useHistory();
  const { songs, playlists, refreshLibrary } = useLibrary();
  const { state: playerState, playQueue } = usePlayer();
  const { profile, accentColor } = useProfile();
  const [activeTab, setActiveTab] = useState<'foryou' | 'songs' | 'playlists'>('foryou');
  const [filteredSongs, setFilteredSongs] = useState<Song[]>(songs);
  const [showSearch, setShowSearch] = useState(false);

  // Update filtered songs when library changes
  React.useEffect(() => {
    setFilteredSongs(songs);
  }, [songs]);

  useIonViewWillEnter(() => {
    void refreshLibrary();
  });

  // Get recently added songs
  const recentlyAdded = [...songs].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  
  // Get featured song (first song or random)
  const featuredSong = songs[0];

  return (
    <IonPage className="library-page">
      <IonHeader className="library-header" collapse="condense">
        <IonToolbar className="library-toolbar">
          <div className="header-brand">
            <h1 className="brand-title">AURA</h1>
          </div>
          <div slot="end" className="header-actions">
            <IonButton fill="clear" onClick={() => setShowSearch(!showSearch)}>
              <IonIcon icon={search} />
            </IonButton>
            <IonButton fill="clear" routerLink="/scan">
              <IonIcon icon={scan} />
            </IonButton>
            <div 
              className="profile-avatar"
              onClick={() => routerHistory.push('/settings')}
              style={{ cursor: 'pointer' }}
            >
              <div 
                className="avatar-placeholder"
                style={{ background: accentColor.gradient }}
              >
                {profile?.name?.charAt(0) || 'A'}
              </div>
            </div>
          </div>
        </IonToolbar>
      </IonHeader>

      <IonContent className="library-content" fullscreen>
        {/* Welcome Message */}
        <div className="welcome-section">
          <p className="greeting">Good evening, {profile?.name || 'Guest'}</p>
          <h2 className="welcome-title">What's your vibe today?</h2>
        </div>

        {/* Search Bar (Collapsible) */}
        {showSearch && (
          <div className="search-section">
            <AdvancedSearch 
              songs={songs} 
              onFilterChange={setFilteredSongs}
            />
          </div>
        )}

        {/* Tab Navigation */}
        <div className="tab-navigation">
          <button
            className={`tab-btn ${activeTab === 'foryou' ? 'active' : ''}`}
            onClick={() => setActiveTab('foryou')}
          >
            Your Space
          </button>
          <button
            className={`tab-btn ${activeTab === 'songs' ? 'active' : ''}`}
            onClick={() => setActiveTab('songs')}
          >
            Songs
          </button>
          <button
            className={`tab-btn ${activeTab === 'playlists' ? 'active' : ''}`}
            onClick={() => setActiveTab('playlists')}
          >
            Playlists
          </button>
        </div>

        {activeTab === 'foryou' && (
          <div className="foryou-section">
            {/* Featured Card */}
            {featuredSong && (
              <div 
                className="featured-card"
                onClick={() => playQueue([featuredSong], 0)}
              >
                <div 
                  className="featured-image"
                  style={{
                    backgroundImage: featuredSong.coverArt 
                      ? `url(${featuredSong.coverArt})`
                      : accentColor.gradient
                  }}
                >
                  <div className="featured-overlay">
                    <div className="play-overlay-btn">
                      <IonIcon icon={play} />
                    </div>
                  </div>
                </div>
                <div className="featured-info">
                  <span className="featured-label">Featured</span>
                  <h3 className="featured-title">{featuredSong.title}</h3>
                  <p className="featured-artist">{featuredSong.artist}</p>
                </div>
              </div>
            )}

            {/* Quick Access Cards */}
            <div className="quick-access-grid">
              <div 
                className="quick-card"
                onClick={() => setActiveTab('songs')}
              >
                <div className="quick-card-icon" style={{ background: accentColor.gradient }}>
                  <IonIcon icon={trendingUp} />
                </div>
                <span className="quick-card-label">Trending</span>
              </div>
              <div 
                className="quick-card"
                onClick={() => routerHistory.push('/queue')}
              >
                <div className="quick-card-icon" style={{ background: accentColor.gradient }}>
                  <IonIcon icon={time} />
                </div>
                <span className="quick-card-label">Recent</span>
              </div>
              <div 
                className="quick-card"
                onClick={() => setActiveTab('playlists')}
              >
                <div className="quick-card-icon" style={{ background: accentColor.gradient }}>
                  <IonIcon icon={heart} />
                </div>
                <span className="quick-card-label">Liked</span>
              </div>
              <div 
                className="quick-card"
                onClick={() => routerHistory.push('/settings')}
              >
                <div className="quick-card-icon" style={{ background: accentColor.gradient }}>
                  <IonIcon icon={settings} />
                </div>
                <span className="quick-card-label">Settings</span>
              </div>
            </div>

            {/* Recently Added Section */}
            {recentlyAdded.length > 0 && (
              <div className="section-container">
                <div className="section-header">
                  <h3 className="section-title">Recently Added</h3>
                  <button 
                    className="view-all-btn"
                    onClick={() => setActiveTab('songs')}
                  >
                    View All
                  </button>
                </div>
                <div className="recently-added-list">
                  {recentlyAdded.map((song, index) => (
                    <SongListItem
                      key={song.id}
                      song={song}
                      index={index}
                      songs={recentlyAdded}
                      isActive={playerState.currentSong?.id === song.id}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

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
                icon={heart}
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
                      <div className="playlist-cover" style={{ background: accentColor.gradient }}>
                        <IonIcon icon={musicalNote} />
                      </div>
                    </IonThumbnail>
                    <IonLabel>
                      <h3 className="playlist-name">{playlist.name}</h3>
                      <p className="playlist-count">{playlist.songs.length} songs</p>
                    </IonLabel>
                  </IonItem>
                ))}
              </IonList>
            )}
          </div>
        )}

        {/* Spacer for mini player */}
        <div className="bottom-spacer" />
      </IonContent>

      {/* Mini Player */}
      <MiniPlayer />
    </IonPage>
  );
};

export default Library;
