import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowUpToLine,
  Award,
  Bike,
  Bold,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  CopyPlus,
  Download,
  Flame,
  FoldVertical,
  Heart,
  Image as ImageIcon,
  Italic,
  Layers,
  Lock,
  MapPin,
  Minus,
  MoveHorizontal,
  MoveVertical,
  Package,
  Phone,
  Plus,
  Printer,
  QrCode,
  RectangleHorizontal,
  RectangleVertical,
  Recycle,
  RefreshCw,
  RotateCw,
  Save,
  ScanLine,
  Scissors,
  Share2,
  Smile,
  Snowflake,
  Square,
  SquarePen,
  Star,
  Strikethrough,
  Tag,
  ThumbsUp,
  Trash2,
  Type,
  Underline,
  Unlock,
  UtensilsCrossed,
  Wifi,
  AlertTriangle,
  ArrowRight,
  X,
} from 'lucide-react';
import type {
  BlankCanvasElement,
  BlankElementType,
  BlankIconName,
  BlankSavedTemplate,
  LabelOrientation,
  StoreSettings,
  ThermalPaperPresetId,
} from '../types/pos';
import {
  formatBlankTimeStamp,
  renderBlankCanvasLabel,
} from '../utils/blankLabelCanvas';
import {
  getOrientedPaperDimensions,
  THERMAL_PAPER_PRESETS,
} from '../utils/orderLabelGenerator';
import {downloadCanvasImage, shareCanvasImage} from '../utils/slipGenerator';
import {playSuccessChime} from '../utils/sound';

interface BlankLabelStudioProps {
  settings: StoreSettings;
  onBackHome: () => void;
}

const SAVED_TEMPLATES_STORAGE_KEY = 'grab_pos_blank_label_templates_v1';

type NoSelectionTab = 'add' | 'templates' | 'sources';
type SelectionTab = 'content' | 'style' | 'font' | 'arrange';

function createElId(): string {
  return `el-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeDefaultElement(
  partial: Partial<BlankCanvasElement> & {type: BlankElementType},
): BlankCanvasElement {
  return {
    id: createElId(),
    xPct: 10,
    yPct: 26,
    wPct: 80,
    hPct: 48,
    rotation: 0,
    locked: false,
    text: 'ดับเบิลเพื่อแก้ไข',
    fontFamily: 'prompt',
    fontSize: 16,
    bold: false,
    italic: false,
    underline: false,
    strikethrough: false,
    align: 'center',
    vAlign: 'middle',
    letterSpacing: 0,
    lineHeight: 1.2,
    inkColor: '#000000',
    inverted: false,
    bordered: false,
    dashed: true,
    showBarcodeText: true,
    timeFormat: 'thai-short',
    ...partial,
  };
}

const EMOJI_OPTIONS: {char: string; label: string}[] = [
  {char: '😊', label: 'ยิ้ม'},
  {char: '🥰', label: 'น่ารัก'},
  {char: '🙏', label: 'ขอบคุณ'},
  {char: '👍', label: 'เยี่ยม'},
  {char: '⭐', label: 'ดาว'},
  {char: '🌟', label: 'ดาวเด่น'},
  {char: '❤️', label: 'หัวใจ'},
  {char: '🔥', label: 'ร้อน/ฮอต'},
  {char: '🎉', label: 'ฉลอง'},
  {char: '🎁', label: 'ของขวัญ'},
  {char: '🛵', label: 'ไรเดอร์'},
  {char: '📦', label: 'พัสดุ'},
  {char: '🍜', label: 'อาหาร'},
  {char: '🍔', label: 'เบอร์เกอร์'},
  {char: '🧋', label: 'ชานม'},
  {char: '☕', label: 'กาแฟ'},
  {char: '🍰', label: 'เค้ก'},
  {char: '🌶️', label: 'เผ็ด'},
  {char: '❄️', label: 'แช่เย็น'},
  {char: '⚠️', label: 'ระวัง'},
  {char: '☎️', label: 'โทร'},
  {char: '📍', label: 'ปักหมุด'},
  {char: '💰', label: 'เงินสด'},
  {char: '✅', label: 'เรียบร้อย'},
];

const SYMBOL_OPTIONS: {
  id: BlankIconName;
  label: string;
  Icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'stars5', label: '5 ดาว', Icon: Star},
  {id: 'star', label: 'ดาว', Icon: Star},
  {id: 'heart', label: 'หัวใจ', Icon: Heart},
  {id: 'thumbsup', label: 'ถูกใจ', Icon: ThumbsUp},
  {id: 'check', label: 'ถูกต้อง', Icon: Check},
  {id: 'phone', label: 'โทร', Icon: Phone},
  {id: 'bike', label: 'ไรเดอร์', Icon: Bike},
  {id: 'package', label: 'พัสดุ', Icon: Package},
  {id: 'utensils', label: 'อาหาร', Icon: UtensilsCrossed},
  {id: 'coffee', label: 'เครื่องดื่ม', Icon: Coffee},
  {id: 'flame', label: 'ร้อน/เผ็ด', Icon: Flame},
  {id: 'snowflake', label: 'แช่เย็น', Icon: Snowflake},
  {id: 'recycle', label: 'รีไซเคิล', Icon: Recycle},
  {id: 'clock', label: 'เวลา', Icon: Clock},
  {id: 'scissors', label: 'ตัดตามรอย', Icon: Scissors},
  {id: 'tag', label: 'ป้ายราคา', Icon: Tag},
  {id: 'location', label: 'พิกัด', Icon: MapPin},
  {id: 'alert', label: 'ระวังแตก', Icon: AlertTriangle},
  {id: 'arrow', label: 'ลูกศร', Icon: ArrowRight},
  {id: 'wifi', label: 'Wi-Fi', Icon: Wifi},
];

const LOGO_OPTIONS: {
  id: BlankIconName;
  title: string;
  subtitle?: string;
  inverted?: boolean;
}[] = [
  {id: 'logo-grabfood', title: 'GRAB FOOD', inverted: true},
  {id: 'logo-grabmart', title: 'GRAB MART', inverted: true},
  {id: 'logo-promptpay', title: 'PromptPay', subtitle: 'สแกนจ่ายแล้ว', inverted: false},
  {id: 'logo-cod', title: 'COD', subtitle: 'เก็บเงินปลายทาง', inverted: false},
  {id: 'logo-paid', title: 'PAID', subtitle: 'ชำระเงินแล้ว', inverted: true},
  {id: 'logo-fragile', title: 'FRAGILE', subtitle: 'ระวังแตก', inverted: false},
  {id: 'logo-vip', title: '★ VIP ★', subtitle: 'ลูกค้าพิเศษ', inverted: true},
  {id: 'logo-halal', title: 'HALAL', subtitle: 'ฮาลาล', inverted: false},
  {id: 'logo-fresh', title: 'FRESH', subtitle: 'สดใหม่', inverted: false},
  {id: 'logo-hot', title: 'HOT!', subtitle: 'อาหารร้อน', inverted: true},
  {id: 'logo-express', title: 'EXPRESS', subtitle: 'ส่งด่วนทันที', inverted: true},
  {id: 'logo-thankyou', title: 'THANK YOU', subtitle: 'ขอบคุณที่ใช้บริการ', inverted: false},
];

function loadSavedTemplates(): BlankSavedTemplate[] {
  try {
    const raw = localStorage.getItem(SAVED_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const BlankLabelStudio: React.FC<BlankLabelStudioProps> = ({
  settings,
  onBackHome,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingImageIdRef = useRef<string | null>(null);
  const contentInputRef = useRef<HTMLTextAreaElement | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);

  const [paperPresetId, setPaperPresetId] = useState<ThermalPaperPresetId>('50x30');
  const [orientation, setOrientation] = useState<LabelOrientation>('landscape');
  const [customWidthMm, setCustomWidthMm] = useState<number>(60);
  const [customHeightMm, setCustomHeightMm] = useState<number>(40);

  const [elements, setElements] = useState<BlankCanvasElement[]>(() => [
    makeDefaultElement({
      type: 'text',
      text: 'ดับเบิลเพื่อแก้ไข',
      xPct: 8,
      yPct: 24,
      wPct: 84,
      hPct: 52,
      fontSize: 20,
      bold: false,
    }),
  ]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noSelTab, setNoSelTab] = useState<NoSelectionTab>('add');
  const [addPage, setAddPage] = useState<0 | 1>(0);
  const [selTab, setSelTab] = useState<SelectionTab>('style');
  const [iconPickerTab, setIconPickerTab] = useState<'emoji' | 'symbol' | 'logo'>('emoji');
  const [sheetMinimized, setSheetMinimized] = useState<boolean>(false);

  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [savedTemplates, setSavedTemplates] = useState<BlankSavedTemplate[]>(() =>
    loadSavedTemplates(),
  );

  const [showScanPrompt, setShowScanPrompt] = useState<boolean>(false);
  const [scanCodeInput, setScanCodeInput] = useState<string>('');
  const [scanMode, setScanMode] = useState<'barcode' | 'qr'>('barcode');

  const [showSaveModal, setShowSaveModal] = useState<boolean>(false);
  const [templateNameInput, setTemplateNameInput] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const dragStateRef = useRef<{
    mode: 'move' | 'resize-br' | 'resize-r' | 'resize-b';
    elId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const activePreset = useMemo(
    () => THERMAL_PAPER_PRESETS.find((p) => p.id === paperPresetId) ?? THERMAL_PAPER_PRESETS[0],
    [paperPresetId],
  );

  const {widthMm, heightMm} = useMemo(() => {
    const baseW = paperPresetId === 'custom' ? customWidthMm : activePreset.widthMm;
    const baseH = paperPresetId === 'custom' ? customHeightMm : activePreset.heightMm;
    return getOrientedPaperDimensions(baseW, baseH, orientation);
  }, [paperPresetId, customWidthMm, customHeightMm, activePreset, orientation]);

  const selectedElement = useMemo(
    () => elements.find((e) => e.id === selectedId) ?? null,
    [elements, selectedId],
  );

  useEffect(() => {
    if (!selectedElement || selectedElement.type !== 'icon') return;
    if (selectedElement.iconCategory) {
      setIconPickerTab(selectedElement.iconCategory);
    } else if (selectedElement.iconName === 'emoji') {
      setIconPickerTab('emoji');
    } else if (selectedElement.iconName?.startsWith('logo-')) {
      setIconPickerTab('logo');
    } else {
      setIconPickerTab('symbol');
    }
  }, [selectedElement?.id]);

  const showToast = useCallback((msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2500);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_TEMPLATES_STORAGE_KEY, JSON.stringify(savedTemplates));
    } catch {
      // Ignore quota errors
    }
  }, [savedTemplates]);

  useEffect(() => {
    let cancelled = false;
    renderBlankCanvasLabel(elements, widthMm, heightMm)
      .then((canvas) => {
        if (!cancelled) {
          setPreviewDataUrl(canvas.toDataURL('image/png'));
        }
      })
      .catch(() => {
        // Ignore transient render errors
      });
    return () => {
      cancelled = true;
    };
  }, [elements, widthMm, heightMm]);

  const updateElement = useCallback((id: string, patch: Partial<BlankCanvasElement>) => {
    setElements((prev) => prev.map((el) => (el.id === id ? {...el, ...patch} : el)));
  }, []);

  const selectElement = useCallback((id: string | null, initialTab?: SelectionTab) => {
    setSelectedId(id);
    setSheetMinimized(false);
    if (id && initialTab) {
      setSelTab(initialTab);
    }
  }, []);

  const addElement = useCallback(
    (type: BlankElementType, extra?: Partial<BlankCanvasElement>) => {
      let nextEl: BlankCanvasElement;
      if (type === 'image') {
        pendingImageIdRef.current = null;
        fileInputRef.current?.click();
        return;
      } else if (type === 'time') {
        nextEl = makeDefaultElement({
          type: 'time',
          text: formatBlankTimeStamp('thai-short'),
          timeFormat: 'thai-short',
          xPct: 12,
          yPct: 68,
          wPct: 76,
          hPct: 20,
          fontSize: 13,
          fontFamily: 'mono',
          bold: true,
          ...extra,
        });
      } else if (type === 'barcode') {
        nextEl = makeDefaultElement({
          type: 'barcode',
          text: '885123456789',
          xPct: 12,
          yPct: 35,
          wPct: 76,
          hPct: 38,
          fontSize: 13,
          showBarcodeText: true,
          ...extra,
        });
      } else if (type === 'qr') {
        nextEl = makeDefaultElement({
          type: 'qr',
          text: 'https://grab.com',
          subText: '',
          xPct: 30,
          yPct: 20,
          wPct: 40,
          hPct: 60,
          fontSize: 11,
          ...extra,
        });
      } else if (type === 'icon') {
        nextEl = makeDefaultElement({
          type: 'icon',
          iconName: 'emoji',
          emojiChar: '😊',
          iconCategory: 'emoji',
          text: '',
          xPct: 35,
          yPct: 28,
          wPct: 30,
          hPct: 40,
          bold: false,
          ...extra,
        });
      } else if (type === 'box') {
        nextEl = makeDefaultElement({
          type: 'box',
          subText: 'ชำระเงิน:',
          text: 'เงินสด',
          xPct: 14,
          yPct: 28,
          wPct: 72,
          hPct: 44,
          fontSize: 18,
          bold: true,
          bordered: true,
          ...extra,
        });
      } else if (type === 'divider') {
        nextEl = makeDefaultElement({
          type: 'divider',
          text: '',
          xPct: 6,
          yPct: 47,
          wPct: 88,
          hPct: 8,
          dashed: true,
          ...extra,
        });
      } else {
        // text
        nextEl = makeDefaultElement({
          type: 'text',
          text: 'ดับเบิลเพื่อแก้ไข',
          xPct: 8,
          yPct: 28,
          wPct: 84,
          hPct: 34,
          fontSize: 18,
          bold: false,
          ...extra,
        });
      }

      setElements((prev) => [...prev, nextEl]);
      setSelectedId(nextEl.id);
      setSheetMinimized(false);
      setSelTab(type === 'icon' || type === 'qr' || type === 'barcode' ? 'content' : 'style');
    },
    [],
  );

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 560;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        const dataUrl = ctx ? (ctx.drawImage(img, 0, 0, w, h), c.toDataURL('image/png')) : result;

        if (pendingImageIdRef.current) {
          updateElement(pendingImageIdRef.current, {imageDataUrl: dataUrl});
        } else {
          const el = makeDefaultElement({
            type: 'image',
            text: 'รูปภาพ',
            imageDataUrl: dataUrl,
            xPct: 24,
            yPct: 16,
            wPct: 52,
            hPct: 66,
          });
          setElements((prev) => [...prev, el]);
          setSelectedId(el.id);
          setSelTab('arrange');
        }
        pendingImageIdRef.current = null;
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Drag / Resize handlers on SVG overlay
  const startDrag = (
    e: React.PointerEvent,
    el: BlankCanvasElement,
    mode: 'move' | 'resize-br' | 'resize-r' | 'resize-b',
  ) => {
    e.stopPropagation();
    setSelectedId(el.id);
    setSheetMinimized(false);
    if (el.locked) return;
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      mode,
      elId: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: el.xPct,
      origY: el.yPct,
      origW: el.wPct,
      origH: el.hPct,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    const box = canvasBoxRef.current;
    if (!drag || !box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - drag.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / rect.height) * 100;

    if (drag.mode === 'move') {
      const nextX = Math.max(0, Math.min(100 - drag.origW, drag.origX + dxPct));
      const nextY = Math.max(0, Math.min(100 - drag.origH, drag.origY + dyPct));
      updateElement(drag.elId, {
        xPct: Math.round(nextX * 10) / 10,
        yPct: Math.round(nextY * 10) / 10,
      });
    } else if (drag.mode === 'resize-br') {
      const nextW = Math.max(10, Math.min(100 - drag.origX, drag.origW + dxPct));
      const nextH = Math.max(6, Math.min(100 - drag.origY, drag.origH + dyPct));
      updateElement(drag.elId, {
        wPct: Math.round(nextW * 10) / 10,
        hPct: Math.round(nextH * 10) / 10,
      });
    } else if (drag.mode === 'resize-r') {
      const nextW = Math.max(10, Math.min(100 - drag.origX, drag.origW + dxPct));
      updateElement(drag.elId, {wPct: Math.round(nextW * 10) / 10});
    } else if (drag.mode === 'resize-b') {
      const nextH = Math.max(6, Math.min(100 - drag.origY, drag.origH + dyPct));
      updateElement(drag.elId, {hPct: Math.round(nextH * 10) / 10});
    }
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const handleDeleteSelected = () => {
    if (!selectedElement) return;
    setElements((prev) => prev.filter((e) => e.id !== selectedElement.id));
    setSelectedId(null);
  };

  const handleDuplicateSelected = () => {
    if (!selectedElement) return;
    const copy: BlankCanvasElement = {
      ...selectedElement,
      id: createElId(),
      xPct: Math.min(90 - selectedElement.wPct, selectedElement.xPct + 4),
      yPct: Math.min(90 - selectedElement.hPct, selectedElement.yPct + 6),
      locked: false,
    };
    setElements((prev) => [...prev, copy]);
    setSelectedId(copy.id);
  };

  const handleRotateSelected = () => {
    if (!selectedElement || selectedElement.locked) return;
    const nextRot = ((selectedElement.rotation + 90) % 360) as 0 | 90 | 180 | 270;
    updateElement(selectedElement.id, {rotation: nextRot});
  };

  const handleLayerStep = (dir: 1 | -1) => {
    if (!selectedElement) return;
    setElements((prev) => {
      const idx = prev.findIndex((e) => e.id === selectedElement.id);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleOpenEditContent = () => {
    if (!selectedElement) return;
    setSheetMinimized(false);
    setSelTab('content');
    window.setTimeout(() => {
      contentInputRef.current?.focus();
      contentInputRef.current?.select();
    }, 50);
  };

  const applyBuiltInTemplate = (
    kind:
      | 'blank'
      | 'doubletap'
      | 'price'
      | 'delivery'
      | 'wifi'
      | 'driver'
      | 'cafe'
      | 'handmade'
      | 'vintage'
      | 'bubbletea'
      | 'shampoo'
      | 'christmas'
      | 'fashion',
  ) => {
    setSelectedId(null);
    if (kind === 'blank') {
      setElements([]);
      showToast('ล้างหน้ากระดาษเปล่าแล้ว');
      return;
    }
    if (kind === 'doubletap') {
      setElements([
        makeDefaultElement({
          type: 'text',
          text: 'ดับเบิลเพื่อแก้ไข',
          xPct: 8,
          yPct: 24,
          wPct: 84,
          hPct: 52,
          fontSize: 20,
        }),
      ]);
      return;
    }
    if (kind === 'price') {
      setElements([
        makeDefaultElement({
          type: 'text',
          text: 'ราคาพิเศษวันนี้',
          xPct: 6,
          yPct: 8,
          wPct: 88,
          hPct: 24,
          fontSize: 13,
          bold: true,
          inverted: true,
        }),
        makeDefaultElement({
          type: 'text',
          text: '฿ 99.-',
          xPct: 10,
          yPct: 35,
          wPct: 80,
          hPct: 32,
          fontSize: 28,
          bold: true,
        }),
        makeDefaultElement({
          type: 'barcode',
          text: '885000099001',
          xPct: 14,
          yPct: 69,
          wPct: 72,
          hPct: 26,
          fontSize: 10,
        }),
      ]);
      showToast('ใช้แม่แบบป้ายราคาสินค้าแล้ว');
      return;
    }
    if (kind === 'delivery') {
      setElements([
        makeDefaultElement({
          type: 'text',
          text: 'ใบปะหน้าจัดส่งสินค้า',
          xPct: 5,
          yPct: 6,
          wPct: 90,
          hPct: 22,
          fontSize: 13,
          bold: true,
          inverted: true,
        }),
        makeDefaultElement({
          type: 'text',
          text: 'ผู้รับ: ลูกค้า VIP\nโทร: 081-234-5678',
          xPct: 6,
          yPct: 32,
          wPct: 54,
          hPct: 40,
          fontSize: 11,
          bold: true,
          align: 'left',
        }),
        makeDefaultElement({
          type: 'box',
          subText: 'ชำระเงิน:',
          text: 'จ่ายแล้ว',
          xPct: 63,
          yPct: 32,
          wPct: 32,
          hPct: 38,
          fontSize: 12,
          bold: true,
          bordered: true,
        }),
        makeDefaultElement({
          type: 'time',
          text: formatBlankTimeStamp('thai-short'),
          xPct: 6,
          yPct: 77,
          wPct: 88,
          hPct: 16,
          fontSize: 9,
          fontFamily: 'mono',
          align: 'left',
        }),
      ]);
      showToast('ใช้แม่แบบใบปะหน้าส่งของแล้ว');
      return;
    }
    if (kind === 'wifi') {
      setElements([
        makeDefaultElement({
          type: 'qr',
          text: 'WIFI:T:WPA;S:ShopGuest;P:12345678;;',
          subText: 'สแกนเชื่อมต่อ Wi-Fi',
          xPct: 6,
          yPct: 12,
          wPct: 42,
          hPct: 76,
        }),
        makeDefaultElement({
          type: 'text',
          text: 'FREE WI-FI\nชื่อ: ShopGuest\nรหัส: 12345678',
          xPct: 50,
          yPct: 16,
          wPct: 44,
          hPct: 68,
          fontSize: 12,
          bold: true,
          align: 'left',
        }),
      ]);
      showToast('ใช้แม่แบบป้าย Wi-Fi QR แล้ว');
      return;
    }
    if (kind === 'vintage') {
      setElements([
        makeDefaultElement({
          type: 'text',
          text: 'BC42',
          xPct: 10,
          yPct: 8,
          wPct: 80,
          hPct: 26,
          fontSize: 32,
          bold: true,
          fontFamily: 'ibm',
        }),
        makeDefaultElement({
          type: 'text',
          text: "It's Eclectic!",
          xPct: 10,
          yPct: 36,
          wPct: 80,
          hPct: 16,
          fontSize: 14,
          italic: true,
        }),
        makeDefaultElement({
          type: 'text',
          text: 'Vintage T-Shirt\n$10',
          xPct: 10,
          yPct: 54,
          wPct: 80,
          hPct: 28,
          fontSize: 16,
          bold: true,
        }),
        makeDefaultElement({
          type: 'text',
          text: 'eBay ID: chaboom123',
          xPct: 10,
          yPct: 83,
          wPct: 80,
          hPct: 14,
          fontSize: 11,
        }),
      ]);
      showToast('โหลดแม่แบบป้ายวินเทจแล้ว');
      return;
    }
    if (kind === 'handmade') {
      setElements([
        makeDefaultElement({
          type: 'text',
          text: 'HAND\nSOAP',
          xPct: 10,
          yPct: 18,
          wPct: 80,
          hPct: 50,
          fontSize: 28,
          bold: true,
        }),
        makeDefaultElement({
          type: 'text',
          text: '100ml',
          xPct: 10,
          yPct: 74,
          wPct: 80,
          hPct: 18,
          fontSize: 13,
        }),
      ]);
      showToast('โหลดแม่แบบแฮนด์เมดโซปแล้ว');
      return;
    }
    if (kind === 'cafe') {
      setElements([
        makeDefaultElement({
          type: 'text',
          text: 'NIIMBOT CAFE',
          xPct: 10,
          yPct: 10,
          wPct: 80,
          hPct: 22,
          fontSize: 16,
          bold: true,
        }),
        makeDefaultElement({
          type: 'icon',
          iconName: 'coffee',
          iconCategory: 'symbol',
          xPct: 30,
          yPct: 34,
          wPct: 40,
          hPct: 32,
        }),
        makeDefaultElement({
          type: 'text',
          text: 'tel: 088-888-8888',
          xPct: 10,
          yPct: 74,
          wPct: 80,
          hPct: 18,
          fontSize: 11,
        }),
      ]);
      showToast('โหลดแม่แบบคาเฟ่แล้ว');
      return;
    }
    if (kind === 'bubbletea') {
      setElements([
        makeDefaultElement({
          type: 'text',
          text: 'ชานมไข่มุก',
          xPct: 10,
          yPct: 10,
          wPct: 80,
          hPct: 24,
          fontSize: 20,
          bold: true,
        }),
        makeDefaultElement({
          type: 'icon',
          iconName: 'coffee',
          iconCategory: 'symbol',
          xPct: 30,
          yPct: 36,
          wPct: 40,
          hPct: 40,
        }),
        makeDefaultElement({
          type: 'text',
          text: 'niimbot cafe',
          xPct: 10,
          yPct: 79,
          wPct: 80,
          hPct: 15,
          fontSize: 11,
        }),
      ]);
      showToast('โหลดแม่แบบชานมไข่มุกแล้ว');
      return;
    }
    if (kind === 'shampoo') {
      setElements([
        makeDefaultElement({
          type: 'icon',
          iconName: 'package',
          iconCategory: 'symbol',
          xPct: 30,
          yPct: 12,
          wPct: 40,
          hPct: 42,
        }),
        makeDefaultElement({
          type: 'text',
          text: 'BABY\nSHAMPOO',
          xPct: 10,
          yPct: 58,
          wPct: 80,
          hPct: 32,
          fontSize: 18,
          bold: true,
        }),
      ]);
      showToast('โหลดแม่แบบแชมพูเด็กแล้ว');
      return;
    }
    if (kind === 'fashion') {
      setElements([
        makeDefaultElement({
          type: 'text',
          text: 'niimbot fashion store',
          xPct: 10,
          yPct: 8,
          wPct: 80,
          hPct: 18,
          fontSize: 11,
        }),
        makeDefaultElement({
          type: 'text',
          text: 'ชุดเซ็ตฮาวาย สีส้ม',
          xPct: 10,
          yPct: 32,
          wPct: 80,
          hPct: 22,
          fontSize: 15,
          bold: true,
        }),
        makeDefaultElement({
          type: 'barcode',
          text: '888888888',
          xPct: 12,
          yPct: 58,
          wPct: 76,
          hPct: 26,
          fontSize: 10,
        }),
        makeDefaultElement({
          type: 'text',
          text: 'ราคา: 450.-',
          xPct: 10,
          yPct: 85,
          wPct: 80,
          hPct: 12,
          fontSize: 13,
          bold: true,
        }),
      ]);
      showToast('โหลดแม่แบบแฟชั่นเสื้อผ้าแล้ว');
      return;
    }
    if (kind === 'christmas') {
      setElements([
        makeDefaultElement({
          type: 'text',
          text: 'Merry Christmas',
          xPct: 10,
          yPct: 14,
          wPct: 80,
          hPct: 26,
          fontSize: 22,
          bold: true,
          italic: true,
        }),
        makeDefaultElement({
          type: 'icon',
          iconName: 'stars5',
          iconCategory: 'symbol',
          xPct: 15,
          yPct: 45,
          wPct: 70,
          hPct: 30,
        }),
      ]);
      showToast('โหลดแม่แบบคริสต์มาสแล้ว');
      return;
    }
    setElements([
      makeDefaultElement({
        type: 'text',
        text: settings.driverName || 'ข้อมูลผู้ขับ',
        xPct: 6,
        yPct: 12,
        wPct: 88,
        hPct: 28,
        fontSize: 16,
        bold: true,
      }),
      makeDefaultElement({
        type: 'text',
        text: `${settings.driverSubInfo || 'ไรเดอร์'} · ขอบคุณที่ใช้บริการ`,
        xPct: 6,
        yPct: 42,
        wPct: 88,
        hPct: 22,
        fontSize: 11,
      }),
      makeDefaultElement({
        type: 'icon',
        iconName: 'stars5',
        xPct: 18,
        yPct: 68,
        wPct: 64,
        hPct: 24,
      }),
    ]);
    showToast('ใช้แม่แบบป้ายข้อมูลคนขับแล้ว');
  };

  const handleSaveTemplate = () => {
    const cleanName =
      templateNameInput.trim() ||
      `ป้ายกำกับ ${savedTemplates.length + 1} (${widthMm}×${heightMm})`;
    const item: BlankSavedTemplate = {
      id: `tpl-${Date.now()}`,
      name: cleanName,
      updatedAt: new Date().toISOString(),
      paperPresetId,
      orientation,
      customWidthMm,
      customHeightMm,
      elements,
    };
    setSavedTemplates((prev) => [item, ...prev]);
    playSuccessChime(settings.soundEnabled);
    setShowSaveModal(false);
    setTemplateNameInput('');
    showToast(`บันทึก "${cleanName}" ลงในแม่แบบเรียบร้อย`);
  };

  const handlePrint = () => {
    if (!previewDataUrl) return;
    const styleId = 'order-label-page-style';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }`;
    document.body.classList.add('print-order-label-active');

    const cleanup = () => {
      document.body.classList.remove('print-order-label-active');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);

    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1500);
    }, 50);
  };

  const handleDownloadPng = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const canvas = await renderBlankCanvasLabel(elements, widthMm, heightMm);
      const ok = await downloadCanvasImage(
        canvas,
        `blank-label-${widthMm}x${heightMm}mm.png`,
      );
      if (ok) playSuccessChime(settings.soundEnabled);
      showToast(ok ? 'บันทึกรูปใบปะหน้า (.PNG) เรียบร้อย' : 'ไม่สามารถบันทึกไฟล์ได้');
    } catch {
      showToast('เกิดข้อผิดพลาดในการสร้างไฟล์');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSharePng = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const canvas = await renderBlankCanvasLabel(elements, widthMm, heightMm);
      const res = await shareCanvasImage(
        canvas,
        `blank-label-${widthMm}x${heightMm}mm.png`,
        'ใบปะหน้ากระดาษเปล่า',
        `ใบปะหน้าขนาด ${widthMm}×${heightMm} มม.`,
      );
      showToast(res.message);
    } catch {
      showToast('เกิดข้อผิดพลาดในการแชร์');
    } finally {
      setIsExporting(false);
    }
  };

  const svgViewW = 1000;
  const svgViewH = Math.max(200, Math.round((1000 * heightMm) / widthMm));

  return (
    <div className="min-h-dvh w-full flex-1 flex flex-col bg-[#F2F3F7] pt-safe pb-safe">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Top Studio Bar */}
      <div className="sticky top-0 z-45 bg-white border-b border-slate-200/80 px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-2 shrink-0 shadow-2xs">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="h-9 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-display font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">หน้าคิดเงิน</span>
          </button>
          <div className="min-w-0">
            <h2 className="font-display font-extrabold text-sm sm:text-base text-[#1A1D1F] truncate">
              สร้างกระดาษเปล่า
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectedId(null);
              setNoSelTab('sources');
              setSheetMinimized(false);
            }}
            className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 font-mono-tabular font-bold text-[11px] sm:text-xs text-slate-700 cursor-pointer whitespace-nowrap"
          >
            {widthMm}×{heightMm}mm · {orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'}
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadPng}
            title="บันทึกรูป PNG"
            aria-label="บันทึกรูป PNG"
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleSharePng}
            title="แชร์รูปไปยังแอปเครื่องพิมพ์"
            aria-label="แชร์รูป"
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-[#EAFBF1] border-b border-[#BBF7D0] px-4 py-1.5 text-center text-xs font-display font-bold text-[#00883D] flex items-center justify-center gap-1.5">
          <Check className="w-3.5 h-3.5 stroke-[2.8]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Main Split / Vertical Studio Area: Top Canvas + Bottom NIIMBOT Sheet */}
      <div className="flex-1 flex flex-col lg:grid lg:grid-cols-12 min-h-0">
        {/* Left / Top: Light Lavender Canvas Workspace (like NIIMBOT Screenshots 1 & 2) */}
        <div
          onClick={() => setSelectedId(null)}
          className="flex-1 lg:col-span-6 bg-[#F2F3F7] px-4 sm:px-6 pt-4 pb-5 flex flex-col items-center justify-center min-h-[250px] sm:min-h-[320px] relative select-none"
        >
          {/* Floating Black Selection Toolbar (Screenshot 2) */}
          <div className="h-12 mb-2 flex items-center justify-center w-full">
            {selectedElement ? (
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative bg-[#111315] text-white rounded-xl shadow-xl px-1 py-1 flex items-center divide-x divide-white/15"
              >
                <button
                  type="button"
                  onClick={handleOpenEditContent}
                  title="แก้ไขเนื้อหา"
                  aria-label="แก้ไขเนื้อหา"
                  className="w-10 h-8 flex items-center justify-center hover:bg-white/10 rounded-l-lg cursor-pointer"
                >
                  <SquarePen className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  title="ลบรายการ"
                  aria-label="ลบรายการ"
                  className="w-10 h-8 flex items-center justify-center hover:bg-white/10 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateSelected}
                  title="ทำซ้ำ"
                  aria-label="ทำซ้ำ"
                  className="w-10 h-8 flex items-center justify-center hover:bg-white/10 cursor-pointer"
                >
                  <CopyPlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRotateSelected}
                  title="หมุน 90 องศา"
                  aria-label="หมุน 90 องศา"
                  className="w-10 h-8 flex items-center justify-center hover:bg-white/10 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSheetMinimized(false);
                    setSelTab('arrange');
                  }}
                  className="px-2.5 h-8 flex items-center justify-center hover:bg-white/10 text-xs font-display font-bold whitespace-nowrap cursor-pointer"
                >
                  จัดวาง
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateElement(selectedElement.id, {locked: !selectedElement.locked})
                  }
                  title={selectedElement.locked ? 'ปลดล็อก' : 'ล็อกตำแหน่ง'}
                  aria-label={selectedElement.locked ? 'ปลดล็อก' : 'ล็อกตำแหน่ง'}
                  className={`w-10 h-8 flex items-center justify-center hover:bg-white/10 rounded-r-lg cursor-pointer ${
                    selectedElement.locked ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  {selectedElement.locked ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <Unlock className="w-4 h-4" />
                  )}
                </button>
                {/* Downward Pointer Triangle */}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#111315] rotate-45"
                />
              </div>
            ) : (
              <span className="text-[11px] font-display text-slate-400">
                แตะที่ข้อความบนกระดาษเพื่อแก้ไขหรือลากจัดตำแหน่ง · แตะพื้นที่ว่างเพื่อเพิ่มรายการ
              </span>
            )}
          </div>

          {/* Crisp White Thermal Label Sheet */}
          <div
            ref={canvasBoxRef}
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-xl shadow-[0_8px_28px_rgba(15,23,42,0.08)] overflow-hidden max-w-full"
          >
            {previewDataUrl ? (
              <img
                src={previewDataUrl}
                alt="หน้ากระดาษเปล่าสำหรับพิมพ์"
                className="block max-w-full max-h-[220px] sm:max-h-[300px] lg:max-h-[380px] w-auto h-auto select-none pointer-events-none"
              />
            ) : (
              <div className="w-72 h-44 bg-white flex items-center justify-center text-xs text-slate-400">
                กำลังเตรียมกระดาษ...
              </div>
            )}

            {elements.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center">
                <span className="text-xs font-display text-slate-300">
                  กระดาษเปล่า ({widthMm}×{heightMm} มม.) · แตะปุ่มในแถบ &quot;เพิ่ม&quot; ด้านล่าง
                </span>
              </div>
            )}

            {/* Interactive SVG Hitboxes + Blue Selection Frame & Handles */}
            <svg
              viewBox={`0 0 ${svgViewW} ${svgViewH}`}
              preserveAspectRatio="none"
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="absolute inset-0 w-full h-full touch-none"
            >
              {elements.map((el) => {
                const x = (el.xPct / 100) * svgViewW;
                const y = (el.yPct / 100) * svgViewH;
                const w = (el.wPct / 100) * svgViewW;
                const h = (el.hPct / 100) * svgViewH;
                const isSel = el.id === selectedId;

                return (
                  <g key={el.id}>
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      fill="transparent"
                      stroke={isSel ? '#2196F3' : 'transparent'}
                      strokeWidth={isSel ? 3.5 : 0}
                      strokeDasharray={el.locked && isSel ? '8 5' : undefined}
                      onPointerDown={(e) => startDrag(e, el, 'move')}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        selectElement(el.id, 'content');
                        window.setTimeout(() => contentInputRef.current?.focus(), 50);
                      }}
                      className={el.locked ? 'cursor-not-allowed' : 'cursor-move'}
                    />
                    {isSel && !el.locked && (
                      <>
                        {/* Center-right resize dot */}
                        <circle
                          cx={x + w}
                          cy={y + h / 2}
                          r={13}
                          fill="#2196F3"
                          stroke="#FFFFFF"
                          strokeWidth={3}
                          onPointerDown={(e) => startDrag(e, el, 'resize-r')}
                          className="cursor-ew-resize"
                        />
                        {/* Center-bottom resize dot */}
                        <circle
                          cx={x + w / 2}
                          cy={y + h}
                          r={13}
                          fill="#2196F3"
                          stroke="#FFFFFF"
                          strokeWidth={3}
                          onPointerDown={(e) => startDrag(e, el, 'resize-b')}
                          className="cursor-ns-resize"
                        />
                        {/* Bottom-right diagonal resize handle */}
                        <circle
                          cx={x + w}
                          cy={y + h}
                          r={15}
                          fill="#FFFFFF"
                          stroke="#2196F3"
                          strokeWidth={3.5}
                          onPointerDown={(e) => startDrag(e, el, 'resize-br')}
                          className="cursor-nwse-resize"
                        />
                      </>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right / Bottom: NIIMBOT Drawer Sheet */}
        <div className="lg:col-span-6 bg-white rounded-t-3xl lg:rounded-none lg:border-l border-slate-200/80 flex flex-col justify-between shadow-[0_-6px_24px_rgba(15,23,42,0.05)] lg:shadow-none">
          {/* Grab Handle */}
          <div className="pt-2 pb-1 flex justify-center lg:hidden">
            <div className="w-10 h-1 rounded-full bg-slate-300" />
          </div>

          {!selectedElement ? (
            /* STATE A: NO ELEMENT SELECTED (Screenshot 1: เพิ่ม · แม่แบบ · แหล่งข้อมูล) */
            <div className="flex-1 flex flex-col">
              {/* 3 Main Sheet Tabs */}
              <div className="grid grid-cols-3 border-b border-slate-100 px-2">
                {(
                  [
                    {id: 'add', label: 'เพิ่ม'},
                    {id: 'templates', label: 'แม่แบบ'},
                    {id: 'sources', label: 'แหล่งข้อมูล'},
                  ] as {id: NoSelectionTab; label: string}[]
                ).map((t) => {
                  const active = noSelTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setNoSelTab(t.id)}
                      className={`relative py-3 flex flex-col items-center justify-center font-display text-sm cursor-pointer transition-colors ${
                        active ? 'font-extrabold text-[#E53935]' : 'font-semibold text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <span>{t.label}</span>
                      {active && (
                        <span className="mt-1 w-6 h-1 rounded-full bg-[#E53935]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Sheet Body */}
              <div className="p-4 flex-1 bg-[#FAFAFC]">
                {noSelTab === 'add' && (
                  <div className="space-y-4">
                    {addPage === 0 ? (
                      <div className="grid grid-cols-4 gap-3">
                        <button
                          type="button"
                          onClick={() => addElement('text')}
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 group-active:scale-95 transition-all flex items-center justify-center text-[#1A1D1F]">
                            <Type className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            ข้อความ
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => addElement('image')}
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 group-active:scale-95 transition-all flex items-center justify-center text-[#1A1D1F]">
                            <ImageIcon className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            รูปภาพ
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => addElement('icon')}
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 group-active:scale-95 transition-all flex items-center justify-center text-[#1A1D1F]">
                            <Smile className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            ไอคอน
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => addElement('time')}
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 group-active:scale-95 transition-all flex items-center justify-center text-[#1A1D1F]">
                            <Clock className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            เวลา
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => addElement('barcode')}
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 group-active:scale-95 transition-all flex items-center justify-center text-[#1A1D1F]">
                            <svg
                              viewBox="0 0 28 24"
                              className="w-7 h-7 text-[#1A1D1F]"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <rect x="2" y="3" width="2.2" height="18" rx="0.6" />
                              <rect x="6" y="3" width="1.5" height="18" rx="0.5" />
                              <rect x="9.5" y="3" width="3" height="18" rx="0.6" />
                              <rect x="14.5" y="3" width="1.6" height="18" rx="0.5" />
                              <rect x="18" y="3" width="2.4" height="18" rx="0.6" />
                              <rect x="22" y="3" width="1.5" height="18" rx="0.5" />
                              <rect x="25" y="3" width="1.8" height="18" rx="0.5" />
                            </svg>
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            บาร์โค้ด
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => addElement('qr')}
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 group-active:scale-95 transition-all flex items-center justify-center text-[#1A1D1F]">
                            <QrCode className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            คิวอาร์โค้ด
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            addElement('qr', {
                              text: settings.promptPayId
                                ? `PromptPay:${settings.promptPayId}`
                                : 'https://grab.com',
                              subText: 'สแกนตรวจสอบ',
                            })
                          }
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 group-active:scale-95 transition-all flex items-center justify-center text-[#1A1D1F] relative">
                            <QrCode className="w-7 h-7 stroke-[1.8]" />
                            <span className="absolute bottom-2 right-2 bg-[#E53935] text-white text-[8px] font-black px-1 rounded">
                              PRO
                            </span>
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap truncate max-w-full">
                            QR Code ขั้นสูง
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setScanCodeInput('');
                            setShowScanPrompt(true);
                          }}
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 group-active:scale-95 transition-all flex items-center justify-center text-[#1A1D1F]">
                            <ScanLine className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            สแกน
                          </span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            addElement('icon', {
                              iconName: 'emoji',
                              emojiChar: '😊',
                              iconCategory: 'emoji',
                              xPct: 35,
                              yPct: 28,
                              wPct: 30,
                              hPct: 40,
                            })
                          }
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 flex items-center justify-center text-2xl">
                            😊
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            อิโมจิ
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            addElement('icon', {
                              iconName: 'logo-grabfood',
                              iconCategory: 'logo',
                              xPct: 20,
                              yPct: 34,
                              wPct: 60,
                              hPct: 30,
                            })
                          }
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 flex items-center justify-center text-[#1A1D1F]">
                            <Award className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            โลโก้/ตรา
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => addElement('box')}
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 flex items-center justify-center text-[#1A1D1F]">
                            <Square className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            กรอบข้อความ
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => addElement('divider')}
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 flex items-center justify-center text-[#1A1D1F]">
                            <Minus className="w-7 h-7 stroke-[2]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            เส้นคั่น
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            addElement('icon', {
                              iconName: 'stars5',
                              iconCategory: 'symbol',
                              xPct: 18,
                              yPct: 34,
                              wPct: 64,
                              hPct: 28,
                            })
                          }
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-white border border-slate-100 shadow-xs group-hover:border-[#E53935]/40 flex items-center justify-center text-[#1A1D1F]">
                            <Star className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            ดาว 5 ดวง
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            addElement('text', {
                              text: 'ข้อความแถบดำ',
                              inverted: true,
                              bold: true,
                              fontSize: 14,
                              yPct: 8,
                              hPct: 22,
                            })
                          }
                          className="flex flex-col items-center gap-1.5 group cursor-pointer"
                        >
                          <div className="w-15 h-15 rounded-2xl bg-[#1A1D1F] border border-slate-800 shadow-xs flex items-center justify-center text-white">
                            <Type className="w-7 h-7 stroke-[1.8]" />
                          </div>
                          <span className="text-[11px] sm:text-xs font-display font-medium text-slate-600 whitespace-nowrap">
                            หัวแถบดำ
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Pagination Dots (matching Screenshot 1 ● ○) */}
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setAddPage(0)}
                        aria-label="หน้าเครื่องมือ 1"
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          addPage === 0 ? 'w-4 bg-slate-700' : 'w-2 bg-slate-300'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setAddPage(1)}
                        aria-label="หน้าเครื่องมือ 2"
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          addPage === 1 ? 'w-4 bg-slate-700' : 'w-2 bg-slate-300'
                        }`}
                      />
                    </div>
                  </div>
                )}

                {noSelTab === 'templates' && (
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-0.5">
                    <div>
                      <p className="text-xs font-display font-bold text-slate-600 mb-2">
                        แม่แบบพร้อมใช้งาน
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {(
                          [
                            {
                              id: 'blank',
                              label: 'กระดาษเปล่า',
                              sub: '100% เปล่า',
                              bg: 'bg-white border-dashed border-slate-300',
                            },
                            {
                              id: 'vintage',
                              label: 'BC42 วินเทจ',
                              sub: 'Vintage $10',
                              bg: 'bg-white border-2 border-slate-900',
                              content: 'BC42\nVintage T-Shirt',
                            },
                            {
                              id: 'handmade',
                              label: 'Handmade Soap',
                              sub: '100ml แฮนด์เมด',
                              bg: 'bg-white border-2 border-slate-800',
                              content: 'HAND SOAP\n100ml',
                            },
                            {
                              id: 'cafe',
                              label: 'NIIMBOT Cafe',
                              sub: 'คาเฟ่ & เครื่องดื่ม',
                              bg: 'bg-white border border-slate-700',
                              content: '☕ NIIMBOT\nCAFE',
                            },
                            {
                              id: 'bubbletea',
                              label: 'ชานมไข่มุก',
                              sub: 'Milk Tea',
                              bg: 'bg-white border border-slate-700',
                              content: '🧋 ชานมไข่มุก',
                            },
                            {
                              id: 'shampoo',
                              label: 'Baby Shampoo',
                              sub: 'แชมพูเด็ก',
                              bg: 'bg-white border border-slate-800',
                              content: '🍼 BABY\nSHAMPOO',
                            },
                            {
                              id: 'fashion',
                              label: 'แฟชั่นเสื้อผ้า',
                              sub: 'ชุดเซ็ต 450.-',
                              bg: 'bg-white border border-slate-800',
                              content: '👕 เสื้อผ้า\n|IIII| 450.-',
                            },
                            {
                              id: 'christmas',
                              label: 'Merry Christmas',
                              sub: 'เทศกาลคริสต์มาส',
                              bg: 'bg-white border-2 border-slate-900',
                              content: '🎄 Merry\nChristmas',
                            },
                            {
                              id: 'price',
                              label: 'ป้ายราคา + บาร์โค้ด',
                              sub: 'ราคา ฿99.-',
                              bg: 'bg-white border border-slate-800',
                              content: '฿ 99.-',
                            },
                            {
                              id: 'delivery',
                              label: 'ใบปะหน้าจัดส่ง',
                              sub: 'ที่อยู่ผู้รับ / COD',
                              bg: 'bg-white border border-slate-800',
                              content: '📦 ใบปะหน้า',
                            },
                            {
                              id: 'wifi',
                              label: 'สแกน Wi-Fi QR',
                              sub: 'เชื่อมต่อ Wi-Fi',
                              bg: 'bg-white border border-slate-800',
                              content: '📶 Wi-Fi QR',
                            },
                            {
                              id: 'driver',
                              label: 'ป้ายข้อมูลคนขับ',
                              sub: 'ไรเดอร์เดลิเวอรี',
                              bg: 'bg-white border border-slate-800',
                              content: '🛵 ข้อมูลคนขับ',
                            },
                          ] as const
                        ).map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => applyBuiltInTemplate(tpl.id as any)}
                            className="group p-2 rounded-2xl bg-white border border-slate-200 hover:border-[#E53935] hover:shadow-sm text-left flex flex-col gap-1.5 cursor-pointer transition-all"
                          >
                            <div
                              className={`w-full aspect-[4/3] rounded-xl ${tpl.bg} p-1.5 flex flex-col items-center justify-center text-center overflow-hidden relative shadow-2xs group-hover:scale-[1.02] transition-transform`}
                            >
                              <span className="font-display font-bold text-[10px] sm:text-[11px] text-slate-900 leading-tight whitespace-pre-line line-clamp-2">
                                {'content' in tpl ? tpl.content : tpl.label}
                              </span>
                            </div>
                            <div>
                              <p className="text-xs font-display font-bold text-slate-900 truncate">
                                {tpl.label}
                              </p>
                              <p className="text-[10px] text-slate-500 truncate">{tpl.sub}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {savedTemplates.length > 0 && (
                      <div>
                        <p className="text-xs font-display font-bold text-slate-600 mb-2">
                          แม่แบบที่บันทึกไว้ ({savedTemplates.length})
                        </p>
                        <div className="space-y-1.5">
                          {savedTemplates.map((tpl) => (
                            <div
                              key={tpl.id}
                              className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setPaperPresetId(tpl.paperPresetId);
                                  setOrientation(tpl.orientation);
                                  setCustomWidthMm(tpl.customWidthMm);
                                  setCustomHeightMm(tpl.customHeightMm);
                                  setElements(tpl.elements);
                                  setSelectedId(null);
                                  showToast(`โหลด "${tpl.name}" แล้ว`);
                                }}
                                className="flex-1 text-left min-w-0 cursor-pointer"
                              >
                                <p className="text-xs font-display font-bold text-slate-900 truncate">
                                  {tpl.name}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {tpl.elements.length} องค์ประกอบ ·{' '}
                                  {tpl.orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'}
                                </p>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setSavedTemplates((prev) =>
                                    prev.filter((item) => item.id !== tpl.id),
                                  )
                                }
                                aria-label="ลบแม่แบบ"
                                className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {noSelTab === 'sources' && (
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-0.5">
                    <div>
                      <p className="text-xs font-display font-bold text-slate-600 mb-1.5">
                        แทรกข้อมูลร้านและคนขับลงกระดาษ
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            addElement('text', {
                              text: settings.driverName || 'ชื่อคนขับ',
                              fontSize: 16,
                              bold: true,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#E53935]/50 text-xs font-display font-semibold cursor-pointer"
                        >
                          + ชื่อคนขับ
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            addElement('text', {
                              text: settings.driverSubInfo || 'รถจักรยานยนต์',
                              fontSize: 13,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#E53935]/50 text-xs font-display font-semibold cursor-pointer"
                        >
                          + ข้อมูลรถ
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            addElement('text', {
                              text: settings.welcomeTitle || 'ยินดีต้อนรับ',
                              fontSize: 15,
                              bold: true,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#E53935]/50 text-xs font-display font-semibold cursor-pointer"
                        >
                          + ชื่อร้าน/คำต้อนรับ
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            addElement('qr', {
                              text: settings.promptPayId || '0812345678',
                              subText: 'พร้อมเพย์',
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#E53935]/50 text-xs font-display font-semibold cursor-pointer"
                        >
                          + QR พร้อมเพย์
                        </button>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-display font-bold text-slate-700">
                          ขนาดกระดาษ & แนวพิมพ์
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setOrientation('landscape')}
                            className={`px-2.5 h-7 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                              orientation === 'landscape'
                                ? 'bg-[#E53935] text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            <RectangleHorizontal className="w-3.5 h-3.5" />
                            <span>แนวนอน</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setOrientation('portrait')}
                            className={`px-2.5 h-7 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                              orientation === 'portrait'
                                ? 'bg-[#E53935] text-white'
                                : 'bg-white border border-slate-200 text-slate-600'
                            }`}
                          >
                            <RectangleVertical className="w-3.5 h-3.5" />
                            <span>แนวตั้ง</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {THERMAL_PAPER_PRESETS.map((preset) => {
                          const active = paperPresetId === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => setPaperPresetId(preset.id)}
                              className={`p-2 rounded-xl border text-left cursor-pointer ${
                                active
                                  ? 'bg-rose-50 border-[#E53935] text-[#C62828]'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <p className="text-[11px] font-display font-bold truncate">
                                {preset.label}
                              </p>
                              <p className="text-[10px] opacity-75 truncate">{preset.desc}</p>
                            </button>
                          );
                        })}
                      </div>

                      {paperPresetId === 'custom' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                              กว้าง (มม.)
                            </label>
                            <input
                              type="number"
                              min={20}
                              max={200}
                              value={customWidthMm}
                              onChange={(e) => {
                                const v = parseInt(e.target.value, 10);
                                if (!Number.isNaN(v)) setCustomWidthMm(Math.min(200, Math.max(20, v)));
                              }}
                              className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono-tabular text-xs font-bold text-center"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                              สูง (มม.)
                            </label>
                            <input
                              type="number"
                              min={20}
                              max={300}
                              value={customHeightMm}
                              onChange={(e) => {
                                const v = parseInt(e.target.value, 10);
                                if (!Number.isNaN(v)) setCustomHeightMm(Math.min(300, Math.max(20, v)));
                              }}
                              className="w-full h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono-tabular text-xs font-bold text-center"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* STATE B: ELEMENT SELECTED (Screenshot 2: เนื้อหา · รูปแบบ · แบบอักษร · จัดวาง) */
            <div className="flex-1 flex flex-col">
              {/* 4 Tabs + Collapse Arrow */}
              <div className="flex items-center border-b border-slate-100 px-2">
                <div className="flex-1 grid grid-cols-4">
                  {(
                    [
                      {id: 'content', label: 'เนื้อหา'},
                      {id: 'style', label: 'รูปแบบ'},
                      {id: 'font', label: 'แบบอักษร'},
                      {id: 'arrange', label: 'จัดวาง'},
                    ] as {id: SelectionTab; label: string}[]
                  ).map((t) => {
                    const active = selTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSelTab(t.id);
                          setSheetMinimized(false);
                        }}
                        className={`py-3 text-xs sm:text-sm font-display cursor-pointer transition-colors relative flex flex-col items-center ${
                          active
                            ? 'font-extrabold text-[#E53935]'
                            : 'font-semibold text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        <span>{t.label}</span>
                        {active && (
                          <span className="mt-1 w-6 h-0.5 rounded-full bg-[#E53935]" />
                        )}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (sheetMinimized) setSheetMinimized(false);
                    else setSelectedId(null);
                  }}
                  aria-label="พับเมนูแก้ไข"
                  className="w-9 h-9 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>

              {!sheetMinimized && (
                <div className="p-3.5 sm:p-4 flex-1 bg-[#FAFAFC] space-y-2.5 max-h-72 overflow-y-auto">
                  {selTab === 'content' && (
                    <div className="space-y-2.5">
                      {(selectedElement.type === 'text' || selectedElement.type === 'box') && (
                        <>
                          {selectedElement.type === 'box' && (
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                หัวข้อด้านบนกรอบ
                              </label>
                              <input
                                type="text"
                                value={selectedElement.subText || ''}
                                onChange={(e) =>
                                  updateElement(selectedElement.id, {subText: e.target.value})
                                }
                                placeholder="เช่น ชำระเงิน:"
                                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:border-[#E53935] focus:outline-none"
                              />
                            </div>
                          )}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              ข้อความ
                            </label>
                            <textarea
                              ref={contentInputRef}
                              rows={2}
                              value={selectedElement.text}
                              onChange={(e) =>
                                updateElement(selectedElement.id, {text: e.target.value})
                              }
                              placeholder="พิมพ์ข้อความ (ขึ้นบรรทัดใหม่ได้)..."
                              className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold focus:border-[#E53935] focus:outline-none"
                            />
                          </div>
                        </>
                      )}

                      {selectedElement.type === 'time' && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-slate-600">
                              รูปแบบวันที่ / เวลา
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(selectedElement.id, {
                                  text: formatBlankTimeStamp(selectedElement.timeFormat),
                                })
                              }
                              className="text-[11px] font-bold text-[#E53935] flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>อัปเดตเวลาปัจจุบัน</span>
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(
                              [
                                {id: 'thai-short', label: 'ว/ด/ป(2) เวลา'},
                                {id: 'thai-full', label: 'ว/ด/ป(4) เวลา'},
                                {id: 'time-only', label: 'เฉพาะเวลา'},
                                {id: 'date-only', label: 'เฉพาะวันที่'},
                              ] as const
                            ).map((fmt) => (
                              <button
                                key={fmt.id}
                                type="button"
                                onClick={() =>
                                  updateElement(selectedElement.id, {
                                    timeFormat: fmt.id,
                                    text: formatBlankTimeStamp(fmt.id),
                                  })
                                }
                                className={`h-8 rounded-lg border text-xs font-bold cursor-pointer ${
                                  selectedElement.timeFormat === fmt.id
                                    ? 'bg-[#E53935] border-[#E53935] text-white'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                {fmt.label}
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            value={selectedElement.text}
                            onChange={(e) =>
                              updateElement(selectedElement.id, {text: e.target.value})
                            }
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-mono-tabular text-xs font-bold"
                          />
                        </div>
                      )}

                      {selectedElement.type === 'barcode' && (
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold text-slate-600">
                            รหัสบาร์โค้ด (Code-128)
                          </label>
                          <input
                            type="text"
                            value={selectedElement.text}
                            onChange={(e) =>
                              updateElement(selectedElement.id, {text: e.target.value})
                            }
                            placeholder="เช่น 885123456789"
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white font-mono-tabular text-sm font-bold focus:border-[#E53935] focus:outline-none"
                          />
                          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedElement.showBarcodeText !== false}
                              onChange={(e) =>
                                updateElement(selectedElement.id, {
                                  showBarcodeText: e.target.checked,
                                })
                              }
                            />
                            <span>แสดงตัวเลขใต้แถบบาร์โค้ด</span>
                          </label>
                        </div>
                      )}

                      {selectedElement.type === 'qr' && (
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold text-slate-600">
                            ข้อมูลในคิวอาร์โค้ด (URL / เบอร์โทร / ข้อความ)
                          </label>
                          <input
                            type="text"
                            value={selectedElement.text}
                            onChange={(e) =>
                              updateElement(selectedElement.id, {text: e.target.value})
                            }
                            placeholder="https://... หรือข้อความ"
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-mono-tabular text-xs font-semibold"
                          />
                          <input
                            type="text"
                            value={selectedElement.subText || ''}
                            onChange={(e) =>
                              updateElement(selectedElement.id, {subText: e.target.value})
                            }
                            placeholder="คำอธิบายใต้ QR (ไม่บังคับ)"
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                          />
                        </div>
                      )}

                      {selectedElement.type === 'icon' && (
                        <div className="space-y-2.5">
                          {/* Sub-tabs: อิโมจิ | สัญลักษณ์ | โลโก้ต่างๆ */}
                          <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-slate-200">
                            {(
                              [
                                {id: 'emoji', label: 'อิโมจิ (24+)'},
                                {id: 'symbol', label: 'สัญลักษณ์ (20)'},
                                {id: 'logo', label: 'โลโก้ต่างๆ (12)'},
                              ] as const
                            ).map((tab) => {
                              const active = iconPickerTab === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setIconPickerTab(tab.id)}
                                  className={`h-8 rounded-lg text-[11px] sm:text-xs font-display font-bold transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#E53935] text-white shadow-xs'
                                      : 'text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  {tab.label}
                                </button>
                              );
                            })}
                          </div>

                          {iconPickerTab === 'emoji' && (
                            <div className="space-y-2">
                              <div className="grid grid-cols-6 gap-1.5">
                                {EMOJI_OPTIONS.map((item) => {
                                  const active =
                                    selectedElement.iconName === 'emoji' &&
                                    (selectedElement.emojiChar || '😊') === item.char;
                                  return (
                                    <button
                                      key={item.char}
                                      type="button"
                                      title={item.label}
                                      onClick={() =>
                                        updateElement(selectedElement.id, {
                                          iconName: 'emoji',
                                          emojiChar: item.char,
                                          iconCategory: 'emoji',
                                        })
                                      }
                                      className={`py-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                                        active
                                          ? 'bg-rose-50 border-[#E53935] ring-1 ring-[#E53935]'
                                          : 'bg-white border-slate-200 hover:border-slate-300'
                                      }`}
                                    >
                                      <span className="text-xl leading-none">{item.char}</span>
                                      <span className="text-[9px] font-medium text-slate-500 truncate max-w-full px-0.5">
                                        {item.label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200">
                                <span className="text-[11px] font-bold text-slate-600 shrink-0">
                                  อิโมจิกำหนดเอง:
                                </span>
                                <input
                                  type="text"
                                  maxLength={8}
                                  value={
                                    selectedElement.iconName === 'emoji'
                                      ? selectedElement.emojiChar || ''
                                      : ''
                                  }
                                  onChange={(e) =>
                                    updateElement(selectedElement.id, {
                                      iconName: 'emoji',
                                      emojiChar: e.target.value || '😊',
                                      iconCategory: 'emoji',
                                    })
                                  }
                                  placeholder="วาง/พิมพ์อิโมจิใดก็ได้"
                                  className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 text-sm focus:border-[#E53935] focus:outline-none"
                                />
                              </div>
                            </div>
                          )}

                          {iconPickerTab === 'symbol' && (
                            <div className="space-y-2">
                              <div className="grid grid-cols-4 gap-1.5">
                                {SYMBOL_OPTIONS.map(({id, label, Icon}) => {
                                  const active = selectedElement.iconName === id;
                                  return (
                                    <button
                                      key={id}
                                      type="button"
                                      onClick={() =>
                                        updateElement(selectedElement.id, {
                                          iconName: id,
                                          iconCategory: 'symbol',
                                        })
                                      }
                                      className={`py-2 px-1 rounded-xl border flex flex-col items-center gap-1 cursor-pointer ${
                                        active
                                          ? 'bg-rose-50 border-[#E53935] text-[#E53935]'
                                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                      }`}
                                    >
                                      <Icon className="w-4 h-4" />
                                      <span className="text-[10px] font-bold truncate max-w-full">
                                        {label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200">
                                <span className="text-[11px] font-bold text-slate-600">
                                  รูปแบบเส้นสัญลักษณ์
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateElement(selectedElement.id, {bold: false})
                                    }
                                    className={`px-2.5 h-7 rounded-lg text-[11px] font-bold cursor-pointer ${
                                      !selectedElement.bold
                                        ? 'bg-[#E53935] text-white'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    เส้นขอบ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateElement(selectedElement.id, {bold: true})
                                    }
                                    className={`px-2.5 h-7 rounded-lg text-[11px] font-bold cursor-pointer ${
                                      selectedElement.bold
                                        ? 'bg-[#E53935] text-white'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    สีทึบ
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}

                          {iconPickerTab === 'logo' && (
                            <div className="grid grid-cols-3 gap-1.5">
                              {LOGO_OPTIONS.map((logo) => {
                                const active = selectedElement.iconName === logo.id;
                                return (
                                  <button
                                    key={logo.id}
                                    type="button"
                                    onClick={() =>
                                      updateElement(selectedElement.id, {
                                        iconName: logo.id,
                                        iconCategory: 'logo',
                                      })
                                    }
                                    className={`p-2 rounded-xl border flex flex-col items-center justify-center text-center min-h-[54px] cursor-pointer transition-all ${
                                      active
                                        ? 'border-[#E53935] ring-2 ring-[#E53935]/25 bg-rose-50/40'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                    }`}
                                  >
                                    <div
                                      className={`w-full px-1.5 py-1 rounded-lg border flex flex-col items-center justify-center ${
                                        logo.inverted
                                          ? 'bg-[#1A1D1F] border-[#1A1D1F] text-white'
                                          : 'bg-white border-slate-800 text-slate-900'
                                      }`}
                                    >
                                      <span className="text-[10px] font-display font-black leading-tight tracking-tight truncate max-w-full">
                                        {logo.title}
                                      </span>
                                      {logo.subtitle && (
                                        <span className="text-[8px] font-semibold opacity-85 leading-tight truncate max-w-full">
                                          {logo.subtitle}
                                        </span>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {selectedElement.type === 'image' && (
                        <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200">
                          {selectedElement.imageDataUrl && (
                            <img
                              src={selectedElement.imageDataUrl}
                              alt="รูปภาพ"
                              className="h-12 w-20 object-contain rounded border border-slate-100"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              pendingImageIdRef.current = selectedElement.id;
                              fileInputRef.current?.click();
                            }}
                            className="px-3 h-9 rounded-xl bg-[#E53935] text-white text-xs font-bold cursor-pointer"
                          >
                            เปลี่ยนรูปภาพ
                          </button>
                        </div>
                      )}

                      {selectedElement.type === 'divider' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateElement(selectedElement.id, {dashed: true})}
                            className={`flex-1 h-9 rounded-xl border text-xs font-bold cursor-pointer ${
                              selectedElement.dashed !== false
                                ? 'bg-[#E53935] border-[#E53935] text-white'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            เส้นประ
                          </button>
                          <button
                            type="button"
                            onClick={() => updateElement(selectedElement.id, {dashed: false})}
                            className={`flex-1 h-9 rounded-xl border text-xs font-bold cursor-pointer ${
                              selectedElement.dashed === false
                                ? 'bg-[#E53935] border-[#E53935] text-white'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            เส้นทึบ
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {selTab === 'style' && (
                    <div className="space-y-2.5">
                      {/* Row 1: B U S I ABC→ + Style/Color Swatches (Screenshot 2) */}
                      <div className="bg-white rounded-2xl border border-slate-100 px-2.5 py-2 flex items-center justify-between gap-1 overflow-x-auto">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {bold: !selectedElement.bold})
                            }
                            aria-label="ตัวหนา"
                            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                              selectedElement.bold
                                ? 'bg-rose-50 text-[#E53935]'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Bold className="w-4 h-4 stroke-[2.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                underline: !selectedElement.underline,
                              })
                            }
                            aria-label="ขีดเส้นใต้"
                            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                              selectedElement.underline
                                ? 'bg-rose-50 text-[#E53935]'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Underline className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                strikethrough: !selectedElement.strikethrough,
                              })
                            }
                            aria-label="ขีดฆ่า"
                            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                              selectedElement.strikethrough
                                ? 'bg-rose-50 text-[#E53935]'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Strikethrough className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {italic: !selectedElement.italic})
                            }
                            aria-label="ตัวเอียง"
                            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                              selectedElement.italic
                                ? 'bg-rose-50 text-[#E53935]'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <Italic className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                bordered: !selectedElement.bordered,
                              })
                            }
                            title="ใส่กรอบรอบข้อความ"
                            aria-label="ใส่กรอบ"
                            className={`px-1.5 h-8 rounded-lg text-[11px] font-display font-extrabold flex items-center justify-center cursor-pointer ${
                              selectedElement.bordered
                                ? 'bg-rose-50 text-[#E53935] border border-[#E53935]/40'
                                : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            ABC→
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 pl-1 border-l border-slate-100">
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                inkColor: '#000000',
                                inverted: false,
                              })
                            }
                            title="หมึกสีดำ"
                            aria-label="หมึกสีดำ"
                            className={`w-7 h-7 rounded-full bg-black cursor-pointer ring-2 ring-offset-2 ${
                              selectedElement.inkColor === '#000000' && !selectedElement.inverted
                                ? 'ring-slate-400'
                                : 'ring-transparent'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                inkColor: '#E53935',
                                inverted: false,
                              })
                            }
                            title="หมึกสีแดง"
                            aria-label="หมึกสีแดง"
                            className={`w-7 h-7 rounded-full bg-[#E53935] cursor-pointer ring-2 ring-offset-2 ${
                              selectedElement.inkColor === '#E53935' && !selectedElement.inverted
                                ? 'ring-[#E53935]'
                                : 'ring-transparent'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                inkColor: '#000000',
                                inverted: !selectedElement.inverted,
                              })
                            }
                            title="ตัวหนังสือขาวพื้นดำ"
                            aria-label="ตัวหนังสือขาวพื้นดำ"
                            className={`w-7 h-7 rounded-full bg-black text-white flex items-center justify-center cursor-pointer ring-2 ring-offset-2 ${
                              selectedElement.inverted && selectedElement.inkColor === '#000000'
                                ? 'ring-slate-600'
                                : 'ring-transparent'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5 fill-white" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                inkColor: '#E53935',
                                inverted: !selectedElement.inverted,
                              })
                            }
                            title="ตัวหนังสือขาวพื้นแดง"
                            aria-label="ตัวหนังสือขาวพื้นแดง"
                            className={`w-7 h-7 rounded-full bg-[#E53935] text-white flex items-center justify-center cursor-pointer ring-2 ring-offset-2 ${
                              selectedElement.inverted && selectedElement.inkColor === '#E53935'
                                ? 'ring-[#E53935]'
                                : 'ring-transparent'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5 fill-white" />
                          </button>
                        </div>
                      </div>

                      {/* Row 2: AA Font Size Slider + Minus/Plus (Screenshot 2) */}
                      <div className="bg-white rounded-2xl border border-slate-100 px-3 py-2.5 flex items-center gap-3">
                        <span className="font-display font-bold text-sm text-slate-900 shrink-0">
                          AA
                        </span>
                        <div className="flex-1 flex flex-col gap-0.5">
                          <input
                            type="range"
                            min={8}
                            max={48}
                            step={0.5}
                            value={selectedElement.fontSize}
                            onChange={(e) =>
                              updateElement(selectedElement.id, {
                                fontSize: Number(e.target.value),
                              })
                            }
                            className="w-full accent-[#E53935] cursor-pointer"
                          />
                          <span className="text-[10px] font-mono-tabular font-semibold text-slate-500">
                            {selectedElement.fontSize.toFixed(1)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateElement(selectedElement.id, {
                              fontSize: Math.max(8, selectedElement.fontSize - 1),
                            })
                          }
                          aria-label="ลดขนาด"
                          className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateElement(selectedElement.id, {
                              fontSize: Math.min(48, selectedElement.fontSize + 1),
                            })
                          }
                          aria-label="เพิ่มขนาด"
                          className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Row 3: Horizontal + Vertical Alignments (Screenshot 2) */}
                      <div className="bg-white rounded-2xl border border-slate-100 px-2.5 py-2 flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          {(
                            [
                              {id: 'left', Icon: AlignLeft, label: 'ชิดซ้าย'},
                              {id: 'center', Icon: AlignCenter, label: 'กึ่งกลาง'},
                              {id: 'right', Icon: AlignRight, label: 'ชิดขวา'},
                              {id: 'justify', Icon: AlignJustify, label: 'เต็มแนว'},
                            ] as const
                          ).map(({id, Icon, label}) => {
                            const active = selectedElement.align === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                aria-label={label}
                                onClick={() => updateElement(selectedElement.id, {align: id})}
                                className={`w-9 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                                  active
                                    ? 'bg-rose-50 text-[#E53935]'
                                    : 'text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </button>
                            );
                          })}
                        </div>

                        <div className="w-px h-5 bg-slate-200" />

                        <div className="flex items-center gap-1">
                          {(
                            [
                              {id: 'top', Icon: ArrowUpToLine, label: 'ชิดบน'},
                              {id: 'middle', Icon: FoldVertical, label: 'กึ่งกลางแนวตั้ง'},
                              {id: 'bottom', Icon: ArrowDownToLine, label: 'ชิดล่าง'},
                            ] as const
                          ).map(({id, Icon, label}) => {
                            const active = selectedElement.vAlign === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                aria-label={label}
                                onClick={() => updateElement(selectedElement.id, {vAlign: id})}
                                className={`w-9 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                                  active
                                    ? 'bg-rose-50 text-[#E53935]'
                                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Row 4: Letter Spacing & Line Height Steppers (Screenshot 2) */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <p className="text-[11px] font-display font-medium text-slate-500 mb-1">
                            ระยะห่างตัวอักษร
                          </p>
                          <div className="bg-white rounded-xl border border-slate-100 h-10 px-2 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(selectedElement.id, {
                                  letterSpacing: Math.max(-2, selectedElement.letterSpacing - 0.5),
                                })
                              }
                              aria-label="ลดระยะห่างตัวอักษร"
                              className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono-tabular text-xs font-bold text-slate-800">
                              {selectedElement.letterSpacing.toFixed(1)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(selectedElement.id, {
                                  letterSpacing: Math.min(12, selectedElement.letterSpacing + 0.5),
                                })
                              }
                              aria-label="เพิ่มระยะห่างตัวอักษร"
                              className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <p className="text-[11px] font-display font-medium text-slate-500 mb-1">
                            ระยะห่างบรรทัด
                          </p>
                          <div className="bg-white rounded-xl border border-slate-100 h-10 px-2 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(selectedElement.id, {
                                  lineHeight: Math.max(
                                    0.8,
                                    Math.round((selectedElement.lineHeight - 0.1) * 10) / 10,
                                  ),
                                })
                              }
                              aria-label="ลดระยะห่างบรรทัด"
                              className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono-tabular text-xs font-bold text-slate-800">
                              {selectedElement.lineHeight.toFixed(1)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateElement(selectedElement.id, {
                                  lineHeight: Math.min(
                                    2.5,
                                    Math.round((selectedElement.lineHeight + 0.1) * 10) / 10,
                                  ),
                                })
                              }
                              aria-label="เพิ่มระยะห่างบรรทัด"
                              className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {selTab === 'font' && (
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          {id: 'prompt', name: 'Prompt', desc: 'หัวข้อคมชัด ทันสมัย'},
                          {id: 'ibm', name: 'IBM Plex Sans Thai', desc: 'อ่านง่าย เป็นระเบียบ'},
                          {id: 'mono', name: 'JetBrains Mono', desc: 'ตัวเลข / รหัสออเดอร์'},
                          {id: 'sans', name: 'System Sans', desc: 'ฟอนต์ระบบมาตรฐาน'},
                        ] as const
                      ).map((f) => {
                        const active = selectedElement.fontFamily === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() =>
                              updateElement(selectedElement.id, {fontFamily: f.id})
                            }
                            className={`p-3 rounded-xl border text-left cursor-pointer ${
                              active
                                ? 'bg-rose-50 border-[#E53935] text-[#C62828]'
                                : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            <p className="font-display font-bold text-xs">{f.name}</p>
                            <p className="text-[10px] opacity-75 mt-0.5">{f.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {selTab === 'arrange' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateElement(selectedElement.id, {
                              xPct: Math.round(((100 - selectedElement.wPct) / 2) * 10) / 10,
                            })
                          }
                          className="h-9 px-2 rounded-xl bg-white border border-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-50"
                        >
                          <MoveHorizontal className="w-3.5 h-3.5 text-[#E53935]" />
                          <span>กึ่งกลาง X</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateElement(selectedElement.id, {
                              yPct: Math.round(((100 - selectedElement.hPct) / 2) * 10) / 10,
                            })
                          }
                          className="h-9 px-2 rounded-xl bg-white border border-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-50"
                        >
                          <MoveVertical className="w-3.5 h-3.5 text-[#E53935]" />
                          <span>กึ่งกลาง Y</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateElement(selectedElement.id, {xPct: 4, wPct: 92})
                          }
                          className="h-9 px-2 rounded-xl bg-white border border-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer hover:bg-slate-50"
                        >
                          <span>เต็มความกว้าง</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-white rounded-xl border border-slate-200 p-2">
                          <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                            <span>ความกว้างกรอบ</span>
                            <span className="font-mono-tabular">
                              {Math.round(selectedElement.wPct)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={selectedElement.wPct}
                            onChange={(e) => {
                              const nextW = Number(e.target.value);
                              updateElement(selectedElement.id, {
                                wPct: nextW,
                                xPct: Math.min(selectedElement.xPct, 100 - nextW),
                              });
                            }}
                            className="w-full accent-[#E53935]"
                          />
                        </div>
                        <div className="bg-white rounded-xl border border-slate-200 p-2">
                          <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                            <span>ความสูงกรอบ</span>
                            <span className="font-mono-tabular">
                              {Math.round(selectedElement.hPct)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={6}
                            max={100}
                            value={selectedElement.hPct}
                            onChange={(e) => {
                              const nextH = Number(e.target.value);
                              updateElement(selectedElement.id, {
                                hPct: nextH,
                                yPct: Math.min(selectedElement.yPct, 100 - nextH),
                              });
                            }}
                            className="w-full accent-[#E53935]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleLayerStep(1)}
                          className="h-9 rounded-xl bg-white border border-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>นำมาด้านหน้า</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLayerStep(-1)}
                          className="h-9 rounded-xl bg-white border border-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>ส่งไปด้านหลัง</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Fixed Bottom Save & Print Bar (matching NIIMBOT Screenshot 2) */}
          <div className="border-t border-slate-200 bg-white grid grid-cols-2 divide-x divide-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTemplateNameInput(`ใบปะหน้า ${widthMm}×${heightMm}`);
                setShowSaveModal(true);
              }}
              className="h-13 flex items-center justify-center gap-2 text-sm font-display font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Save className="w-4 h-4 text-slate-700" />
              <span>บันทึก</span>
            </button>
            <button
              type="button"
              disabled={!previewDataUrl}
              onClick={handlePrint}
              className="h-13 flex items-center justify-center gap-2 text-sm font-display font-extrabold text-[#E53935] hover:bg-rose-50/70 disabled:opacity-45 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>พิมพ์</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Scan / Paste Code Dialog */}
      {showScanPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-sm text-slate-900">
                นำเข้ารหัสเป็นบาร์โค้ด / คิวอาร์โค้ด
              </h3>
              <button
                type="button"
                onClick={() => setShowScanPrompt(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setScanMode('barcode')}
                className={`h-9 rounded-xl border text-xs font-bold cursor-pointer ${
                  scanMode === 'barcode'
                    ? 'bg-[#E53935] border-[#E53935] text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                บาร์โค้ด
              </button>
              <button
                type="button"
                onClick={() => setScanMode('qr')}
                className={`h-9 rounded-xl border text-xs font-bold cursor-pointer ${
                  scanMode === 'qr'
                    ? 'bg-[#E53935] border-[#E53935] text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                คิวอาร์โค้ด
              </button>
            </div>
            <input
              type="text"
              value={scanCodeInput}
              onChange={(e) => setScanCodeInput(e.target.value)}
              placeholder="วางหรือพิมพ์รหัส / ลิงก์..."
              autoFocus
              className="w-full h-10 px-3 rounded-xl border border-slate-300 font-mono-tabular text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowScanPrompt(false)}
                className="px-3 h-9 rounded-xl bg-slate-100 text-xs font-bold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  const val = scanCodeInput.trim() || '885123456789';
                  addElement(scanMode, {text: val});
                  setShowScanPrompt(false);
                }}
                className="px-4 h-9 rounded-xl bg-[#E53935] text-white text-xs font-bold cursor-pointer"
              >
                เพิ่มลงกระดาษ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Template Dialog */}
      {showSaveModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-sm text-slate-900">
                บันทึกแม่แบบกระดาษเปล่า
              </h3>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={templateNameInput}
              onChange={(e) => setTemplateNameInput(e.target.value)}
              placeholder="ตั้งชื่อแม่แบบ..."
              autoFocus
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm font-semibold"
            />
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  setShowSaveModal(false);
                  await handleDownloadPng();
                }}
                className="h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>ส่งออก .PNG</span>
              </button>
              <button
                type="button"
                onClick={handleSaveTemplate}
                className="h-10 rounded-xl bg-[#E53935] hover:bg-[#D32F2F] text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>บันทึกแม่แบบ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Thermal Print Portal */}
      {previewDataUrl &&
        typeof document !== 'undefined' &&
        createPortal(
          <div id="order-label-print-portal" className="hidden">
            <div id="order-label-print-target">
              <img
                src={previewDataUrl}
                alt="ใบปะหน้ากระดาษเปล่า"
                className="w-full h-full object-contain"
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};
