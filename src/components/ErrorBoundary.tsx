import React from 'react';
import { IonIcon } from '@ionic/react';
import { warning, refresh } from 'ionicons/icons';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '24px',
          textAlign: 'center',
          background: 'radial-gradient(ellipse 120% 60% at 50% -10%, #2a1414 0%, transparent 55%), #0a0606'
        }}>
          <IonIcon icon={warning} style={{ fontSize: '4rem', color: '#F43F5E', marginBottom: '20px' }} />
          <h2 style={{ color: '#fff5f5', margin: '0 0 12px 0' }}>Something went wrong</h2>
          <p style={{ color: 'rgba(255, 245, 245, 0.64)', margin: '0 0 24px 0', maxWidth: '400px' }}>
            {this.state.error?.message || 'An unexpected error occurred'}
          </p>
          <button
            onClick={this.handleReset}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              borderRadius: '12px',
              border: 'none',
              background: 'linear-gradient(135deg, #FF3B5C 0%, #FF7A8A 100%)',
              color: 'white',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 20px rgba(255, 59, 92, 0.4)'
            }}
          >
            <IonIcon icon={refresh} />
            Reload App
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
