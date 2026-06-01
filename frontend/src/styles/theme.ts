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

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function relativeLuminance({ r, g, b }: RGB): number {
  const channel = (value: number) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(c1: RGB, c2: RGB): number {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

function readableText(bg: RGB, light: RGB, dark: RGB): RGB {
  return contrastRatio(bg, light) >= contrastRatio(bg, dark) ? light : dark;
}

// Claude-inspired palette: warm paper, charcoal ink, restrained clay accent.
const DEEP_BG = hexToRgb('#1E1915');
const MID_BG = hexToRgb('#EFE7DA');
const CREAM = hexToRgb('#FBF6ED');

const INK_LIGHT = hexToRgb('#F7EFE3');
const INK_DARK = hexToRgb('#2D2723');
const INK_MUTED_DARK = hexToRgb('#6F6258');
const INK_MUTED_LIGHT = hexToRgb('#CDBFAE');

const AI_BUBBLE_DARK = hexToRgb('#2C2520');
const AI_BUBBLE_LIGHT = hexToRgb('#FFF8ED');

const USER_BUBBLE_DARK = hexToRgb('#5A4B43');
const USER_BUBBLE_LIGHT = hexToRgb('#73665E');
const INPUT_DARK = hexToRgb('#29221E');
const INPUT_LIGHT = hexToRgb('#FFF8EF');

export interface ThemeColors {
  bgColor: string;
  textColor: string;
  aiBubbleBg: string;
  aiTextColor: string;
  aiBorderColor: string;
  aiBorderOpacity: number;
  userBubbleBg: string;
  userTextColor: string;
  inputBg: string;
  inputBorder: string;
  inputTextColor: string;
  placeholderColor: string;
  depthBarOpacity: number;
}

export function interpolateTheme(phase: number): ThemeColors {
  const t = clamp01(phase);

  // Background: deep charcoal -> warm paper -> soft cream.
  let bg: RGB;
  if (t < 0.5) {
    bg = lerpColor(DEEP_BG, MID_BG, smoothstep(0, 1, t / 0.5));
  } else {
    bg = lerpColor(MID_BG, CREAM, smoothstep(0, 1, (t - 0.5) / 0.5));
  }

  const pageText = readableText(bg, INK_LIGHT, INK_DARK);
  const aiBubble = lerpColor(AI_BUBBLE_DARK, AI_BUBBLE_LIGHT, smoothstep(0.14, 0.42, t));
  const userBubble = lerpColor(USER_BUBBLE_DARK, USER_BUBBLE_LIGHT, smoothstep(0.12, 1, t));
  const inputBgRgb = lerpColor(INPUT_DARK, INPUT_LIGHT, smoothstep(0.24, 0.34, t));

  const aiText = readableText(aiBubble, INK_LIGHT, INK_DARK);
  const userText = readableText(userBubble, INK_LIGHT, INK_DARK);
  const inputText = readableText(inputBgRgb, INK_LIGHT, INK_DARK);
  const placeholder = readableText(bg, INK_MUTED_LIGHT, INK_MUTED_DARK);

  const borderOpacity = 0.45 + 0.35 * t;
  const inputBorderOpacity = 0.22 + 0.18 * t;

  return {
    bgColor: rgbToHex(bg),
    textColor: rgbToHex(pageText),
    aiBubbleBg: rgbToHex(aiBubble),
    aiTextColor: rgbToHex(aiText),
    aiBorderColor: `rgba(217,119,87,${borderOpacity.toFixed(3)})`,
    aiBorderOpacity: borderOpacity,
    userBubbleBg: rgbToHex(userBubble),
    userTextColor: rgbToHex(userText),
    inputBg: rgbToHex(inputBgRgb),
    inputBorder: `rgba(201,100,66,${inputBorderOpacity.toFixed(3)})`,
    inputTextColor: rgbToHex(inputText),
    placeholderColor: rgbToHex(placeholder),
    depthBarOpacity: 0.58 + 0.22 * t,
  };
}

export function getPlaceholder(phase: number): string {
  if (phase < 0.3) return '写下你的想法… / Share your thoughts...';
  if (phase < 0.7) return '继续深入… / Go deeper...';
  return '在宁静中… / In stillness...';
}
