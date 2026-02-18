import React, { useState, useCallback } from 'react';
import { IonButton, IonIcon, IonActionSheet, IonToast } from '@ionic/react';
import { 
  checkmarkCircleOutline,
  list,
  add,
  trash,
  close,
  playSkipForward
} from 'ionicons/icons';
import type { Song } from '@/types';

interface BatchOperationsProps {
  songs: Song[];
  onPlayNext: (songs: Song[]) => void;
  onAddToQueue: (songs: Song[]) => void;
  onAddToPlaylist: (songs: Song[]) => void;
  onDelete?: (songs: Song[]) => void;
}

export const BatchOperations: React.FC<BatchOperationsProps & { children: React.ReactNode }> = ({
  songs,
  onPlayNext,
  onAddToQueue,
  onAddToPlaylist,
  onDelete,
  children
}) => {
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedSongs, setSelectedSongs] = useState<Set<string>>(new Set());
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const toggleSelection = useCallback((songId: string) => {
    setSelectedSongs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(songId)) {
        newSet.delete(songId);
      } else {
        newSet.add(songId);
      }
      return newSet;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelectedSongs(new Set(songs.map(s => s.id)));
  }, [songs]);

  const clearSelection = useCallback(() => {
    setSelectedSongs(new Set());
    setIsSelecting(false);
  }, []);

  const handleBatchAction = (action: 'playNext' | 'addToQueue' | 'addToPlaylist' | 'delete') => {
    const selected = songs.filter(s => selectedSongs.has(s.id));
    
    switch (action) {
      case 'playNext':
        onPlayNext(selected);
        setToastMessage(`${selected.length} song(s) will play next`);
        break;
      case 'addToQueue':
        onAddToQueue(selected);
        setToastMessage(`${selected.length} song(s) added to queue`);
        break;
      case 'addToPlaylist':
        onAddToPlaylist(selected);
        break;
      case 'delete':
        onDelete?.(selected);
        setToastMessage(`${selected.length} song(s) deleted`);
        break;
    }

    setShowToast(true);
    clearSelection();
    setShowActionSheet(false);
  };

  const actionSheetButtons = [
    {
      text: 'Play Next',
      icon: playSkipForward,
      handler: () => handleBatchAction('playNext')
    },
    {
      text: 'Add to Queue',
      icon: list,
      handler: () => handleBatchAction('addToQueue')
    },
    {
      text: 'Add to Playlist',
      icon: add,
      handler: () => handleBatchAction('addToPlaylist')
    },
    ...(onDelete ? [{
      text: 'Delete',
      icon: trash,
      role: 'destructive' as const,
      handler: () => handleBatchAction('delete')
    }] : []),
    {
      text: 'Cancel',
      role: 'cancel'
    }
  ];

  const selectedCount = selectedSongs.size;

  return (
    <>
      {/* Selection Mode Toggle */}
      <div className="batch-operations-bar">
        {!isSelecting ? (
          <IonButton
            fill="clear"
            size="small"
            onClick={() => setIsSelecting(true)}
          >
            <IonIcon icon={checkmarkCircleOutline} />
            <span>Select</span>
          </IonButton>
        ) : (
          <>
            <div className="selection-info">
              <span className="selection-count">{selectedCount} selected</span>
            </div>
            <div className="selection-actions">
              <IonButton
                fill="clear"
                size="small"
                onClick={selectAll}
              >
                <span>All</span>
              </IonButton>
              <IonButton
                fill="clear"
                size="small"
                disabled={selectedCount === 0}
                onClick={() => setShowActionSheet(true)}
              >
                <IonIcon icon={list} />
                <span>Actions</span>
              </IonButton>
              <IonButton
                fill="clear"
                size="small"
                onClick={clearSelection}
              >
                <IonIcon icon={close} />
                <span>Cancel</span>
              </IonButton>
            </div>
          </>
        )}
      </div>

      {/* Context for child components */}
      <BatchSelectionContext.Provider value={{
        isSelecting,
        selectedSongs,
        toggleSelection
      }}>
        {children}
      </BatchSelectionContext.Provider>

      {/* Action Sheet */}
      <IonActionSheet
        isOpen={showActionSheet}
        onDidDismiss={() => setShowActionSheet(false)}
        header={`${selectedCount} song${selectedCount !== 1 ? 's' : ''} selected`}
        buttons={actionSheetButtons}
      />

      {/* Toast */}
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

// Context for batch selection
interface BatchSelectionContextType {
  isSelecting: boolean;
  selectedSongs: Set<string>;
  toggleSelection: (songId: string) => void;
}

const BatchSelectionContext = React.createContext<BatchSelectionContextType | null>(null);

export const useBatchSelection = () => {
  const context = React.useContext(BatchSelectionContext);
  if (!context) {
    throw new Error('useBatchSelection must be used within BatchOperations');
  }
  return context;
};

// Children prop for BatchOperations
interface BatchOperationsComponentProps extends BatchOperationsProps {
  children: React.ReactNode;
}

export const BatchOperationsComponent: React.FC<BatchOperationsComponentProps> = (props) => {
  return <BatchOperations {...props} />;
};
