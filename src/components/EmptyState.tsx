import React from 'react';
import { IonIcon } from '@ionic/react';
import { musicalNote, add } from 'ionicons/icons';

interface EmptyStateProps {
  icon?: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = musicalNote,
  title,
  message,
  actionLabel,
  onAction
}) => {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '60px 24px',
      textAlign: 'center'
    }}>
      <IonIcon
        icon={icon}
        style={{
          fontSize: '4rem',
          color: 'rgba(255, 255, 255, 0.2)',
          marginBottom: '20px'
        }}
      />
      <h3 style={{
        color: 'white',
        fontSize: '1.3rem',
        margin: '0 0 8px 0',
        fontWeight: 600
      }}>
        {title}
      </h3>
      <p style={{
        color: 'rgba(255, 255, 255, 0.5)',
        fontSize: '0.95rem',
        margin: '0 0 24px 0'
      }}>
        {message}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 24px',
            borderRadius: '12px',
            border: 'none',
            background: 'linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)',
            color: 'white',
            fontSize: '0.95rem',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(139, 92, 246, 0.4)'
          }}
        >
          <IonIcon icon={add} />
          {actionLabel}
        </button>
      )}
    </div>
  );
};
