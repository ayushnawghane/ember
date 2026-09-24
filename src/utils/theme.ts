import { lightenHex } from '@/services/colorExtractionService';

function hexToRgbString(hex: string): string {
  const num = parseInt(hex.slice(1), 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  return `${r}, ${g}, ${b}`;
}

/**
 * Pushes the chosen accent color onto :root as CSS custom properties, so
 * every page's CSS (which reads --ion-color-primary / --ember-accent-*
 * rather than hardcoding a color) re-themes live when the user picks a
 * different accent in Settings, instead of only the handful of components
 * that read accentColor.value directly via inline styles.
 */
export function applyAccentTheme(hex: string, gradient: string): void {
  const root = document.documentElement.style;
  const shade = lightenHex(hex, -0.12);
  const tint = lightenHex(hex, 0.2);

  root.setProperty('--ion-color-primary', hex);
  root.setProperty('--ion-color-primary-rgb', hexToRgbString(hex));
  root.setProperty('--ion-color-primary-shade', shade);
  root.setProperty('--ion-color-primary-tint', tint);

  root.setProperty('--ember-accent', hex);
  root.setProperty('--ember-accent-dim', shade);
  root.setProperty('--ember-accent-bright', tint);
  root.setProperty('--ember-gradient-accent', gradient);
}
