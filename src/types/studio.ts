export type ViewMode = 'pattern' | 'split' | '3d' | 'captions';
export type PatternSide = 'outside' | 'inside';
export type CameraPreset = 'front' | 'back' | 'side';
export type UnitType = 'mm' | 'cm' | 'in';
export type ToolType = 'select' | 'hand' | 'image' | 'text' | 'shape';
export type InspectorTab = 'design' | 'scene' | 'captions';

export type GarmentCategory =
  | 'All'
  | 'T-shirts'
  | 'Polo'
  | 'Shirts'
  | 'Hoodies'
  | 'Motocross';

export type GarmentId =
  | 'tee-t12'
  | 'tee-t5'
  | 'tee-t12-body'
  | 'tee-women-1'
  | 'tee-women-body'
  | 'tee-oversize-flat'
  | 'tee-oversize-1'
  | 'tee-oversize-body'
  | 'tee-vneck-flat'
  | 'tee-vneck'
  | 'tee-vneck-body'
  | 'tee-hockey'
  | 'polo-flat'
  | 'polo'
  | 'polo-body'
  | 'shirt-short-sleeve'
  | 'tee-longsleeve-hanger'
  | 'tee-longsleeve'
  | 'tee-longsleeve-bent'
  | 'tee-longsleeve-down'
  | 'hoodie-flat'
  | 'hoodie'
  | 'hoodie-body'
  | 'hoodie-body-down'
  | 'hoodie-body-bent'
  | 'tee-jersey-moto'
  | 'tee-jersey-moto-bent'
  | 'tee-jersey-moto-down'
  | 'moto-gloves'
  | 'moto-pants';

export type GarmentKind = 'top' | 'pants' | 'gloves';
export type ArmPose = 'out' | 'down' | 'bent';

export interface GarmentSpec {
  id: GarmentId;
  name: string;
  subtitle: string;
  category: Exclude<GarmentCategory, 'All'>;
  tier: 'Free' | 'Basic' | 'Pro';
  kind: GarmentKind;
  bodyWidthCm: number;
  bodyLengthCm: number;
  shoulderDrop: number;
  sleeveLengthRatio: number;
  sleeveAngleDeg: number;
  armPose: ArmPose;
  neckline: 'crew' | 'vneck' | 'polo' | 'hoodie';
  fit: 'flat' | 'draped' | 'body' | 'oversize' | 'women';
  hasHood?: boolean;
  hasPocket?: boolean;
  hasCollar?: boolean;
  fullButtonFront?: boolean;
  hasRibbedHem?: boolean;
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
  x: number;
  y: number;
  width: number;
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
  wrinkles: number;
  texture: number;
  knitSize: number;
  brightness: number;
  contrast: number;
  keyLightIntensity: number;
  keyLightAngle: number;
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
  hdriIntensity: number;
  hdriRotation: number;
  studioBackdrop: boolean;
  shadowOnBackdrop: boolean;
  backdropColor: string;
  backdropLight: BackdropLightType;
  invertLight: boolean;
  backdropBrightness: number;
  backdropContrast: number;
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
    id: 'tee-t12',
    name: 'T-SHIRT FLAT',
    subtitle: "Men's Crew neck",
    category: 'T-shirts',
    tier: 'Free',
    kind: 'top',
    bodyWidthCm: 53,
    bodyLengthCm: 73,
    shoulderDrop: 0.08,
    sleeveLengthRatio: 1.0,
    sleeveAngleDeg: 32,
    armPose: 'out',
    neckline: 'crew',
    fit: 'flat',
  },
  {
    id: 'tee-t5',
    name: 'T-SHIRT DRAPED',
    subtitle: "Men's Crew neck",
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 53,
    bodyLengthCm: 73,
    shoulderDrop: 0.1,
    sleeveLengthRatio: 1.04,
    sleeveAngleDeg: 46,
    armPose: 'down',
    neckline: 'crew',
    fit: 'draped',
  },
  {
    id: 'tee-t12-body',
    name: 'T-SHIRT ON BODY',
    subtitle: "Men's Crew neck",
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 53,
    bodyLengthCm: 73,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 0.98,
    sleeveAngleDeg: 38,
    armPose: 'out',
    neckline: 'crew',
    fit: 'body',
  },
  {
    id: 'tee-women-1',
    name: 'T-SHIRT FLAT',
    subtitle: "Women's Crew neck",
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 46,
    bodyLengthCm: 65,
    shoulderDrop: 0.07,
    sleeveLengthRatio: 0.78,
    sleeveAngleDeg: 34,
    armPose: 'out',
    neckline: 'crew',
    fit: 'women',
  },
  {
    id: 'tee-women-body',
    name: 'T-SHIRT ON BODY',
    subtitle: "Women's Crew neck",
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 46,
    bodyLengthCm: 65,
    shoulderDrop: 0.08,
    sleeveLengthRatio: 0.78,
    sleeveAngleDeg: 40,
    armPose: 'out',
    neckline: 'crew',
    fit: 'women',
  },
  {
    id: 'tee-oversize-flat',
    name: 'T-SHIRT FLAT',
    subtitle: 'Oversize Crew neck',
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 61,
    bodyLengthCm: 77,
    shoulderDrop: 0.12,
    sleeveLengthRatio: 1.24,
    sleeveAngleDeg: 34,
    armPose: 'out',
    neckline: 'crew',
    fit: 'oversize',
  },
  {
    id: 'tee-oversize-1',
    name: 'T-SHIRT DRAPED',
    subtitle: 'Oversize Crew neck',
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 61,
    bodyLengthCm: 77,
    shoulderDrop: 0.13,
    sleeveLengthRatio: 1.24,
    sleeveAngleDeg: 50,
    armPose: 'down',
    neckline: 'crew',
    fit: 'draped',
  },
  {
    id: 'tee-oversize-body',
    name: 'T-SHIRT ON BODY',
    subtitle: 'Oversize Crew neck',
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 61,
    bodyLengthCm: 77,
    shoulderDrop: 0.12,
    sleeveLengthRatio: 1.22,
    sleeveAngleDeg: 42,
    armPose: 'out',
    neckline: 'crew',
    fit: 'body',
  },
  {
    id: 'tee-vneck-flat',
    name: 'T-SHIRT FLAT',
    subtitle: "Men's V-neck",
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 52,
    bodyLengthCm: 72,
    shoulderDrop: 0.08,
    sleeveLengthRatio: 0.96,
    sleeveAngleDeg: 32,
    armPose: 'out',
    neckline: 'vneck',
    fit: 'flat',
  },
  {
    id: 'tee-vneck',
    name: 'T-SHIRT DRAPED',
    subtitle: "Men's V-neck",
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 52,
    bodyLengthCm: 72,
    shoulderDrop: 0.1,
    sleeveLengthRatio: 0.98,
    sleeveAngleDeg: 48,
    armPose: 'down',
    neckline: 'vneck',
    fit: 'draped',
  },
  {
    id: 'tee-vneck-body',
    name: 'T-SHIRT ON BODY',
    subtitle: "Men's V-neck",
    category: 'T-shirts',
    tier: 'Basic',
    kind: 'top',
    bodyWidthCm: 52,
    bodyLengthCm: 72,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 0.96,
    sleeveAngleDeg: 38,
    armPose: 'out',
    neckline: 'vneck',
    fit: 'body',
  },
  {
    id: 'tee-hockey',
    name: 'HOCKEY T-SHIRT ON BODY',
    subtitle: "Men's Short sleeve, mesh sides",
    category: 'T-shirts',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 56,
    bodyLengthCm: 76,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 1.15,
    sleeveAngleDeg: 36,
    armPose: 'out',
    neckline: 'vneck',
    fit: 'body',
    hasMeshPanels: true,
  },
  {
    id: 'polo-flat',
    name: 'POLO SHIRT FLAT',
    subtitle: "Men's",
    category: 'Polo',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 54,
    bodyLengthCm: 74,
    shoulderDrop: 0.08,
    sleeveLengthRatio: 1.0,
    sleeveAngleDeg: 31,
    armPose: 'out',
    neckline: 'polo',
    fit: 'flat',
    hasCollar: true,
  },
  {
    id: 'polo',
    name: 'POLO SHIRT DRAPED',
    subtitle: "Men's",
    category: 'Polo',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 54,
    bodyLengthCm: 74,
    shoulderDrop: 0.1,
    sleeveLengthRatio: 1.02,
    sleeveAngleDeg: 46,
    armPose: 'down',
    neckline: 'polo',
    fit: 'draped',
    hasCollar: true,
  },
  {
    id: 'polo-body',
    name: 'POLO SHIRT ON BODY',
    subtitle: "Men's",
    category: 'Polo',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 54,
    bodyLengthCm: 74,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 1.0,
    sleeveAngleDeg: 38,
    armPose: 'out',
    neckline: 'polo',
    fit: 'body',
    hasCollar: true,
  },
  {
    id: 'shirt-short-sleeve',
    name: 'SHORT SLEEVE SHIRT',
    subtitle: "Men's Button-up, short sleeve",
    category: 'Shirts',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 55,
    bodyLengthCm: 75,
    shoulderDrop: 0.08,
    sleeveLengthRatio: 1.06,
    sleeveAngleDeg: 35,
    armPose: 'out',
    neckline: 'polo',
    fit: 'body',
    hasCollar: true,
    fullButtonFront: true,
  },
  {
    id: 'tee-longsleeve-hanger',
    name: 'LONG SLEEVE TEE FLAT',
    subtitle: "Men's Long sleeve, relaxed fit",
    category: 'T-shirts',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 55,
    bodyLengthCm: 74,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 2.35,
    sleeveAngleDeg: 42,
    armPose: 'out',
    neckline: 'crew',
    fit: 'flat',
    hasRibbedHem: false,
  },
  {
    id: 'tee-longsleeve',
    name: 'LONG SLEEVE TEE ON BODY',
    subtitle: "Men's Long sleeve, relaxed fit",
    category: 'T-shirts',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 55,
    bodyLengthCm: 74,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 2.35,
    sleeveAngleDeg: 36,
    armPose: 'out',
    neckline: 'crew',
    fit: 'body',
  },
  {
    id: 'tee-longsleeve-bent',
    name: 'LONG SLEEVE TEE ARMS BENT',
    subtitle: "Men's Long sleeve, relaxed fit",
    category: 'T-shirts',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 55,
    bodyLengthCm: 74,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 2.32,
    sleeveAngleDeg: 58,
    armPose: 'bent',
    neckline: 'crew',
    fit: 'body',
  },
  {
    id: 'tee-longsleeve-down',
    name: 'LONG SLEEVE TEE ARMS DOWN',
    subtitle: "Men's Long sleeve, relaxed fit",
    category: 'T-shirts',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 55,
    bodyLengthCm: 74,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 2.35,
    sleeveAngleDeg: 70,
    armPose: 'down',
    neckline: 'crew',
    fit: 'body',
  },
  {
    id: 'hoodie-flat',
    name: 'HOODIE FLAT',
    subtitle: "Men's",
    category: 'Hoodies',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 60,
    bodyLengthCm: 74,
    shoulderDrop: 0.1,
    sleeveLengthRatio: 2.3,
    sleeveAngleDeg: 42,
    armPose: 'out',
    neckline: 'hoodie',
    fit: 'flat',
    hasHood: true,
    hasPocket: true,
    hasRibbedHem: true,
  },
  {
    id: 'hoodie',
    name: 'HOODIE DRAPED',
    subtitle: "Men's",
    category: 'Hoodies',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 60,
    bodyLengthCm: 74,
    shoulderDrop: 0.11,
    sleeveLengthRatio: 2.3,
    sleeveAngleDeg: 56,
    armPose: 'down',
    neckline: 'hoodie',
    fit: 'draped',
    hasHood: true,
    hasPocket: true,
    hasRibbedHem: true,
  },
  {
    id: 'hoodie-body',
    name: 'HOODIE ON BODY',
    subtitle: "Men's",
    category: 'Hoodies',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 60,
    bodyLengthCm: 74,
    shoulderDrop: 0.1,
    sleeveLengthRatio: 2.28,
    sleeveAngleDeg: 38,
    armPose: 'out',
    neckline: 'hoodie',
    fit: 'body',
    hasHood: true,
    hasPocket: true,
    hasRibbedHem: true,
  },
  {
    id: 'hoodie-body-down',
    name: 'HOODIE RELAXED',
    subtitle: "Men's",
    category: 'Hoodies',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 60,
    bodyLengthCm: 74,
    shoulderDrop: 0.11,
    sleeveLengthRatio: 2.3,
    sleeveAngleDeg: 70,
    armPose: 'down',
    neckline: 'hoodie',
    fit: 'body',
    hasHood: true,
    hasPocket: true,
    hasRibbedHem: true,
  },
  {
    id: 'hoodie-body-bent',
    name: 'HOODIE HANDS IN POCKET',
    subtitle: "Men's",
    category: 'Hoodies',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 60,
    bodyLengthCm: 74,
    shoulderDrop: 0.1,
    sleeveLengthRatio: 2.26,
    sleeveAngleDeg: 62,
    armPose: 'bent',
    neckline: 'hoodie',
    fit: 'body',
    hasHood: true,
    hasPocket: true,
    hasRibbedHem: true,
  },
  {
    id: 'tee-jersey-moto',
    name: 'SPORT JERSEY ON BODY',
    subtitle: "Men's Long sleeve, mesh panels",
    category: 'Motocross',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 55,
    bodyLengthCm: 76,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 2.34,
    sleeveAngleDeg: 34,
    armPose: 'out',
    neckline: 'vneck',
    fit: 'body',
    hasMeshPanels: true,
  },
  {
    id: 'tee-jersey-moto-bent',
    name: 'SPORT JERSEY ARMS BENT',
    subtitle: "Men's Long sleeve, mesh panels",
    category: 'Motocross',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 55,
    bodyLengthCm: 76,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 2.34,
    sleeveAngleDeg: 58,
    armPose: 'bent',
    neckline: 'vneck',
    fit: 'body',
    hasMeshPanels: true,
  },
  {
    id: 'tee-jersey-moto-down',
    name: 'SPORT JERSEY ARMS DOWN',
    subtitle: "Men's Long sleeve, mesh panels",
    category: 'Motocross',
    tier: 'Pro',
    kind: 'top',
    bodyWidthCm: 55,
    bodyLengthCm: 76,
    shoulderDrop: 0.09,
    sleeveLengthRatio: 2.34,
    sleeveAngleDeg: 72,
    armPose: 'down',
    neckline: 'vneck',
    fit: 'body',
    hasMeshPanels: true,
  },
  {
    id: 'moto-gloves',
    name: 'MOTOCROSS GLOVES',
    subtitle: 'Pair, fourchettes between fingers',
    category: 'Motocross',
    tier: 'Pro',
    kind: 'gloves',
    bodyWidthCm: 24,
    bodyLengthCm: 28,
    shoulderDrop: 0.05,
    sleeveLengthRatio: 1,
    sleeveAngleDeg: 20,
    armPose: 'out',
    neckline: 'crew',
    fit: 'body',
  },
  {
    id: 'moto-pants',
    name: 'MOTOCROSS PANTS',
    subtitle: 'Side strips, back yoke',
    category: 'Motocross',
    tier: 'Pro',
    kind: 'pants',
    bodyWidthCm: 48,
    bodyLengthCm: 102,
    shoulderDrop: 0.05,
    sleeveLengthRatio: 1,
    sleeveAngleDeg: 10,
    armPose: 'down',
    neckline: 'crew',
    fit: 'body',
  },
];

export const FABRIC_SWATCHES = [
  '#f0ece1',
  '#ffffff',
  '#171819',
  '#222c3f',
  '#446b4b',
  '#7c2429',
  '#c6ae87',
  '#9ab3c7',
  '#dfa2a7',
  '#767a7d',
];

export const BACKDROP_SWATCHES = [
  '#f2f2ed',
  '#ffffff',
  '#eae2cf',
  '#c8beac',
  '#c4d0c1',
  '#d3dde6',
  '#e4d0cd',
  '#8c8e90',
  '#4b4e50',
  '#da6b1d',
  '#352348',
  '#222426',
  '#ebe2ce',
  '#8c1c20',
  '#5d7b63',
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
  garmentId: 'tee-t12',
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
