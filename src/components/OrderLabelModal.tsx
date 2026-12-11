import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  FilePlus2,
  FileText,
  Minus,
  Pencil,
  Plus,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  LabelOrientation,
  OrderServiceType,
  ThermalPaperPresetId,
} from '../types/pos';
import {
  formatThaiShortArrivalTime,
  generateOrderLabelCanvas,
  getOrientedPaperDimensions,
  THERMAL_PAPER_PRESETS,
} from '../utils/orderLabelGenerator';
import {downloadCanvasImage} from '../utils/slipGenerator';
import {playKeypadBeep, playSuccessChime} from '../utils/sound';

interface OrderLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenBlankLabel: () => void;
  soundEnabled: boolean;
}

const PAYMENT_LABEL_PRESETS = [
  {label: 'เงินสด', activeClass: 'bg-emerald-600 text-white border-emerald-700'},
  {label: 'GrabPay', activeClass: 'bg-[#0052A5] text-white border-[#003F80]'},
  {label: 'ชำระเงินผ่าน QR', activeClass: 'bg-sky-600 text-white border-sky-700'},
  {label: 'โอนจ่าย', activeClass: 'bg-violet-600 text-white border-violet-700'},
  {label: 'อื่นๆ', activeClass: 'bg-amber-600 text-white border-amber-700'},
  {label: 'ไม่ระบุ', activeClass: 'bg-slate-600 text-white border-slate-700'},
];

export const OrderLabelModal: React.FC<OrderLabelModalProps> = ({
  isOpen,
  onClose,
  onOpenBlankLabel,
  soundEnabled,
}) => {
  const orderInputRef = useRef<HTMLInputElement | null>(null);

  const [service, setService] = useState<OrderServiceType>('GF');

  // Editable fields for #GF / #GM
  const [headerTitle, setHeaderTitle] = useState<string>('GRAB FOOD');
  const [orderPrefix, setOrderPrefix] = useState<string>('#GF-');
  const [orderNumber, setOrderNumber] = useState<string>('813');
  const [arrivalPrefix, setArrivalPrefix] = useState<string>('คนขับมาถึงในเวลา:');
  const [arrivalTimeText, setArrivalTimeText] = useState<string>(() =>
    formatThaiShortArrivalTime(new Date()),
  );
  const [paymentTitle, setPaymentTitle] = useState<string>('วิธีชำระเงิน:');
  const [paymentLabel, setPaymentLabel] = useState<string>('เงินสด');
  const [noteText, setNoteText] = useState<string>('');
  const [thankLine1, setThankLine1] = useState<string>('ขอบคุณที่ใช้บริการ');
  const [thankLine2, setThankLine2] = useState<string>('หากประทับใจ กด');
  const [showStars, setShowStars] = useState<boolean>(true);
  const [thankLine3, setThankLine3] = useState<string>('ให้ไรเดอร์ ด้วยนะครับ');
  const [showAllTextEditor, setShowAllTextEditor] = useState<boolean>(false);

  // Paper & Orientation settings
  const [orientation, setOrientation] = useState<LabelOrientation>('landscape');
  const [paperPresetId, setPaperPresetId] = useState<ThermalPaperPresetId>('50x30');
  const [customWidthMm, setCustomWidthMm] = useState<number>(60);
  const [customHeightMm, setCustomHeightMm] = useState<number>(40);

  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [printFit, setPrintFit] = useState<'narrow' | 'fit' | 'full' | null>('full');
  const [printMargins, setPrintMargins] = useState({top: 0, right: 0, bottom: 0, left: 0});
  const [printDarkness, setPrintDarkness] = useState<number>(55);
  const [printCopies, setPrintCopies] = useState<number>(1);

  useEffect(() => {
    if (isOpen) {
      setArrivalTimeText(formatThaiShortArrivalTime(new Date()));
      setFeedback(null);
      window.setTimeout(() => {
        orderInputRef.current?.focus();
        orderInputRef.current?.select();
      }, 60);
    }
  }, [isOpen]);

  const activePaperPreset = useMemo(
    () => THERMAL_PAPER_PRESETS.find((p) => p.id === paperPresetId) ?? THERMAL_PAPER_PRESETS[0],
    [paperPresetId],
  );

  const {widthMm, heightMm} = useMemo(() => {
    const baseW = paperPresetId === 'custom' ? customWidthMm : activePaperPreset.widthMm;
    const baseH = paperPresetId === 'custom' ? customHeightMm : activePaperPreset.heightMm;
    return getOrientedPaperDimensions(baseW, baseH, orientation);
  }, [paperPresetId, customWidthMm, customHeightMm, activePaperPreset, orientation]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    generateOrderLabelCanvas({
      service,
      headerTitle,
      orderPrefix,
      orderNumber,
      arrivalPrefix,
      arrivalTimeText,
      paymentTitle,
      paymentLabel,
      noteText,
      thankLine1,
      thankLine2,
      showStars,
      thankLine3,
      orientation,
      widthMm,
      heightMm,
      marginTopMm: printMargins.top,
      marginRightMm: printMargins.right,
      marginBottomMm: printMargins.bottom,
      marginLeftMm: printMargins.left,
    })
      .then((canvas) => {
        if (!cancelled) {
          setPreviewDataUrl(canvas.toDataURL('image/png'));
        }
      })
      .catch(() => {
        // Ignore transient canvas errors
      });

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    service,
    headerTitle,
    orderPrefix,
    orderNumber,
    arrivalPrefix,
    arrivalTimeText,
    paymentTitle,
    paymentLabel,
    noteText,
    thankLine1,
    thankLine2,
    showStars,
    thankLine3,
    orientation,
    widthMm,
    heightMm,
    printMargins.top,
    printMargins.right,
    printMargins.bottom,
    printMargins.left,
  ]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const handleSelectService = (nextService: OrderServiceType) => {
    setService(nextService);
    if (nextService === 'GF') {
      if (headerTitle === 'GRAB MART' || !headerTitle.trim()) setHeaderTitle('GRAB FOOD');
      if (orderPrefix === '#GM-' || !orderPrefix.trim()) setOrderPrefix('#GF-');
    } else {
      if (headerTitle === 'GRAB FOOD' || !headerTitle.trim()) setHeaderTitle('GRAB MART');
      if (orderPrefix === '#GF-' || !orderPrefix.trim()) setOrderPrefix('#GM-');
    }
    window.setTimeout(() => orderInputRef.current?.focus(), 30);
  };

  const handleResetPresetTexts = () => {
    setHeaderTitle(service === 'GM' ? 'GRAB MART' : 'GRAB FOOD');
    setOrderPrefix(service === 'GM' ? '#GM-' : '#GF-');
    setArrivalPrefix('คนขับมาถึงในเวลา:');
    setArrivalTimeText(formatThaiShortArrivalTime(new Date()));
    setPaymentTitle('วิธีชำระเงิน:');
    setPaymentLabel('เงินสด');
    setNoteText('');
    setThankLine1('ขอบคุณที่ใช้บริการ');
    setThankLine2('หากประทับใจ กด');
    setShowStars(true);
    setThankLine3('ให้ไรเดอร์ ด้วยนะครับ');
    showToast('คืนค่าข้อความใบปะหน้าเดิมเรียบร้อย');
  };

  const buildCurrentCanvas = () =>
    generateOrderLabelCanvas({
      service,
      headerTitle,
      orderPrefix,
      orderNumber,
      arrivalPrefix,
      arrivalTimeText,
      paymentTitle,
      paymentLabel,
      noteText,
      thankLine1,
      thankLine2,
      showStars,
      thankLine3,
      orientation,
      widthMm,
      heightMm,
      marginTopMm: printMargins.top,
      marginRightMm: printMargins.right,
      marginBottomMm: printMargins.bottom,
      marginLeftMm: printMargins.left,
    });

  const handlePrint = () => {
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
      const canvas = await buildCurrentCanvas();
      const safeOrder = orderNumber.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'order';
      const fileName = `label-${service}-${safeOrder}-${widthMm}x${heightMm}mm.png`;
      const ok = await downloadCanvasImage(canvas, fileName);
      if (ok) playSuccessChime(soundEnabled);
      showToast(ok ? 'บันทึกรูปใบปะหน้าลงเครื่องเรียบร้อย' : 'ไม่สามารถบันทึกไฟล์ได้');
    } catch {
      showToast('เกิดข้อผิดพลาดในการสร้างไฟล์ใบปะหน้า');
    } finally {
      setIsExporting(false);
    }
  };

  const fullOrderCode = `${orderPrefix}${orderNumber.trim()}`;
  const printImageFilter = `contrast(${100 + printDarkness * 0.65}%) brightness(${110 - printDarkness * 0.1}%)`;
  const accentBarClass = service === 'GM' ? 'bg-[#0052A5]' : 'bg-[#00B14F]';

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label="สร้างและพิมพ์ใบปะหน้าออเดอร์"
      >
        <div className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col">
          {/* Top Accent Bar */}
          <div className={`h-1.5 w-full shrink-0 ${accentBarClass}`} />

          {/* Modal Header */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-slate-50/70">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs ${accentBarClass}`}
              >
                <Printer className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-base sm:text-lg text-[#1A1D1F] truncate">
                  สร้างและพิมพ์ใบปะหน้าออเดอร์
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  เลือก #GF หรือ #GM กรอกเลขออเดอร์ และแก้ไขข้อความได้ทุกจุด
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {feedback && (
            <div className="bg-[#EAFBF1] border-b border-[#BBF7D0] px-4 py-2 text-center text-xs font-display font-bold text-[#00883D] flex items-center justify-center gap-1.5 shrink-0">
              <Check className="w-4 h-4 stroke-[2.8]" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Scrollable Content */}
          <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
            {/* Independent Blank Paper Studio Launcher inside Print Order Category */}
            <button
              type="button"
              onClick={onOpenBlankLabel}
              className="w-full p-3 sm:p-3.5 rounded-2xl border-2 border-rose-200 bg-rose-50/70 hover:bg-rose-50 hover:border-[#E53935]/60 flex items-center justify-between gap-3 text-left cursor-pointer transition-all shadow-2xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#E53935] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <FilePlus2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-extrabold text-sm text-[#1A1D1F] truncate">
                    สร้างกระดาษเปล่า (ออกแบบใบปะหน้าอิสระ)
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-600 truncate">
                    แยกอิสระจากสร้างออเดอร์ · เพิ่มข้อความ รูปภาพ บาร์โค้ด และ QR ได้เอง
                  </p>
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-white border border-rose-200 text-[#E53935] flex items-center justify-center shrink-0">
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>

            {/* Step 1: Service Mode (#GF / #GM) + Inputs */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-display font-bold text-sm text-slate-800">
                  1. เลือกประเภทออเดอร์และกรอกหมายเลข
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-mono-tabular font-extrabold text-white ${accentBarClass}`}
                >
                  {fullOrderCode || '#'}
                </span>
              </div>

              {/* 2 Colored Mode Buttons: #GF & #GM */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSelectService('GF')}
                  className={`min-h-[68px] h-auto py-2 px-2 sm:px-3 rounded-xl border-2 font-display font-extrabold text-[clamp(10px,2.7vw,14px)] leading-tight text-center flex items-center justify-center gap-1.5 cursor-pointer transition-all min-w-0 ${
                    service === 'GF'
                      ? 'bg-[#00B14F] border-[#00883D] text-white shadow-sm'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  <UtensilsCrossed className="w-5 h-5 shrink-0" />
                  <span className="min-w-0 flex flex-col items-center leading-tight"><strong className="text-xl sm:text-2xl">#GF</strong><span className="text-[11px] sm:text-sm font-extrabold">GRAB FOOD</span></span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectService('GM')}
                  className={`min-h-[52px] h-auto py-2 px-2 sm:px-3 rounded-xl border-2 font-display font-extrabold text-[clamp(10px,2.7vw,14px)] leading-tight text-center flex items-center justify-center gap-1.5 cursor-pointer transition-all min-w-0 ${
                    service === 'GM'
                      ? 'bg-[#0052A5] border-[#003F80] text-white shadow-sm'
                      : 'bg-blue-50 border-blue-200 text-[#0052A5] hover:bg-blue-100'
                  }`}
                >
                  <ShoppingBag className="w-5 h-5 shrink-0" />
                  <span className="min-w-0 flex flex-col items-center leading-tight"><strong className="text-xl sm:text-2xl">#GM</strong><span className="text-[11px] sm:text-sm font-extrabold">GRAB MART</span></span>
                </button>
              </div>

              {/* Order Prefix + Order Number Input */}
              <div className="flex items-stretch gap-2 pt-1">
                <input
                  type="text"
                  value={orderPrefix}
                  onChange={(e) => setOrderPrefix(e.target.value)}
                  aria-label="คำนำหน้าออเดอร์"
                  className={`w-24 px-2.5 rounded-xl text-center font-display font-black text-xl sm:text-2xl text-white shrink-0 focus:outline-none focus:ring-2 focus:ring-black/30 ${
                    service === 'GM' ? 'bg-[#0052A5]' : 'bg-[#00B14F]'
                  }`}
                />
                <div className="relative flex-1 min-w-0">
                  <input
                    ref={orderInputRef}
                    type="text"
                    inputMode="numeric"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                    placeholder="กรอกหมายเลขออเดอร์ เช่น 813"
                    aria-label="หมายเลขออเดอร์"
                    className="w-full h-14 px-4 pr-10 rounded-xl border-2 border-slate-300 bg-white focus:border-[#00B14F] focus:outline-none font-mono-tabular font-black text-2xl sm:text-3xl text-[#1A1D1F] placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder:text-slate-400"
                  />
                  {orderNumber && (
                    <button
                      type="button"
                      onClick={() => {
                        setOrderNumber('');
                        orderInputRef.current?.focus();
                      }}
                      aria-label="ล้างหมายเลขออเดอร์"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Payment Status + Arrival Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    วิธีชำระเงิน
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-1.5">
                    {PAYMENT_LABEL_PRESETS.map((item) => {
                      const active = paymentLabel === item.label;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => setPaymentLabel(item.label)}
                          className={`h-9 px-2 rounded-lg border text-xs font-display font-bold cursor-pointer transition-colors ${
                            active
                              ? item.activeClass
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={paymentLabel}
                    onChange={(e) => setPaymentLabel(e.target.value)}
                    placeholder="เลือกหรือพิมพ์วิธีชำระเงิน"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-[#00B14F] focus:outline-none"
                  />
                  <label className="block text-xs font-bold text-slate-700 mt-3 mb-1.5">หมายเหตุ</label>
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="เช่น ฝากไว้หน้าประตู / โทรก่อนถึง"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold placeholder:text-slate-400 focus:border-[#00B14F] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="flex items-center gap-1 text-xs font-bold text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-[#00B14F]" />
                      <span>เวลา / ข้อความใต้เลข</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setArrivalTimeText(formatThaiShortArrivalTime(new Date()))}
                      className="text-[11px] font-display font-bold text-[#00883D] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>เวลาปัจจุบัน</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={arrivalTimeText}
                    onChange={(e) => setArrivalTimeText(e.target.value)}
                    placeholder="08/12/69 19:40"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white font-mono-tabular text-sm font-semibold focus:border-[#00B14F] focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    ดึงเวลาปัจจุบันให้อัตโนมัติ หรือลบ/แก้ไขได้
                  </p>
                </div>
              </div>

              {/* Full Text Customization Drawer for ALL Label Texts */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowAllTextEditor((v) => !v)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-display font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Pencil className="w-3.5 h-3.5 text-[#00B14F]" />
                    <span>แก้ไขข้อความในใบปะหน้าได้ทั้งหมด</span>
                  </span>
                  {showAllTextEditor ? (
                    <ChevronUp className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  )}
                </button>

                {showAllTextEditor && (
                  <div className="p-3.5 border-t border-slate-100 space-y-2.5 bg-slate-50/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        ปรับแต่งหรือลบข้อความส่วนไหนก็ได้ตามต้องการ
                      </span>
                      <button
                        type="button"
                        onClick={handleResetPresetTexts}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-display font-semibold text-slate-700 flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>คืนค่าข้อความเดิม</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          หัวข้อแถบสีดำด้านบน
                        </label>
                        <input
                          type="text"
                          value={headerTitle}
                          onChange={(e) => setHeaderTitle(e.target.value)}
                          placeholder="เช่น GRAB FOOD"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          คำนำหน้าเวลา
                        </label>
                        <input
                          type="text"
                          value={arrivalPrefix}
                          onChange={(e) => setArrivalPrefix(e.target.value)}
                          placeholder="คนขับมาถึงในเวลา:"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          หัวข้อในกรอบชำระเงิน
                        </label>
                        <input
                          type="text"
                          value={paymentTitle}
                          onChange={(e) => setPaymentTitle(e.target.value)}
                          placeholder="วิธีชำระเงิน:"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          ข้อความขอบคุณ (บรรทัด 1)
                        </label>
                        <input
                          type="text"
                          value={thankLine1}
                          onChange={(e) => setThankLine1(e.target.value)}
                          placeholder="ขอบคุณที่ใช้บริการ"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          ข้อความชวนให้คะแนน (บรรทัด 2)
                        </label>
                        <input
                          type="text"
                          value={thankLine2}
                          onChange={(e) => setThankLine2(e.target.value)}
                          placeholder="หากประทับใจ กด"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          ข้อความปิดท้ายใต้ดาว (บรรทัด 3)
                        </label>
                        <input
                          type="text"
                          value={thankLine3}
                          onChange={(e) => setThankLine3(e.target.value)}
                          placeholder="ให้ไรเดอร์ ด้วยนะครับ"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 text-amber-500" />
                        <span>แสดงรูปดาว 5 ดวง</span>
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={showStars}
                        onClick={() => setShowStars((v) => !v)}
                        className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                          showStars ? 'bg-[#00B14F]' : 'bg-slate-300'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                            showStars ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Step 2: Live WYSIWYG Thermal Print Preview */}
            <div className="rounded-2xl border border-slate-200 bg-slate-100 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-display font-bold text-slate-800 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#00B14F]" />
                  <span>2. หน้ารีวิวพิมพ์ใบปะหน้า (ขนาดจริงตามกระดาษ)</span>
                </span>
                <span className="font-mono-tabular font-bold text-[#00883D] bg-[#EAFBF1] px-2 py-0.5 rounded-md text-xs">
                  {widthMm}×{heightMm}mm
                </span>
              </div>

              <div className="w-full min-h-[160px] flex items-center justify-center py-2">
                {previewDataUrl ? (
                  <img
                    src={previewDataUrl}
                    alt={`ตัวอย่างใบปะหน้า ${fullOrderCode}`}
                    className="max-h-[65vh] max-w-full object-contain bg-white border border-slate-300 shadow-md rounded-xs"
                    style={{width: '100%', filter: printImageFilter}}
                  />
                ) : (
                  <div className="text-xs text-slate-400">กำลังสร้างตัวอย่างใบปะหน้า...</div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
              <div>
                <p className="text-xs font-display font-bold text-slate-800 mb-2">ขอบเขตการพิมพ์</p>
                <div className="grid grid-cols-4 gap-2">
                  {([{id:'narrow',label:'แคบ',margin:5},{id:'fit',label:'พอดี',margin:2},{id:'full',label:'เต็มหน้า',margin:0}] as const).map((option) => (
                    <button key={option.id} type="button" onClick={() => {
                      setPrintFit(option.id);
                      setPrintMargins({top:option.margin,right:option.margin,bottom:option.margin,left:option.margin});
                    }}
                      className={`h-9 rounded-lg border text-xs font-bold ${printFit === option.id ? 'bg-[#EAFBF1] border-[#00B14F] text-[#00883D]' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                      {option.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  {([
                    {key:'top',label:'ขอบบน'},
                    {key:'right',label:'ขอบขวา'},
                    {key:'bottom',label:'ขอบล่าง'},
                    {key:'left',label:'ขอบซ้าย'},
                  ] as const).map((edge) => (
                    <label key={edge.key} className="block text-[11px] font-semibold text-slate-600">
                      {edge.label} (มม.)
                      <input
                        type="number"
                        min={0}
                        max={12}
                        step={0.5}
                        value={printMargins[edge.key]}
                        onChange={(event) => {
                          const next = Number(event.target.value);
                          if (!Number.isFinite(next)) return;
                          setPrintFit(null);
                          setPrintMargins((current) => ({...current,[edge.key]:Math.min(12,Math.max(0,next))}));
                        }}
                        className="mt-1 w-full h-9 rounded-lg border border-slate-300 px-2 text-center font-mono-tabular text-sm font-bold text-slate-800 focus:border-[#00B14F] focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500">ขอบทั้ง 4 ด้านจะเว้นพื้นที่จริงในภาพตัวอย่างและไฟล์ที่ส่งพิมพ์ โดยรักษาสัดส่วนของข้อมูล</p>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                <span className="text-xs font-bold text-slate-800">จำนวนสำเนา</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setPrintCopies((v) => Math.max(1, v - 1))} disabled={printCopies <= 1} aria-label="ลดจำนวนสำเนา" className="w-8 h-8 rounded-lg border border-slate-300 bg-white text-slate-700 flex items-center justify-center disabled:opacity-40"><Minus className="w-4 h-4" /></button>
                  <span className="min-w-8 text-center font-mono-tabular font-extrabold text-sm">{printCopies}</span>
                  <button type="button" onClick={() => setPrintCopies((v) => Math.min(20, v + 1))} disabled={printCopies >= 20} aria-label="เพิ่มจำนวนสำเนา" className="w-8 h-8 rounded-lg border border-slate-300 bg-white text-slate-700 flex items-center justify-center disabled:opacity-40"><Plus className="w-4 h-4" /></button>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="order-print-darkness" className="font-bold text-slate-800">ความเข้มภาพก่อนพิมพ์</label>
                  <span className="font-mono-tabular text-[#00883D]">{printDarkness}%</span>
                </div>
                <input id="order-print-darkness" type="range" min="0" max="100" step="5" value={printDarkness}
                  onChange={(e) => setPrintDarkness(Number(e.target.value))} className="w-full accent-[#00B14F]" />
                <p className="text-[10px] text-slate-500">ปรับความเข้มของภาพที่ส่งพิมพ์ ไม่ใช่การตั้งค่าความร้อนของหัวพิมพ์โดยตรง</p>
              </div>
            </div>

            {/* Step 3: Orientation & Thermal Paper Sizes */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-display font-bold text-sm text-slate-800">
                  3. เลือกแนวกระดาษ & ขนาดเครื่องพิมพ์ความร้อน
                </span>
                <span className="text-xs font-mono-tabular font-bold text-[#00883D] bg-[#EAFBF1] px-2.5 py-0.5 rounded-lg">
                  {widthMm} × {heightMm} มม. · {orientation === 'landscape' ? 'แนวนอน' : 'แนวตั้ง'}
                </span>
              </div>

              {/* Orientation Switch */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`h-11 px-3 rounded-xl border-2 text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    orientation === 'landscape'
                      ? 'bg-[#EAFBF1] border-[#00B14F] text-[#00883D]'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <RectangleHorizontal className="w-4 h-4 shrink-0" />
                  <span>แนวนอน</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`h-11 px-3 rounded-xl border-2 text-xs sm:text-sm font-display font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    orientation === 'portrait'
                      ? 'bg-[#EAFBF1] border-[#00B14F] text-[#00883D]'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <RectangleVertical className="w-4 h-4 shrink-0" />
                  <span>แนวตั้ง</span>
                </button>
              </div>

              {/* Thermal Paper Presets */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {THERMAL_PAPER_PRESETS.map((preset) => {
                  const active = paperPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPaperPresetId(preset.id)}
                      className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                        active
                          ? 'bg-[#EAFBF1] border-[#00B14F] ring-1 ring-[#00B14F]/30'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <p
                        className={`font-display font-bold text-xs truncate ${
                          active ? 'text-[#00883D]' : 'text-[#1A1D1F]'
                        }`}
                      >
                        {preset.label}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate mt-0.5">{preset.desc}</p>
                    </button>
                  );
                })}
              </div>

              {paperPresetId === 'custom' && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ด้านสั้น / กว้าง (มม.)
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
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono-tabular text-sm font-bold text-center focus:border-[#00B14F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ด้านยาว / สูง (มม.)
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
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono-tabular text-sm font-bold text-center focus:border-[#00B14F] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Bottom Print & Export Actions */}
          <div className="p-3.5 sm:p-4 border-t border-slate-200 bg-white grid grid-cols-3 gap-2 shrink-0">
            <button
              type="button"
              disabled={!previewDataUrl}
              onClick={handlePrint}
              className="col-span-3 sm:col-span-1 h-12 rounded-xl bg-[#1A1D1F] hover:bg-black disabled:opacity-45 text-white font-display font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>สั่งพิมพ์ใบปะหน้า</span>
            </button>
            <button
              type="button"
              disabled={isExporting || !previewDataUrl}
              onClick={handleDownloadPng}
              className="col-span-3 sm:col-span-1 h-12 rounded-xl bg-[#EAFBF1] border border-[#00B14F]/40 hover:bg-[#D7F5E3] disabled:opacity-45 text-[#00883D] font-display font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>บันทึกรูป (.PNG)</span>
            </button>
            <button
              type="button"
              onClick={() => { playKeypadBeep(soundEnabled); onClose(); }}
              className="col-span-3 sm:col-span-1 h-12 rounded-xl bg-[#00B14F] hover:bg-[#009944] text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4 rotate-180" />
              <span>กลับหน้าคิดเงิน</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Thermal Print Portal (isolated from app chrome during @media print) */}
      {previewDataUrl &&
        typeof document !== 'undefined' &&
        createPortal(
          <div id="order-label-print-portal" className="hidden">
            {Array.from({length: printCopies}, (_, index) => (
              <div key={index} className="order-label-print-copy" style={{width: `${widthMm}mm`, height: `${heightMm}mm`}}>
                <img
                  src={previewDataUrl}
                  alt={`ใบปะหน้า ${fullOrderCode} สำเนาที่ ${index + 1}`}
                  className="order-label-print-image"
                  style={{width: '100%', filter: printImageFilter}}
                />
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
};
