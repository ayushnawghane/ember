import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { Song, Playlist } from '@/types';
import { storageService } from '@/services/storage';

interface LibraryContextType {
  songs: Song[];
  playlists: Playlist[];
  isScanning: boolean;
  scanProgress: { current: number; total: number; currentFile: string } | null;
  refreshLibrary: () => Promise<void>;
  addSong: (song: Song) => Promise<void>;
  removeSong: (songId: string) => Promise<void>;
  createPlaylist: (name: string) => Promise<Playlist>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addToPlaylist: (playlistId: string, songId: string) => Promise<void>;
  removeFromPlaylist: (playlistId: string, songId: string) => Promise<void>;
  getPlaylistSongs: (playlistId: string) => Song[];
}

const LibraryContext = createContext<LibraryContextType | undefined>(undefined);

export const LibraryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isScanning] = useState(false);
  const [scanProgress] = useState<{ current: number; total: number; currentFile: string } | null>(null);

  useEffect(() => {
    loadLibrary();
  }, []);

  const loadLibrary = async () => {
    const [storedSongs, storedPlaylists] = await Promise.all([
      storageService.getSongs(),
      storageService.getPlaylists()
    ]);
    setSongs(storedSongs);
    setPlaylists(storedPlaylists);
  };

  const refreshLibrary = async () => {
    await loadLibrary();
  };

  const addSong = async (song: Song) => {
    await storageService.addSong(song);
    await loadLibrary();
  };

  const removeSong = async (songId: string) => {
    await storageService.removeSong(songId);
    await loadLibrary();
  };

  const createPlaylist = async (name: string): Promise<Playlist> => {
    const newPlaylist: Playlist = {
      id: Date.now().toString(),
      name,
      songs: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    await storageService.addPlaylist(newPlaylist);
    await loadLibrary();
    return newPlaylist;
  };

  const deletePlaylist = async (playlistId: string) => {
    await storageService.removePlaylist(playlistId);
    await loadLibrary();
  };

  const addToPlaylist = async (playlistId: string, songId: string) => {
    await storageService.addSongToPlaylist(playlistId, songId);
    await loadLibrary();
  };

  const removeFromPlaylist = async (playlistId: string, songId: string) => {
    await storageService.removeSongFromPlaylist(playlistId, songId);
    await loadLibrary();
  };

  const getPlaylistSongs = (playlistId: string): Song[] => {
    const playlist = playlists.find(p => p.id === playlistId);
    if (!playlist) return [];
    return songs.filter(song => playlist.songs.includes(song.id));
  };

  return (
    <LibraryContext.Provider value={{
      songs,
      playlists,
      isScanning,
      scanProgress,
      refreshLibrary,
      addSong,
      removeSong,
      createPlaylist,
      deletePlaylist,
      addToPlaylist,
      removeFromPlaylist,
      getPlaylistSongs
    }}>
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => {
  const context = useContext(LibraryContext);
  if (context === undefined) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return context;
};
