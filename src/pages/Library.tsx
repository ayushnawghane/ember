import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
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
  IonActionSheet,
  IonToast,
  IonModal,
  IonInput,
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
  settings,
  add,
  checkmarkCircleOutline,
  close,
  swapVertical,
  folderOpen
} from 'ionicons/icons';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useHistory } from 'react-router';
import { SongListItem, AdvancedSearch, EmptyState } from '@/components';
import { TapScale } from '@/utils/motion';
import { contentStagger, contentItem } from '@/utils/motionVariants';
import type { Song } from '@/types';
import './Library.css';

type SongSortOption =
  | 'latest'
  | 'oldest'
  | 'title-asc'
  | 'title-desc'
  | 'artist-asc'
  | 'album-asc';

const Library: React.FC = () => {
  const routerHistory = useHistory();
  const { songs, playlists, refreshLibrary, createPlaylist, addToPlaylist, favoriteSongIds, mostPlayedSongs } = useLibrary();
  const { state: playerState, playQueue, addMultipleToQueue, getHistory } = usePlayer();
  const { profile, accentColor } = useProfile();
  const [activeTab, setActiveTab] = useState<'foryou' | 'songs' | 'playlists'>('foryou');
  const [filteredSongs, setFilteredSongs] = useState<Song[]>(songs);
  const [showSearch, setShowSearch] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedSongIds, setSelectedSongIds] = useState<Set<string>>(new Set());
  const [showPlaylistActionSheet, setShowPlaylistActionSheet] = useState(false);
  const [showCreatePlaylistModal, setShowCreatePlaylistModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [createForSelection, setCreateForSelection] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [sortOption, setSortOption] = useState<SongSortOption>('latest');
  const [showSortActionSheet, setShowSortActionSheet] = useState(false);
  const [alphaFilter, setAlphaFilter] = useState<string>('ALL');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  // Update filtered songs when library changes
  React.useEffect(() => {
    setFilteredSongs(songs);
  }, [songs]);

  React.useEffect(() => {
    if (activeTab !== 'songs' && isSelecting) {
      setIsSelecting(false);
      setSelectedSongIds(new Set());
    }
  }, [activeTab, isSelecting]);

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
  const normalizeText = (value: string) => value.trim().toLocaleLowerCase();
  const getSongIndexLetter = (song: Song): string => {
    const target = song.title || song.artist || '';
    if (!target) return '#';
    const first = target.trim().charAt(0).toUpperCase();
    if (first >= 'A' && first <= 'Z') {
      return first;
    }
    return '#';
  };

  const sortedSongs = useMemo(() => {
    const next = [...filteredSongs];
    switch (sortOption) {
      case 'latest':
        next.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case 'oldest':
        next.sort((a, b) => a.createdAt - b.createdAt);
        break;
      case 'title-asc':
        next.sort((a, b) => normalizeText(a.title).localeCompare(normalizeText(b.title)));
        break;
      case 'title-desc':
        next.sort((a, b) => normalizeText(b.title).localeCompare(normalizeText(a.title)));
        break;
      case 'artist-asc':
        next.sort((a, b) => normalizeText(a.artist).localeCompare(normalizeText(b.artist)));
        break;
      case 'album-asc':
        next.sort((a, b) => normalizeText(a.album).localeCompare(normalizeText(b.album)));
        break;
      default:
        break;
    }
    return next;
  }, [filteredSongs, sortOption]);

  const displayedSongs = useMemo(() => {
    let result = sortedSongs;
    if (favoritesOnly) {
      result = result.filter((song) => favoriteSongIds.has(song.id));
    }
    if (alphaFilter !== 'ALL') {
      result = result.filter((song) => getSongIndexLetter(song) === alphaFilter);
    }
    return result;
  }, [alphaFilter, sortedSongs, favoritesOnly, favoriteSongIds]);

  const availableIndexLetters = useMemo(() => {
    const letters = new Set<string>();
    sortedSongs.forEach((song) => {
      letters.add(getSongIndexLetter(song));
    });
    const ordered = ['ALL', ...Array.from(letters).sort()];
    return ordered;
  }, [sortedSongs]);

  const sortLabelMap: Record<SongSortOption, string> = {
    latest: 'Latest Added',
    oldest: 'Oldest Added',
    'title-asc': 'Title A-Z',
    'title-desc': 'Title Z-A',
    'artist-asc': 'Artist A-Z',
    'album-asc': 'Album A-Z'
  };

  const selectedSongs = useMemo(
    () => songs.filter((song) => selectedSongIds.has(song.id)),
    [selectedSongIds, songs]
  );
  const selectedCount = selectedSongs.length;

  const clearSelection = () => {
    setIsSelecting(false);
    setSelectedSongIds(new Set());
  };

  const toggleSongSelection = (songId: string) => {
    setSelectedSongIds((prev) => {
      const next = new Set(prev);
      if (next.has(songId)) {
        next.delete(songId);
      } else {
        next.add(songId);
      }
      return next;
    });
  };

  const openCreatePlaylistModal = (forSelection: boolean) => {
    setCreateForSelection(forSelection);
    setNewPlaylistName('');
    setShowCreatePlaylistModal(true);
  };

  const handlePlaylistNameInput = (value?: string | null) => {
    setNewPlaylistName(value || '');
  };

  const handleCreatePlaylist = async () => {
    const name = newPlaylistName.trim();
    if (!name) {
      return;
    }

    const playlist = await createPlaylist(name);

    if (createForSelection && selectedSongs.length > 0) {
      for (const song of selectedSongs) {
        await addToPlaylist(playlist.id, song.id);
      }
      setToastMessage(`Created "${name}" with ${selectedSongs.length} song(s)`);
      clearSelection();
    } else {
      setToastMessage(`Playlist "${name}" created`);
    }

    setShowToast(true);
    setShowCreatePlaylistModal(false);
    setCreateForSelection(false);
  };

  const handleAddSelectedToQueue = () => {
    if (selectedCount === 0) {
      return;
    }
    addMultipleToQueue(selectedSongs);
    setToastMessage(`${selectedCount} song(s) added to queue`);
    setShowToast(true);
    clearSelection();
  };

  const handleAddSelectedToPlaylist = async (playlistId: string) => {
    if (selectedCount === 0) {
      return;
    }
    for (const song of selectedSongs) {
      await addToPlaylist(playlistId, song.id);
    }
    setToastMessage(`${selectedCount} song(s) added to playlist`);
    setShowToast(true);
    setShowPlaylistActionSheet(false);
    clearSelection();
  };

  const playlistActionButtons = [
    ...playlists.map((playlist) => ({
      text: playlist.name,
      handler: () => {
        void handleAddSelectedToPlaylist(playlist.id);
      }
    })),
    {
      text: 'Create New Playlist',
      icon: add,
      handler: () => {
        setShowPlaylistActionSheet(false);
        openCreatePlaylistModal(true);
      }
    },
    {
      text: 'Cancel',
      role: 'cancel' as const
    }
  ];

  const sortActionButtons = [
    {
      text: 'Latest Added',
      handler: () => setSortOption('latest')
    },
    {
      text: 'Oldest Added',
      handler: () => setSortOption('oldest')
    },
    {
      text: 'Title A-Z',
      handler: () => setSortOption('title-asc')
    },
    {
      text: 'Title Z-A',
      handler: () => setSortOption('title-desc')
    },
    {
      text: 'Artist A-Z',
      handler: () => setSortOption('artist-asc')
    },
    {
      text: 'Album A-Z',
      handler: () => setSortOption('album-asc')
    },
    {
      text: 'Cancel',
      role: 'cancel' as const
    }
  ];

  React.useEffect(() => {
    if (!availableIndexLetters.includes(alphaFilter)) {
      setAlphaFilter('ALL');
    }
  }, [alphaFilter, availableIndexLetters]);

  return (
    <IonPage className="library-page">
      <IonHeader className="library-header" collapse="condense">
        <IonToolbar className="library-toolbar">
          <div className="header-brand">
            <h1 className="brand-title">EMBER</h1>
          </div>
          <div slot="end" className="header-actions">
            <IonButton fill="clear" onClick={() => setShowSearch(!showSearch)}>
              <IonIcon icon={search} />
            </IonButton>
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
          <motion.div className="tab-navigation" variants={contentItem}>
            <button
              className={`tab-btn ${activeTab === 'foryou' ? 'active' : ''}`}
              onClick={() => setActiveTab('foryou')}
            >
              Your Space
            </button>
            <button
              className={`tab-btn ${activeTab === 'songs' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('songs');
                setFavoritesOnly(false);
              }}
            >
              Songs
            </button>
            <button
              className={`tab-btn ${activeTab === 'playlists' ? 'active' : ''}`}
              onClick={() => setActiveTab('playlists')}
            >
              Playlists
            </button>
          </motion.div>

          {activeTab === 'foryou' && (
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
                    onClick={() => setActiveTab('songs')}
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
                    onClick={() => {
                      setActiveTab('songs');
                      setFavoritesOnly(true);
                    }}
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
          )}
        </motion.div>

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
              <>
                <div className="songs-toolbar">
                  {!isSelecting ? (
                    <IonButton
                      fill="clear"
                      onClick={() => {
                        setIsSelecting(true);
                        setSelectedSongIds(new Set());
                      }}
                    >
                      <IonIcon icon={checkmarkCircleOutline} slot="start" />
                      Multi-select
                    </IonButton>
                  ) : (
                    <>
                      <IonLabel style={{ marginRight: 'auto' }}>
                        {selectedCount} selected
                      </IonLabel>
                      <IonButton
                        fill="clear"
                        onClick={() => setSelectedSongIds(new Set(displayedSongs.map((song) => song.id)))}
                      >
                        All
                      </IonButton>
                      <IonButton
                        fill="clear"
                        disabled={selectedCount === 0}
                        onClick={handleAddSelectedToQueue}
                      >
                        Queue
                      </IonButton>
                      <IonButton
                        fill="clear"
                        disabled={selectedCount === 0}
                        onClick={() => {
                          if (playlists.length === 0) {
                            openCreatePlaylistModal(true);
                            return;
                          }
                          setShowPlaylistActionSheet(true);
                        }}
                      >
                        Playlist
                      </IonButton>
                      <IonButton fill="clear" onClick={clearSelection}>
                        <IonIcon icon={close} slot="icon-only" />
                      </IonButton>
                    </>
                  )}

                  <IonButton fill="clear" onClick={() => setShowSortActionSheet(true)}>
                    <IonIcon icon={swapVertical} slot="start" />
                    {sortLabelMap[sortOption]}
                  </IonButton>

                  {favoritesOnly && (
                    <IonButton fill="outline" size="small" onClick={() => setFavoritesOnly(false)}>
                      <IonIcon icon={heart} slot="start" />
                      Liked Songs
                      <IonIcon icon={close} slot="end" />
                    </IonButton>
                  )}
                </div>

                <div className="songs-list-wrapper">
                  <div className="songs-list">
                    {displayedSongs.length === 0 ? (
                      favoritesOnly ? (
                        <EmptyState
                          icon={heart}
                          title="No liked songs yet"
                          message="Tap the heart on a song to add it here"
                          actionLabel="Show All Songs"
                          onAction={() => setFavoritesOnly(false)}
                        />
                      ) : (
                        <EmptyState
                          icon={musicalNote}
                          title={`No songs for "${alphaFilter}"`}
                          message="Pick another letter or switch to All"
                          actionLabel="Show All"
                          onAction={() => setAlphaFilter('ALL')}
                        />
                      )
                    ) : (
                      displayedSongs.map((song, index) => (
                        <SongListItem
                          key={song.id}
                          song={song}
                          index={index}
                          songs={displayedSongs}
                          isActive={playerState.currentSong?.id === song.id}
                          isSelecting={isSelecting}
                          isSelected={selectedSongIds.has(song.id)}
                          onToggleSelect={toggleSongSelection}
                        />
                      ))
                    )}
                  </div>

                  <div className="alpha-rail">
                    {availableIndexLetters.map((letter) => (
                      <button
                        key={letter}
                        className={`alpha-btn ${alphaFilter === letter ? 'active' : ''}`}
                        onClick={() => setAlphaFilter(letter)}
                      >
                        {letter === 'ALL' ? 'All' : letter}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'playlists' && (
          <div className="playlists-section">
            <div className="playlists-toolbar">
              <IonButton
                onClick={() => openCreatePlaylistModal(false)}
                style={{ '--background': accentColor.value } as React.CSSProperties & Record<string, string>}
              >
                <IonIcon icon={add} slot="start" />
                Create Playlist
              </IonButton>
              <IonButton fill="clear" onClick={() => routerHistory.push('/tabs/playlists')}>
                Open Playlists
              </IonButton>
            </div>

            {playlists.length === 0 ? (
              <EmptyState
                icon={heart}
                title="No playlists yet"
                message="Create your first playlist to organize your music"
                actionLabel="Create Playlist"
                onAction={() => openCreatePlaylistModal(false)}
              />
            ) : (
              <IonList className="playlists-list">
                {playlists.map((playlist) => {
                  const coverArt = songs.find(
                    (song) => playlist.songs.includes(song.id) && !!song.coverArt
                  )?.coverArt;

                  return (
                    <IonItem
                      key={playlist.id}
                      className="playlist-item"
                      button
                      routerLink="/tabs/playlists"
                    >
                      <IonThumbnail slot="start" className="playlist-thumbnail">
                        {coverArt ? (
                          <img src={coverArt} alt={playlist.name} />
                        ) : (
                          <div className="playlist-cover" style={{ background: accentColor.gradient }}>
                            <IonIcon icon={musicalNote} />
                          </div>
                        )}
                      </IonThumbnail>
                      <IonLabel>
                        <h3 className="playlist-name">{playlist.name}</h3>
                        <p className="playlist-count">{playlist.songs.length} songs</p>
                      </IonLabel>
                    </IonItem>
                  );
                })}
              </IonList>
            )}
          </div>
        )}

        {/* Spacer for mini player */}
        <div className="bottom-spacer" />
      </IonContent>

      <IonActionSheet
        isOpen={showPlaylistActionSheet}
        onDidDismiss={() => setShowPlaylistActionSheet(false)}
        header={`Add ${selectedCount} song${selectedCount === 1 ? '' : 's'} to playlist`}
        buttons={playlistActionButtons}
      />

      <IonActionSheet
        isOpen={showSortActionSheet}
        onDidDismiss={() => setShowSortActionSheet(false)}
        header="Sort Songs"
        buttons={sortActionButtons}
      />

      <IonModal className="ember-modal" isOpen={showCreatePlaylistModal} onDidDismiss={() => setShowCreatePlaylistModal(false)}>
        <div className="ember-modal-content">
          <h2 className="ember-modal-title">
            {createForSelection ? 'Create Playlist and Add Selection' : 'Create Playlist'}
          </h2>
          <IonInput
            className="ember-modal-input"
            value={newPlaylistName}
            onIonInput={(event) => handlePlaylistNameInput(event.detail.value)}
            placeholder="Playlist name"
            autofocus
            maxlength={50}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && newPlaylistName.trim()) {
                void handleCreatePlaylist();
              }
            }}
          />
          <div className="ember-modal-actions">
            <IonButton fill="clear" onClick={() => setShowCreatePlaylistModal(false)}>
              Cancel
            </IonButton>
            <IonButton
              disabled={!newPlaylistName.trim()}
              onClick={() => {
                void handleCreatePlaylist();
              }}
              style={{ '--background': accentColor.value } as React.CSSProperties & Record<string, string>}
            >
              Create
            </IonButton>
          </div>
        </div>
      </IonModal>

      <IonToast
        isOpen={showToast}
        onDidDismiss={() => setShowToast(false)}
        message={toastMessage}
        duration={2200}
        position="bottom"
        color="dark"
      />
    </IonPage>
  );
};

export default Library;
