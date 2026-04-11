export interface RGB {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.replace('#', ''), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex({ r, g, b }: RGB): string {
  return '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('');
}

function lerp(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function lerpColor(c1: RGB, c2: RGB, t: number): RGB {
  return {
    r: lerp(c1.r, c2.r, t),
    g: lerp(c1.g, c2.g, t),
    b: lerp(c1.b, c2.b, t),
  };
}

// Claude-derived palette
const DEEP_BG = hexToRgb('#1A1410');
const WARM_GRAY = hexToRgb('#EEEBE5');
const CREAM = hexToRgb('#FAF6F1');

// Text: brighter in dark mode for better contrast
const TEXT_LIGHT = hexToRgb('#D4C4B0');
const TEXT_DARK = hexToRgb('#3D3029');

// Bubbles: more contrast against dark background
const AI_BUBBLE_DARK = hexToRgb('#352A24');
const AI_BUBBLE_LIGHT = hexToRgb('#F5EDE8');

const USER_BUBBLE_DARK = hexToRgb('#302520');
const USER_BUBBLE_LIGHT = hexToRgb('#F0EAE4');

export interface ThemeColors {
  bgColor: string;
  textColor: string;
  aiBubbleBg: string;
  aiBorderColor: string;
  aiBorderOpacity: number;
  userBubbleBg: string;
  inputBg: string;
  inputBorder: string;
  placeholderColor: string;
  depthBarOpacity: number;
}

export function interpolateTheme(phase: number): ThemeColors {
  const t = Math.max(0, Math.min(1, phase));

  // Background: deep -> warm-gray (0-0.5) -> cream (0.5-1.0)
  let bg: RGB;
  if (t < 0.5) {
    bg = lerpColor(DEEP_BG, WARM_GRAY, t / 0.5);
  } else {
    bg = lerpColor(WARM_GRAY, CREAM, (t - 0.5) / 0.5);
  }

  const textRgb = lerpColor(TEXT_LIGHT, TEXT_DARK, t);
  const aiBubble = lerpColor(AI_BUBBLE_DARK, AI_BUBBLE_LIGHT, t);
  const userBubble = lerpColor(USER_BUBBLE_DARK, USER_BUBBLE_LIGHT, t);

  const borderOpacity = 0.25 + 0.75 * t;

  const inputBg = t < 0.5
    ? `rgba(217,119,87,${(0.04 + 0.02 * t).toFixed(3)})`
    : rgbToHex(lerpColor(hexToRgb('#F0EAE4'), hexToRgb('#FFFFFF'), (t - 0.5) / 0.5));
  const inputBorder = `rgba(217,119,87,${(0.1 + 0.1 * t).toFixed(3)})`;

  return {
    bgColor: rgbToHex(bg),
    textColor: rgbToHex(textRgb),
    aiBubbleBg: rgbToHex(aiBubble),
    aiBorderColor: `rgba(217,119,87,${borderOpacity.toFixed(3)})`,
    aiBorderOpacity: borderOpacity,
    userBubbleBg: rgbToHex(userBubble),
    inputBg,
    inputBorder,
    placeholderColor: rgbToHex(lerpColor(hexToRgb('#8A7A6A'), hexToRgb('#B0A090'), t)),
    depthBarOpacity: 0.5 + 0.3 * t,
  };
}

export function getPlaceholder(phase: number): string {
  if (phase < 0.3) return '写下你的想法… / Share your thoughts...';
  if (phase < 0.7) return '继续深入… / Go deeper...';
  return '在宁静中… / In stillness...';
}
