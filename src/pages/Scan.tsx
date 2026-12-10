import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  IonPage,
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButton,
  IonIcon,
  IonProgressBar,
  IonText,
  IonSpinner,
  useIonViewWillEnter
} from '@ionic/react';
import { arrowBack, scan, checkmarkCircle } from 'ionicons/icons';
import { useHistory } from 'react-router';
import { Capacitor } from '@capacitor/core';
import { Filesystem } from '@capacitor/filesystem';
import { FilePicker } from '@capawesome/capacitor-file-picker';
import { fileScannerService } from '@/services/fileScanner';
import { storageService } from '@/services/storage';
import { saveWebAudioBlob, getWebAudioDuration } from '@/services/webAudioStore';
import { FolderScanner } from '@/plugins/folderScanner';
import { useLibrary } from '@/contexts/LibraryContext';
import type { ScanProgress, Song } from '@/types';
import './Scan.css';

const SUPPORTED_AUDIO_FORMATS = ['.mp3', '.m4a', '.flac', '.wav', '.ogg', '.aac', '.wma'];

const Scan: React.FC = () => {
  const history = useHistory();
  const { refreshLibrary } = useLibrary();
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [foundSongs, setFoundSongs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [scanComplete, setScanComplete] = useState(false);
  const [selectedDirectory, setSelectedDirectory] = useState<string | null>(null);
  const [webSelectedFiles, setWebSelectedFiles] = useState<File[]>([]);
  const webDirectoryInputRef = useRef<HTMLInputElement>(null);
  const webFilesInputRef = useRef<HTMLInputElement>(null);
  const isWeb = Capacitor.getPlatform() === 'web';
  const selectedDirectoryLabel = useMemo(() => {
    if (!selectedDirectory) {
      return null;
    }
    if (isWeb) {
      return selectedDirectory;
    }
    return fileScannerService.getDirectoryLabel(selectedDirectory);
  }, [isWeb, selectedDirectory]);

  useIonViewWillEnter(() => {
    setScanComplete(false);
    setError(null);
    setProgress(null);
  });

  useEffect(() => {
    if (!isWeb || !webDirectoryInputRef.current) {
      return;
    }
    webDirectoryInputRef.current.setAttribute('webkitdirectory', '');
    webDirectoryInputRef.current.setAttribute('directory', '');
  }, [isWeb]);

  const requestAndroidStoragePermission = useCallback(async (): Promise<void> => {
    if (isWeb) return;

    try {
      const pickerStatus = await FilePicker.checkPermissions();
      if (pickerStatus.readExternalStorage !== 'granted') {
        await FilePicker.requestPermissions();
      }

      const fsStatus = await Filesystem.checkPermissions();
      if (fsStatus.publicStorage !== 'granted') {
        await Filesystem.requestPermissions();
      }
    } catch {
      // Continue with picker/scan flow; some Android versions report storage
      // permissions differently while SAF picker access still works.
    }
  }, [isWeb]);

  const persistPickedDirectoryAccess = useCallback(async (directoryUri: string): Promise<void> => {
    if (isWeb || !directoryUri) {
      return;
    }

    try {
      const result = await FolderScanner.persistDirectoryAccess({ directoryUri });
      if (!result.granted) {
        console.warn('Directory access could not be persisted for:', directoryUri);
      }
    } catch (error) {
      console.warn('Failed to persist directory access:', directoryUri, error);
    }
  }, [isWeb]);

  const handleScan = useCallback(async (directories: string[]) => {
    setIsScanning(true);
    setError(null);
    setFoundSongs(0);
    setScanComplete(false);

    try {
      const songs = await fileScannerService.scanDirectories(
        directories,
        (prog) => {
          setProgress(prog);
          if (prog.status === 'parsing') {
            setFoundSongs(prev => prev + 1);
          }
        }
      );

      const existingSongs = await storageService.getSongs();
      const songMap = new Map(existingSongs.map(s => [s.id, s]));
      
      songs.forEach(song => {
        songMap.set(song.id, song);
      });

      const mergedSongs = Array.from(songMap.values());
      await storageService.setSongs(mergedSongs);
      await refreshLibrary();
      
      setFoundSongs(mergedSongs.length);
      setScanComplete(true);
      
      setTimeout(() => {
        history.push('/tabs/library');
      }, 2000);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setIsScanning(false);
      setProgress(null);
    }
  }, [history, refreshLibrary]);

  const saveSongsAndFinish = useCallback(async (songs: Song[]) => {
    const existingSongs = await storageService.getSongs();
    const songMap = new Map(existingSongs.map(s => [s.id, s]));
    songs.forEach(song => {
      songMap.set(song.id, song);
    });
    const mergedSongs = Array.from(songMap.values());
    await storageService.setSongs(mergedSongs);
    await refreshLibrary();
    setFoundSongs(mergedSongs.length);
    setScanComplete(true);
    setTimeout(() => {
      history.push('/tabs/library');
    }, 2000);
  }, [history, refreshLibrary]);

  const createSongId = (value: string): string => {
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
      hash = ((hash << 5) - hash) + value.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(36);
  };

  const handleWebScan = useCallback(async (files: File[]) => {
    setIsScanning(true);
    setError(null);
    setFoundSongs(0);
    setScanComplete(false);
    setProgress(null);

    try {
      const audioFiles = files.filter(file => {
        const lowerName = file.name.toLowerCase();
        return SUPPORTED_AUDIO_FORMATS.some(ext => lowerName.endsWith(ext));
      });

      if (audioFiles.length === 0) {
        throw new Error('No supported audio files found in selected folder.');
      }

      const songs: Song[] = [];
      for (let i = 0; i < audioFiles.length; i++) {
        const file = audioFiles[i];
        const path = file.webkitRelativePath || file.name;
        setProgress({
          current: i + 1,
          total: audioFiles.length,
          currentFile: path,
          status: 'parsing'
        });

        const title = file.name.replace(/\.[^/.]+$/, '');
        const id = createSongId(`${path}:${file.size}`);
        await saveWebAudioBlob(id, file);
        const duration = await getWebAudioDuration(file);
        songs.push({
          id,
          title,
          artist: 'Unknown Artist',
          album: 'Unknown Album',
          duration,
          path,
          createdAt: Date.now()
        });
      }

      await saveSongsAndFinish(songs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setIsScanning(false);
      setProgress(null);
    }
  }, [saveSongsAndFinish]);

  const handleWebDirectoryChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) {
      return;
    }

    const firstPath = files[0].webkitRelativePath;
    const rootFolderName = firstPath ? firstPath.split('/')[0] : 'Selected folder';
    setSelectedDirectory(rootFolderName);
    setWebSelectedFiles(files);
    setError(null);
    event.target.value = '';
  }, []);

  const handleWebFilesChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) {
      return;
    }

    setSelectedDirectory(`${files.length} audio file${files.length === 1 ? '' : 's'} selected`);
    setWebSelectedFiles(files);
    setError(null);
    event.target.value = '';
  }, []);

  const handlePickDirectory = useCallback(async () => {
    setError(null);

    if (isWeb) {
      webDirectoryInputRef.current?.click();
      return;
    }

    await requestAndroidStoragePermission();

    try {
      const result = await FilePicker.pickDirectory();
      if (!result.path) {
        setError('No folder selected.');
        return;
      }
      await persistPickedDirectoryAccess(result.path);
      setSelectedDirectory(result.path);
      setWebSelectedFiles([]);
    } catch (err) {
      const message = err instanceof Error ? err.message.toLowerCase() : '';
      if (message.includes('cancel')) {
        return;
      }
      setError('Unable to open folder picker. Please try again.');
    }
  }, [isWeb, persistPickedDirectoryAccess, requestAndroidStoragePermission]);

  const handleStartScan = useCallback(() => {
    if (isWeb) {
      if (webSelectedFiles.length === 0) {
        setError('Please choose a folder to scan.');
        return;
      }
      void handleWebScan(webSelectedFiles);
      return;
    }

    void (async () => {
      await requestAndroidStoragePermission();
      if (!selectedDirectory) {
        setError('Please choose a folder to scan.');
        return;
      }
      void handleScan([selectedDirectory]);
    })();
  }, [handleScan, handleWebScan, isWeb, requestAndroidStoragePermission, selectedDirectory, webSelectedFiles]);

  return (
    <IonPage className="scan-page">
      <IonHeader className="scan-header">
        <IonToolbar>
          <IonButton slot="start" fill="clear" onClick={() => history.goBack()}>
            <IonIcon icon={arrowBack} className="back-icon" />
          </IonButton>
          <IonTitle className="scan-title">Scan Library</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="scan-content">
        {isWeb && (
          <>
            <input
              ref={webDirectoryInputRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={handleWebDirectoryChange}
            />
            <input
              ref={webFilesInputRef}
              type="file"
              accept="audio/*,.mp3,.m4a,.flac,.wav,.ogg,.aac,.wma"
              multiple
              style={{ display: 'none' }}
              onChange={handleWebFilesChange}
            />
          </>
        )}
        <div className="scan-container">
          {!isScanning && !scanComplete && (
            <div className="scan-start">
              <div className="scan-illustration">
                <div className="scan-ring ring-1"></div>
                <div className="scan-ring ring-2"></div>
                <div className="scan-ring ring-3"></div>
                <IonIcon icon={scan} className="scan-center-icon" />
              </div>
              
              <div className="scan-text">
                <h2>Scan for Music</h2>
                <p>We&apos;ll search your device for audio files and extract metadata</p>
                <p className="scan-directories">
                  Selected folder: {selectedDirectoryLabel || 'None'}
                </p>
                {error && <p className="scan-inline-error">{error}</p>}
              </div>

              <IonButton
                expand="block"
                onClick={handlePickDirectory}
                className="choose-folder-btn"
              >
                Choose Folder
              </IonButton>

              {isWeb && (
                <IonButton
                  expand="block"
                  fill="outline"
                  onClick={() => webFilesInputRef.current?.click()}
                  className="choose-folder-btn"
                >
                  Choose Audio Files
                </IonButton>
              )}

              <IonButton
                expand="block"
                onClick={handleStartScan}
                disabled={!selectedDirectory}
                className="start-scan-btn"
              >
                Start Scan
              </IonButton>
            </div>
          )}

          {isScanning && (
            <div className="scanning-state">
              <div className="scanner-animation">
                <div className="scanner-line"></div>
                <div className="scanner-grid"></div>
              </div>

              <div className="scan-stats">
                <div className="stat-item">
                  <IonText className="stat-value">{progress?.current || 0}</IonText>
                  <IonText className="stat-label">Files Found</IonText>
                </div>
                <div className="stat-divider"></div>
                <div className="stat-item">
                  <IonText className="stat-value">{foundSongs}</IonText>
                  <IonText className="stat-label">Songs Added</IonText>
                </div>
              </div>

              <div className="current-file">
                <IonText className="file-label">Scanning:</IonText>
                <IonText className="file-name">
                  {progress?.currentFile ? progress.currentFile.split('/').pop() : 'Searching...'}
                </IonText>
              </div>

              <IonProgressBar
                type="indeterminate"
                className="scan-progress"
              />

              <IonButton
                fill="clear"
                onClick={() => fileScannerService.cancelScan()}
                className="cancel-btn"
              >
                Cancel Scan
              </IonButton>
            </div>
          )}

          {scanComplete && (
            <div className="scan-complete">
              <IonIcon icon={checkmarkCircle} className="success-icon" />
              <h2>Scan Complete!</h2>
              <p>Found {foundSongs} songs in your library</p>
              <IonSpinner name="dots" className="redirect-spinner" />
              <IonText className="redirect-text">Redirecting...</IonText>
            </div>
          )}

          {error && !isScanning && !scanComplete && (
            <IonButton
              expand="block"
              onClick={() => {
                setError(null);
                void handlePickDirectory();
              }}
              className="retry-btn"
            >
              Try Again
            </IonButton>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Scan;
