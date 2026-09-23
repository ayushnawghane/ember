import React, { useEffect, useState } from 'react';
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
  colorWandOutline
} from 'ionicons/icons';
import { useHistory } from 'react-router';
import { useProfile } from '@/contexts/ProfileContext';
import { storageService } from '@/services/storage';
import { equalizerService, BAND_FREQUENCIES, EQUALIZER_PRESETS } from '@/services/equalizerService';
import { ACCENT_COLORS } from '@/types';
import type { EqualizerSettings } from '@/types';
import './Settings.css';

const formatBandFrequency = (hz: number): string => (hz >= 1000 ? `${hz / 1000}kHz` : `${hz}Hz`);

const Settings: React.FC = () => {
  const history = useHistory();
  const { profile, updateProfile, accentColor } = useProfile();
  const [showResetAlert, setShowResetAlert] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [equalizer, setEqualizer] = useState<EqualizerSettings>(equalizerService.getSettings());

  useEffect(() => {
    const unsubscribe = equalizerService.subscribe(setEqualizer);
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
        {/* Profile Section */}
        <div className="settings-section">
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
        </div>

        {/* Appearance Section */}
        <div className="settings-section">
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
        </div>

        {/* Sound Section */}
        <div className="settings-section">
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
                        style={{ '--bar-background-active': accentColor.value } as any}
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
        </div>

        {/* Preferences Section */}
        <div className="settings-section">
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
        </div>

        {/* Data Section */}
        <div className="settings-section">
          <h3 className="section-label">Data</h3>
          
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
        </div>

        {/* About Section */}
        <div className="settings-section">
          <h3 className="section-label">About</h3>
          
          <IonItem className="settings-item">
            <IonIcon icon={informationCircle} slot="start" className="item-icon" />
            <IonLabel>
              <h3>Version</h3>
              <p>1.0.0</p>
            </IonLabel>
          </IonItem>

          <div className="about-footer">
            <p className="app-tagline">Aura Music</p>
            <p className="app-copyright">Your personal music sanctuary</p>
            <p className="app-developer-credit">Developed by Ayush Nawghane (Kraken)</p>
          </div>
        </div>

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
      </IonContent>
    </IonPage>
  );
};

export default Settings;
