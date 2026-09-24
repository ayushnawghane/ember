import React from 'react';
import ReactDOM from 'react-dom/client';
import { defineCustomElements } from '@ionic/pwa-elements/loader';
import App from './App';
import './styles/globals.css';

defineCustomElements(window);

// Dev-only: lets you preview the app with a real playable song from the
// browser console (`auraDebug.seedDemoSong()`) without needing actual audio
// files on the dev machine. Stripped entirely from production/native builds.
if (import.meta.env.DEV) {
  void import('./utils/devSeed').then(({ seedDemoSong }) => {
    (window as unknown as { auraDebug: { seedDemoSong: typeof seedDemoSong } }).auraDebug = { seedDemoSong };
    console.info('[Aura dev] Run auraDebug.seedDemoSong() in this console to add a playable demo song.');
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
