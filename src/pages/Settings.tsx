import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  IonPage,
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButton,
  IonIcon,
  IonItem,
  IonLabel,
  IonToggle,
  IonAlert,
  IonToast,
  IonRange
} from '@ionic/react';
import {
  arrowBack,
  colorPalette,
  notificationsOutline,
  moon,
  trash,
  informationCircle,
  pulseOutline,
  refreshOutline,
  colorWandOutline,
  volumeMediumOutline,
  downloadOutline,
  cloudUploadOutline
} from 'ionicons/icons';
import { useHistory } from 'react-router';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { FilePicker } from '@capawesome/capacitor-file-picker';
import { useProfile } from '@/contexts/ProfileContext';
import { useLibrary } from '@/contexts/LibraryContext';
import { storageService } from '@/services/storage';
import { equalizerService, BAND_FREQUENCIES, EQUALIZER_PRESETS } from '@/services/equalizerService';
import { buildLibraryBackup, isValidLibraryBackup, applyLibraryBackup, type LibraryBackup, type ImportMode } from '@/services/libraryBackupService';
import { decodeBase64ToUtf8 } from '@/utils/encoding';
import { contentStagger, contentItem } from '@/utils/motionVariants';
import { ACCENT_COLORS } from '@/types';
import type { EqualizerSettings } from '@/types';
import './Settings.css';

const formatBandFrequency = (hz: number): string => (hz >= 1000 ? `${hz / 1000}kHz` : `${hz}Hz`);

const Settings: React.FC = () => {
  const history = useHistory();
  const { profile, updateProfile, accentColor } = useProfile();
  const { refreshLibrary } = useLibrary();
  const [showResetAlert, setShowResetAlert] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [equalizer, setEqualizer] = useState<EqualizerSettings>(equalizerService.getSettings());
  const [normalizationEnabled, setNormalizationEnabled] = useState(equalizerService.isNormalizationEnabled());
  const [dataMessage, setDataMessage] = useState<string | null>(null);
  const [pendingImportBackup, setPendingImportBackup] = useState<LibraryBackup | null>(null);

  useEffect(() => {
    const unsubscribe = equalizerService.subscribe(setEqualizer);
    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = equalizerService.subscribeNormalization(setNormalizationEnabled);
    return unsubscribe;
  }, []);

  const dynamicThemeEnabled = profile?.dynamicTheme !== false;

  const handleColorChange = (colorValue: string) => {
    updateProfile({ accentColor: colorValue });
  };

  const handleDynamicThemeChange = (enabled: boolean) => {
    updateProfile({ dynamicTheme: enabled });
  };

  const handleReset = async () => {
    await storageService.clearAll();
    localStorage.clear();
    window.location.href = '/';
  };

  const handleExportLibrary = async () => {
    setDataMessage(null);
    try {
      const backup = await buildLibraryBackup();
      const content = JSON.stringify(backup, null, 2);
      const dateStamp = new Date(backup.exportedAt).toISOString().slice(0, 10);
      const fileName = `ember-library-backup-${dateStamp}.json`;

      if (Capacitor.isNativePlatform()) {
        await Filesystem.writeFile({
          path: fileName,
          data: content,
          directory: Directory.Cache,
          encoding: Encoding.UTF8
        });
        const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
        await Share.share({ title: 'Ember Library Backup', url: uri });
      } else {
        const blob = new Blob([content], { type: 'application/json' });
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
      console.error('Error exporting library:', error);
      setDataMessage('Unable to export library. Please try again.');
    }
  };

  const handleImportLibrary = async () => {
    setDataMessage(null);
    try {
      const result = await FilePicker.pickFiles({ limit: 1, readData: true });
      const file = result.files[0];
      if (!file) return;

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
        setDataMessage('Unable to read the selected file.');
        return;
      }

      const parsed: unknown = JSON.parse(content);
      if (!isValidLibraryBackup(parsed)) {
        setDataMessage('That file doesn\'t look like a valid Ember library backup.');
        return;
      }

      setPendingImportBackup(parsed);
    } catch (error) {
      console.error('Error importing library:', error);
      setDataMessage('Unable to import that file. Please try again.');
    }
  };

  const handleConfirmImport = (mode: ImportMode) => {
    const backup = pendingImportBackup;
    if (!backup) return;
    setPendingImportBackup(null);

    void (async () => {
      const { songCount, playlistCount } = await applyLibraryBackup(backup, mode);
      await refreshLibrary();
      setDataMessage(`Imported ${songCount} song(s) and ${playlistCount} playlist(s).`);
    })();
  };

  return (
    <IonPage className="settings-page">
      <IonHeader className="settings-header">
        <IonToolbar>
          <IonButton slot="start" fill="clear" onClick={() => history.goBack()}>
            <IonIcon icon={arrowBack} className="back-icon" />
          </IonButton>
          <IonTitle className="header-title">Settings</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="settings-content">
        <motion.div initial="hidden" animate="visible" variants={contentStagger}>
        {/* Profile Section */}
        <motion.div className="settings-section" variants={contentItem}>
          <h3 className="section-label">Profile</h3>
          <div className="profile-card">
            <div
              className="profile-avatar-large"
              style={{ background: accentColor.gradient }}
            >
              {profile?.name?.charAt(0) || 'A'}
            </div>
            <div className="profile-info">
              <h2 className="profile-name">{profile?.name || 'Guest'}</h2>
              <p className="profile-subtitle">Music Enthusiast</p>
            </div>
          </div>
        </motion.div>

        {/* Appearance Section */}
        <motion.div className="settings-section" variants={contentItem}>
          <h3 className="section-label">Appearance</h3>

          {/* Accent Color */}
          <div className="color-picker-card">
            <div className="setting-header">
              <IonIcon icon={colorPalette} className="setting-icon" />
              <span className="setting-title">Accent Color</span>
            </div>
            <div className="color-grid">
              {ACCENT_COLORS.map((color) => (
                <button
                  key={color.value}
                  className={`color-option ${accentColor.value === color.value ? 'active' : ''}`}
                  onClick={() => handleColorChange(color.value)}
                  style={{ background: color.gradient }}
                  title={color.name}
                >
                  {accentColor.value === color.value && (
                    <div className="color-check">✓</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Dark Mode Toggle */}
          <IonItem className="settings-item">
            <IonIcon icon={moon} slot="start" className="item-icon" />
            <IonLabel>
              <h3>Dark Mode</h3>
              <p>Use dark theme throughout the app</p>
            </IonLabel>
            <IonToggle
              checked={darkMode}
              onIonChange={e => setDarkMode(e.detail.checked)}
              slot="end"
            />
          </IonItem>

          {/* Dynamic Theme Toggle */}
          <IonItem className="settings-item">
            <IonIcon icon={colorWandOutline} slot="start" className="item-icon" />
            <IonLabel>
              <h3>Dynamic Theme</h3>
              <p>Tint Now Playing with colors from album art</p>
            </IonLabel>
            <IonToggle
              checked={dynamicThemeEnabled}
              onIonChange={e => handleDynamicThemeChange(e.detail.checked)}
              slot="end"
            />
          </IonItem>
        </motion.div>

        {/* Sound Section */}
        <motion.div className="settings-section" variants={contentItem}>
          <h3 className="section-label">Sound</h3>

          <div className="color-picker-card">
            <div className="setting-header">
              <IonIcon icon={pulseOutline} className="setting-icon" />
              <span className="setting-title">Equalizer</span>
              <IonToggle
                checked={equalizer.enabled}
                onIonChange={(e) => void equalizerService.setEnabled(e.detail.checked)}
                style={{ marginLeft: 'auto' }}
              />
            </div>

            {equalizer.enabled && (
              <>
                <div className="eq-preset-row">
                  {Object.keys(EQUALIZER_PRESETS).map((presetName) => (
                    <button
                      key={presetName}
                      className={`eq-preset-chip ${equalizer.preset === presetName ? 'active' : ''}`}
                      style={equalizer.preset === presetName ? { background: accentColor.gradient } : undefined}
                      onClick={() => void equalizerService.setPreset(presetName)}
                    >
                      {presetName}
                    </button>
                  ))}
                </div>

                <div className="eq-bands">
                  {BAND_FREQUENCIES.map((frequency, index) => (
                    <div className="eq-band-row" key={frequency}>
                      <span className="eq-band-label">{formatBandFrequency(frequency)}</span>
                      <IonRange
                        min={-12}
                        max={12}
                        step={1}
                        value={equalizer.bands[index] ?? 0}
                        onIonChange={(e) => void equalizerService.setBandGain(index, e.detail.value as number)}
                        style={{ '--bar-background-active': accentColor.value } as React.CSSProperties & Record<string, string>}
                        className="eq-band-range"
                      />
                      <span className="eq-band-value">{(equalizer.bands[index] ?? 0) > 0 ? '+' : ''}{equalizer.bands[index] ?? 0}</span>
                    </div>
                  ))}
                </div>

                <button
                  className="eq-reset-btn"
                  onClick={() => void equalizerService.setPreset('Flat')}
                >
                  <IonIcon icon={refreshOutline} />
                  Reset to Flat
                </button>
              </>
            )}
          </div>

          <IonItem className="settings-item">
            <IonIcon icon={volumeMediumOutline} slot="start" className="item-icon" />
            <IonLabel>
              <h3>Volume Normalization</h3>
              <p>Even out loudness differences between songs</p>
            </IonLabel>
            <IonToggle
              checked={normalizationEnabled}
              onIonChange={(e) => void equalizerService.setNormalizationEnabled(e.detail.checked)}
              slot="end"
            />
          </IonItem>
        </motion.div>

        {/* Preferences Section */}
        <motion.div className="settings-section" variants={contentItem}>
          <h3 className="section-label">Preferences</h3>

          <IonItem className="settings-item">
            <IonIcon icon={notificationsOutline} slot="start" className="item-icon" />
            <IonLabel>
              <h3>Notifications</h3>
              <p>Show playback notifications</p>
            </IonLabel>
            <IonToggle
              checked={notifications}
              onIonChange={e => setNotifications(e.detail.checked)}
              slot="end"
            />
          </IonItem>
        </motion.div>

        {/* Data Section */}
        <motion.div className="settings-section" variants={contentItem}>
          <h3 className="section-label">Data</h3>

          <IonItem
            className="settings-item"
            button
            onClick={() => void handleExportLibrary()}
          >
            <IonIcon icon={downloadOutline} slot="start" className="item-icon" />
            <IonLabel>
              <h3>Export Library</h3>
              <p>Back up songs, playlists, and favorites as a JSON file</p>
            </IonLabel>
          </IonItem>

          <IonItem
            className="settings-item"
            button
            onClick={() => void handleImportLibrary()}
          >
            <IonIcon icon={cloudUploadOutline} slot="start" className="item-icon" />
            <IonLabel>
              <h3>Import Library</h3>
              <p>Restore from a previously exported backup</p>
            </IonLabel>
          </IonItem>

          <IonItem
            className="settings-item danger"
            button
            onClick={() => setShowResetAlert(true)}
          >
            <IonIcon icon={trash} slot="start" className="item-icon danger" />
            <IonLabel>
              <h3 className="danger-text">Reset App</h3>
              <p>Clear all data and start fresh</p>
            </IonLabel>
          </IonItem>
        </motion.div>

        {/* About Section */}
        <motion.div className="settings-section" variants={contentItem}>
          <h3 className="section-label">About</h3>

          <IonItem className="settings-item">
            <IonIcon icon={informationCircle} slot="start" className="item-icon" />
            <IonLabel>
              <h3>Version</h3>
              <p>1.0.0</p>
            </IonLabel>
          </IonItem>

          <div className="about-footer">
            <p className="app-tagline">Ember Music</p>
            <p className="app-copyright">Your personal music sanctuary</p>
            <p className="app-developer-credit">Developed by Ayush Nawghane (Kraken)</p>
          </div>
        </motion.div>
        </motion.div>

        {/* Reset Alert */}
        <IonAlert
          isOpen={showResetAlert}
          onDidDismiss={() => setShowResetAlert(false)}
          header="Reset App"
          message="Are you sure you want to reset? This will delete all your data including songs, playlists, and preferences."
          buttons={[
            {
              text: 'Cancel',
              role: 'cancel'
            },
            {
              text: 'Reset',
              role: 'destructive',
              handler: handleReset
            }
          ]}
        />

        {/* Import Mode Alert */}
        <IonAlert
          isOpen={!!pendingImportBackup}
          onDidDismiss={() => setPendingImportBackup(null)}
          header="Import Library"
          message={
            pendingImportBackup
              ? `This backup has ${pendingImportBackup.songs.length} song(s) and ${pendingImportBackup.playlists.length} playlist(s). Merge with your current library, or replace it entirely?`
              : ''
          }
          buttons={[
            { text: 'Cancel', role: 'cancel' },
            { text: 'Merge', handler: () => handleConfirmImport('merge') },
            { text: 'Replace', role: 'destructive', handler: () => handleConfirmImport('replace') }
          ]}
        />

        <IonToast
          isOpen={!!dataMessage}
          onDidDismiss={() => setDataMessage(null)}
          message={dataMessage || ''}
          duration={2800}
          position="bottom"
          color="dark"
        />
      </IonContent>
    </IonPage>
  );
};

export default Settings;
