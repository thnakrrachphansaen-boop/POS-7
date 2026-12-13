export type TabId = 'home' | 'player' | 'history' | 'settings' | 'video' | 'label-studio' | 'calculator';

export type PaymentMethod = 'cash' | 'promptpay' | 'split';

export interface Transaction {
  id: string;
  receiptNo: string;
  createdAt: string; // ISO string
  totalAmount: number;
  method: PaymentMethod;
  cashReceived: number; // for cash or split cash part
  changeAmount: number;
  qrAmount: number; // for promptpay or split qr part
  cashPart: number; // actual cash applied toward total
  note?: string;
}

export type AppThemeId = 'green' | 'blue' | 'orange' | 'purple' | 'teal' | 'red' | 'gold' | 'graphite' | 'navy' | 'pink' | 'cyan' | 'lime' | 'indigo' | 'rose' | 'amber' | 'midnight';

export interface StoreSettings {
  storeName: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  headerLogoDataUrl?: string;
  driverName: string;
  driverSubInfo?: string;
  footerText: string;
  promptPayId: string;
  promptPayAccountName: string;
  /** Hide part of the PromptPay ID anywhere it is displayed; QR payload remains unchanged. */
  maskPromptPayId?: boolean;
  personalQrPromptPayId?: string;
  personalQrAccountName?: string;
  showQuickQrMenu?: boolean;
  soundEnabled: boolean;
  keepScreenOn?: boolean;
  showHeaderDateTime?: boolean;
  fontScale?: number;
  themeId?: AppThemeId;
  colorMode?: 'light' | 'dark';
}

export type VideoSourceType = 'preset' | 'uploaded' | 'url';
export type MotionPresetId =
  | 'convenience-promo'
  | 'fresh-deals'
  | 'promptpay-guide'
  | 'cashless-coins'
  | 'aurora-wave'
  | 'express-ride'
  | 'cafe-warm'
  | 'orbit-tech'
  | 'grab-sticker-sheet';
export type MarqueeSpeed = 'slow' | 'medium' | 'fast';
export type MarqueeStyle =
  | 'scroll'
  | 'scroll-right'
  | 'scroll-up'
  | 'scroll-down'
  | 'blink'
  | 'fade'
  | 'static';
export type MarqueePosition = 'bottom' | 'top' | 'overlay';
export type MarqueeTheme = 'green' | 'orange' | 'dark';
export type MarqueeSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type OrderServiceType = 'GF' | 'GM';
export type LabelOrientation = 'landscape' | 'portrait';
export type ThermalPaperPresetId =
  | '50x30'
  | '40x30'
  | '58x40'
  | '58-roll'
  | '80x50'
  | '80-roll'
  | '100x150'
  | 'custom';

export type BlankElementType =
  | 'text'
  | 'image'
  | 'icon'
  | 'time'
  | 'barcode'
  | 'qr'
  | 'box'
  | 'divider';

export type BlankIconName =
  | 'emoji'
  | 'stars5'
  | 'star'
  | 'phone'
  | 'bike'
  | 'package'
  | 'utensils'
  | 'coffee'
  | 'check'
  | 'heart'
  | 'alert'
  | 'arrow'
  | 'wifi'
  | 'snowflake'
  | 'flame'
  | 'recycle'
  | 'thumbsup'
  | 'clock'
  | 'scissors'
  | 'tag'
  | 'location'
  | 'logo-grabfood'
  | 'logo-grabmart'
  | 'logo-promptpay'
  | 'logo-cod'
  | 'logo-paid'
  | 'logo-fragile'
  | 'logo-vip'
  | 'logo-halal'
  | 'logo-fresh'
  | 'logo-hot'
  | 'logo-express'
  | 'logo-thankyou';

export interface BlankCanvasElement {
  id: string;
  type: BlankElementType;
  xPct: number; // 0..100 (left)
  yPct: number; // 0..100 (top)
  wPct: number; // 8..100
  hPct: number; // 6..100
  rotation: 0 | 90 | 180 | 270;
  locked: boolean;

  // Content
  text: string;
  subText?: string;
  iconName?: BlankIconName;
  emojiChar?: string;
  iconCategory?: 'emoji' | 'symbol' | 'logo';
  imageDataUrl?: string;
  showBarcodeText?: boolean;
  timeFormat?: 'thai-short' | 'thai-full' | 'time-only' | 'date-only';

  // Typography & visual formatting
  fontFamily: 'prompt' | 'ibm' | 'mono' | 'sans';
  fontSize: number; // 8..48 logical pt
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
  vAlign: 'top' | 'middle' | 'bottom';
  letterSpacing: number; // -2..12
  lineHeight: number; // 0.8..2.5
  inkColor: '#000000' | '#E53935';
  inverted: boolean; // white text on solid black background
  bordered: boolean; // framed rectangle
  dashed?: boolean;
}

export interface BlankSavedTemplate {
  id: string;
  name: string;
  updatedAt: string;
  paperPresetId: ThermalPaperPresetId;
  orientation: LabelOrientation;
  customWidthMm: number;
  customHeightMm: number;
  elements: BlankCanvasElement[];
}
export type VideoTransitionEffect =
  | 'zoom-in'
  | 'zoom-out'
  | 'slide-down'
  | 'slide-up'
  | 'slide-left'
  | 'slide-right'
  | 'blur'
  | 'flip'
  | 'random';

export interface MediaSettings {
  sourceType: VideoSourceType;
  presetId: MotionPresetId;
  selectedPresets?: MotionPresetId[];
  presetMultiPlay?: boolean;
  presetIntervalSec?: number;
  transitionEffect?: VideoTransitionEffect;
  customPresetImageDataUrl?: string;
  customPresetAccentLine?: string;
  customPresetHeadline?: string;
  customPresetSubline?: string;
  videoUrl: string;
  uploadedVideoName: string;
  autoplay: boolean;
  loop: boolean;
  muted: boolean;
  rotationEnabled: boolean;
  rotationIntervalSec: number;
  rotationSources: VideoSourceType[];
  marqueeEnabled: boolean;
  marqueeText: string;
  marqueeSpeed: MarqueeSpeed;
  marqueeStyle: MarqueeStyle;
  marqueeBlink?: boolean;
  marqueePosition: MarqueePosition;
  marqueeTheme: MarqueeTheme;
  marqueeSize?: MarqueeSize;
}
