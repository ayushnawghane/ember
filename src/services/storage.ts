import { Storage } from '@ionic/storage';
import type { Profile, Song, Playlist, EqualizerSettings } from '@/types';

class StorageService {
  private storage: Storage;
  private initialized: boolean = false;

  constructor() {
    this.storage = new Storage();
  }

  async init() {
    if (!this.initialized) {
      await this.storage.create();
      this.initialized = true;
    }
  }

  async getProfile(): Promise<Profile | null> {
    await this.init();
    return await this.storage.get('profile');
  }

  async setProfile(profile: Profile): Promise<void> {
    await this.init();
    await this.storage.set('profile', profile);
  }

  async hasProfile(): Promise<boolean> {
    const profile = await this.getProfile();
    return profile !== null;
  }

  async getSongs(): Promise<Song[]> {
    await this.init();
    const songs = await this.storage.get('songs');
    return songs || [];
  }

  async setSongs(songs: Song[]): Promise<void> {
    await this.init();
    await this.storage.set('songs', songs);
  }

  async addSong(song: Song): Promise<void> {
    const songs = await this.getSongs();
    if (!songs.find(s => s.id === song.id)) {
      songs.push(song);
      await this.setSongs(songs);
    }
  }

  async removeSong(songId: string): Promise<void> {
    const songs = await this.getSongs();
    const filtered = songs.filter(s => s.id !== songId);
    await this.setSongs(filtered);
  }

  async updateSong(songId: string, updates: Partial<Song>): Promise<void> {
    const songs = await this.getSongs();
    const index = songs.findIndex(s => s.id === songId);
    if (index !== -1) {
      songs[index] = { ...songs[index], ...updates };
      await this.setSongs(songs);
    }
  }

  async clearSongs(): Promise<void> {
    await this.init();
    await this.storage.set('songs', []);
  }

  async getPlaylists(): Promise<Playlist[]> {
    await this.init();
    const playlists = await this.storage.get('playlists');
    return playlists || [];
  }

  async getPlaylist(id: string): Promise<Playlist | null> {
    const playlists = await this.getPlaylists();
    return playlists.find(p => p.id === id) || null;
  }

  async setPlaylists(playlists: Playlist[]): Promise<void> {
    await this.init();
    await this.storage.set('playlists', playlists);
  }

  async addPlaylist(playlist: Playlist): Promise<void> {
    const playlists = await this.getPlaylists();
    playlists.push(playlist);
    await this.setPlaylists(playlists);
  }

  async updatePlaylist(updatedPlaylist: Playlist): Promise<void> {
    const playlists = await this.getPlaylists();
    const index = playlists.findIndex(p => p.id === updatedPlaylist.id);
    if (index !== -1) {
      playlists[index] = updatedPlaylist;
      await this.setPlaylists(playlists);
    }
  }

  async removePlaylist(playlistId: string): Promise<void> {
    const playlists = await this.getPlaylists();
    const filtered = playlists.filter(p => p.id !== playlistId);
    await this.setPlaylists(filtered);
  }

  async addSongToPlaylist(playlistId: string, songId: string): Promise<void> {
    const playlists = await this.getPlaylists();
    const playlist = playlists.find(p => p.id === playlistId);
    if (playlist && !playlist.songs.includes(songId)) {
      playlist.songs.push(songId);
      playlist.updatedAt = Date.now();
      await this.setPlaylists(playlists);
    }
  }

  async removeSongFromPlaylist(playlistId: string, songId: string): Promise<void> {
    const playlists = await this.getPlaylists();
    const playlist = playlists.find(p => p.id === playlistId);
    if (playlist) {
      playlist.songs = playlist.songs.filter(id => id !== songId);
      playlist.updatedAt = Date.now();
      await this.setPlaylists(playlists);
    }
  }

  async getFavoriteSongIds(): Promise<string[]> {
    await this.init();
    const favorites = await this.storage.get('favoriteSongIds');
    return favorites || [];
  }

  async setFavoriteSongIds(songIds: string[]): Promise<void> {
    await this.init();
    await this.storage.set('favoriteSongIds', songIds);
  }

  async getPlayCounts(): Promise<Record<string, number>> {
    await this.init();
    const counts = await this.storage.get('playCounts');
    return counts || {};
  }

  async incrementPlayCount(songId: string): Promise<void> {
    const counts = await this.getPlayCounts();
    counts[songId] = (counts[songId] || 0) + 1;
    await this.storage.set('playCounts', counts);
  }

  async setPlayCounts(counts: Record<string, number>): Promise<void> {
    await this.init();
    await this.storage.set('playCounts', counts);
  }

  async getEqualizerSettings(): Promise<EqualizerSettings | null> {
    await this.init();
    return await this.storage.get('equalizerSettings');
  }

  async setEqualizerSettings(settings: EqualizerSettings): Promise<void> {
    await this.init();
    await this.storage.set('equalizerSettings', settings);
  }

  async getNormalizationEnabled(): Promise<boolean> {
    await this.init();
    const value = await this.storage.get('normalizationEnabled');
    return value === true;
  }

  async setNormalizationEnabled(enabled: boolean): Promise<void> {
    await this.init();
    await this.storage.set('normalizationEnabled', enabled);
  }

  async getPlayerState(): Promise<any> {
    await this.init();
    return await this.storage.get('playerState');
  }

  async setPlayerState(state: any): Promise<void> {
    await this.init();
    await this.storage.set('playerState', state);
  }

  async clearAll(): Promise<void> {
    await this.init();
    await this.storage.clear();
  }
}

export const storageService = new StorageService();
