import { useEffect } from 'react';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Route, Redirect } from 'react-router-dom';
import { ProfileProvider, useProfile } from '@/contexts/ProfileContext';
import { LibraryProvider } from '@/contexts/LibraryContext';
import { PlayerProvider } from '@/contexts/PlayerContext';
import { ErrorBoundary, Loading } from '@/components';
import Onboarding from '@/pages/Onboarding';
import Library from '@/pages/Library';
import Playlists from '@/pages/Playlists';
import NowPlaying from '@/pages/NowPlaying';
import Scan from '@/pages/Scan';
import Queue from '@/pages/Queue';
import FolderView from '@/pages/FolderView';
import Settings from '@/pages/Settings';
import { initializeApp } from '@/utils/capacitor';
import { fastNavAnimation } from '@/styles/navAnimation';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/display.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';

setupIonicReact({
  mode: 'ios',
  animated: true,
  navAnimation: fastNavAnimation
});

const AppContent = () => {
  const { hasProfile, isLoading } = useProfile();

  if (isLoading) {
    return <Loading message="Initializing Aura..." />;
  }

  return (
    <IonReactRouter>
      <IonRouterOutlet>
        <Route exact path="/onboarding" component={Onboarding} />
        <Route exact path="/library" component={Library} />
        <Route exact path="/playlists" component={Playlists} />
        <Route exact path="/now-playing" component={NowPlaying} />
        <Route exact path="/scan" component={Scan} />
        <Route exact path="/queue" component={Queue} />
        <Route exact path="/folders" component={FolderView} />
        <Route exact path="/settings" component={Settings} />
        <Route exact path="/">
          <Redirect to={hasProfile ? "/library" : "/onboarding"} />
        </Route>
      </IonRouterOutlet>
    </IonReactRouter>
  );
};

const App = () => {
  useEffect(() => {
    initializeApp();
  }, []);

  return (
    <ErrorBoundary>
      <IonApp>
        <ProfileProvider>
          <LibraryProvider>
            <PlayerProvider>
              <AppContent />
            </PlayerProvider>
          </LibraryProvider>
        </ProfileProvider>
      </IonApp>
    </ErrorBoundary>
  );
};

export default App;
