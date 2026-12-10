import localforage from 'localforage';

const webAudioStore = localforage.createInstance({
  name: 'ember-web-audio',
  storeName: 'audio_blobs'
});

/** Persist a web-selected audio File/Blob by song ID so playback works across sessions. */
export async function saveWebAudioBlob(songId: string, blob: Blob): Promise<void> {
  await webAudioStore.setItem(songId, blob);
}

/** Retrieve a persisted web audio Blob by song ID, or null if not stored. */
export async function getWebAudioBlob(songId: string): Promise<Blob | null> {
  const blob = await webAudioStore.getItem<Blob>(songId);
  return blob ?? null;
}

/** Read the duration (in seconds) of a local audio Blob/File using an offscreen Audio element. */
export function getWebAudioDuration(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    let settled = false;

    const finish = (duration: number) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      audio.src = '';
      URL.revokeObjectURL(objectUrl);
      resolve(Number.isFinite(duration) && duration > 0 ? Math.round(duration) : 0);
    };

    const timer = setTimeout(() => finish(0), 3000);
    audio.preload = 'metadata';
    audio.addEventListener('loadedmetadata', () => finish(audio.duration));
    audio.addEventListener('error', () => finish(0));
    audio.src = objectUrl;
  });
}
