const colorCache = new Map<string, string | null>();

function toHex(n: number): string {
  return Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function lightenHex(hex: string, amount: number): string {
  const num = parseInt(hex.slice(1), 16);
  const r = (num >> 16) + Math.round(255 * amount);
  const g = ((num >> 8) & 0x00ff) + Math.round(255 * amount);
  const b = (num & 0x0000ff) + Math.round(255 * amount);
  return rgbToHex(r, g, b);
}

export function buildAccentGradient(hex: string): string {
  return `linear-gradient(135deg, ${hex} 0%, ${lightenHex(hex, 0.2)} 100%)`;
}

function computeDominantColorFromImage(img: HTMLImageElement): string | null {
  const canvas = document.createElement('canvas');
  const size = 48;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  let rVibrant = 0, gVibrant = 0, bVibrant = 0, vibrantCount = 0;
  let rAll = 0, gAll = 0, bAll = 0, allCount = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 128) continue;

    rAll += r; gAll += g; bAll += b; allCount++;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lightness = (max + min) / 2 / 255;
    const saturation = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));

    // Skip near-black, near-white, and washed-out (low-saturation) pixels so the
    // extracted color is a vibrant tone from the art rather than a muddy average.
    if (lightness < 0.08 || lightness > 0.92 || saturation < 0.15) {
      continue;
    }

    rVibrant += r; gVibrant += g; bVibrant += b; vibrantCount++;
  }

  if (vibrantCount > 0) {
    return rgbToHex(rVibrant / vibrantCount, gVibrant / vibrantCount, bVibrant / vibrantCount);
  }
  if (allCount > 0) {
    return rgbToHex(rAll / allCount, gAll / allCount, bAll / allCount);
  }
  return null;
}

export function extractDominantColor(imageUrl: string): Promise<string | null> {
  if (!imageUrl) {
    return Promise.resolve(null);
  }
  if (colorCache.has(imageUrl)) {
    return Promise.resolve(colorCache.get(imageUrl) ?? null);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      let color: string | null = null;
      try {
        color = computeDominantColorFromImage(img);
      } catch (error) {
        // Likely a tainted canvas from a cross-origin image without CORS headers;
        // fall back to the manually chosen accent color instead of crashing.
        console.warn('Failed to extract dominant color from artwork:', error);
      }
      colorCache.set(imageUrl, color);
      resolve(color);
    };

    img.onerror = () => {
      colorCache.set(imageUrl, null);
      resolve(null);
    };

    img.src = imageUrl;
  });
}
