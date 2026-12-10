# Contributing to Ember Music

Thank you for your interest in contributing to Ember Music!

## Development Setup

1. Install [Bun](https://bun.sh/) 1.1+ and Node.js 18+.
2. Clone the repository and install dependencies:
   ```bash
   bun install
   ```
   `postinstall` automatically runs `patch-package` to apply patches in `patches/`.
3. Run checks before opening a PR:
   ```bash
   bun run lint
   bun run build
   bun run test --run --passWithNoTests
   ```

## Local Mobile Builds

If you test on Android or iOS, update `appId` and `appName` in `capacitor.config.ts` locally (do not commit personal `appId` changes) so your build does not collide with official Ember Music installs.

## Reporting Bugs

Please include:
- Device model and OS version (Android / iOS / Web)
- Audio file format(s) involved (MP3, FLAC, M4A, etc.)
- Steps to reproduce and any relevant console/logcat output

## Contributor License Agreement

By submitting a pull request or patch to this repository, you agree that:
1. Your contribution is your original work (or you have the right to submit it).
2. You grant Ayush Nawghane a perpetual, worldwide, royalty-free, irrevocable license to use, modify, distribute, and include your contribution in Ember Music (including official app store releases and future licensing).
