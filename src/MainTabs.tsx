import React from 'react';
import { IonTabs, IonRouterOutlet, IonTabBar, IonTabButton, IonIcon } from '@ionic/react';
import { Route, Redirect } from 'react-router-dom';
import { home, albums, musicalNotes, listOutline, personCircleOutline } from 'ionicons/icons';
import { useProfile } from '@/contexts/ProfileContext';
import Library from '@/pages/Library';
import Songs from '@/pages/Songs';
import Playlists from '@/pages/Playlists';
import Queue from '@/pages/Queue';
import Settings from '@/pages/Settings';
import { MiniPlayer } from '@/components';
import './MainTabs.css';

// The four persistent tabs live in their own nested router/tab-bar shell.
// Full-screen flows (Now Playing, Scan, Folders, Onboarding) stay as sibling
// top-level routes in App.tsx so navigating to them hides the tab bar entirely.
// MiniPlayer is mounted once here (not per-page) so it persists and stays
// correctly positioned above the tab bar no matter which tab is active.
//
// Note: `ref` on <IonTabBar> does NOT forward to the underlying DOM element
// like most other Ionic React components — IonTabBar wraps a stateful class
// component for tab-switching logic, and a ref on a plain class component
// resolves to the class instance, not a DOM node. A plain querySelector
// sidesteps that entirely.
const MainTabs: React.FC = () => {
  const { accentColor } = useProfile();

  return (
    <>
      <IonTabs>
        <IonRouterOutlet>
          <Route exact path="/tabs/library" component={Library} />
          <Route exact path="/tabs/playlists" component={Playlists} />
          <Route exact path="/tabs/songs" component={Songs} />
          <Route exact path="/tabs/queue" component={Queue} />
          <Route exact path="/tabs/settings" component={Settings} />
          <Route exact path="/tabs">
            <Redirect to="/tabs/library" />
          </Route>
        </IonRouterOutlet>

        <IonTabBar
          slot="bottom"
          className="ember-tab-bar"
          style={{ '--tab-accent': accentColor.value } as React.CSSProperties & Record<string, string>}
        >
          <IonTabButton tab="library" href="/tabs/library" className="ember-tab-btn">
            <IonIcon icon={home} />
          </IonTabButton>
          <IonTabButton tab="playlists" href="/tabs/playlists" className="ember-tab-btn">
            <IonIcon icon={albums} />
          </IonTabButton>
          <IonTabButton tab="songs" href="/tabs/songs" className="ember-tab-btn">
            <IonIcon icon={musicalNotes} />
          </IonTabButton>
          <IonTabButton tab="queue" href="/tabs/queue" className="ember-tab-btn">
            <IonIcon icon={listOutline} />
          </IonTabButton>
          <IonTabButton tab="settings" href="/tabs/settings" className="ember-tab-btn">
            <IonIcon icon={personCircleOutline} />
          </IonTabButton>
        </IonTabBar>
      </IonTabs>

      <MiniPlayer />
    </>
  );
};

export default MainTabs;
