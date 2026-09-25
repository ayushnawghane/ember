# Ember Music Player

A modern, minimalist music player built with Ionic React and Capacitor. Ember features a sleek glassmorphism design, offline music library scanning, and seamless local audio playback.

## Features

- **Pseudo-Profile System**: No login required - just set your name and pick an accent color
- **Local Library Scanning**: Automatically discovers and indexes music files on your device
- **Modern UI**: Glassmorphism design with dynamic backgrounds and floating controls
- **Background Playback**: Continue listening while using other apps
- **Persistent Media Notification Controls**: Spotify-style previous / play-pause / next / close controls from Android notification shade and lock screen controls
- **Playlist Management**: Create and manage custom playlists
- **Metadata Extraction**: Automatically reads song titles, artists, albums, and artwork
- **Offline-First**: All data stored locally on your device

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
│   ├── LibraryContext.tsx   # Music library state
│   └── PlayerContext.tsx    # Audio player state
├── pages/             # Application pages
│   ├── Onboarding.tsx       # Welcome & profile setup
│   ├── Library.tsx          # Music library view
│   ├── Scan.tsx             # File scanner interface
│   ├── Playlists.tsx        # Playlist management
│   └── NowPlaying.tsx       # Full-screen player
├── services/          # Business logic services
│   ├── storage.ts           # Local storage operations
│   ├── fileScanner.ts       # Music file discovery
│   └── audioPlayer.ts       # Audio playback control
├── types/             # TypeScript type definitions
├── utils/             # Utility functions
└── styles/            # Global styles
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Android Studio (for Android builds)
- Xcode (for iOS builds, macOS only)

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build the web app:**
   ```bash
   npm run build
   ```

3. **Add mobile platforms:**
   ```bash
   # For Android
   npx cap add android
   
   # For iOS
   npx cap add ios
   ```

4. **Sync Capacitor:**
   ```bash
   npx cap sync
   ```

5. **Open in IDE:**
   ```bash
   # Android
   npx cap open android
   
   # iOS
   npx cap open ios
   ```

### Development

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Lint code
npm run lint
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
  npx cap sync android
  npx cap sync ios
  ```
- Controls provided in notification/lock screen:
  - Previous
  - Play/Pause
  - Next
  - Close/Stop

## Architecture

### Data Flow

1. **FileSystem Plugin** reads audio files from device storage
2. **Metadata Parser** (jsmediatags) extracts song details and artwork
3. **Ionic Storage** persists song library and playlists locally
4. **Audio Player Service** manages playback with background support

### State Management

- **ProfileContext**: Manages user profile (name, accent color)
- **LibraryContext**: Manages songs, playlists, and scanning state
- **PlayerContext**: Manages playback state, queue, and controls

## Design System

### Colors

- **Primary**: Aurora Purple (#8B5CF6)
- **Secondary**: Various accent colors (Ocean Blue, Sunset Orange, Forest Green, Rose Pink, Cyber Cyan)
- **Background**: Deep dark gradient (#0a0a0f to #12121a)
- **Glass**: White with 4-8% opacity + 20px blur

### Typography

- **Font**: Inter (system fallback)
- **Headings**: 600-700 weight
- **Body**: 400-500 weight
- **Small**: 85% size for metadata

## License

MIT License
