export interface Profile {
  name: string;
  accentColor: string;
  createdAt: number;
  dynamicTheme?: boolean; // Tint NowPlaying from album art; defaults to true when unset
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  path: string;
  coverArt?: string;
  createdAt: number;
}

export interface Playlist {
  id: string;
  name: string;
  songs: string[];
  coverArt?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PlayerState {
  isPlaying: boolean;
  currentSong: Song | null;
  currentTime: number;
  duration: number;
  volume: number;
  repeat: 'none' | 'all' | 'one';
  shuffle: boolean;
  queue: Song[];
  queueIndex: number;
  history: Song[]; // Recently played songs
  originalQueue: Song[]; // Keep original order for shuffle
  sleepTimerEndAt: number | null; // Timestamp (ms) when playback should auto-pause
}

export interface ScanProgress {
  current: number;
  total: number;
  currentFile: string;
  status: 'scanning' | 'parsing' | 'complete' | 'error';
}

export interface QueueItem extends Song {
  addedAt: number;
  isFromHistory?: boolean;
}

export type RepeatMode = 'none' | 'all' | 'one';

export interface PlaybackStats {
  playCount: number;
  skipCount: number;
  lastPlayedAt: number | null;
  totalListenTime: number; // in seconds
}

export interface EqualizerSettings {
  enabled: boolean;
  preset: string;
  bands: number[]; // dB gain per band, -12 to 12
}

export type ColorOption = {
  name: string;
  value: string;
  gradient: string;
};

export const ACCENT_COLORS: ColorOption[] = [
  // Ember Red is first: it's the new default theme, not just an option.
  { name: 'Ember Red', value: '#FF3B5C', gradient: 'linear-gradient(135deg, #FF3B5C 0%, #FF7A8A 100%)' },
  { name: 'Volt Gold', value: '#F5B400', gradient: 'linear-gradient(135deg, #F5B400 0%, #FFD54F 100%)' },
  { name: 'Aurora Purple', value: '#8B5CF6', gradient: 'linear-gradient(135deg, #8B5CF6 0%, #A78BFA 100%)' },
  { name: 'Ocean Blue', value: '#3B82F6', gradient: 'linear-gradient(135deg, #3B82F6 0%, #60A5FA 100%)' },
  { name: 'Sunset Orange', value: '#F97316', gradient: 'linear-gradient(135deg, #F97316 0%, #FB923C 100%)' },
  { name: 'Forest Green', value: '#10B981', gradient: 'linear-gradient(135deg, #10B981 0%, #34D399 100%)' },
  { name: 'Rose Pink', value: '#F43F5E', gradient: 'linear-gradient(135deg, #F43F5E 0%, #FB7185 100%)' },
  { name: 'Cyber Cyan', value: '#06B6D4', gradient: 'linear-gradient(135deg, #06B6D4 0%, #22D3EE 100%)' },
];
