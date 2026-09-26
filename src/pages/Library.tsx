import React from 'react';
import { motion } from 'framer-motion';
import {
  IonPage,
  IonContent,
  IonHeader,
  IonToolbar,
  IonButton,
  IonIcon,
  useIonViewWillEnter
} from '@ionic/react';
import {
  play,
  scan,
  trendingUp,
  time,
  heart,
  settings,
  folderOpen
} from 'ionicons/icons';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useHistory } from 'react-router';
import { SongListItem } from '@/components';
import { TapScale } from '@/utils/motion';
import { contentStagger, contentItem } from '@/utils/motionVariants';
import './Library.css';

const Library: React.FC = () => {
  const routerHistory = useHistory();
  const { songs, refreshLibrary, mostPlayedSongs } = useLibrary();
  const { state: playerState, playQueue, getHistory } = usePlayer();
  const { profile, accentColor } = useProfile();

  useIonViewWillEnter(() => {
    void refreshLibrary();
  });

  // Get recently added songs
  const recentlyAdded = [...songs].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);

  // Smart auto-playlists
  const topPlayedSongs = mostPlayedSongs.slice(0, 5);
  const recentlyPlayed = getHistory().slice(0, 5);

  // Get featured song (first song or random)
  const featuredSong = songs[0];

  return (
    <IonPage className="library-page">
      <IonHeader className="library-header" collapse="condense">
        <IonToolbar className="library-toolbar">
          <div className="header-brand">
            <h1 className="brand-title">EMBER</h1>
          </div>
          <div slot="end" className="header-actions">
            <IonButton fill="clear" routerLink="/folders">
              <IonIcon icon={folderOpen} />
            </IonButton>
            <IonButton fill="clear" routerLink="/scan">
              <IonIcon icon={scan} />
            </IonButton>
            <div 
              className="profile-avatar"
              onClick={() => routerHistory.push('/tabs/settings')}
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
        <motion.div initial="hidden" animate="visible" variants={contentStagger}>
          {/* Welcome Message */}
          <motion.div className="welcome-section" variants={contentItem}>
            <p className="greeting">Good evening, {profile?.name || 'Guest'}</p>
            <h2 className="welcome-title">What&apos;s your vibe today?</h2>
          </motion.div>

          <div className="foryou-section">
              {/* Featured Card */}
              {featuredSong && (
                <motion.div
                  className="featured-card"
                  variants={contentItem}
                  whileTap={{ scale: 0.98 }}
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
                </motion.div>
              )}

              {/* Quick Access Cards */}
              <motion.div className="quick-access-grid" variants={contentItem}>
                <TapScale>
                  <div
                    className="quick-card"
                    onClick={() => routerHistory.push('/tabs/songs')}
                  >
                    <div className="quick-card-icon" style={{ background: accentColor.gradient }}>
                      <IonIcon icon={trendingUp} />
                    </div>
                    <span className="quick-card-label">Trending</span>
                  </div>
                </TapScale>
                <TapScale>
                  <div
                    className="quick-card"
                    onClick={() => routerHistory.push('/tabs/queue')}
                  >
                    <div className="quick-card-icon" style={{ background: accentColor.gradient }}>
                      <IonIcon icon={time} />
                    </div>
                    <span className="quick-card-label">Recent</span>
                  </div>
                </TapScale>
                <TapScale>
                  <div
                    className="quick-card"
                    onClick={() => routerHistory.push('/tabs/songs?liked=1')}
                  >
                    <div className="quick-card-icon" style={{ background: accentColor.gradient }}>
                      <IonIcon icon={heart} />
                    </div>
                    <span className="quick-card-label">Liked</span>
                  </div>
                </TapScale>
                <TapScale>
                  <div
                    className="quick-card"
                    onClick={() => routerHistory.push('/tabs/settings')}
                  >
                    <div className="quick-card-icon" style={{ background: accentColor.gradient }}>
                      <IonIcon icon={settings} />
                    </div>
                    <span className="quick-card-label">Settings</span>
                  </div>
                </TapScale>
              </motion.div>

              {/* Recently Added Section */}
              {recentlyAdded.length > 0 && (
                <motion.div className="section-container" variants={contentItem}>
                  <div className="section-header">
                    <h3 className="section-title">Recently Added</h3>
                    <button
                      className="view-all-btn"
                      onClick={() => routerHistory.push('/tabs/songs')}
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
                </motion.div>
              )}

              {/* Most Played Section */}
              {topPlayedSongs.length > 0 && (
                <motion.div className="section-container" variants={contentItem}>
                  <div className="section-header">
                    <h3 className="section-title">Most Played</h3>
                  </div>
                  <div className="recently-added-list">
                    {topPlayedSongs.map((song, index) => (
                      <SongListItem
                        key={song.id}
                        song={song}
                        index={index}
                        songs={topPlayedSongs}
                        isActive={playerState.currentSong?.id === song.id}
                      />
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Recently Played Section */}
              {recentlyPlayed.length > 0 && (
                <motion.div className="section-container" variants={contentItem}>
                  <div className="section-header">
                    <h3 className="section-title">Recently Played</h3>
                    <button
                      className="view-all-btn"
                      onClick={() => routerHistory.push('/tabs/queue')}
                    >
                      View All
                    </button>
                  </div>
                  <div className="recently-added-list">
                    {recentlyPlayed.map((song, index) => (
                      <SongListItem
                        key={`${song.id}-history-${index}`}
                        song={song}
                        index={index}
                        songs={recentlyPlayed}
                        isActive={playerState.currentSong?.id === song.id}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
        </motion.div>

        {/* Spacer for mini player */}
        <div className="bottom-spacer" />
      </IonContent>
    </IonPage>
  );
};

export default Library;
