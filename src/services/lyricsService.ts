import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import type { Song } from '@/types';

export interface LyricLine {
  time: number; // seconds; -1 when the line has no sync timestamp
  text: string;
}

const lyricsCache = new Map<string, LyricLine[] | null>();

const TIME_TAG_REGEX = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

export function parseLRC(content: string): LyricLine[] {
  const timed: LyricLine[] = [];
  const plain: LyricLine[] = [];

  for (const rawLine of content.split(/\r?\n/)) {
    const matches = Array.from(rawLine.matchAll(TIME_TAG_REGEX));
    const text = rawLine.replace(TIME_TAG_REGEX, '').trim();

    if (matches.length > 0) {
      if (!text) continue;
      for (const match of matches) {
        const minutes = parseInt(match[1], 10);
        const seconds = parseInt(match[2], 10);
        const fraction = match[3] ? Number(`0.${match[3]}`) : 0;
        timed.push({ time: minutes * 60 + seconds + fraction, text });
      }
    } else if (text) {
      plain.push({ time: -1, text });
    }
  }

  if (timed.length > 0) {
    return timed.sort((a, b) => a.time - b.time);
  }
  return plain;
}

function toLrcPath(path: string): string {
  const withoutQuery = path.split('?')[0];
  const dotIndex = withoutQuery.lastIndexOf('.');
  const base = dotIndex > 0 ? withoutQuery.slice(0, dotIndex) : withoutQuery;
  return `${base}.lrc`;
}

function toExternalStorageRelativePath(path: string): string | null {
  const normalized = path.replace(/\\/g, '/');
  const emulatedPrefix = '/storage/emulated/0/';
  const sdcardPrefix = '/sdcard/';

  if (normalized.startsWith(emulatedPrefix)) {
    return normalized.slice(emulatedPrefix.length);
  }
  if (normalized.startsWith(sdcardPrefix)) {
    return normalized.slice(sdcardPrefix.length);
  }
  return null;
}

async function readTextFile(path: string): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) {
    // Web-scanned files only exist as in-memory File objects with no durable
    // filesystem handle, so there is nothing to look a sibling .lrc file up from.
    return null;
  }

  const attempts: Array<{ path: string; directory?: Directory }> = [{ path }];
  const relative = toExternalStorageRelativePath(path);
  if (relative) {
    attempts.push({ path: relative, directory: Directory.ExternalStorage });
  }

  for (const attempt of attempts) {
    try {
      const result = await Filesystem.readFile({ ...attempt, encoding: Encoding.UTF8 });
      if (typeof result.data === 'string') {
        return result.data;
      }
    } catch {
      // Try the next candidate path.
    }
  }

  return null;
}

export async function getLyricsForSong(song: Song): Promise<LyricLine[] | null> {
  if (lyricsCache.has(song.id)) {
    return lyricsCache.get(song.id) ?? null;
  }

  let sourcePath = song.path.trim();

  // SAF content:// URIs don't have a resolvable sibling path; skip the lookup.
  if (!sourcePath || sourcePath.startsWith('content://')) {
    lyricsCache.set(song.id, null);
    return null;
  }

  if (sourcePath.startsWith('file://')) {
    sourcePath = sourcePath.replace('file://', '');
  }

  const content = await readTextFile(toLrcPath(sourcePath));
  const parsed = content ? parseLRC(content) : null;
  const result = parsed && parsed.length > 0 ? parsed : null;

  lyricsCache.set(song.id, result);
  return result;
}
