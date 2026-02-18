import React, { useState, useCallback } from 'react';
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
  IonSpinner
} from '@ionic/react';
import { arrowBack, scan, checkmarkCircle, warning } from 'ionicons/icons';
import { useHistory } from 'react-router';
import { fileScannerService } from '@/services/fileScanner';
import { storageService } from '@/services/storage';
import type { Song, ScanProgress } from '@/types';
import './Scan.css';

const Scan: React.FC = () => {
  const history = useHistory();
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [foundSongs, setFoundSongs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [scanComplete, setScanComplete] = useState(false);

  const handleScan = useCallback(async () => {
    setIsScanning(true);
    setError(null);
    setFoundSongs(0);
    setScanComplete(false);

    try {
      const directories = ['Music', 'Documents', 'Download', 'DCIM', 'Audio', 'Sounds'];
      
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
      
      setFoundSongs(mergedSongs.length);
      setScanComplete(true);
      
      setTimeout(() => {
        history.push('/library');
      }, 2000);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setIsScanning(false);
      setProgress(null);
    }
  }, [history]);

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
        <div className="scan-container">
          {!isScanning && !scanComplete && !error && (
            <div className="scan-start">
              <div className="scan-illustration">
                <div className="scan-ring ring-1"></div>
                <div className="scan-ring ring-2"></div>
                <div className="scan-ring ring-3"></div>
                <IonIcon icon={scan} className="scan-center-icon" />
              </div>
              
              <div className="scan-text">
                <h2>Scan for Music</h2>
                <p>We'll search your device for audio files and extract metadata</p>
              </div>

              <IonButton
                expand="block"
                onClick={handleScan}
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

          {error && (
            <div className="scan-error">
              <IonIcon icon={warning} className="error-icon" />
              <h2>Scan Failed</h2>
              <p>{error}</p>
              <IonButton
                expand="block"
                onClick={handleScan}
                className="retry-btn"
              >
                Try Again
              </IonButton>
            </div>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Scan;
