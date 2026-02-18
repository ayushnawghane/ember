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
    background: 'linear-gradient(135deg, #0a0a0f 0%, #12121a 100%)'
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
          color: '#8B5CF6',
          width: '48px',
          height: '48px',
          marginBottom: '16px'
        }}
      />
      <IonText style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.95rem' }}>
        {message}
      </IonText>
    </div>
  );
};
