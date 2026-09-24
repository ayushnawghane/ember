import type { Song, Playlist } from '@/types';
import { storageService } from './storage';

export const LIBRARY_BACKUP_VERSION = 1;

export interface LibraryBackup {
  version: number;
  exportedAt: number;
  songs: Song[];
  playlists: Playlist[];
  favoriteSongIds: string[];
  playCounts: Record<string, number>;
}

export type ImportMode = 'merge' | 'replace';

export async function buildLibraryBackup(): Promise<LibraryBackup> {
  const [songs, playlists, favoriteSongIds, playCounts] = await Promise.all([
    storageService.getSongs(),
    storageService.getPlaylists(),
    storageService.getFavoriteSongIds(),
    storageService.getPlayCounts()
  ]);

  return {
    version: LIBRARY_BACKUP_VERSION,
    exportedAt: Date.now(),
    songs,
    playlists,
    favoriteSongIds,
    playCounts
  };
}

export function isValidLibraryBackup(value: unknown): value is LibraryBackup {
  if (!value || typeof value !== 'object') return false;
  const backup = value as Partial<LibraryBackup>;
  return (
    Array.isArray(backup.songs) &&
    Array.isArray(backup.playlists) &&
    Array.isArray(backup.favoriteSongIds) &&
    typeof backup.playCounts === 'object' &&
    backup.playCounts !== null
  );
}

export async function applyLibraryBackup(
  backup: LibraryBackup,
  mode: ImportMode
): Promise<{ songCount: number; playlistCount: number }> {
  if (mode === 'replace') {
    await Promise.all([
      storageService.setSongs(backup.songs),
      storageService.setPlaylists(backup.playlists),
      storageService.setFavoriteSongIds(backup.favoriteSongIds),
      storageService.setPlayCounts(backup.playCounts)
    ]);
    return { songCount: backup.songs.length, playlistCount: backup.playlists.length };
  }

  const [existingSongs, existingPlaylists, existingFavorites, existingPlayCounts] = await Promise.all([
    storageService.getSongs(),
    storageService.getPlaylists(),
    storageService.getFavoriteSongIds(),
    storageService.getPlayCounts()
  ]);

  const songMap = new Map(existingSongs.map((song) => [song.id, song]));
  backup.songs.forEach((song) => songMap.set(song.id, song));
  const mergedSongs = Array.from(songMap.values());

  const playlistMap = new Map(existingPlaylists.map((playlist) => [playlist.id, playlist]));
  backup.playlists.forEach((playlist) => playlistMap.set(playlist.id, playlist));
  const mergedPlaylists = Array.from(playlistMap.values());

  const mergedFavorites = Array.from(new Set([...existingFavorites, ...backup.favoriteSongIds]));

  const mergedPlayCounts: Record<string, number> = { ...existingPlayCounts };
  for (const [songId, count] of Object.entries(backup.playCounts)) {
    mergedPlayCounts[songId] = Math.max(mergedPlayCounts[songId] || 0, count);
  }

  await Promise.all([
    storageService.setSongs(mergedSongs),
    storageService.setPlaylists(mergedPlaylists),
    storageService.setFavoriteSongIds(mergedFavorites),
    storageService.setPlayCounts(mergedPlayCounts)
  ]);

  return { songCount: mergedSongs.length, playlistCount: mergedPlaylists.length };
}
