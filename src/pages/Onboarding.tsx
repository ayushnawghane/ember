import React, { useState } from 'react';
import { IonPage, IonContent, IonButton, IonInput, IonText } from '@ionic/react';
import { useProfile } from '@/contexts/ProfileContext';
import { ACCENT_COLORS } from '@/types';
import { useHistory } from 'react-router';
import './Onboarding.css';

const Onboarding: React.FC = () => {
  const history = useHistory();
  const { createProfile } = useProfile();
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState(ACCENT_COLORS[0].value);
  const [step, setStep] = useState(1);

  const handleCreateProfile = async () => {
    if (name.trim()) {
      await createProfile(name.trim(), selectedColor);
      history.replace('/tabs/library');
    }
  };

  const canProceed = name.trim().length > 0;

  return (
    <IonPage className="onboarding-page">
      <IonContent fullscreen className="onboarding-content">
        <div className="onboarding-container">
          {step === 1 && (
            <div className="onboarding-step">
              <div className="welcome-text">
                <h1>Welcome to Ember</h1>
                <p>Your personal music sanctuary</p>
              </div>
              
              <div className="name-input-section">
                <IonText className="input-label">What should we call you?</IonText>
                <IonInput
                  value={name}
                  onIonInput={e => setName(String(e.detail.value ?? ''))}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && canProceed) {
                      setStep(2);
                    }
                  }}
                  placeholder="Enter your name"
                  className="name-input"
                  maxlength={30}
                />
              </div>

              <IonButton
                expand="block"
                onClick={() => setStep(2)}
                disabled={!canProceed}
                className="next-button"
                style={{ '--background': selectedColor } as React.CSSProperties & Record<string, string>}
              >
                Continue
              </IonButton>
            </div>
          )}

          {step === 2 && (
            <div className="onboarding-step">
              <div className="welcome-text">
                <h1>Choose Your Vibe</h1>
                <p>Select your accent color</p>
              </div>

              <div className="color-grid">
                {ACCENT_COLORS.map((color) => (
                  <button
                    key={color.value}
                    className={`color-option ${selectedColor === color.value ? 'selected' : ''}`}
                    onClick={() => setSelectedColor(color.value)}
                    style={{ background: color.gradient }}
                    title={color.name}
                  >
                    {selectedColor === color.value && (
                      <div className="color-check">✓</div>
                    )}
                  </button>
                ))}
              </div>

              <div className="onboarding-actions">
                <IonButton
                  fill="clear"
                  onClick={() => setStep(1)}
                  className="back-button"
                >
                  Back
                </IonButton>
                <IonButton
                  expand="block"
                  onClick={handleCreateProfile}
                  className="create-button"
                  style={{ '--background': selectedColor } as React.CSSProperties & Record<string, string>}
                >
                  Start Listening
                </IonButton>
              </div>
            </div>
          )}
        </div>

        <div className="onboarding-decoration">
          <div className="glow-orb orb-1" style={{ background: selectedColor }}></div>
          <div className="glow-orb orb-2" style={{ background: selectedColor }}></div>
          <div className="glow-orb orb-3" style={{ background: selectedColor }}></div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Onboarding;
