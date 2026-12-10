# Ember Music Player

A modern, minimalist music player built with Ionic React and Capacitor. Ember features a sleek glassmorphism design, offline music library scanning, and seamless local audio playback.

## Features

- **Pseudo-Profile System**: No login required — set your name and pick an accent color
- **Local Library Scanning**: Automatically discovers and indexes music files on your device, with folder-based browsing
- **Modern Ember UI**: Warm dark glassmorphism design with dynamic artwork accent extraction and floating controls
- **Background Playback & Media Controls**: Persistent Android/lock-screen media notification controls (previous, play/pause, next, close, and scrubber)
- **Audio Tools**: Built-in equalizer presets, waveform seek bar, and lyrics support
- **Playlists, Queue & Backup**: Create custom playlists, reorder the playback queue, and back up/restore your library locally
- **Offline-First**: All audio, metadata, and preferences stay on your device

## Tech Stack

| Component | Technology |
|-----------|------------|
| **UI Framework** | Ionic Framework v8+ |
| **JS Framework** | React 18 |
| **Native Bridge** | Capacitor 6 |
| **Audio Engine** | HTML5 Audio API |
| **Native Media Controls** | capacitor-music-controls-plugin |
| **File Access** | Capacitor Filesystem |
| **Local Storage** | Ionic Storage |
| **Styling** | CSS3 with Glassmorphism |

## Project Structure

```
src/
├── components/        # Reusable UI components
├── contexts/          # React Context providers
│   ├── ProfileContext.tsx   # User profile management
│   ├── LibraryContext.tsx   # Music library & playlist state
│   └── PlayerContext.tsx    # Audio player & queue state
├── pages/             # Application pages
│   ├── Onboarding.tsx       # Welcome & profile setup
│   ├── Library.tsx          # Music library overview
│   ├── Songs.tsx            # Full songs list
│   ├── FolderView.tsx       # Folder-based browsing
│   ├── Scan.tsx             # File scanner interface
│   ├── Playlists.tsx        # Playlist management
│   ├── Queue.tsx            # Playback queue
│   ├── NowPlaying.tsx       # Full-screen player
│   └── Settings.tsx         # App & audio settings
├── services/          # Business logic services
│   ├── storage.ts               # Local storage operations
│   ├── fileScanner.ts           # Music file discovery
│   ├── audioPlayer.ts           # Audio playback control
│   ├── equalizerService.ts      # Audio equalizer presets & bands
│   ├── lyricsService.ts         # Lyrics parsing & sync
│   ├── waveformService.ts       # Waveform generation
│   ├── mediaSessionService.ts   # Web/system media session integration
│   ├── notificationService.ts   # Native notification & scrubber controls
│   ├── colorExtractionService.ts# Artwork accent color extraction
│   ├── searchService.ts         # Library search
│   └── libraryBackupService.ts  # Library backup & restore
├── types/             # TypeScript type definitions
├── utils/             # Utility functions
└── styles/            # Global styles
```

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) 1.1+ (default package manager)
- Node.js 18+ (for Capacitor CLI / native tooling)
- Android Studio (for Android builds)
- Xcode (for iOS builds, macOS only)

### Installation

1. **Install dependencies (automatically applies `patches/` via `patch-package`):**
   ```bash
   bun install
   ```

2. **Build the web app:**
   ```bash
   bun run build
   ```

3. **Add mobile platforms:**
   ```bash
   # For Android
   bunx cap add android

   # For iOS
   bunx cap add ios
   ```

4. **Sync Capacitor:**
   ```bash
   bunx cap sync
   ```

5. **Open in IDE:**
   ```bash
   # Android
   bunx cap open android

   # iOS
   bunx cap open ios
   ```

> **Note for personal builds:** Before building for your own device, change `appId` and `appName` in `capacitor.config.ts` so your local build does not conflict with official Ember Music releases.

### Development

```bash
# Start development server
bun run dev

# Build for production
bun run build

# Run tests
bun test

# Lint code
bun run lint
```

## Permissions

### Android (AndroidManifest.xml)

```xml
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
```

### iOS (Info.plist)

```xml
<key>NSPhotoLibraryUsageDescription</key>
<string>Access to photo library for album artwork</string>
<key>UIBackgroundModes</key>
<array>
  <string>audio</string>
</array>
```

## Supported Audio Formats

- MP3
- M4A (AAC)
- FLAC
- WAV
- OGG
- AAC

## Media Notification Controls

- Install plugin dependency:
  ```bash
  bun add capacitor-music-controls-plugin
  ```
- Sync native projects after dependency changes:
  ```bash
  bunx cap sync android
  bunx cap sync ios
  ```
- Controls provided in notification/lock screen:
  - Previous
  - Play/Pause
  - Next
  - Close/Stop

## Architecture

### Data Flow

1. **File Scanner (`fileScanner.ts`)** discovers audio files via Capacitor Filesystem / native media APIs and normalizes track metadata
2. **Ionic Storage (`storage.ts`)** persists the song library, playlists, profile, and player state locally
3. **Audio Player Service (`audioPlayer.ts`)** manages playback, queue progression, and equalizer integration
4. **Media & Notification Services (`mediaSessionService.ts`, `notificationService.ts`)** sync lock-screen and Android notification controls

### State Management

- **ProfileContext**: Manages user profile (name, accent color)
- **LibraryContext**: Manages songs, playlists, and scanning state
- **PlayerContext**: Manages playback state, queue, and controls

## Design System

### Colors

- **Primary Accent**: Ember Red (`#FF3B5C`, dim `#E0304E`, bright `#FF6B85`)
- **Custom Accents**: User-selectable profile accent colors with dynamic artwork color extraction
- **Background**: Warm near-black (`#0a0606` to `#120a0a`) with subtle red-tinted surfaces (`#160e0e`–`#2a1a1a`)
- **Borders & Glass**: Translucent rose-tinted borders (`rgba(255, 100, 120, 0.10)`) and blur overlays

### Typography

- **Font**: Native OS system font stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`) for full offline reliability
- **Headings**: 600–700 weight
- **Body**: 400–500 weight
- **Small**: 85% size for metadata

## License & Distribution

This repository is **source-available for noncommercial personal and educational use only** under the [PolyForm Noncommercial License 1.0.0](LICENSE).

- You **may** read the code, learn from it, and build it for private/personal use on your own devices.
- You **may not** upload, publish, redistribute, or monetize builds or forks of this app on Google Play, the Apple App Store, F-Droid, or third-party APK/IPA sites without prior written permission.
- The **Ember** / **Ember Music** name, logo, artwork, and `com.ember.music` identifier are **All Rights Reserved** — see [NOTICE](NOTICE) for details.
