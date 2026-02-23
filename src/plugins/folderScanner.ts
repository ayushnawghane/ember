import { registerPlugin } from '@capacitor/core';

export interface FolderScannerFile {
  uri?: string;
  path?: string;
  name?: string;
  title?: string;
  artist?: string;
  album?: string;
  duration?: number;
  coverArt?: string;
}

export interface FolderScannerListResult {
  files: FolderScannerFile[];
}

export interface FolderScannerPermissionResult {
  granted: boolean;
}

export interface FolderScannerPlugin {
  listAudioFiles(options: { directoryUri: string }): Promise<FolderScannerListResult>;
  persistDirectoryAccess(options: { directoryUri: string }): Promise<FolderScannerPermissionResult>;
}

export const FolderScanner = registerPlugin<FolderScannerPlugin>('FolderScanner');
