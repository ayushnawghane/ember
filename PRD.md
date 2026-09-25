## ## 6. Extended Features (Optional Enhancements)

The following features can be implemented to enhance the Ember music player experience. These are organized by priority and complexity.

### **Queue Management** ⭐ HIGH PRIORITY

Advanced queue control for better music management:

| Feature | Description | User Benefit |
|---------|-------------|--------------|
| **Add to Queue** | Add songs to the end of the current playback queue without interrupting the current song | Build custom listening sessions on-the-fly |
| **Play Next** | Insert a song immediately after the current track | Quickly queue favorite songs |
| **Clear Queue** | Remove all upcoming songs from the queue | Start fresh when needed |
| **Queue Reordering** | Drag-and-drop to reorder songs in the queue | Full control over playback order |
| **Queue History** | View recently played songs with ability to replay | Easy access to recently heard tracks |

**Technical Notes:**
- Queue should persist across app restarts
- Maximum queue size: 500 songs (configurable)
- Queue state saved to Ionic Storage

---

### **Loop & Playback Modes** ⭐ HIGH PRIORITY

Enhanced playback control options:

| Mode | Behavior | Icon |
|------|----------|------|
| **Loop All** | Repeat entire queue when finished | 🔁 |
| **Loop One** | Repeat current song indefinitely | 🔂 |
| **Loop Off** | Stop playback when queue ends | ⏹️ |
| **Shuffle** | Randomize playback order | 🔀 |
| **Smart Shuffle** | Shuffle with preference for unplayed songs | ✨ |

**Implementation:**
- Visual indicators in the Now Playing screen
- Persistent preference saved per user
- Shuffle algorithm: Fisher-Yates with seed for reproducibility

---

### **Audio Enhancement Features** ⭐⭐ MEDIUM PRIORITY

Professional audio processing:

#### **Equalizer (EQ)**
- **5-Band Equalizer**: 60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz
- **Presets**: Flat, Bass Boost, Vocal, Electronic, Classical, Jazz, Rock, Hip-Hop, Custom
- **Custom Preset**: Save user-adjusted EQ settings
- **Auto-EQ**: Analyze genre and auto-apply EQ preset

#### **Audio Effects**
- **Bass Boost**: +0dB to +12dB low-end enhancement
- **Virtualizer**: Spatial audio simulation for headphones
- **Speed Control**: 0.5x to 2.0x playback speed (pitch preserved)
- **Crossfade**: 0-12 second fade between tracks
- **Gapless Playback**: Seamless transition for consecutive album tracks

---

### **Smart Recommendations** ⭐⭐ MEDIUM PRIORITY

AI-powered music discovery:

| Feature | Description |
|---------|-------------|
| **Smart Mix** | Auto-generate playlist based on current song's genre, tempo, and mood |
| **Recently Added** | Smart playlist showing newest songs added to library |
| **Most Played** | Auto-curated playlist of user's most-played tracks |
| **Recently Played** | History of last 100 songs with timestamps |
| **Forgotten Favorites** | Songs not played in 30+ days that were previously favorites |
| **Discover Weekly** | Weekly refreshed playlist based on listening patterns |

---

### **Advanced Library Management** ⭐⭐ MEDIUM PRIORITY

Power-user features for large libraries:

#### **Search & Filter**
- **Fuzzy Search**: Find songs even with typos (e.g., "beatles" → "The Beatles")
- **Multi-Field Search**: Search across title, artist, album, year, genre
- **Advanced Filters**: 
  - By date added (Today, This Week, This Month, This Year)
  - By duration (< 3 min, 3-5 min, > 5 min)
  - By file type (MP3, FLAC, M4A, etc.)
  - By bitrate (High quality: > 256kbps)

#### **Batch Operations**
- Multi-select songs for batch actions
- Batch add to playlist
- Batch delete with confirmation
- Batch edit metadata (if supported)

#### **Folder View**
- Browse music by actual file system folders
- Show folder hierarchy with song counts
- Import entire folders to playlists

---

### **Favorites & Ratings System** ⭐⭐ MEDIUM PRIORITY

User preference tracking:

| Feature | Implementation |
|---------|---------------|
| **Heart/Like System** | Tap heart icon to favorite any song |
| **Quick Access** | Dedicated "Favorites" tab in library |
| **Auto-Playlist** | "Liked Songs" playlist auto-updates |
| **5-Star Rating** | Optional detailed rating (1-5 stars) |
| **Half-Star Support** | More granular rating (2.5, 3.5, etc.) |
| **Rating-Based Filtering** | Filter library by minimum star rating |
| **Play Count Tracking** | Track how many times each song played |
| **Skip Count** | Track songs frequently skipped for Smart Mix exclusion |

---

### **Sleep Timer** ⭐⭐⭐ LOW PRIORITY

Bedtime listening features:

- **Countdown Timer**: 5, 10, 15, 30, 45, 60 minutes or custom
- **End of Song Option**: Finish current song then stop
- **Fade Out**: Gradually reduce volume over last 60 seconds
- **Smart Sleep**: Detect when headphones removed (if supported)

---

### **Sharing Features** ⭐⭐⭐ LOW PRIORITY

Social & sharing capabilities:

- **Share Song**: Generate shareable link (if applicable) or metadata
- **Share Now Playing**: Create stylized image of currently playing song
- **Export Playlist**: Export playlist as M3U or text file
- **Import Playlist**: Import M3U, PLS, or CSV playlist files
- **Social Sharing**: Share to Instagram Stories, WhatsApp, etc.

---

### **Widgets & Shortcuts** ⭐⭐⭐ LOW PRIORITY

System integration:

#### **Home Screen Widgets** (Android/iOS)
- Mini player widget (4x1)
- Now Playing widget with controls (4x2)
- Playlist shortcut widget

#### **Quick Actions** (iOS 3D Touch / Android Long Press)
- Long press app icon for quick actions
- "Shuffle All" shortcut
- "Resume Last Session" shortcut

#### **Notification Controls**
- Rich notification with album art
- Playback controls in notification shade
- Media session integration for lock screen

---

### **Data & Backup** ⭐⭐⭐ LOW PRIORITY

Data management features:

| Feature | Description |
|---------|-------------|
| **Library Export** | Export entire library as JSON backup |
| **Library Import** | Restore from JSON backup |
| **Playlist Export/Import** | Individual playlist backup |
| **Statistics Dashboard** | Total songs, total duration, listening time, favorite genres |
| **Listening History** | Track daily/weekly/monthly listening habits |
| **Storage Analyzer** | See which folders/albums take up most space |

---

### **Accessibility Features** ⭐⭐⭐ LOW PRIORITY

Inclusive design:

- **VoiceOver/TalkBack Support**: Full screen reader compatibility
- **High Contrast Mode**: Enhanced visibility option
- **Large Text Mode**: Bigger fonts throughout app
- **Voice Commands**: "Play [song name]", "Skip", "Pause"
- **Haptic Feedback**: Subtle vibrations on button presses (configurable)
- **Reduce Motion**: Disable animations for users with motion sensitivity

---

### **Experimental Features** ⭐⭐⭐⭐ FUTURE CONSIDERATION

Advanced features for later versions:

| Feature | Description | Complexity |
|---------|-------------|------------|
| **Lyrics Display** | Show synced lyrics (if embedded or from API) | High |
| **Chromecast Support** | Cast audio to Chromecast devices | High |
| **Car Mode** | Simplified UI for driving | Medium |
| **Collaborative Playlists** | Multiple users add to same playlist (requires backend) | Very High |
| **AI DJ Mode** | AI transitions between songs with crossfades | High |
| **Mood Detection** | Auto-tag songs by mood using audio analysis | Very High |
| **Cloud Sync** | Backup library metadata to cloud | Medium |

---

## ## 7. Feature Implementation Priority Matrix

| Priority | Features | Est. Time |
|----------|----------|-----------|
| **P0 (Must Have)** | Basic playback, Queue, Loop modes, Shuffle, Playlists | 2-3 weeks |
| **P1 (Should Have)** | Favorites, Search/Filter, Recently Played, Sleep Timer | 2 weeks |
| **P2 (Nice to Have)** | Equalizer, Batch operations, Widgets, Statistics | 3 weeks |
| **P3 (Future)** | Lyrics, Chromecast, Cloud sync, Social features | Ongoing |

---

## ## 8. User Stories

### Queue Management
> "As a user, I want to add a song to play next so I can hear it immediately after the current song."

### Smart Recommendations
> "As a user, I want the app to suggest songs similar to what I'm currently listening to so I can discover music in my library."

### Favorites System
> "As a user, I want to mark songs as favorites so I can quickly access my most-loved tracks."

### Sleep Timer
> "As a user, I want the music to automatically stop after 30 minutes so I can fall asleep without draining my battery."

---

## ## 9. UI/UX Considerations for Extended Features

### Gestures
- **Swipe right on song**: Add to queue
- **Swipe left on song**: Add to playlist / Delete
- **Long press**: Multi-select mode
- **Pull down**: Refresh library

### Context Menus
Right-click (desktop) / Long-press (mobile) reveals:
- Play Next
- Add to Queue
- Add to Playlist
- Go to Artist
- Go to Album
- Share
- Edit (if applicable)

### Visual Feedback
- Toast notifications for actions ("Added to queue", "Song liked")
- Haptic feedback on mobile for important actions
- Smooth animations when reordering queue

---

## ## 10. Implementation Roadmap (Tracked — build one at a time)

Status of the extended features above, plus a few new additions from a 2026 market scan of comparable local-library players (Musicolet, Auxio, Retro Music, Poweramp). Update the checkbox as each ships.

### Already shipped
- [x] **Queue Reordering** (drag-and-drop) — §6 Queue Management
- [x] **Play Next / Add to Queue / Clear Queue** — §6 Queue Management
- [x] **Heart/Like System + "Liked Songs" auto-filter** — §6 Favorites & Ratings System
- [x] **Export Playlist (M3U)** — §6 Sharing Features
- [x] **Share Now Playing** (text share via system share sheet) — §6 Sharing Features
- [x] **Sleep Timer with fade-out** — §6 Sleep Timer. Preset durations (5/10/15/30/45/60 min), volume fades out over the last 60s instead of a hard stop, cancellable from the same picker.
- [x] **Synced Lyrics** — §6 Experimental Features. Reads a `.lrc` file sibling to the audio file, auto-highlights and scrolls to the current line. Falls back to a plain scrollable view for untimed lyrics files.
  - *Known limitation:* only works on native platforms with a resolvable file path. Songs scanned via Android SAF `content://` URIs (no derivable sibling path) and web-scanned files (in-memory `File` objects only) will report "No lyrics found" even if a `.lrc` exists. Embedded ID3 lyrics parsing (no `.lrc` needed) was deferred — needs either a metadata-parsing dependency or hand-written ID3v2 USLT frame parsing.

- [x] **Equalizer + presets** — §6 Audio Enhancement Features. 5-band EQ (60Hz/230Hz/910Hz/3.6kHz/14kHz) via Web Audio `BiquadFilterNode`s chained onto the shared `<audio>` element; Flat/Bass Boost/Vocal/Electronic/Classical/Jazz/Rock/Hip-Hop presets plus per-band manual sliders (auto-switches to "Custom"), settings persisted. Lives in Settings → Sound.

- [x] **In-App Tag Editor** *(new)* — "Edit Info" on the song's long-press action sheet opens a form to fix title/artist/album, saved straight to storage. Directly patches the "Unknown Artist" gap left by the iOS/web metadata stub.

- [x] **Import Playlist (M3U)** — §6 Sharing Features. Download icon in the Playlists header picks a `.m3u`/`.m3u8` file, matches each line to a library song (exact path first, filename fallback), then prompts for a playlist name and reports how many songs matched vs. were skipped.

- [x] **Smart Auto-Playlists: Most Played / Recently Played** — §6 Smart Recommendations. Play count increments in storage on natural song end (not on skip); "Most Played" and "Recently Played" now show as sections on the Library home tab, sorted/sourced from that counter and the existing play history respectively.

- [x] **Dynamic Theme from Album Art** *(new)* — extracts a vibrant color from the current song's cover art via an offscreen canvas (filtering out near-black/near-white/washed-out pixels for a better result than a flat average), and tints NowPlaying's buttons/progress bar with it live. Falls back to the manual accent color when there's no artwork or extraction fails (e.g. a tainted canvas from a cross-origin image). Toggle in Settings → Appearance → Dynamic Theme (on by default).

- [x] **Waveform Seek Bar** *(new)* — NowPlaying's progress bar is now a 60-bar waveform scrubber. Tries to decode real amplitude peaks from the audio via Web Audio API first; if that fails (content:// source, decode error, etc.) it falls back to a deterministic pseudo-waveform seeded from the song id, so it always looks intentional and stays fully seekable either way. Drag-to-seek via pointer events, cached per song.

- [x] **Gesture Controls on Mini Player** *(new)* — swipe left/right on the mini player to skip next/previous, swipe down to dismiss (stops playback and clears Now Playing) with a throw-away animation. Pointer-based with a small dead zone so normal taps to open Now Playing still work; drag offset applied via CSS custom properties so it composes correctly with the desktop centering transform instead of breaking it.

- [x] **ReplayGain / Volume Normalization** *(new)* — reuses the waveform decode to also measure a track's RMS loudness, then applies a corrective gain (clamped ±12dB, simple RMS-to-target-loudness approximation rather than full EBU R128) via a `GainNode` inserted into the equalizer's existing audio graph — the shared `<audio>` element can only ever have one `MediaElementAudioSourceNode`, so normalization had to share that graph rather than open its own. Runs asynchronously after playback starts (never delays song start); real analysis only, no fake fallback — if decode fails, gain just stays neutral. Toggle in Settings → Sound → Volume Normalization (off by default).

- [x] **Automatic library scanning (MediaStore)** *(new)* — the app previously required manually picking a folder and re-running "Start Scan" every time to find new songs, since the only scanner was SAF-based (single folder tree). Added a second native scan path: `FolderScannerPlugin.queryAllDeviceAudio()` queries `MediaStore.Audio.Media` for every audio file on the device (title/artist/album/duration/path/cover art), no folder picker needed. `LibraryContext` now calls this silently every time the Library loads/refreshes and merges in anything new, so newly downloaded songs just appear without the user re-running anything manually. The original SAF folder-picker flow (Scan page) is left in place, untouched, as a fallback/alternative.
  - Requires `READ_MEDIA_AUDIO` (Android 13+) / `READ_EXTERNAL_STORAGE` (older) at runtime; the permission prompt is deferred until after onboarding/profile setup so it doesn't fire before the user has even seen the app.
  - This is the *first* native implementation of `FolderScannerPlugin` in this project — there was no Kotlin/Java source for it anywhere before this (only the TS-side interface existed), and no `android/` project existed either. Both were built this session: `android/` was scaffolded via `cap add android`, and `android/app/src/main/java/com/aura/music/FolderScannerPlugin.java` now implements all four methods the TS side calls (`listAudioFiles`, `persistDirectoryAccess`, `preparePlaybackSource`, plus the new `queryAllDeviceAudio`).
  - **Verification status:** `:app:compileDebugJavaWithJavac` and `:app:assembleDebug` both succeeded via the real Gradle wrapper + local Android SDK (JDK 21, SDK 34/35/36 all present on this machine) — a genuine debug APK was produced and the merged manifest was checked by hand to confirm both permissions landed correctly. Runtime behavior (does the MediaStore query actually return the right songs, does the permission flow feel right) was **not** verified — the only local AVD (`Pixel_8`) uses a Play Store system image that requires an interactive "Allow USB debugging" tap to authorize ADB, which isn't possible headless, and no plain (non-Play Store) system image is downloaded to fall back to. **Please test this on a real device or a non-Play-Store emulator before relying on it.**

All in-app (pure web/TypeScript) roadmap items from the original list have shipped. What's left needs either native platform code or is lower priority — see below.

### Blocked — needs native code beyond what's been scaffolded
`android/` was scaffolded this session (see above) and now exists locally, though it's still gitignored and won't be committed. These two remaining items need substantially more native work (a whole widget UI toolkit / a MediaBrowserService for car head units) than the scanning fix above, and still can't be verified at runtime here (same emulator-authorization limitation) — deferred.
- [ ] **Home Screen Widget** — §6 Widgets & Shortcuts. Needs a Kotlin `AppWidgetProvider` + widget layout XML + manifest receiver, plus a small bridge so the WebView can push "now playing" state to it.
- [ ] **Android Auto Support** *(new)* — needs a `MediaBrowserService` implementation and `automotive_app_desc.xml`/manifest entries on the native side.

### Later / lower priority
- [x] **Library Export/Import (JSON backup)** — §6 Data & Backup. Settings → Data now has Export/Import Library alongside Reset App. Export bundles songs, playlists, favorites, and play counts into one JSON file (shared via the system share sheet on native, downloaded on web). Import validates the file's shape, then asks Merge (union, imported wins on id conflicts) or Replace (wipe and restore exactly). Song/playlist IDs are stable hashes of the file path, so a restored backup re-links correctly with a fresh scan on the same device.
- [ ] Statistics Dashboard (total songs, listening time) — §6 Data & Backup
- [ ] Batch metadata edit — §6 Advanced Library Management
- [ ] Accessibility pass (TalkBack, reduce motion, large text) — §6 Accessibility Features

