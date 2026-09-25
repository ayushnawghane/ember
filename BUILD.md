# Ember Music - Build Instructions

Complete guide for building Ember Music for web and mobile platforms.

## Prerequisites

Before building, ensure you have:

- **Node.js 18+** ([Download](https://nodejs.org/))
- **npm** or **yarn**
- **Git**
- For mobile builds:
  - **Android Studio** (for Android)
  - **Xcode 14+** (for iOS, macOS only)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Build for web
npm run build

# 3. Serve locally (for testing)
npm run dev
```

---

## Web Build

### Development Build

```bash
# Start development server
npm run dev

# Open browser at http://localhost:5173/
```

### Production Build

```bash
# Create optimized production build
npm run build

# Output: dist/ folder with all assets
```

### Preview Production Build

```bash
# Build and preview locally
npm run build
npm run preview

# Open browser at http://localhost:4173/
```

---

## Mobile Build (Android)

### Step 1: Initial Setup

```bash
# Build web assets first
npm run build

# Add Android platform (first time only)
npx cap add android

# Sync web assets to Android project
npx cap sync android
```

### Step 2: Open in Android Studio

```bash
# Open Android Studio
npx cap open android
```

### Step 3: Configure Android Project

In Android Studio:

1. **Wait for Gradle sync** to complete
2. **Update AndroidManifest.xml** (if needed):
   ```xml
   <!-- Add to android/app/src/main/AndroidManifest.xml -->
   <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
   <uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />
   <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
   <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
   ```

3. **Configure app signing** (for release):
   - Go to `Build` → `Generate Signed Bundle/APK`
   - Create or select keystore
   - Follow prompts

### Step 4: Build APK

```bash
# Via Android Studio:
# Build → Build Bundle(s) / APK(s) → Build APK(s)

# Or via command line:
cd android
./gradlew assembleDebug    # Debug APK
./gradlew assembleRelease  # Release APK
```

### Step 5: Install on Device

```bash
# Via Android Studio:
# Connect device → Run → Run 'app'

# Or via command line:
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### Update Web Assets (After Changes)

```bash
# After making changes to web code:
npm run build
npx cap sync android

# Then rebuild in Android Studio
```

---

## Mobile Build (iOS)

### Prerequisites

- macOS with Xcode 14+
- Apple Developer Account (for device testing)
- CocoaPods installed

### Step 1: Initial Setup

```bash
# Build web assets first
npm run build

# Add iOS platform (first time only)
npx cap add ios

# Sync web assets to iOS project
npx cap sync ios
```

### Step 2: Install CocoaPods Dependencies

```bash
cd ios
pod install
cd ..
```

### Step 3: Open in Xcode

```bash
# Open Xcode project
npx cap open ios
```

### Step 4: Configure iOS Project

In Xcode:

1. **Select Team**:
   - Click on `App` in project navigator
   - Select `Signing & Capabilities` tab
   - Choose your Team

2. **Update Info.plist** (if needed):
   ```xml
   <!-- Add to ios/App/App/Info.plist -->
   <key>NSPhotoLibraryUsageDescription</key>
   <string>Access to photo library for album artwork</string>
   <key>UIBackgroundModes</key>
   <array>
     <string>audio</string>
   </array>
   ```

3. **Enable Background Audio**:
   - `Signing & Capabilities` → `+ Capability`
   - Add `Background Modes`
   - Check `Audio, AirPlay, and Picture in Picture`

### Step 5: Build and Run

```bash
# Via Xcode:
# Select target device → Click Run button

# Or via command line:
xcodebuild -workspace ios/App/App.xcworkspace -scheme App -destination 'platform=iOS Simulator,name=iPhone 15'
```

### Update Web Assets (After Changes)

```bash
# After making changes to web code:
npm run build
npx cap sync ios

# Then rebuild in Xcode
```

---

## Environment-Specific Builds

### Development Build

```bash
# Create unminified build with source maps
npm run build -- --mode development
```

### Staging Build

```bash
# Create staging build (if configured)
npm run build -- --mode staging
```

### Production Build

```bash
# Create optimized production build
npm run build

# Or with specific flags
npm run build -- --minify --sourcemap
```

---

## Troubleshooting

### Common Issues

#### 1. "Cannot find module" errors

```bash
# Clear node_modules and reinstall
rm -rf node_modules
rm package-lock.json
npm install
```

#### 2. Android build fails

```bash
# Clean Android build
cd android
./gradlew clean
cd ..
npx cap sync android
```

#### 3. iOS CocoaPods issues

```bash
# Update CocoaPods
cd ios
pod deintegrate
pod install
cd ..
```

#### 4. White screen after splash

```bash
# Ensure build completed successfully
npm run build
npx cap sync
```

#### 5. Changes not reflecting

```bash
# Full rebuild
npm run build
npx cap sync
# Then rebuild native project
```

---

## Build Scripts Summary

```bash
# Web
npm run dev          # Development server
npm run build        # Production build
npm run preview      # Preview production build

# Mobile - General
npx cap add android  # Add Android platform
npx cap add ios      # Add iOS platform
npx cap sync         # Sync web assets to native projects
npx cap open android # Open Android Studio
npx cap open ios     # Open Xcode
npx cap copy         # Copy web assets (faster than sync)

# Code Quality
npm run lint         # Run ESLint
npm test             # Run tests
```

---

## Build Outputs

### Web
- **Location**: `dist/`
- **Files**: Static HTML, CSS, JS assets
- **Deploy**: Upload to any web server or static hosting

### Android
- **Debug APK**: `android/app/build/outputs/apk/debug/app-debug.apk`
- **Release APK**: `android/app/build/outputs/apk/release/app-release.apk`
- **AAB**: `android/app/build/outputs/bundle/release/app-release.aab` (for Play Store)

### iOS
- **Location**: `ios/build/` or via Xcode Organizer
- **Archive**: Use Xcode → Product → Archive
- **Export**: Via Xcode Organizer for App Store or Ad Hoc distribution

---

## Distribution

### Web
- Deploy `dist/` folder to:
  - Netlify
  - Vercel
  - GitHub Pages
  - Any static web hosting

### Android
- **Internal Testing**: Share APK directly
- **Google Play Store**: Upload AAB to Play Console
- **Firebase App Distribution**: Upload APK/AAB

### iOS
- **TestFlight**: Upload via Xcode or Transporter
- **App Store**: Submit via App Store Connect
- **Ad Hoc**: Export IPA for device testing

---

## Advanced Configuration

### Custom Build Paths

Create ` capacitor.config.ts`:

```typescript
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ember.music',
  appName: 'Ember Music',
  webDir: 'dist',
  bundledWebRuntime: false,
  // Custom build options
  plugins: {
    SplashScreen: {
      launchShowDuration: 3000,
      backgroundColor: '#000000'
    }
  }
};

export default config;
```

### Environment Variables

Create `.env` files:

```bash
# .env.development
VITE_API_URL=http://localhost:3000
VITE_DEBUG=true

# .env.production
VITE_API_URL=https://api.ember-music.com
VITE_DEBUG=false
```

Access in code:
```typescript
const apiUrl = import.meta.env.VITE_API_URL;
```

---

## Need Help?

- **Ionic Docs**: https://ionicframework.com/docs
- **Capacitor Docs**: https://capacitorjs.com/docs
- **Vite Docs**: https://vitejs.dev/guide/
- **Report Issues**: Open an issue on GitHub

---

## License

MIT License - See LICENSE file for details
