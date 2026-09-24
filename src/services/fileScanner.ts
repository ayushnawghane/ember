import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import type { Song, ScanProgress } from '@/types';
import { FolderScanner } from '@/plugins/folderScanner';
import type { FolderScannerFile } from '@/plugins/folderScanner';

class FileScannerService {
  private supportedFormats = ['.mp3', '.m4a', '.flac', '.wav', '.ogg', '.aac', '.wma'];
  private scanCancelled: boolean = false;

  private ensureSingleTrailingSlash(value: string): string {
    return value.replace(/\/+$/, '') + '/';
  }

  private safeDecodeURIComponent(value: string): string {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  private looksLikeSafPath(path: string): boolean {
    return path.startsWith('content://') ||
      path.includes('/tree/') ||
      path.includes('/document/') ||
      path.includes('externalstorage.documents');
  }

  private normalizeContentLikePath(path: string): string {
    const normalized = path.replace(/\\/g, '/');
    if (normalized.startsWith('content://')) {
      return normalized;
    }
    if (normalized.startsWith('/com.android.') || normalized.startsWith('/com.google.android.')) {
      return `content://${normalized.replace(/^\/+/, '')}`;
    }
    return normalized;
  }

  private extractContentUriFromCapacitorLocalUrl(path: string): string | null {
    const marker = '/_capacitor_content_/';
    const markerIndex = path.indexOf(marker);
    if (markerIndex === -1) {
      return null;
    }

    const encodedPath = path.slice(markerIndex + marker.length).replace(/^\/+/, '');
    if (!encodedPath) {
      return null;
    }

    return `content://${this.safeDecodeURIComponent(encodedPath)}`;
  }

  private normalizeAndroidSongPath(path: string): string {
    const normalizedPath = path.trim();
    if (!normalizedPath) {
      return normalizedPath;
    }

    const contentUri = this.extractContentUriFromCapacitorLocalUrl(normalizedPath) ||
      (normalizedPath.startsWith('content://') ? normalizedPath : null);
    if (contentUri) {
      return contentUri;
    }

    return normalizedPath;
  }

  private resolveSafPathToAbsolutePath(path: string): string | null {
    const normalized = this.normalizeContentLikePath(path);
    const decoded = this.safeDecodeURIComponent(normalized);

    const primaryMatch = decoded.match(/(?:tree|document)\/primary:([^?#]+)/i) ||
      decoded.match(/primary:([^?#]+)/i);
    if (primaryMatch?.[1]) {
      const relativePath = primaryMatch[1].replace(/^\/+/, '').replace(/\/+$/, '');
      return `/storage/emulated/0/${relativePath}`.replace(/\/+/g, '/');
    }

    const encodedPrimaryMatch = normalized.match(/primary%3A([^?#]+)/i);
    if (encodedPrimaryMatch?.[1]) {
      const decodedRelativePath = this.safeDecodeURIComponent(encodedPrimaryMatch[1])
        .replace(/^\/+/, '')
        .replace(/\/+$/, '');
      return `/storage/emulated/0/${decodedRelativePath}`.replace(/\/+/g, '/');
    }

    return null;
  }

  private normalizeScanRoot(path: string): string {
    const normalized = path.trim().replace(/\\/g, '/');
    const resolvedSafPath = this.resolveSafPathToAbsolutePath(normalized);
    if (resolvedSafPath) {
      return resolvedSafPath;
    }
    return normalized;
  }

  private toExternalStorageRelativePath(path: string): string | null {
    const normalized = path.replace(/\\/g, '/');
    const emulatedPrefix = this.ensureSingleTrailingSlash('/storage/emulated/0');
    const sdcardPrefix = this.ensureSingleTrailingSlash('/sdcard');

    if (normalized.startsWith(emulatedPrefix)) {
      return normalized.slice(emulatedPrefix.length).replace(/^\/+/, '');
    }
    if (normalized.startsWith(sdcardPrefix)) {
      return normalized.slice(sdcardPrefix.length).replace(/^\/+/, '');
    }

    return null;
  }

  getDirectoryLabel(path: string): string {
    const resolvedPath = this.resolveSafPathToAbsolutePath(path);
    const labelTarget = (resolvedPath || this.safeDecodeURIComponent(path))
      .replace(/\\/g, '/')
      .replace(/\/+$/, '');
    const segments = labelTarget.split('/').filter(Boolean);
    return segments[segments.length - 1] || path;
  }

  async scanDirectories(
    directories: string[] = ['Music', 'Documents', 'Download'],
    onProgress?: (progress: ScanProgress) => void
  ): Promise<Song[]> {
    if (Capacitor.getPlatform() === 'android') {
      return this.scanDirectoriesAndroid(directories, onProgress);
    }

    this.scanCancelled = false;
    const allFiles: string[] = [];
    const normalizedDirectories = directories
      .map((dir) => this.normalizeScanRoot(dir))
      .filter((dir) => dir.length > 0);

    try {
      const scanErrors: string[] = [];
      for (const dir of normalizedDirectories) {
        if (this.scanCancelled) break;
        try {
          const files = await this.scanDirectory(dir, onProgress);
          allFiles.push(...files);
        } catch (error) {
          const message = error instanceof Error ? error.message : `Cannot access ${dir}`;
          scanErrors.push(message);
          console.warn(`Cannot access directory ${dir}:`, error);
        }
      }

      if (allFiles.length === 0 && scanErrors.length > 0) {
        throw new Error(scanErrors[0]);
      }
      if (allFiles.length === 0) {
        throw new Error('No supported audio files found in the selected folder.');
      }

      const songs: Song[] = [];
      for (let i = 0; i < allFiles.length; i++) {
        if (this.scanCancelled) break;

        const filePath = allFiles[i];
        onProgress?.({
          current: i + 1,
          total: allFiles.length,
          currentFile: filePath,
          status: 'parsing'
        });

        try {
          const song = await this.extractMetadata(filePath);
          if (song) {
            songs.push(song);
          }
        } catch (error) {
          console.error(`Error parsing ${filePath}:`, error);
        }
      }

      onProgress?.({
        current: allFiles.length,
        total: allFiles.length,
        currentFile: '',
        status: 'complete'
      });

      return songs;
    } catch (error) {
      onProgress?.({
        current: 0,
        total: 0,
        currentFile: '',
        status: 'error'
      });
      throw error;
    }
  }

  private async scanDirectoriesAndroid(
    directories: string[],
    onProgress?: (progress: ScanProgress) => void
  ): Promise<Song[]> {
    this.scanCancelled = false;
    const allFiles: FolderScannerFile[] = [];
    const normalizedDirectories = directories
      .map((dir) => dir.trim())
      .filter((dir) => dir.length > 0);

    try {
      const scanErrors: string[] = [];
      for (const directory of normalizedDirectories) {
        if (this.scanCancelled) break;

        const directoryInput = this.looksLikeSafPath(directory)
          ? this.normalizeContentLikePath(directory)
          : this.normalizeScanRoot(directory);

        try {
          const result = await FolderScanner.listAudioFiles({ directoryUri: directoryInput });
          for (const file of result.files || []) {
            if (this.scanCancelled) break;
            const candidatePath = file.path || file.uri;
            if (!candidatePath) {
              continue;
            }
            allFiles.push(file);
            onProgress?.({
              current: allFiles.length,
              total: -1,
              currentFile: file.name || file.title || candidatePath,
              status: 'scanning'
            });
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : `Cannot access ${directoryInput}`;
          scanErrors.push(message);
          console.warn(`Cannot access directory ${directoryInput}:`, error);
        }
      }

      if (allFiles.length === 0 && scanErrors.length > 0) {
        throw new Error(scanErrors[0]);
      }
      if (allFiles.length === 0) {
        throw new Error('No supported audio files found in the selected folder.');
      }

      const songs: Song[] = [];
      for (let i = 0; i < allFiles.length; i++) {
        if (this.scanCancelled) break;

        const file = allFiles[i];
        const filePath = file.path || file.uri;
        if (!filePath) {
          continue;
        }
        onProgress?.({
          current: i + 1,
          total: allFiles.length,
          currentFile: file.name || file.title || filePath,
          status: 'parsing'
        });

        try {
          songs.push(this.mapAndroidFileToSong(file, filePath));
        } catch (error) {
          console.error(`Error parsing ${filePath}:`, error);
        }
      }

      onProgress?.({
        current: allFiles.length,
        total: allFiles.length,
        currentFile: '',
        status: 'complete'
      });

      return songs;
    } catch (error) {
      onProgress?.({
        current: 0,
        total: 0,
        currentFile: '',
        status: 'error'
      });
      throw error;
    }
  }

  private normalizeMetadataText(value?: string): string | null {
    if (!value) {
      return null;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private mapAndroidFileToSong(file: FolderScannerFile, fallbackPath: string): Song {
    const preferredPath = file.uri || file.path || fallbackPath;
    const normalizedPath = this.normalizeAndroidSongPath(preferredPath);
    const pathForId = this.normalizeAndroidSongPath(file.uri || preferredPath);
    const fallbackNameSource = this.normalizeMetadataText(file.name) || fallbackPath;
    const title = this.normalizeMetadataText(file.title) || this.getFileName(fallbackNameSource);
    const artist = this.normalizeMetadataText(file.artist) || 'Unknown Artist';
    const album = this.normalizeMetadataText(file.album) || 'Unknown Album';
    const duration = typeof file.duration === 'number' && Number.isFinite(file.duration)
      ? Math.max(0, file.duration)
      : 0;
    const coverArt = this.normalizeMetadataText(file.coverArt) || undefined;

    return {
      id: this.generateId(pathForId),
      title,
      artist,
      album,
      duration,
      path: normalizedPath,
      coverArt,
      createdAt: Date.now()
    };
  }

  private async scanDirectory(
    path: string,
    onProgress?: (progress: ScanProgress) => void
  ): Promise<string[]> {
    const files: string[] = [];
    const result = await this.readDirectory(path);

    for (const rawEntry of result.files as unknown[]) {
      if (this.scanCancelled) break;
      const entry = this.normalizeDirectoryEntry(rawEntry);
      if (!entry) {
        continue;
      }

      const entryPath = entry.uri || this.joinPath(path, entry.name);

      if (entry.type === 'directory') {
        try {
          const subFiles = await this.scanDirectory(entryPath, onProgress);
          files.push(...subFiles);
        } catch (error) {
          console.warn(`Cannot access subdirectory ${entryPath}:`, error);
        }
      } else if (entry.type === 'file') {
        if (this.isAudioFile(entry.name)) {
          files.push(entryPath);
        }
      } else if (this.isAudioFile(entry.name)) {
        files.push(entryPath);
      }

      onProgress?.({
        current: files.length,
        total: -1,
        currentFile: entryPath,
        status: 'scanning'
      });
    }

    return files;
  }

  private async readDirectory(path: string) {
    const normalizedPath = path.trim().replace(/\\/g, '/');
    const normalizedRootPath = this.normalizeScanRoot(normalizedPath);
    const normalizedContentLikePath = this.normalizeContentLikePath(normalizedPath);
    const resolvedSafAbsolutePath = this.resolveSafPathToAbsolutePath(normalizedPath);
    const attempts: Array<{ label: string; options: { path: string; directory?: Directory } }> = [];
    const seenAttempts = new Set<string>();

    const pushAttempt = (label: string, options: { path: string; directory?: Directory }) => {
      const key = `${options.directory ?? 'none'}::${options.path}`;
      if (seenAttempts.has(key)) {
        return;
      }
      seenAttempts.add(key);
      attempts.push({ label, options });
    };

    const isAbsolutePath = normalizedRootPath.startsWith('/') || normalizedRootPath.startsWith('file://');
    const relativeFromNormalizedPath = this.toExternalStorageRelativePath(normalizedRootPath);
    const relativeFromResolvedSafPath = resolvedSafAbsolutePath
      ? this.toExternalStorageRelativePath(resolvedSafAbsolutePath)
      : null;

    if (this.looksLikeSafPath(normalizedPath)) {
      pushAttempt('SAF content URI', { path: normalizedContentLikePath });
      if (resolvedSafAbsolutePath) {
        pushAttempt('resolved absolute path', { path: resolvedSafAbsolutePath });
      }
      if (relativeFromResolvedSafPath !== null) {
        pushAttempt('resolved external storage path', {
          path: relativeFromResolvedSafPath,
          directory: Directory.ExternalStorage
        });
      }
    } else if (relativeFromNormalizedPath !== null) {
      pushAttempt('external storage path', {
        path: relativeFromNormalizedPath,
        directory: Directory.ExternalStorage
      });
      pushAttempt('absolute path', { path: normalizedRootPath });
    } else if (isAbsolutePath) {
      pushAttempt('absolute path', { path: normalizedRootPath });
    } else {
      pushAttempt('relative external storage path', {
        path: normalizedRootPath,
        directory: Directory.ExternalStorage
      });
      pushAttempt('relative absolute emulated path', {
        path: `/storage/emulated/0/${normalizedRootPath.replace(/^\/+/, '')}`
      });
    }

    let lastError: unknown = null;
    for (const attempt of attempts) {
      try {
        return await Filesystem.readdir(attempt.options);
      } catch (error) {
        lastError = error;
        console.warn(`Directory read attempt failed (${attempt.label}):`, attempt.options.path, error);
      }
    }

    const errorMessage = lastError instanceof Error ? lastError.message : 'Unable to access selected folder.';
    throw new Error(errorMessage);
  }

  private normalizeDirectoryEntry(rawEntry: unknown): {
    name: string;
    type: 'directory' | 'file' | 'unknown';
    uri?: string;
  } | null {
    if (typeof rawEntry === 'string') {
      return {
        name: rawEntry,
        type: 'unknown'
      };
    }

    if (!rawEntry || typeof rawEntry !== 'object') {
      return null;
    }

    const entry = rawEntry as Record<string, unknown>;
    const name = typeof entry.name === 'string' ? entry.name : '';
    if (!name) {
      return null;
    }

    const type = entry.type === 'directory' || entry.type === 'file'
      ? entry.type
      : 'unknown';

    const uri = typeof entry.uri === 'string' && entry.uri.length > 0
      ? entry.uri
      : undefined;

    return { name, type, uri };
  }

  private joinPath(parentPath: string, entryName: string): string {
    const normalizedParentPath = parentPath.replace(/\\/g, '/').replace(/\/+$/, '');
    return `${normalizedParentPath}/${entryName}`;
  }

  private isAudioFile(filename: string): boolean {
    if (!filename || !filename.includes('.')) {
      return false;
    }
    const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));
    return this.supportedFormats.includes(ext);
  }

  private async extractMetadata(filePath: string): Promise<Song | null> {
    // For now, create a song object with filename as title
    // In a production app, you would use a proper metadata parser
    // or read the file and parse ID3 tags manually
    try {
      const fileName = this.getFileName(filePath);
      const song: Song = {
        id: this.generateId(filePath),
        title: fileName,
        artist: 'Unknown Artist',
        album: 'Unknown Album',
        duration: 0,
        path: filePath,
        createdAt: Date.now()
      };
      return song;
    } catch (error) {
      console.error('Error extracting metadata:', error);
      return null;
    }
  }

  private generateId(filePath: string): string {
    let hash = 0;
    for (let i = 0; i < filePath.length; i++) {
      const char = filePath.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  private getFileName(filePath: string): string {
    const decodedPath = this.safeDecodeURIComponent(filePath).replace(/\\/g, '/');
    const normalizedName = decodedPath.split('/').pop()?.split(':').pop() || '';
    return normalizedName.replace(/\.[^/.]+$/, '') || 'Unknown';
  }

  cancelScan() {
    this.scanCancelled = true;
  }

  // Queries the OS media index for every audio file on the device (Android only) —
  // no folder selection needed. Used to silently pick up newly downloaded songs
  // without the user having to re-run the manual folder scan.
  async scanAllDeviceAudio(): Promise<Song[]> {
    if (Capacitor.getPlatform() !== 'android') {
      return [];
    }

    try {
      const result = await FolderScanner.queryAllDeviceAudio();
      const songs: Song[] = [];
      for (const file of result.files || []) {
        const filePath = file.path || file.uri;
        if (!filePath) continue;
        try {
          songs.push(this.mapAndroidFileToSong(file, filePath));
        } catch (error) {
          console.error(`Error parsing ${filePath}:`, error);
        }
      }
      return songs;
    } catch (error) {
      console.warn('Device-wide audio scan unavailable:', error);
      return [];
    }
  }
}

export const fileScannerService = new FileScannerService();
