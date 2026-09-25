import React from 'react';
import ReactDOM from 'react-dom/client';
import { defineCustomElements } from '@ionic/pwa-elements/loader';
import App from './App';
import './styles/globals.css';

defineCustomElements(window);

// Dev-only: lets you preview the app with a real playable song from the
// browser console (`emberDebug.seedDemoSong()`) without needing actual audio
// files on the dev machine. Stripped entirely from production/native builds.
if (import.meta.env.DEV) {
  void import('./utils/devSeed').then(({ seedDemoSong }) => {
    (window as unknown as { emberDebug: { seedDemoSong: typeof seedDemoSong } }).emberDebug = { seedDemoSong };
    console.info('[Ember dev] Run emberDebug.seedDemoSong() in this console to add a playable demo song.');
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
