import React, { useEffect, useState } from 'react';
import { IonTabs, IonRouterOutlet, IonTabBar, IonTabButton, IonIcon } from '@ionic/react';
import { Route, Redirect } from 'react-router-dom';
import { useHistory } from 'react-router';
import { home, albums, add, listOutline, personCircleOutline } from 'ionicons/icons';
import { useProfile } from '@/contexts/ProfileContext';
import Library from '@/pages/Library';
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
// The raised "scan" button is rendered as its own fixed-position element,
// NOT as content inside ion-tab-bar/ion-tab-button: Ionic's tab-bar sets
// `contain: strict` internally, which clips (and otherwise fights) anything
// that's meant to visually pop out above the bar. Being a sibling instead of
// a descendant means it isn't guaranteed to share ion-tab-bar's exact
// containing block for `left: 50%` centering (Ionic's own routing/animation
// wrappers can shift that), so its horizontal center is measured directly
// off the rendered tab bar and applied as an inline `left`, guaranteeing
// pixel-perfect alignment instead of relying on two independent 50%
// calculations quietly resolving against different boxes.
//
// Note: `ref` on <IonTabBar> does NOT forward to the underlying DOM element
// like most other Ionic React components — IonTabBar wraps a stateful class
// component for tab-switching logic, and a ref on a plain class component
// resolves to the class instance, not a DOM node. A plain querySelector
// sidesteps that entirely.
const MainTabs: React.FC = () => {
  const { accentColor } = useProfile();
  const history = useHistory();
  const [fabCenterX, setFabCenterX] = useState<number | null>(null);

  useEffect(() => {
    const syncFabPosition = () => {
      const tabBarEl = document.querySelector('.ember-tab-bar');
      const rect = tabBarEl?.getBoundingClientRect();
      if (rect) {
        setFabCenterX(rect.left + rect.width / 2);
      }
    };

    syncFabPosition();

    const resizeObserver = new ResizeObserver(syncFabPosition);
    const tabBarEl = document.querySelector('.ember-tab-bar');
    if (tabBarEl) {
      resizeObserver.observe(tabBarEl);
    }
    window.addEventListener('resize', syncFabPosition);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', syncFabPosition);
    };
  }, []);

  return (
    <>
      <IonTabs>
        <IonRouterOutlet>
          <Route exact path="/tabs/library" component={Library} />
          <Route exact path="/tabs/playlists" component={Playlists} />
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
          <IonTabButton tab="scan" href="/scan" className="ember-tab-btn ember-tab-spacer" />
          <IonTabButton tab="queue" href="/tabs/queue" className="ember-tab-btn">
            <IonIcon icon={listOutline} />
          </IonTabButton>
          <IonTabButton tab="settings" href="/tabs/settings" className="ember-tab-btn">
            <IonIcon icon={personCircleOutline} />
          </IonTabButton>
        </IonTabBar>
      </IonTabs>

      <button
        type="button"
        className="ember-scan-fab"
        style={{
          '--tab-accent': accentColor.value,
          ...(fabCenterX !== null ? { left: `${fabCenterX}px` } : {})
        } as React.CSSProperties & Record<string, string>}
        onClick={() => history.push('/scan')}
        aria-label="Scan for music"
      >
        <IonIcon icon={add} />
      </button>

      <MiniPlayer />
    </>
  );
};

export default MainTabs;
