import React from 'react';
import { IonSpinner, IonText } from '@ionic/react';

interface LoadingProps {
  message?: string;
  fullScreen?: boolean;
}

export const Loading: React.FC<LoadingProps> = ({ message = 'Loading...', fullScreen = true }) => {
  const containerStyle: React.CSSProperties = fullScreen ? {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'radial-gradient(ellipse 120% 60% at 50% -10%, #2a1414 0%, transparent 55%), #0a0606'
  } : {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px'
  };

  return (
    <div style={containerStyle}>
      <IonSpinner
        name="crescent"
        style={{
          color: '#FF3B5C',
          width: '48px',
          height: '48px',
          marginBottom: '16px'
        }}
      />
      <IonText style={{ color: 'rgba(255, 245, 245, 0.64)', fontSize: '0.95rem' }}>
        {message}
      </IonText>
    </div>
  );
};
