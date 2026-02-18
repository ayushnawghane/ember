import { Filesystem, Directory } from '@capacitor/filesystem';
import type { Song, ScanProgress } from '@/types';

class FileScannerService {
  private supportedFormats = ['.mp3', '.m4a', '.flac', '.wav', '.ogg', '.aac', '.wma'];
  private scanCancelled: boolean = false;

  async scanDirectories(
    directories: string[] = ['Music', 'Documents', 'Download'],
    onProgress?: (progress: ScanProgress) => void
  ): Promise<Song[]> {
    this.scanCancelled = false;
    const allFiles: string[] = [];

    try {
      for (const dir of directories) {
        if (this.scanCancelled) break;
        const files = await this.scanDirectory(dir, onProgress);
        allFiles.push(...files);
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

  private async scanDirectory(
    path: string,
    onProgress?: (progress: ScanProgress) => void
  ): Promise<string[]> {
    const files: string[] = [];

    try {
      const result = await Filesystem.readdir({
        path: path,
        directory: Directory.ExternalStorage
      });

      for (const entry of result.files) {
        if (this.scanCancelled) break;

        const fullPath = `${path}/${entry.name}`;

        if (entry.type === 'directory') {
          const subFiles = await this.scanDirectory(fullPath, onProgress);
          files.push(...subFiles);
        } else if (this.isAudioFile(entry.name)) {
          files.push(fullPath);
        }

        onProgress?.({
          current: files.length,
          total: -1,
          currentFile: fullPath,
          status: 'scanning'
        });
      }
    } catch (error) {
      console.warn(`Cannot access directory ${path}:`, error);
    }

    return files;
  }

  private isAudioFile(filename: string): boolean {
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
    return filePath.split('/').pop()?.replace(/\.[^/.]+$/, '') || 'Unknown';
  }

  cancelScan() {
    this.scanCancelled = true;
  }
}

export const fileScannerService = new FileScannerService();
