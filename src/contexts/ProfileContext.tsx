import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { Profile, ColorOption } from '@/types';
import { storageService } from '@/services/storage';
import { ACCENT_COLORS } from '@/types';
import { applyAccentTheme } from '@/utils/theme';

interface ProfileContextType {
  profile: Profile | null;
  isLoading: boolean;
  createProfile: (name: string, accentColor: string) => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  hasProfile: boolean;
  accentColor: ColorOption;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export const ProfileProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const stored = await storageService.getProfile();
      setProfile(stored);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createProfile = async (name: string, accentColor: string) => {
    const newProfile: Profile = {
      name,
      accentColor,
      createdAt: Date.now()
    };
    await storageService.setProfile(newProfile);
    setProfile(newProfile);
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!profile) return;
    const updated = { ...profile, ...updates };
    await storageService.setProfile(updated);
    setProfile(updated);
  };

  const accentColor = ACCENT_COLORS.find(c => c.value === profile?.accentColor) || ACCENT_COLORS[0];

  useEffect(() => {
    applyAccentTheme(accentColor.value, accentColor.gradient);
  }, [accentColor.value, accentColor.gradient]);

  return (
    <ProfileContext.Provider value={{
      profile,
      isLoading,
      createProfile,
      updateProfile,
      hasProfile: !!profile,
      accentColor
    }}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};
