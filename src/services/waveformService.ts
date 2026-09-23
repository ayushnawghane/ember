export interface WaveformResult {
  peaks: number[]; // normalized 0-1 values
  isReal: boolean;
}

const BAR_COUNT = 60;
const waveformCache = new Map<string, WaveformResult>();

// Deterministic pseudo-waveform seeded from the song id, so the same song
// always renders the same shape even though it isn't derived from real audio.
function seededPeaks(seed: string, count: number): number[] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (Math.imul(31, hash) + seed.charCodeAt(i)) | 0;
  }
  let state = hash >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  const peaks: number[] = [];
  let prev = 0.5;
  for (let i = 0; i < count; i++) {
    const delta = (next() - 0.5) * 0.6;
    prev = Math.min(1, Math.max(0.15, prev + delta));
    peaks.push(prev);
  }
  return peaks;
}

async function decodeRealPeaks(audioUrl: string, barCount: number): Promise<number[] | null> {
  let audioContext: AudioContext | null = null;
  try {
    const response = await fetch(audioUrl);
    if (!response.ok) return null;

    const arrayBuffer = await response.arrayBuffer();
    const AudioContextCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return null;

    audioContext = new AudioContextCtor();
    const decoded = await audioContext.decodeAudioData(arrayBuffer);
    const channelData = decoded.getChannelData(0);
    const blockSize = Math.floor(channelData.length / barCount);
    if (blockSize <= 0) return null;

    const rawPeaks: number[] = [];
    let maxPeak = 0;
    for (let i = 0; i < barCount; i++) {
      const start = i * blockSize;
      let sum = 0;
      for (let j = 0; j < blockSize; j++) {
        sum += Math.abs(channelData[start + j] || 0);
      }
      const avg = sum / blockSize;
      rawPeaks.push(avg);
      if (avg > maxPeak) maxPeak = avg;
    }

    if (maxPeak <= 0) return null;
    return rawPeaks.map((p) => Math.min(1, Math.max(0.06, p / maxPeak)));
  } catch (error) {
    console.warn('Falling back to a generated waveform (real decode failed):', error);
    return null;
  } finally {
    void audioContext?.close();
  }
}

export async function getWaveform(songId: string, audioUrl: string | null): Promise<WaveformResult> {
  const cached = waveformCache.get(songId);
  if (cached) return cached;

  const realPeaks = audioUrl ? await decodeRealPeaks(audioUrl, BAR_COUNT) : null;

  const result: WaveformResult = realPeaks
    ? { peaks: realPeaks, isReal: true }
    : { peaks: seededPeaks(songId, BAR_COUNT), isReal: false };

  waveformCache.set(songId, result);
  return result;
}
