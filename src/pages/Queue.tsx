import React, { useState } from 'react';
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
  IonAlert,
  IonToast,
  IonReorderGroup,
  IonReorder
} from '@ionic/react';
import type { ItemReorderEventDetail } from '@ionic/core';
import { 
  arrowBack, 
  list, 
  trash, 
  reorderThree,
  play,
  closeCircle,
  time,
  musicalNote
} from 'ionicons/icons';
import { useHistory } from 'react-router';
import { usePlayer } from '@/contexts/PlayerContext';
import { useProfile } from '@/contexts/ProfileContext';
import { EmptyState } from '@/components';
import { contentStagger, contentItem } from '@/utils/motionVariants';
import './Queue.css';

const Queue: React.FC = () => {
  const routerHistory = useHistory();
  const {
    state,
    playQueue,
    removeFromQueue,
    clearQueue,
    reorderQueue,
    getHistory,
    playFromHistory
  } = usePlayer();
  const { accentColor } = useProfile();
  
  const [showClearAlert, setShowClearAlert] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [activeTab, setActiveTab] = useState<'queue' | 'history'>('queue');

  const playHistory = getHistory();

  const handleRemove = (index: number) => {
    removeFromQueue(index);
    setToastMessage('Song removed from queue');
    setShowToast(true);
  };

  const handleClearQueue = () => {
    clearQueue();
    setShowClearAlert(false);
    setToastMessage('Queue cleared');
    setShowToast(true);
  };

  const handlePlayFromIndex = (index: number) => {
    playQueue(state.queue, index);
  };

  const handleReorder = (event: CustomEvent<ItemReorderEventDetail>) => {
    const fromIndex = state.queueIndex + 1 + event.detail.from;
    const toIndex = state.queueIndex + 1 + event.detail.to;
    reorderQueue(fromIndex, toIndex);
    event.detail.complete();
  };

  const upcomingSongs = state.queue.slice(state.queueIndex + 1);
  const currentSong = state.currentSong;

  return (
    <IonPage className="queue-page">
      <IonHeader className="queue-header">
        <IonToolbar>
          <IonButton slot="start" fill="clear" onClick={() => routerHistory.goBack()}>
            <IonIcon icon={arrowBack} className="back-icon" />
          </IonButton>
          <IonTitle className="header-title">
            {activeTab === 'queue' ? 'Playback Queue' : 'History'}
          </IonTitle>
          {activeTab === 'queue' && upcomingSongs.length > 0 && (
            <IonButton 
              slot="end" 
              fill="clear" 
              onClick={() => setShowClearAlert(true)}
              className="clear-btn"
            >
              <IonIcon icon={trash} />
            </IonButton>
          )}
        </IonToolbar>
      </IonHeader>

      <IonContent className="queue-content">
        <motion.div initial="hidden" animate="visible" variants={contentStagger}>
          {/* Tab Switcher */}
          <motion.div className="tab-switcher" variants={contentItem}>
            <button
              className={`tab-btn ${activeTab === 'queue' ? 'active' : ''}`}
              onClick={() => setActiveTab('queue')}
            >
              <IonIcon icon={list} />
              <span>Queue ({upcomingSongs.length})</span>
            </button>
            <button
              className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              <IonIcon icon={time} />
              <span>History</span>
            </button>
          </motion.div>

          {activeTab === 'queue' && (
          <>
            {/* Now Playing Section */}
            {currentSong && (
              <motion.div className="now-playing-section" variants={contentItem}>
                <h3 className="section-title">Now Playing</h3>
                <div className="current-song-card">
                  <IonThumbnail className="song-thumbnail">
                    {currentSong.coverArt ? (
                      <img src={currentSong.coverArt} alt={currentSong.title} />
                    ) : (
                      <div
                        className="default-cover"
                        style={{ background: accentColor.gradient }}
                      >
                        <IonIcon icon={musicalNote} />
                      </div>
                    )}
                  </IonThumbnail>
                  <div className="song-info">
                    <h4 className="song-title">{currentSong.title}</h4>
                    <p className="song-artist">{currentSong.artist}</p>
                  </div>
                  <div className="playing-indicator">
                    <div className="bar"></div>
                    <div className="bar"></div>
                    <div className="bar"></div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Up Next Section */}
            <motion.div className="up-next-section" variants={contentItem}>
              <h3 className="section-title">Up Next</h3>

              {upcomingSongs.length === 0 ? (
                <EmptyState
                  icon={list}
                  title="Queue is Empty"
                  message="Add songs to your queue to see them here"
                />
              ) : (
                <IonList className="queue-list">
                  <IonReorderGroup disabled={false} onIonItemReorder={handleReorder}>
                  {upcomingSongs.map((song, index) => {
                    const actualIndex = state.queueIndex + 1 + index;
                    return (
                      <IonItem
                        key={`${song.id}-${actualIndex}`}
                        className="queue-item"
                      >
                        <IonReorder slot="start">
                          <div className="drag-handle">
                            <IonIcon icon={reorderThree} />
                          </div>
                        </IonReorder>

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

                        <IonLabel className="song-details">
                          <h4 className="song-title">{song.title}</h4>
                          <p className="song-artist">{song.artist}</p>
                        </IonLabel>

                        <div className="song-actions" slot="end">
                          <IonButton
                            fill="clear"
                            size="small"
                            onClick={() => handlePlayFromIndex(actualIndex)}
                          >
                            <IonIcon icon={play} />
                          </IonButton>
                          <IonButton
                            fill="clear"
                            size="small"
                            color="danger"
                            onClick={() => handleRemove(actualIndex)}
                          >
                            <IonIcon icon={closeCircle} />
                          </IonButton>
                        </div>
                      </IonItem>
                    );
                  })}
                  </IonReorderGroup>
                </IonList>
              )}
            </motion.div>
          </>
        )}

        {activeTab === 'history' && (
          <motion.div className="history-section" variants={contentItem}>
            {playHistory.length === 0 ? (
              <EmptyState
                icon={time}
                title="No History"
                message="Songs you play will appear here"
              />
            ) : (
              <IonList className="history-list">
                {playHistory.map((song, index) => (
                  <IonItem
                    key={`${song.id}-history-${index}`}
                    className="history-item"
                    button
                    onClick={() => playFromHistory(index)}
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

                    <IonLabel className="song-details">
                      <h4 className="song-title">{song.title}</h4>
                      <p className="song-artist">{song.artist}</p>
                    </IonLabel>

                    <IonIcon
                      icon={play}
                      slot="end"
                      style={{ color: accentColor.value }}
                    />
                  </IonItem>
                ))}
              </IonList>
            )}
          </motion.div>
        )}
        </motion.div>

        {/* Clear Queue Alert */}
        <IonAlert
          isOpen={showClearAlert}
          onDidDismiss={() => setShowClearAlert(false)}
          header="Clear Queue"
          message="Are you sure you want to clear the queue? This will remove all upcoming songs."
          buttons={[
            {
              text: 'Cancel',
              role: 'cancel'
            },
            {
              text: 'Clear',
              role: 'destructive',
              handler: handleClearQueue
            }
          ]}
        />

        {/* Toast Notification */}
        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={toastMessage}
          duration={2000}
          position="bottom"
          color="dark"
        />
      </IonContent>
    </IonPage>
  );
};

export default Queue;
