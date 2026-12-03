export type ViewMode = 'pattern' | 'split' | '3d';
export type PatternSide = 'outside' | 'inside';
export type CameraPreset = 'front' | 'back' | 'side';
export type UnitType = 'mm' | 'cm' | 'in';
export type ToolType = 'select' | 'hand' | 'image' | 'text' | 'shape';
export type InspectorTab = 'design' | 'scene';

export type GarmentCategory = 'All' | 'T-shirts' | 'Polo' | 'Shirts' | 'Hoodies' | 'Sport';

export type GarmentId =
  | 'tee-flat'
  | 'tee-draped'
  | 'tee-body'
  | 'tee-oversize-flat'
  | 'tee-vneck-flat'
  | 'tee-women-flat'
  | 'polo-flat'
  | 'shirt-short-sleeve'
  | 'tee-longsleeve-flat'
  | 'hoodie-flat'
  | 'jersey-sport';

export interface GarmentSpec {
  id: GarmentId;
  name: string;
  subtitle: string;
  category: Exclude<GarmentCategory, 'All'>;
  tier: 'Free' | 'Basic' | 'Pro';
  bodyWidthCm: number;
  bodyLengthCm: number;
  shoulderDrop: number;
  sleeveLengthRatio: number; // relative to standard short sleeve
  sleeveAngleDeg: number;
  neckline: 'crew' | 'vneck' | 'polo' | 'hoodie';
  fit: 'flat' | 'draped' | 'body' | 'oversize' | 'women';
  hasHood?: boolean;
  hasPocket?: boolean;
  hasCollar?: boolean;
  hasMeshPanels?: boolean;
}

export type PieceId =
  | 'front'
  | 'back'
  | 'leftSleeve'
  | 'rightSleeve'
  | 'neckRibFront'
  | 'neckRibBack'
  | 'backInside'
  | 'frontInside';

export interface DesignLayer {
  id: string;
  name: string;
  type: 'image' | 'text' | 'shape';
  side: PatternSide;
  pieceId: PieceId;
  visible: boolean;
  /** Normalized position 0..1 within target piece bounding box (0.5 = center) */
  x: number;
  y: number;
  /** Normalized width relative to piece width (0..1) */
  width: number;
  /** Aspect ratio height/width */
  aspect: number;
  rotation: number;
  opacity: number;
  builtinKind?: 'build-it' | 'brand-mark';
  imageUrl?: string;
  text?: string;
  fontFamily?: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  shapeKind?: 'rect' | 'circle' | 'triangle';
}

export type WashType = 'None' | 'Vintage Wash' | 'Enzyme Wash' | 'Acid Wash';
export type MaterialType =
  | 'Cotton'
  | 'Heavy Cotton'
  | 'Interlock'
  | 'Sport Knit'
  | 'Piqué'
  | 'Fleece / Terry';

export interface FabricSettings {
  color: string;
  gradientEnabled: boolean;
  gradientColor2: string;
  gradientAngle: number;
  wash: WashType;
  material: MaterialType;
  foldShadowsAO: boolean;
  fabricWrinkles: boolean;
  wrinkles: number; // 0..1
  texture: number; // 0..1
  knitSize: number; // 1..6
  brightness: number; // 0.5..1.5
  contrast: number; // 0.5..1.5
  keyLightIntensity: number; // 0.2..2.0
  keyLightAngle: number; // -180..180
}

export type BackdropLightType =
  | 'Leaf shadows'
  | 'Window blinds'
  | 'Soft studio'
  | 'Spotlight'
  | 'None';

export type LabelShapeType = 'Small woven' | 'Wide woven' | 'Square' | 'Printed';

export interface SceneSettings {
  studioHDRI: boolean;
  hdriIntensity: number; // 0..2
  hdriRotation: number; // 0..360
  studioBackdrop: boolean;
  shadowOnBackdrop: boolean;
  backdropColor: string;
  backdropLight: BackdropLightType;
  invertLight: boolean;
  backdropBrightness: number; // 0.5..1.5
  backdropContrast: number; // 0.5..1.5
  showHanger: boolean;
  hangerColor: string;
  neckLabel: boolean;
  labelShape: LabelShapeType;
  labelColor: string;
  autoRotate3D: boolean;
  patternMarkings: boolean;
}

export interface StudioState {
  garmentId: GarmentId;
  layers: DesignLayer[];
  fabric: FabricSettings;
  scene: SceneSettings;
}

export const GARMENT_CATALOG: GarmentSpec[] = [
  {
    id: 'tee-flat',
    name: 'T-SHIRT FLAT',
    subtitle: "Men's Crew neck",
    category: 'T-shirts',
    tier: 'Free',
    bodyWidthCm: 53,
    bodyLengthCm: 73,
    shoulderDrop: 0.08,
    sleeveLengthRatio: 1.0,
    sleeveAngleDeg: 32,
    neckline: 'crew',
    fit: 'flat',
  },
  {
    id: 'tee-draped',
    name: 'T-SHIRT DRAPED',
    subtitle: "Men's Crew neck",
    category: 'T-shirts',
    tier: 'Basic',
    bodyWidthCm: 53,
    bodyLengthCm: 73,
    shoulderDrop: 0.1,
    sleeveLengthRatio: 1.02,
    sleeveAngleDeg: 40,
    neckline: 'crew',
    fit: 'draped',
  },
  {
    id: 'tee-body',
    name: 'T-SHIRT ON BODY',
    subtitle: "Men's Crew neck",
    category: 'T-shirts',
    tier: 'Basic',
    bodyWidthCm: 53,
    bodyLengthCm: 73,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 0.98,
    sleeveAngleDeg: 36,
    neckline: 'crew',
    fit: 'body',
  },
  {
    id: 'tee-oversize-flat',
    name: 'T-SHIRT FLAT',
    subtitle: 'Oversize Crew neck',
    category: 'T-shirts',
    tier: 'Basic',
    bodyWidthCm: 61,
    bodyLengthCm: 77,
    shoulderDrop: 0.12,
    sleeveLengthRatio: 1.25,
    sleeveAngleDeg: 34,
    neckline: 'crew',
    fit: 'oversize',
  },
  {
    id: 'tee-vneck-flat',
    name: 'T-SHIRT FLAT',
    subtitle: "Men's V-neck",
    category: 'T-shirts',
    tier: 'Basic',
    bodyWidthCm: 52,
    bodyLengthCm: 72,
    shoulderDrop: 0.08,
    sleeveLengthRatio: 0.96,
    sleeveAngleDeg: 32,
    neckline: 'vneck',
    fit: 'flat',
  },
  {
    id: 'tee-women-flat',
    name: 'T-SHIRT FLAT',
    subtitle: "Women's Crew neck",
    category: 'T-shirts',
    tier: 'Basic',
    bodyWidthCm: 46,
    bodyLengthCm: 65,
    shoulderDrop: 0.07,
    sleeveLengthRatio: 0.8,
    sleeveAngleDeg: 34,
    neckline: 'crew',
    fit: 'women',
  },
  {
    id: 'polo-flat',
    name: 'POLO SHIRT FLAT',
    subtitle: "Men's Piqué Collar",
    category: 'Polo',
    tier: 'Pro',
    bodyWidthCm: 54,
    bodyLengthCm: 74,
    shoulderDrop: 0.08,
    sleeveLengthRatio: 1.0,
    sleeveAngleDeg: 30,
    neckline: 'polo',
    fit: 'flat',
    hasCollar: true,
  },
  {
    id: 'shirt-short-sleeve',
    name: 'SHORT SLEEVE SHIRT',
    subtitle: "Men's Button-up",
    category: 'Shirts',
    tier: 'Pro',
    bodyWidthCm: 55,
    bodyLengthCm: 75,
    shoulderDrop: 0.08,
    sleeveLengthRatio: 1.05,
    sleeveAngleDeg: 30,
    neckline: 'polo',
    fit: 'body',
    hasCollar: true,
  },
  {
    id: 'tee-longsleeve-flat',
    name: 'LONG SLEEVE TEE',
    subtitle: "Men's Relaxed fit",
    category: 'T-shirts',
    tier: 'Pro',
    bodyWidthCm: 55,
    bodyLengthCm: 74,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 2.35,
    sleeveAngleDeg: 38,
    neckline: 'crew',
    fit: 'flat',
  },
  {
    id: 'hoodie-flat',
    name: 'HOODIE FLAT',
    subtitle: "Men's Heavy Fleece",
    category: 'Hoodies',
    tier: 'Pro',
    bodyWidthCm: 60,
    bodyLengthCm: 74,
    shoulderDrop: 0.1,
    sleeveLengthRatio: 2.3,
    sleeveAngleDeg: 38,
    neckline: 'hoodie',
    fit: 'flat',
    hasHood: true,
    hasPocket: true,
  },
  {
    id: 'jersey-sport',
    name: 'SPORT JERSEY',
    subtitle: "Men's Long sleeve mesh",
    category: 'Sport',
    tier: 'Pro',
    bodyWidthCm: 54,
    bodyLengthCm: 75,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 2.28,
    sleeveAngleDeg: 34,
    neckline: 'vneck',
    fit: 'body',
    hasMeshPanels: true,
  },
];

export const FABRIC_SWATCHES = [
  '#f0ece1', // Cream
  '#ffffff', // White
  '#171819', // Black
  '#222c3f', // Navy
  '#446b4b', // Sage Forest Green (default)
  '#7c2429', // Burgundy
  '#c6ae87', // Sand
  '#9ab3c7', // Powder Blue
  '#dfa2a7', // Blush Pink
  '#767a7d', // Slate Gray
];

export const BACKDROP_SWATCHES = [
  // Row 1
  '#f2f2ed',
  '#ffffff',
  '#eae2cf',
  '#c8beac',
  '#c4d0c1',
  '#d3dde6',
  '#e4d0cd',
  // Row 2
  '#8c8e90',
  '#4b4e50',
  '#da6b1d',
  '#352348',
  '#222426',
  '#ebe2ce',
  '#8c1c20',
  // Row 3
  '#5d7b63', // Sage backdrop (matches screenshots)
  '#ffffff',
  '#cba042',
];

export const HANGER_SWATCHES = [
  '#f3f3f1',
  '#23211f',
  '#c19a6b',
  '#6e4b30',
  '#a6aaae',
  '#d2ab48',
];

export const LABEL_SWATCHES = ['#f5f5f3', '#ece2ce', '#171819'];

export const FACTORY_STUDIO_STATE: StudioState = {
  garmentId: 'tee-flat',
  layers: [
    {
      id: 'layer-inside-brand',
      name: 'BlankBuilder',
      type: 'image',
      side: 'inside',
      pieceId: 'backInside',
      visible: true,
      x: 0.5,
      y: 0.11,
      width: 0.24,
      aspect: 0.25,
      rotation: 0,
      opacity: 1,
      builtinKind: 'brand-mark',
      color: '#ffffff',
    },
    {
      id: 'layer-sleeve-brand',
      name: 'BlankBuilder',
      type: 'image',
      side: 'outside',
      pieceId: 'leftSleeve',
      visible: true,
      x: 0.5,
      y: 0.84,
      width: 0.34,
      aspect: 0.25,
      rotation: 0,
      opacity: 1,
      builtinKind: 'brand-mark',
      color: '#ffffff',
    },
    {
      id: 'layer-front-buildit',
      name: 'BUILD IT. NOT GENERATE IT.',
      type: 'image',
      side: 'outside',
      pieceId: 'front',
      visible: true,
      x: 0.5,
      y: 0.36,
      width: 0.54,
      aspect: 0.82,
      rotation: 0,
      opacity: 1,
      builtinKind: 'build-it',
      color: '#f7f8f6',
    },
  ],
  fabric: {
    color: '#446b4b',
    gradientEnabled: false,
    gradientColor2: '#233c29',
    gradientAngle: 180,
    wash: 'None',
    material: 'Cotton',
    foldShadowsAO: true,
    fabricWrinkles: true,
    wrinkles: 0.5,
    texture: 0.5,
    knitSize: 3,
    brightness: 1.0,
    contrast: 1.0,
    keyLightIntensity: 1.05,
    keyLightAngle: 35,
  },
  scene: {
    studioHDRI: true,
    hdriIntensity: 1.15,
    hdriRotation: 38,
    studioBackdrop: true,
    shadowOnBackdrop: false,
    backdropColor: '#5d7b63',
    backdropLight: 'Leaf shadows',
    invertLight: false,
    backdropBrightness: 1.0,
    backdropContrast: 1.0,
    showHanger: true,
    hangerColor: '#f3f3f1',
    neckLabel: false,
    labelShape: 'Small woven',
    labelColor: '#f5f5f3',
    autoRotate3D: false,
    patternMarkings: true,
  },
};
