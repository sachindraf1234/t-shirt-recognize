export type CaptionCategory =
  | 'all'
  | 'animated'
  | 'premium'
  | 'karaoke'
  | 'keywords'
  | 'box'
  | 'duo'
  | 'glow'
  | 'bold'
  | 'minimal'
  | 'serif'
  | 'script'
  | 'trending'
  | 'brand';

export interface CaptionStylePreset {
  id: string;
  name: string;
  category: Exclude<CaptionCategory, 'all'>;
  tags: CaptionCategory[];
  baseColor: string;
  accentColor: string;
  accentGradient?: [string, string];
  glowColor?: string;
  boxColor?: string;
  boxRadius?: number;
  outlineColor?: string;
  fontFamily: string;
  uppercase: boolean;
  italic?: boolean;
  accentItalic?: boolean;
  accentIndex: number; // which word index gets emphasized (e.g. 1 = "EVERY", -1 = last word)
  layout: 'one-block' | 'two-line';
}

export const CAPTION_CATEGORIES: CaptionCategory[] = [
  'all',
  'animated',
  'premium',
  'karaoke',
  'keywords',
  'box',
  'duo',
  'glow',
  'bold',
  'minimal',
  'serif',
  'script',
  'trending',
  'brand',
];

export const CAPTION_STYLES: CaptionStylePreset[] = [
  {
    id: 'bunny-sunset',
    name: 'Bunny Sunset',
    category: 'brand',
    tags: ['brand', 'animated', 'premium', 'trending'],
    baseColor: '#ffffff',
    accentColor: '#ff7a18',
    accentGradient: ['#ff8a00', '#e52e71'],
    glowColor: '#7c3aed',
    fontFamily: 'Inter, sans-serif',
    uppercase: true,
    accentIndex: 0,
    layout: 'two-line',
  },
  {
    id: 'hormozi-yellow',
    name: 'Hormozi Yellow',
    category: 'karaoke',
    tags: ['karaoke', 'bold', 'trending', 'animated'],
    baseColor: '#ffffff',
    accentColor: '#fde047',
    outlineColor: '#000000',
    fontFamily: 'Impact, "Arial Black", sans-serif',
    uppercase: true,
    accentIndex: 1,
    layout: 'two-line',
  },
  {
    id: 'team-green-box',
    name: 'Team Green Box',
    category: 'box',
    tags: ['box', 'keywords', 'minimal'],
    baseColor: '#ffffff',
    accentColor: '#ffffff',
    boxColor: '#22c55e',
    boxRadius: 8,
    fontFamily: 'Inter, sans-serif',
    uppercase: false,
    accentIndex: 1,
    layout: 'one-block',
  },
  {
    id: 'take-the-chance',
    name: 'Take The Chance',
    category: 'duo',
    tags: ['duo', 'keywords', 'bold'],
    baseColor: '#ffffff',
    accentColor: '#ef4444',
    fontFamily: 'Inter, sans-serif',
    uppercase: false,
    accentIndex: -1,
    layout: 'two-line',
  },
  {
    id: 'ignite-red-glow',
    name: 'Ignite Red Glow',
    category: 'duo',
    tags: ['duo', 'glow', 'trending'],
    baseColor: '#ffffff',
    accentColor: '#ff2e2e',
    glowColor: '#ef4444',
    fontFamily: 'Inter, sans-serif',
    uppercase: false,
    accentIndex: -1,
    layout: 'two-line',
  },
  {
    id: 'serif-idea',
    name: 'Serif Idea',
    category: 'duo',
    tags: ['duo', 'serif', 'premium'],
    baseColor: '#ffffff',
    accentColor: '#f59e0b',
    fontFamily: 'Georgia, "Times New Roman", serif',
    uppercase: false,
    italic: true,
    accentItalic: true,
    accentIndex: -1,
    layout: 'two-line',
  },
  {
    id: 'lime-unlimited',
    name: 'Lime Unlimited',
    category: 'duo',
    tags: ['duo', 'glow', 'karaoke'],
    baseColor: '#ffffff',
    accentColor: '#a3e635',
    glowColor: '#84cc16',
    fontFamily: 'Inter, sans-serif',
    uppercase: false,
    italic: true,
    accentIndex: -1,
    layout: 'two-line',
  },
  {
    id: 'cyan-script-tip',
    name: 'Cyan Script Tip',
    category: 'duo',
    tags: ['duo', 'script', 'keywords'],
    baseColor: '#ffffff',
    accentColor: '#22d3ee',
    glowColor: '#0891b2',
    fontFamily: '"Brush Script MT", Georgia, serif',
    uppercase: false,
    accentItalic: true,
    accentIndex: -1,
    layout: 'two-line',
  },
  {
    id: 'neon-pink',
    name: 'Neon Pink',
    category: 'glow',
    tags: ['glow', 'trending', 'animated'],
    baseColor: '#ffffff',
    accentColor: '#f472b6',
    glowColor: '#ec4899',
    fontFamily: 'Inter, sans-serif',
    uppercase: false,
    accentIndex: 1,
    layout: 'two-line',
  },
  {
    id: 'cyan-grind',
    name: 'Cyan Grind',
    category: 'glow',
    tags: ['glow', 'bold', 'premium'],
    baseColor: '#67e8f9',
    accentColor: '#ffffff',
    glowColor: '#06b6d4',
    fontFamily: 'Impact, "Arial Narrow", sans-serif',
    uppercase: true,
    accentIndex: 1,
    layout: 'two-line',
  },
  {
    id: 'glass-pill',
    name: 'Glass Pill',
    category: 'box',
    tags: ['box', 'minimal', 'premium'],
    baseColor: '#ffffff',
    accentColor: '#ffffff',
    boxColor: 'rgba(148, 163, 184, 0.36)',
    boxRadius: 14,
    fontFamily: 'Inter, sans-serif',
    uppercase: false,
    accentIndex: -1,
    layout: 'two-line',
  },
  {
    id: 'mixed-italic',
    name: 'Mixed Italic',
    category: 'duo',
    tags: ['duo', 'minimal', 'serif'],
    baseColor: '#e2e8f0',
    accentColor: '#ffffff',
    fontFamily: 'Inter, sans-serif',
    uppercase: false,
    accentItalic: true,
    accentIndex: -1,
    layout: 'two-line',
  },
  {
    id: 'golden-serif',
    name: 'Golden Serif',
    category: 'serif',
    tags: ['serif', 'premium', 'minimal'],
    baseColor: '#fbbf24',
    accentColor: '#fde68a',
    fontFamily: 'Georgia, "Times New Roman", serif',
    uppercase: false,
    accentIndex: 0,
    layout: 'one-block',
  },
  {
    id: 'big-challenge',
    name: 'Big Challenge',
    category: 'bold',
    tags: ['bold', 'minimal'],
    baseColor: '#ffffff',
    accentColor: '#ffffff',
    fontFamily: 'Impact, "Arial Black", sans-serif',
    uppercase: true,
    accentIndex: -1,
    layout: 'two-line',
  },
  {
    id: 'gold-boost',
    name: 'Gold Boost',
    category: 'duo',
    tags: ['duo', 'bold', 'glow'],
    baseColor: '#ffffff',
    accentColor: '#fbbf24',
    glowColor: '#d97706',
    fontFamily: 'Inter, sans-serif',
    uppercase: true,
    accentIndex: -1,
    layout: 'two-line',
  },
];
