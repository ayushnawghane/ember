import type { EqualizerSettings } from '@/types';
import { storageService } from './storage';

export const BAND_FREQUENCIES = [60, 230, 910, 3600, 14000];

export const EQUALIZER_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0],
  'Bass Boost': [6, 4, 0, 0, 0],
  Vocal: [-2, 0, 4, 3, -1],
  Electronic: [4, 2, 0, 2, 4],
  Classical: [0, 0, 0, -2, -3],
  Jazz: [2, 1, 0, 1, 2],
  Rock: [4, 2, -1, 2, 3],
  'Hip-Hop': [5, 3, 0, 1, 2]
};

const MIN_GAIN_DB = -12;
const MAX_GAIN_DB = 12;

const defaultSettings: EqualizerSettings = {
  enabled: false,
  preset: 'Flat',
  bands: [...EQUALIZER_PRESETS.Flat]
};

class EqualizerService {
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private normalizationGainNode: GainNode | null = null;
  private attachedElement: HTMLAudioElement | null = null;
  private settings: EqualizerSettings = { ...defaultSettings, bands: [...defaultSettings.bands] };
  private listeners: Set<(settings: EqualizerSettings) => void> = new Set();
  private normalizationEnabled = false;
  private normalizationListeners: Set<(enabled: boolean) => void> = new Set();
  private currentTrackGainDb = 0;

  async init() {
    try {
      const stored = await storageService.getEqualizerSettings();
      if (stored && Array.isArray(stored.bands) && stored.bands.length === BAND_FREQUENCIES.length) {
        this.settings = stored;
      }
    } catch (error) {
      console.warn('Failed to load equalizer settings:', error);
    }
    try {
      this.normalizationEnabled = await storageService.getNormalizationEnabled();
    } catch (error) {
      console.warn('Failed to load normalization setting:', error);
    }
    this.applyBandsToFilters();
    this.applyNormalizationGain();
    this.notify();
    this.notifyNormalization();
  }

  subscribe(listener: (settings: EqualizerSettings) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSettings());
    return () => this.listeners.delete(listener);
  }

  private notify() {
    const snapshot = this.getSettings();
    this.listeners.forEach((listener) => listener(snapshot));
  }

  subscribeNormalization(listener: (enabled: boolean) => void): () => void {
    this.normalizationListeners.add(listener);
    listener(this.normalizationEnabled);
    return () => this.normalizationListeners.delete(listener);
  }

  private notifyNormalization() {
    this.normalizationListeners.forEach((listener) => listener(this.normalizationEnabled));
  }

  // Hook the shared <audio> element into a Web Audio graph once so per-band
  // gain can be applied live. Safe to call multiple times with the same element.
  attach(audioElement: HTMLAudioElement) {
    if (this.attachedElement === audioElement || typeof window === 'undefined') {
      return;
    }

    const AudioContextCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) {
      console.warn('Web Audio API unavailable; equalizer disabled.');
      return;
    }

    try {
      this.attachedElement = audioElement;
      this.audioContext = new AudioContextCtor();
      this.sourceNode = this.audioContext.createMediaElementSource(audioElement);

      this.filters = BAND_FREQUENCIES.map((frequency) => {
        const filter = this.audioContext!.createBiquadFilter();
        filter.type = 'peaking';
        filter.frequency.value = frequency;
        filter.Q.value = 1;
        filter.gain.value = 0;
        return filter;
      });

      let node: AudioNode = this.sourceNode;
      for (const filter of this.filters) {
        node.connect(filter);
        node = filter;
      }

      // Normalization gain sits after the EQ, before the final output. It shares
      // this graph because only one MediaElementAudioSourceNode can ever be
      // attached to a given <audio> element for its lifetime.
      this.normalizationGainNode = this.audioContext.createGain();
      node.connect(this.normalizationGainNode);
      this.normalizationGainNode.connect(this.audioContext.destination);

      this.applyBandsToFilters();
      this.applyNormalizationGain();
    } catch (error) {
      console.warn('Failed to initialize equalizer audio graph:', error);
    }
  }

  private applyBandsToFilters() {
    if (this.filters.length === 0) return;
    this.filters.forEach((filter, index) => {
      filter.gain.value = this.settings.enabled ? (this.settings.bands[index] ?? 0) : 0;
    });
  }

  private applyNormalizationGain() {
    if (!this.normalizationGainNode) return;
    const gainDb = this.normalizationEnabled ? this.currentTrackGainDb : 0;
    this.normalizationGainNode.gain.value = Math.pow(10, gainDb / 20);
  }

  async setNormalizationEnabled(enabled: boolean) {
    this.normalizationEnabled = enabled;
    this.applyNormalizationGain();
    this.notifyNormalization();
    try {
      await storageService.setNormalizationEnabled(enabled);
    } catch (error) {
      console.warn('Failed to save normalization setting:', error);
    }
    void this.resumeContextIfNeeded();
  }

  isNormalizationEnabled(): boolean {
    return this.normalizationEnabled;
  }

  // Called by the player when a new track starts, with a gain (in dB) computed
  // from that track's analyzed loudness. Pass 0 to reset (e.g. analysis unavailable).
  setTrackGain(gainDb: number) {
    this.currentTrackGainDb = gainDb;
    this.applyNormalizationGain();
  }

  private async resumeContextIfNeeded() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch {
        // Will retry on the next user-gesture-triggered call.
      }
    }
  }

  private async persist() {
    try {
      await storageService.setEqualizerSettings(this.settings);
    } catch (error) {
      console.warn('Failed to save equalizer settings:', error);
    }
  }

  async setEnabled(enabled: boolean) {
    this.settings.enabled = enabled;
    this.applyBandsToFilters();
    this.notify();
    await this.persist();
    void this.resumeContextIfNeeded();
  }

  async setPreset(presetName: string) {
    const bands = EQUALIZER_PRESETS[presetName];
    if (!bands) return;
    this.settings.preset = presetName;
    this.settings.bands = [...bands];
    this.applyBandsToFilters();
    this.notify();
    await this.persist();
    void this.resumeContextIfNeeded();
  }

  async setBandGain(index: number, gainDb: number) {
    if (index < 0 || index >= this.settings.bands.length) return;
    const clamped = Math.max(MIN_GAIN_DB, Math.min(MAX_GAIN_DB, gainDb));
    this.settings.bands = this.settings.bands.map((value, i) => (i === index ? clamped : value));
    this.settings.preset = 'Custom';
    this.applyBandsToFilters();
    this.notify();
    await this.persist();
  }

  getSettings(): EqualizerSettings {
    return { ...this.settings, bands: [...this.settings.bands] };
  }
}

export const equalizerService = new EqualizerService();
