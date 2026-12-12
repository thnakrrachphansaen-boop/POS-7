import React, {useEffect, useRef, useState} from 'react';
import {ArrowLeft, CheckCircle2, ChevronLeft, Download, QrCode, Settings, User, X} from 'lucide-react';
import {BlankLabelStudio} from './components/BlankLabelStudio';
import {CalculatorView} from './components/CalculatorView';
import {HistoryView} from './components/HistoryView';
import {OrderLabelModal} from './components/OrderLabelModal';
import {PaymentModal} from './components/PaymentModal';
import {PromptPayQr} from './components/PromptPayQr';
import {PosTerminal} from './components/PosTerminal';
import {SettingsView} from './components/SettingsView';
import {SideMenuDrawer} from './components/SideMenuDrawer';
import {VideoStudioView} from './components/VideoStudioView';
import type {
  MediaSettings,
  MotionPresetId,
  PaymentMethod,
  StoreSettings,
  TabId,
  Transaction,
  VideoSourceType,
} from './types/pos';
import {formatThaiDateTime, generateReceiptNo} from './utils/format';
import {downloadCanvasImage, generatePromptPayCardCanvas, shareCanvasImage} from './utils/slipGenerator';
import {formatPromptPayDisplay} from './utils/promptpay';
import {
  clearUploadedVideo,
  getUploadedVideo,
  saveUploadedVideo,
} from './utils/mediaDb';
import {inferVideoMimeType} from './utils/videoSource';
import {playSuccessChime} from './utils/sound';

const SETTINGS_STORAGE_KEY = 'pos7_clean_settings_v1';
const MEDIA_STORAGE_KEY = 'pos7_clean_media_v1';
const HISTORY_STORAGE_KEY = 'pos7_clean_history_v1';

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: '',
  welcomeTitle: '',
  welcomeSubtitle: '',
  headerLogoDataUrl: '',
  driverName: '',
  driverSubInfo: '',
  footerText: '',
  promptPayId: '',
  promptPayAccountName: '',
  showQuickQrMenu: true,
  soundEnabled: true,
  keepScreenOn: false,
  showHeaderDateTime: true,
  fontScale: 100,
  themeId: 'green',
  colorMode: 'light',
};

const DEFAULT_MEDIA: MediaSettings = {
  sourceType: 'preset',
  presetId: 'convenience-promo',
  selectedPresets: ['convenience-promo', 'promptpay-guide', 'express-ride'],
  presetMultiPlay: true,
  presetIntervalSec: 6,
  transitionEffect: 'random',
  customPresetImageDataUrl: '',
  customPresetAccentLine: '',
  customPresetHeadline: '',
  customPresetSubline: '',
  videoUrl: '',
  uploadedVideoName: '',
  autoplay: true,
  loop: true,
  muted: true,
  rotationEnabled: false,
  rotationIntervalSec: 10,
  rotationSources: ['preset'],
  marqueeEnabled: true,
  marqueeText:
    'สะดวก ง่าย จ่ายได้ทุกช่องทาง · รองรับเงินสด QR พร้อมเพย์ และแบ่งจ่ายผสม เงินสด + พร้อมเพย์ · ขอบคุณที่ใช้บริการ',
  marqueeSpeed: 'medium',
  marqueeStyle: 'scroll',
  marqueeBlink: false,
  marqueePosition: 'bottom',
  marqueeTheme: 'green',
  marqueeSize: 'md',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return {...fallback, ...JSON.parse(raw)};
  } catch {
    return fallback;
  }
}

function loadHistoryFromStorage(): Transaction[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialMedia(): MediaSettings {
  const loaded = loadFromStorage(MEDIA_STORAGE_KEY, DEFAULT_MEDIA);
  if (loaded.sourceType === 'url') loaded.sourceType = 'preset';
  if (loaded.presetId === 'grab-sticker-sheet') loaded.presetId = 'convenience-promo';
  const safePresets = Array.isArray(loaded.selectedPresets)
    ? loaded.selectedPresets.filter((preset) => preset !== 'grab-sticker-sheet')
    : [];
  loaded.selectedPresets = safePresets.length
    ? safePresets
    : ['convenience-promo', 'promptpay-guide', 'express-ride'];
  if (Array.isArray(loaded.rotationSources)) {
    loaded.rotationSources = loaded.rotationSources.filter((source) => source !== 'url');
  }
  if (!loaded.rotationSources?.length) loaded.rotationSources = ['preset'];
  return loaded;
}

function loadInitialSettings(): StoreSettings {
  const loaded = loadFromStorage(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
  // New installs show the header clock by default; an explicit saved OFF choice is preserved.
  if (typeof loaded.showHeaderDateTime !== 'boolean') loaded.showHeaderDateTime = true;
  return loaded;
}

const TAB_TITLES: Record<TabId, string> = {
  home: 'หน้าแรก',
  calculator: 'เครื่องคิดเลข',
  player: 'เครื่องเล่นวิดีโอ URL',
  history: 'รายได้และประวัติบิล',
  settings: 'ตั้งค่าทั้งหมด',
  video: 'วิดีโอและภาพเคลื่อนไหว',
  'label-studio': 'สร้างกระดาษเปล่า',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [showLaunchSplash, setShowLaunchSplash] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const lastHomeBackAt = useRef<number>(0);

  const [settings, setSettings] = useState<StoreSettings>(() => loadInitialSettings());
  const [media, setMedia] = useState<MediaSettings>(() => loadInitialMedia());
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadHistoryFromStorage(),
  );

  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const [checkoutState, setCheckoutState] = useState<{
    isOpen: boolean;
    amount: number;
    method: PaymentMethod;
  }>({
    isOpen: false,
    amount: 0,
    method: 'promptpay',
  });
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [isOrderLabelOpen, setIsOrderLabelOpen] = useState<boolean>(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState<boolean>(false);
  const [isQuickQrOpen, setIsQuickQrOpen] = useState(false);
  const [quickQrMode, setQuickQrMode] = useState<'open' | 'fixed'>('open');
  const [quickQrAmount, setQuickQrAmount] = useState('');
  const [topNotice, setTopNotice] = useState<string | null>(null);
  const [qrSaveNotice, setQrSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!topNotice) return;
    const timer = window.setTimeout(() => setTopNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [topNotice]);

  useEffect(() => {
    if (!qrSaveNotice) return;
    const timer = window.setTimeout(() => setQrSaveNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [qrSaveNotice]);
  // Read incoming K PLUS notification events from the Android native bridge.
  // A matching amount is reported for manual verification; notifications never auto-complete a sale.
  useEffect(() => {
    const bridge = (window as any).POS7FileBridge;
    if (typeof bridge?.consumeKPlusPaymentEvent !== 'function') return;
    const pollKPlus = () => {
      try {
        const raw = bridge.consumeKPlusPaymentEvent();
        if (!raw) return;
        const event = JSON.parse(raw) as {amount?: number; account?: string; rawText?: string};
        const amount = Number(event.amount);
        if (!Number.isFinite(amount) || amount <= 0) return;
        const received = amount.toLocaleString('th-TH', {minimumFractionDigits: 2, maximumFractionDigits: 2});
        const expected = Math.round(checkoutState.amount * 100);
        const actual = Math.round(amount * 100);
        if (checkoutState.isOpen && expected === actual) {
          setTopNotice(`K PLUS ตรวจพบเงินเข้า ฿${received} ยอดตรงกับรายการ กรุณาตรวจสอบใน K PLUS ก่อนยืนยัน`);
        } else if (checkoutState.isOpen) {
          setTopNotice(`K PLUS พบเงินเข้า ฿${received} แต่ไม่ตรงกับยอดที่เรียกเก็บ`);
        } else {
          setTopNotice(`K PLUS ตรวจพบเงินเข้า ฿${received} · ไม่มีรายการชำระที่เปิดอยู่`);
        }
      } catch {
        // Ignore malformed or incomplete notification events.
      }
    };
    pollKPlus();
    const timer = window.setInterval(pollKPlus, 1500);
    return () => window.clearInterval(timer);
  }, [checkoutState.isOpen, checkoutState.amount]);


  useEffect(() => {
    const splashTimer = window.setTimeout(() => setShowLaunchSplash(false), 1500);
    return () => window.clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  // Let Android manage orientation so the app can participate in split-screen.

  // Hardware Back: close overlays/pages first; press twice at home within 2 seconds to exit.
  useEffect(() => {
    const handleHardwareBack = () => {
      if (checkoutState.isOpen) { setCheckoutState((prev) => ({...prev, isOpen: false})); lastHomeBackAt.current = 0; }
      else if (isQuickQrOpen) { setIsQuickQrOpen(false); lastHomeBackAt.current = 0; }
      else if (isCalculatorOpen) { setIsCalculatorOpen(false); lastHomeBackAt.current = 0; }
      else if (isOrderLabelOpen) { setIsOrderLabelOpen(false); lastHomeBackAt.current = 0; }
      else if (isDrawerOpen) { setIsDrawerOpen(false); lastHomeBackAt.current = 0; }
      else if (activeTab !== 'home') { setActiveTab('home'); lastHomeBackAt.current = 0; }
      else {
        const nowMs = Date.now(); const bridge = (window as any).POS7FileBridge;
        if (nowMs - lastHomeBackAt.current <= 2000) { lastHomeBackAt.current = 0; if (typeof bridge?.exitApp === 'function') bridge.exitApp(); }
        else { lastHomeBackAt.current = nowMs; if (typeof bridge?.showExitHint === 'function') bridge.showExitHint(); }
      }
    };
    window.addEventListener('pos7hardwareback', handleHardwareBack);
    return () => window.removeEventListener('pos7hardwareback', handleHardwareBack);
  }, [activeTab, checkoutState.isOpen, isQuickQrOpen, isCalculatorOpen, isOrderLabelOpen, isDrawerOpen]);

  // Android system Back: close the active overlay/page, then return to the POS home.
  useEffect(() => {
    const armBackEntry = () => window.history.pushState({pos7BackGuard: true}, '', window.location.href);
    armBackEntry();
    const handleSystemBack = () => {
      if (checkoutState.isOpen) setCheckoutState((prev) => ({...prev, isOpen: false}));
      else if (isQuickQrOpen) setIsQuickQrOpen(false);
      else if (isCalculatorOpen) setIsCalculatorOpen(false);
      else if (isOrderLabelOpen) setIsOrderLabelOpen(false);
      else if (isDrawerOpen) setIsDrawerOpen(false);
      else if (activeTab !== 'home') setActiveTab('home');
      armBackEntry();
    };
    window.addEventListener('popstate', handleSystemBack);
    return () => window.removeEventListener('popstate', handleSystemBack);
  }, [activeTab, checkoutState.isOpen, isQuickQrOpen, isCalculatorOpen, isOrderLabelOpen, isDrawerOpen]);

  // Android Widget / Shortcut deep links reuse the existing React navigation state.
  useEffect(() => {
    const openDestination = (destination: string) => {
      setCheckoutState((prev) => ({...prev, isOpen: false}));
      setIsCalculatorOpen(false);
      setIsOrderLabelOpen(false);
      setIsDrawerOpen(false);
      if (destination === 'qr') { setActiveTab('home'); setIsQuickQrOpen(true); }
      else if (destination === 'video') { setIsQuickQrOpen(false); setActiveTab('video'); }
      else { setIsQuickQrOpen(false); setActiveTab('home'); }
    };
    const bridge = (window as any).POS7FileBridge;
    const pending = typeof bridge?.getPendingDestination === 'function' ? bridge.getPendingDestination() : '';
    if (pending) openDestination(pending);
    const handleNativeOpen = (event: Event) => {
      const destination = (event as CustomEvent<string>).detail;
      if (typeof destination === 'string') { if (typeof bridge?.getPendingDestination === 'function') bridge.getPendingDestination(); openDestination(destination); }
    };
    window.addEventListener('pos7nativeopen', handleNativeOpen);
    return () => window.removeEventListener('pos7nativeopen', handleNativeOpen);
  }, []);

  useEffect(() => {
    const bridge = (window as any).POS7FileBridge;
    if (typeof bridge?.updateWidgetData === 'function') {
      bridge.updateWidgetData(settings.storeName || settings.driverName || '', settings.driverSubInfo || '');
    }
  }, [settings.storeName, settings.driverName, settings.driverSubInfo]);

  useEffect(() => {
    const palettes = {
      green: ['#006B35', '#45D483'], blue: ['#064A91', '#49B9E8'], orange: ['#A94312', '#FFB45C'], purple: ['#5830A0', '#B98AF5'],
      teal: ['#006D77', '#48C6C2'], red: ['#9B1C31', '#F26A78'], gold: ['#8C5A00', '#F5C451'], graphite: ['#263238', '#78909C'],
      navy: ['#0F172A', '#64748B'], pink: ['#9D174D', '#F9A8D4'], cyan: ['#155E75', '#67E8F9'], lime: ['#365314', '#A3E635'],
      indigo: ['#3730A3', '#818CF8'], rose: ['#9F1239', '#FDA4AF'], amber: ['#92400E', '#FCD34D'], midnight: ['#111827', '#4B5563'],
    } as const;
    const palette = palettes[settings.themeId || 'green'] || palettes.green;
    let style = document.getElementById('pos7-theme-runtime') as HTMLStyleElement | null;
    if (!style) { style = document.createElement('style'); style.id = 'pos7-theme-runtime'; document.head.appendChild(style); }
    style.textContent = ':root{--pos-theme-start:' + palette[0] + ';--pos-theme-end:' + palette[1] + ';}' +
      '[class*="bg-[#00B14F]"],[class*="bg-[#00883D]"]{background:linear-gradient(135deg,var(--pos-theme-start),var(--pos-theme-end))!important;}' +
      '[class*="text-[#00B14F]"],[class*="text-[#00883D]"]{color:var(--pos-theme-end)!important;}' +
      '[class*="border-[#00B14F]"],[class*="border-[#00883D]"]{border-color:var(--pos-theme-end)!important;}';
  }, [settings.themeId]);

  useEffect(() => {
    document.documentElement.dataset.pos7Mode = settings.colorMode || 'light';
  }, [settings.colorMode]);

  // Keep the display awake while the user has enabled this setting.
  useEffect(() => {
    let disposed = false;
    let sentinel: WakeLockSentinel | null = null;
    const requestWakeLock = async () => {
      if (!settings.keepScreenOn || document.visibilityState !== 'visible') return;
      try {
        const wakeLock = (navigator as Navigator & {wakeLock?: {request: (type: 'screen') => Promise<WakeLockSentinel>}}).wakeLock;
        if (wakeLock && !sentinel) sentinel = await wakeLock.request('screen');
        if (disposed && sentinel) { await sentinel.release(); sentinel = null; }
      } catch {
        // Screen Wake Lock is optional and may be unavailable on older Android WebViews.
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') requestWakeLock();
      else if (sentinel) { sentinel.release().catch(() => {}); sentinel = null; }
    };
    requestWakeLock();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (sentinel) sentinel.release().catch(() => {});
    };
  }, [settings.keepScreenOn]);

  useEffect(() => {
    const scale = Math.min(1.2, Math.max(0.9, (settings.fontScale ?? 100) / 100));
    document.documentElement.style.setProperty('--app-font-scale', String(scale));
  }, [settings.fontScale]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(media));
    } catch {
      // Ignore quota errors
    }
  }, [media]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      // Ignore quota errors
    }
  }, [transactions]);

  useEffect(() => {
    let cancelled = false;
    getUploadedVideo().then((blob) => {
      if (cancelled || !blob) return;
      const nextUrl = URL.createObjectURL(blob);
      setUploadedVideoUrl((prev) => prev ?? nextUrl);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const currentUrl = uploadedVideoUrl;
    return () => {
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [uploadedVideoUrl]);

  const handleUploadVideo = async (file: File) => {
    const playBlob = file.type
      ? file
      : new Blob([file], {type: inferVideoMimeType(file.name)});
    const nextUrl = URL.createObjectURL(playBlob);
    setUploadedVideoUrl(nextUrl);
    setMedia((prev) => {
      const prevSources: VideoSourceType[] =
        Array.isArray(prev.rotationSources) && prev.rotationSources.length > 0
          ? prev.rotationSources.filter((source) => source !== 'url')
          : ['preset', 'uploaded'];
      const nextSources: VideoSourceType[] = prevSources.includes('uploaded')
        ? prevSources
        : [...prevSources, 'uploaded'];
      return {
        ...prev,
        sourceType: 'uploaded',
        uploadedVideoName: file.name,
        rotationSources: nextSources,
      };
    });
    const saved = await saveUploadedVideo(file);
    if (saved) playSuccessChime(settings.soundEnabled);
  };

  const handleRemoveUploadedVideo = async () => {
    await clearUploadedVideo();
    setUploadedVideoUrl(null);
    setMedia((prev) => ({
      ...prev,
      sourceType: 'preset',
      uploadedVideoName: '',
    }));
  };

  const handleOpenCheckout = (amount: number, initialMethod: PaymentMethod) => {
    if (amount <= 0) return;
    setCheckoutState({
      isOpen: true,
      amount,
      method: initialMethod,
    });
  };

  const quickQrPromptPayId = settings.promptPayId || '';
  const quickQrAccountName = settings.promptPayAccountName || settings.storeName || '';
  const quickQrAmountValue = quickQrMode === 'fixed' ? Number(quickQrAmount) : 0;

  const createQuickQrCard = async () => {
    if (!quickQrPromptPayId || (quickQrMode === 'fixed' && !(quickQrAmountValue > 0))) return null;
    return generatePromptPayCardCanvas(
      quickQrPromptPayId,
      quickQrAmountValue,
      settings,
      quickQrMode === 'fixed',
      quickQrAccountName || 'บัญชีพร้อมเพย์',
    );
  };

  const handleSaveQuickQr = async () => {
    try {
      const card = await createQuickQrCard();
      if (!card) {
        setQrSaveNotice('กรุณาตั้งค่าบัญชี QR รับด่วน และตรวจสอบยอดเงิน');
        return;
      }
      const saved = await downloadCanvasImage(card, `POS-7-QR-รับด่วน-${quickQrMode}.png`);
      if (saved) playSuccessChime(settings.soundEnabled);
      setQrSaveNotice(saved ? 'บันทึกภาพ QR รับด่วนเรียบร้อยแล้ว' : 'บันทึกภาพ QR ไม่สำเร็จ กรุณาลองใหม่');
    } catch {
      setQrSaveNotice('เกิดข้อผิดพลาดในการบันทึกภาพ QR');
    }
  };

  const handleShareQuickQr = async () => {
    try {
      const card = await createQuickQrCard();
      if (!card) {
        setQrSaveNotice('กรุณาตั้งค่าบัญชี QR รับด่วน และตรวจสอบยอดเงิน');
        return;
      }
      const result = await shareCanvasImage(
        card,
        `POS-7-QR-รับด่วน-${quickQrMode}.png`,
        'QR รับด่วน',
        'สแกนเพื่อโอนเงินเข้าบัญชีพร้อมเพย์',
      );
      if (result.shared) playSuccessChime(settings.soundEnabled);
      setQrSaveNotice(result.message);
    } catch {
      setQrSaveNotice('ไม่สามารถแชร์ QR รับด่วนได้');
    }
  };

  const handleCompletePayment = (payload: {
    method: PaymentMethod;
    cashReceived: number;
    changeAmount: number;
    qrAmount: number;
    cashPart: number;
    note?: string;
  }): Transaction => {
    const newTx: Transaction = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      receiptNo: generateReceiptNo(transactions.length),
      createdAt: new Date().toISOString(),
      totalAmount: checkoutState.amount,
      ...payload,
    };
    setTransactions((prev) => [newTx, ...prev]);
    setTopNotice('ชำระเงินสำเร็จ · ' + newTx.receiptNo);
    setResetSignal((s) => s + 1);
    return newTx;
  };

  return (
    <div className={`app-shell h-dvh flex flex-col bg-[#F3F5F7] text-[#1A1D1F] ${settings.colorMode === 'dark' ? 'pos7-dark-mode' : ''} ${activeTab === 'home' ? 'app-shell-home' : ''}`}>
      {topNotice && (
        <div role="status" aria-live="polite" className="fixed top-[max(4.5rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[100] max-w-[92vw] rounded-xl bg-slate-900 text-white px-4 py-3 shadow-2xl text-sm font-semibold text-center">{topNotice}</div>
      )}
      {qrSaveNotice && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/45 backdrop-blur-sm p-5" role="alertdialog" aria-modal="true" aria-live="assertive">
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white px-6 py-7 text-center shadow-2xl animate-fadeIn">
            <button type="button" onClick={() => setQrSaveNotice(null)} aria-label="ปิดการแจ้งเตือน" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500"><X className="h-4 w-4" /></button>
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#EAFBF1] text-[#00883D]"><CheckCircle2 className="h-10 w-10" /></div>
            <h2 className="mb-2 text-lg font-extrabold text-slate-900">{qrSaveNotice.includes('เรียบร้อยแล้ว') ? 'บันทึกสำเร็จ' : 'แจ้งเตือน'}</h2>
            <p className="text-sm font-semibold leading-relaxed text-slate-600">{qrSaveNotice}</p>
            <button type="button" onClick={() => setQrSaveNotice(null)} className="mt-5 h-11 w-full rounded-xl bg-gradient-to-r from-[#00883D] to-[#00B14F] font-bold text-white shadow-sm">ตกลง</button>
          </div>
        </div>
      )}
      {activeTab === 'label-studio' ? (
        <BlankLabelStudio
          settings={settings}
          onBackHome={() => setActiveTab('home')}
        />
      ) : (
        <>
          {/* Grab Driver Top Bar with Side-Slide Settings Tab */}
          <header className="app-header sticky top-0 z-45 bg-white border-b border-slate-200/90 shadow-2xs pt-safe w-full overflow-hidden shrink-0">
            <div className="max-w-7xl mx-auto pl-2.5 sm:pl-5 pr-0 py-1.5 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3.5">
              {/* Left Side: Logo in Defined Frame + Driver & Vehicle Info */}
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-[1.15] basis-0">
                <div className="w-14 h-14 sm:w-14 sm:h-14 md:w-14 md:h-14 rounded-xl sm:rounded-2xl border border-slate-200/90 bg-slate-50 shadow-xs flex items-center justify-center overflow-hidden shrink-0">
                  <img
                    src={settings.headerLogoDataUrl || '/pos7-logo.svg'}
                    alt="โลโก้ POS-7"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex flex-col items-start justify-center min-w-0">
                  {activeTab === 'history' ? (
                    <p className="font-display font-extrabold text-[clamp(11px,3.1vw,18px)] sm:text-lg md:text-xl text-[#1A1D1F] leading-snug max-w-full whitespace-normal break-words">
                      {settings.storeName.trim() || 'รายการชำระเงิน'}
                    </p>
                  ) : (settings.storeName.trim() || settings.driverName.trim()) ? (
                    <p className="font-display font-extrabold text-[clamp(11px,3.1vw,18px)] sm:text-lg md:text-xl text-[#1A1D1F] leading-snug max-w-full whitespace-normal break-words">
                      {settings.storeName.trim() || settings.driverName.trim()}
                    </p>
                  ) : null}
                  {activeTab !== 'history' && settings.driverSubInfo?.trim() && (
                    <p className="font-display font-bold text-[clamp(11px,2.8vw,14px)] sm:text-sm md:text-base text-[#00883D] leading-tight mt-0.5 max-w-full whitespace-normal break-words">
                      {settings.driverSubInfo?.trim()}
                    </p>
                  )}
                  {settings.showHeaderDateTime !== false && (
                    <time dateTime={now.toISOString()} className="text-[clamp(8px,2.2vw,11px)] font-mono-tabular font-semibold text-slate-600 leading-tight mt-1 max-w-full whitespace-nowrap tabular-nums shrink-0">
                      {formatThaiDateTime(now)} น.
                    </time>
                  )}
                </div>
              </div>

              {/* Right Side: Welcome Message + Slide Settings Button (Strictly Bounded) */}
              <div className="flex items-center justify-end gap-1.5 sm:gap-3 min-w-0 flex-[0.85] basis-0">
                {(settings.welcomeTitle.trim() || settings.welcomeSubtitle.trim()) && (
                  <div className="flex flex-col items-end justify-center text-right min-w-0 flex-1">
                    {settings.welcomeTitle.trim() && (
                      <h1 className="font-display font-black text-[14px] text-[#00883D] leading-tight tracking-tight whitespace-normal break-words max-w-full">
                        {settings.welcomeTitle.trim()}
                      </h1>
                    )}
                    {settings.welcomeSubtitle.trim() && (
                      <p className="font-display font-medium text-[10px] text-slate-500 leading-tight mt-0.5 whitespace-normal break-words max-w-full">
                        {settings.welcomeSubtitle.trim()}
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  aria-label="เปิดแถบเมนูและตั้งค่าด้านข้าง"
                  className="h-8 sm:h-9 pl-1 sm:pl-1.5 pr-1 sm:pr-1.5 rounded-l-xl bg-[#00B14F] hover:bg-[#009944] text-white flex items-center gap-0.5 sm:gap-1 shadow-xs shrink-0 cursor-pointer transition-colors active:translate-x-0.5"
                >
                  <ChevronLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
                  <Settings className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span className="hidden sm:inline font-display font-bold text-xs sm:text-sm whitespace-nowrap">
                    ตั้งค่า
                  </span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Content Workspace */}
          <main className={`app-main flex-1 min-h-0 w-full max-w-7xl mx-auto px-3.5 sm:px-6 py-3.5 sm:py-5 pb-safe ${activeTab === 'home' ? 'app-main-home' : 'overflow-y-auto'}`}>
            {activeTab !== 'home' && activeTab !== 'calculator' && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs sm:text-sm font-display font-semibold text-[#1A1D1F] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 text-[#00B14F]" />
              <span>กลับหน้าคิดเงิน</span>
            </button>
            <h2 className="font-display font-bold text-sm sm:text-base text-slate-700 truncate">
              {TAB_TITLES[activeTab]}
            </h2>
          </div>
        )}

        {activeTab === 'home' && (
          <div className="home-workspace w-full h-full min-h-0">
          <PosTerminal
            media={media}
            uploadedVideoUrl={uploadedVideoUrl}
            themeId={settings.themeId || 'green'}
            soundEnabled={settings.soundEnabled}
            recentTransactions={transactions}
            resetSignal={resetSignal}
            onCheckout={handleOpenCheckout}
            onOpenOrderLabel={() => setIsOrderLabelOpen(true)}
            onOpenCalculator={() => setIsCalculatorOpen(true)}
            onOpenVideoStudio={() => setActiveTab('video')}
            onOpenHistory={() => setActiveTab('history')}
          />
          </div>
        )}

        {activeTab === 'history' && (
          <HistoryView
            transactions={transactions}
            settings={settings}
            onNotify={setTopNotice}
            onClearAll={() => setTransactions([])}
            onDeleteOne={(id) =>
              setTransactions((prev) => prev.filter((item) => item.id !== id))
            }
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdate={setSettings}
            onResetDefaults={() => setSettings(DEFAULT_SETTINGS)}
            onOpenQuickQr={() => setIsQuickQrOpen(true)}
            onOpenKPlusSettings={() => {
              const bridge = (window as any).POS7FileBridge;
              if (typeof bridge?.openKPlusNotificationSettings === 'function') bridge.openKPlusNotificationSettings();
              else setTopNotice('ระบบแจ้งเตือน K PLUS ใช้ได้เฉพาะแอป Android ที่ติดตั้งแล้ว');
            }}
          />
        )}

        {activeTab === 'video' && (
          <VideoStudioView
            media={media}
            uploadedVideoUrl={uploadedVideoUrl}
            onUpdateMedia={setMedia}
            onUploadVideo={handleUploadVideo}
            onRemoveUploadedVideo={handleRemoveUploadedVideo}
          />
        )}

          </main>

          {/* Clean Footer (Desktop & Tablet) */}
          <footer className="hidden md:block mt-auto bg-white border-t border-slate-200/80">
            <div className="max-w-7xl mx-auto px-6 h-11 flex items-center justify-between text-xs text-slate-500">
              <span className="font-display font-semibold text-[#00883D]">{settings.footerText}</span>
              <span>รองรับเงินสด · QR พร้อมเพย์ · และจ่ายผสม</span>
            </div>
          </footer>
        </>
      )}

      {isCalculatorOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5" role="dialog" aria-modal="true" aria-label="เครื่องคิดเลข" onClick={(event) => { if (event.target === event.currentTarget) setIsCalculatorOpen(false); }}>
          <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-3xl bg-white p-3 sm:p-5 shadow-2xl">
            <CalculatorView soundEnabled={settings.soundEnabled} onBack={() => setIsCalculatorOpen(false)} />
          </div>
        </div>
      )}

      <SideMenuDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        settings={settings}
        onUpdateSettings={setSettings}
        media={media}
        onUpdateMedia={setMedia}
        transactionCount={transactions.length}
        onOpenQuickQr={() => setIsQuickQrOpen(true)}
      />

      <PaymentModal
        isOpen={checkoutState.isOpen}
        totalAmount={checkoutState.amount}
        initialMethod={checkoutState.method}
        settings={settings}
        media={media}
        now={now}
        onClose={() => setCheckoutState((prev) => ({...prev, isOpen: false}))}
        onNotify={setTopNotice}
        onComplete={handleCompletePayment}
      />

      {isQuickQrOpen && (
        <div className="fixed inset-0 z-[85] bg-white flex flex-col items-center justify-start overflow-y-auto p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label="QR รับด่วน">
          <div className="w-full max-w-md flex items-center justify-center mb-3 relative">
            <div className="text-center">
              <h2 className="text-xl font-extrabold tracking-wide text-slate-900">POS-7 QR PAYMENT : พร้อมเพย์</h2>
              <p className="text-sm font-semibold text-slate-600 mt-1">สร้าง QR เพื่อส่งให้เพื่อนสแกน ไม่บันทึกเป็นรายได้ร้าน</p>
            </div>
            <button type="button" onClick={() => setIsQuickQrOpen(false)} className="absolute right-0 w-10 h-10 rounded-full bg-slate-100 text-slate-700 text-xl" aria-label="ปิด QR">×</button>
          </div>
          <div className="w-full max-w-sm flex flex-col items-center gap-3">
            <div className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-base font-extrabold text-slate-900">{quickQrMode === 'open' ? 'QR ไม่กำหนดยอดเงิน' : 'QR กำหนดยอดเงิน'}</p>
              <p className="text-xs text-slate-600 mt-1">{quickQrMode === 'open' ? 'ให้ผู้โอนกรอกยอดเอง' : 'ล็อกยอดและแสดงจำนวนเงินใน QR'}</p>
              {quickQrMode === 'fixed' && quickQrAmountValue > 0 && <p className="text-2xl font-extrabold text-emerald-700 mt-2">฿{quickQrAmountValue.toLocaleString('th-TH', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>}
            </div>
            <div className="grid grid-cols-2 gap-2 w-full">
              <button type="button" onClick={() => setQuickQrMode('open')} aria-pressed={quickQrMode === 'open'} className={`min-h-[58px] rounded-xl border px-2 py-2 text-sm font-bold ${quickQrMode === 'open' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}>
                <span className="block">ไม่กำหนดยอด</span><span className="block text-[11px] font-medium mt-0.5">ให้ผู้โอนกรอกยอดเอง</span>
              </button>
              <button type="button" onClick={() => setQuickQrMode('fixed')} aria-pressed={quickQrMode === 'fixed'} className={`min-h-[58px] rounded-xl border px-2 py-2 text-sm font-bold ${quickQrMode === 'fixed' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}>
                <span className="block">กำหนดยอด</span><span className="block text-[11px] font-medium mt-0.5">ล็อกยอดใน QR</span>
              </button>
            </div>
            {quickQrMode === 'fixed' && <label className="w-full text-xs font-semibold text-slate-700">กำหนดยอดเงิน (บาท)<input type="number" min="0.01" step="0.01" inputMode="decimal" value={quickQrAmount} onChange={(e) => setQuickQrAmount(e.target.value)} placeholder="กรอกจำนวนเงินที่ต้องการล็อก" className="mt-1 w-full h-11 px-3 rounded-xl border border-slate-200 text-base" /></label>}
            <div className="rounded-3xl border border-slate-200 p-3 shadow-sm bg-white">
              {quickQrPromptPayId ? <PromptPayQr promptPayId={quickQrPromptPayId} amount={quickQrAmountValue} size={250} /> : <div className="w-[250px] h-[250px] flex flex-col items-center justify-center text-center text-slate-500 gap-2"><QrCode className="w-12 h-12 text-slate-300" /><p className="text-sm font-semibold">ยังไม่ได้ตั้งค่าบัญชีพร้อมเพย์</p><p className="text-xs">กรุณาตั้งค่าหมายเลขและชื่อบัญชีในโปรไฟล์ร้านค้า</p></div>}
            </div>
            <div className="w-full text-center space-y-1">
              <p className="text-base font-extrabold text-slate-900">{quickQrAccountName || 'ชื่อบัญชีพร้อมเพย์'}</p>
              <p className="text-sm font-mono font-semibold tracking-wide text-slate-700">{quickQrPromptPayId ? formatPromptPayDisplay(quickQrPromptPayId) : 'ยังไม่ได้ตั้งค่าหมายเลขพร้อมเพย์'}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full">
              <button type="button" disabled={!quickQrPromptPayId || (quickQrMode === 'fixed' && !(quickQrAmountValue > 0))} onClick={handleSaveQuickQr} className="w-full h-12 rounded-xl bg-gradient-to-r from-[#00883D] to-[#00B14F] text-white font-display font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"><Download className="w-4 h-4" /> บันทึก QR</button>
              <button type="button" disabled={!quickQrPromptPayId || (quickQrMode === 'fixed' && !(quickQrAmountValue > 0))} onClick={handleShareQuickQr} className="w-full h-12 rounded-xl border border-emerald-600 text-emerald-800 font-display font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"><ArrowLeft className="w-4 h-4 rotate-[-45deg]" /> แชร์ QR</button>
            </div>
          </div>
        </div>
      )}
      <OrderLabelModal
        isOpen={isOrderLabelOpen}
        soundEnabled={settings.soundEnabled}
        onClose={() => setIsOrderLabelOpen(false)}
        onOpenBlankLabel={() => {
          setIsOrderLabelOpen(false);
          setActiveTab('label-studio');
        }}
      />
      {showLaunchSplash && (
        <div className="pos7-launch-splash" role="status" aria-label="กำลังเปิดแอป POS-7">
          <div className="pos7-launch-mark"><span className="pos7-launch-ring" /><img
            src="/pos7-logo.svg"
            alt="POS-7"
            className="pos7-launch-icon"
            draggable={false}
          /></div>
          <p className="pos7-launch-title">POS-7</p>
          <p className="pos7-launch-subtitle">SMART PAYMENT · SIMPLE CONTROL</p>
        </div>
      )}
    </div>
  );
}
