import React, {useEffect, useRef, useState} from 'react';
import {
  Banknote,
  Calculator,
  Check,
  CheckCircle2,
  Delete,
  Download,
  Eye,
  EyeOff,
  Printer,
  QrCode,
  RotateCcw,
  Share2,
  Sparkles,
  Split,
  User,
  X,
} from 'lucide-react';
import type {MediaSettings, PaymentMethod, StoreSettings, Transaction} from '../types/pos';
import {formatBaht, formatThaiDateTime, getPaymentMethodLabel} from '../utils/format';
import {formatPromptPayDisplay, formatPromptPayMasked} from '../utils/promptpay';
import {
  downloadCanvasImage,
  generatePromptPayCardCanvas,
  generateReceiptCanvas,
  shareCanvasImage,
} from '../utils/slipGenerator';
import {playClearBeep, playKeypadBeep, playSuccessChime} from '../utils/sound';
import {PromptPayQr} from './PromptPayQr';

interface PaymentModalProps {
  isOpen: boolean;
  totalAmount: number;
  initialMethod: PaymentMethod;
  settings: StoreSettings;
  media?: MediaSettings;
  now?: Date;
  onClose: () => void;
  onComplete: (payload: {
    method: PaymentMethod;
    cashReceived: number;
    changeAmount: number;
    qrAmount: number;
    cashPart: number;
    note?: string;
  }) => Transaction;
}

export type PaymentModalTab = PaymentMethod | 'calculator';

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  totalAmount,
  initialMethod,
  settings,
  media,
  now = new Date(),
  onClose,
  onComplete,
}) => {

  const [method, setMethod] = useState<PaymentModalTab>(initialMethod);
  const [lastPaymentMethod, setLastPaymentMethod] = useState<PaymentMethod>(initialMethod);
  const [effectiveTotal, setEffectiveTotal] = useState<number>(totalAmount);

  // Calculator State (Permanently preserved between payment & calculator screens)
  const [calcDisplay, setCalcDisplay] = useState<string>('0');
  const [calcExpression, setCalcExpression] = useState<string>('');
  const [calcPrevValue, setCalcPrevValue] = useState<number | null>(null);
  const [calcOp, setCalcOp] = useState<string | null>(null);
  const [calcWaitingForOperand, setCalcWaitingForOperand] = useState<boolean>(false);

  const [cashInput, setCashInput] = useState<string>('');
  const [splitCashInput, setSplitCashInput] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [completedTx, setCompletedTx] = useState<Transaction | null>(null);

  const [isClosingEffect, setIsClosingEffect] = useState<boolean>(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [showFullPromptPay, setShowFullPromptPay] = useState<boolean>(false);

  const modalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMethod(initialMethod);
      setLastPaymentMethod(initialMethod);
      setEffectiveTotal(totalAmount);
      setCashInput('');
      const suggestedHalf = Math.floor(totalAmount / 2);
      setSplitCashInput(suggestedHalf > 0 ? String(suggestedHalf) : '0');
      setNote('');
      setCompletedTx(null);
      setIsClosingEffect(false);
      setActionFeedback(null);
      setShowFullPromptPay(false);
      setCalcDisplay(String(totalAmount));
      setCalcExpression('');
      setCalcPrevValue(null);
      setCalcOp(null);
      setCalcWaitingForOperand(false);
    }
  }, [isOpen, initialMethod, totalAmount]);

  if (!isOpen) return null;

  const currentTotal = effectiveTotal;
  const isCashEmpty = cashInput.trim() === '';
  const cashReceived = Math.max(0, parseFloat(cashInput) || 0);
  const cashShort = isCashEmpty || cashReceived < currentTotal;
  const changeAmount = cashShort ? 0 : Math.round((cashReceived - currentTotal) * 100) / 100;

  const splitCashVal = Math.max(0, parseFloat(splitCashInput) || 0);
  const splitCashValid = splitCashVal > 0 && splitCashVal < currentTotal;
  const splitQrRemaining = Math.max(
    0,
    Math.round((currentTotal - Math.min(splitCashVal, currentTotal)) * 100) / 100,
  );

  const showFeedback = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 2500);
  };

  const handleSelectTab = (tab: PaymentModalTab) => {
    playKeypadBeep(settings.soundEnabled);
    setMethod(tab);
    if (tab !== 'calculator') {
      setLastPaymentMethod(tab);
    }
  };

  // Calculator logic
  const handleCalcDigit = (digit: string) => {
    if (calcWaitingForOperand) {
      setCalcDisplay(digit === '.' ? '0.' : digit);
      setCalcWaitingForOperand(false);
    } else {
      if (digit === '.') {
        if (!calcDisplay.includes('.')) {
          setCalcDisplay(calcDisplay + '.');
        }
      } else if (digit === '00') {
        if (calcDisplay !== '0' && calcDisplay.length < 12) {
          setCalcDisplay(calcDisplay + '00');
        }
      } else {
        if (calcDisplay === '0') {
          setCalcDisplay(digit);
        } else if (calcDisplay.length < 12) {
          setCalcDisplay(calcDisplay + digit);
        }
      }
    }
  };

  const handleCalcOperator = (op: string) => {
    const inputValue = parseFloat(calcDisplay) || 0;

    if (calcPrevValue === null) {
      setCalcPrevValue(inputValue);
      setCalcExpression(`${inputValue} ${op}`);
    } else if (calcOp) {
      const current = calcPrevValue;
      let result = current;
      if (calcOp === '+') result = current + inputValue;
      else if (calcOp === '-') result = current - inputValue;
      else if (calcOp === '×' || calcOp === '*') result = current * inputValue;
      else if (calcOp === '÷' || calcOp === '/') result = inputValue !== 0 ? current / inputValue : 0;

      const rounded = Math.round(result * 100) / 100;
      setCalcPrevValue(rounded);
      setCalcDisplay(String(rounded));
      setCalcExpression(`${rounded} ${op}`);
    }

    setCalcWaitingForOperand(true);
    setCalcOp(op);
  };

  const handleCalcEquals = () => {
    if (calcOp === null || calcPrevValue === null) return;
    const inputValue = parseFloat(calcDisplay) || 0;
    let result = calcPrevValue;
    if (calcOp === '+') result = calcPrevValue + inputValue;
    else if (calcOp === '-') result = calcPrevValue - inputValue;
    else if (calcOp === '×' || calcOp === '*') result = calcPrevValue * inputValue;
    else if (calcOp === '÷' || calcOp === '/') result = inputValue !== 0 ? calcPrevValue / inputValue : 0;

    const rounded = Math.round(result * 100) / 100;
    setCalcExpression(`${calcPrevValue} ${calcOp} ${inputValue} =`);
    setCalcDisplay(String(rounded));
    setCalcPrevValue(null);
    setCalcOp(null);
    setCalcWaitingForOperand(true);
  };

  const handleCalcClear = () => {
    setCalcDisplay('0');
    setCalcExpression('');
    setCalcPrevValue(null);
    setCalcOp(null);
    setCalcWaitingForOperand(false);
  };

  const handleCalcBackspace = () => {
    if (calcWaitingForOperand) return;
    if (calcDisplay.length <= 1 || (calcDisplay.length === 2 && calcDisplay.startsWith('-'))) {
      setCalcDisplay('0');
    } else {
      setCalcDisplay(calcDisplay.slice(0, -1));
    }
  };

  const handleApplyCalcToTotal = () => {
    const val = Math.max(0, parseFloat(calcDisplay) || 0);
    if (val > 0) {
      setEffectiveTotal(val);
      showFeedback(`ปรับยอดชำระเป็น ${formatBaht(val)} เรียบร้อย`);
    }
    setMethod(lastPaymentMethod);
  };

  const handleApplyCalcToCash = () => {
    const val = Math.max(0, parseFloat(calcDisplay) || 0);
    setCashInput(val % 1 === 0 ? String(val) : val.toFixed(2));
    showFeedback(`บันทึกเงินสดรับมา ${formatBaht(val)} เรียบร้อย`);
    setMethod('cash');
    setLastPaymentMethod('cash');
  };

  const handleConfirmCash = () => {
    if (cashShort) return;
    playSuccessChime(settings.soundEnabled);
    const tx = onComplete({
      method: 'cash',
      cashReceived,
      changeAmount,
      qrAmount: 0,
      cashPart: currentTotal,
      note: note.trim() || undefined,
    });
    setCompletedTx(tx);
  };

  const handleConfirmPromptPay = () => {
    playSuccessChime(settings.soundEnabled);
    const tx = onComplete({
      method: 'promptpay',
      cashReceived: 0,
      changeAmount: 0,
      qrAmount: currentTotal,
      cashPart: 0,
      note: note.trim() || undefined,
    });
    setCompletedTx(tx);
  };

  const handleConfirmSplit = () => {
    if (!splitCashValid) return;
    playSuccessChime(settings.soundEnabled);
    const tx = onComplete({
      method: 'split',
      cashReceived: splitCashVal,
      changeAmount: 0,
      qrAmount: splitQrRemaining,
      cashPart: splitCashVal,
      note: note.trim() || undefined,
    });
    setCompletedTx(tx);
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleSaveSlipFile = async () => {
    if (!completedTx || isExporting) return;
    setIsExporting(true);
    try {
      const canvas = await generateReceiptCanvas(completedTx, settings);
      const fileName = `slip-${completedTx.receiptNo}.png`;
      const ok = await downloadCanvasImage(canvas, fileName);
      if (ok) {
        showFeedback('บันทึกรูปภาพสลิปลงเครื่องเรียบร้อย');
      } else {
        showFeedback('ไม่สามารถบันทึกไฟล์ได้ กรุณาลองใหม่อีกครั้ง');
      }
    } catch {
      showFeedback('เกิดข้อผิดพลาดในการสร้างไฟล์สลิป');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareSlip = async () => {
    if (!completedTx || isExporting) return;
    setIsExporting(true);
    try {
      const canvas = await generateReceiptCanvas(completedTx, settings);
      const fileName = `slip-${completedTx.receiptNo}.png`;
      const res = await shareCanvasImage(
        canvas,
        fileName,
        `ใบเสร็จรับเงิน ${completedTx.receiptNo}`,
        `ใบเสร็จรับเงิน Grab Driver POS ยอด ${formatBaht(completedTx.totalAmount)} เลขที่ ${completedTx.receiptNo}`,
      );
      showFeedback(res.message);
    } catch {
      showFeedback('เกิดข้อผิดพลาดในการแชร์');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveQrCard = async (targetAmount: number) => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const canvas = await generatePromptPayCardCanvas(settings.promptPayId, targetAmount, settings);
      if (!canvas) {
        showFeedback('ไม่สามารถสร้างรูปภาพ QR ได้');
        return;
      }
      const fileName = `qr-promptpay-${targetAmount}.png`;
      const ok = await downloadCanvasImage(canvas, fileName);
      if (ok) {
        showFeedback('บันทึกรูปภาพ QR ลงเครื่องเรียบร้อย');
      } else {
        showFeedback('ไม่สามารถบันทึกไฟล์ได้ กรุณาลองใหม่อีกครั้ง');
      }
    } catch {
      showFeedback('เกิดข้อผิดพลาดในการบันทึกรูป QR');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareQrCard = async (targetAmount: number) => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const canvas = await generatePromptPayCardCanvas(settings.promptPayId, targetAmount, settings);
      if (!canvas) {
        showFeedback('ไม่สามารถสร้างรูปภาพ QR ได้');
        return;
      }
      const fileName = `qr-promptpay-${targetAmount}.png`;
      const res = await shareCanvasImage(
        canvas,
        fileName,
        `QR พร้อมเพย์ ${formatBaht(targetAmount)}`,
        `QR พร้อมเพย์ ยอดชำระ ${formatBaht(targetAmount)} บัญชี ${settings.promptPayAccountName || settings.storeName}`,
      );
      showFeedback(res.message);
    } catch {
      showFeedback('เกิดข้อผิดพลาดในการแชร์รูป QR');
    } finally {
      setIsExporting(false);
    }
  };

  const handleNextCustomerWithEffect = () => {
    if (isClosingEffect) return;
    setIsClosingEffect(true);
    playClearBeep(settings.soundEnabled);
    setTimeout(() => {
      onClose();
    }, 360);
  };

  const driverName = settings.driverName.trim() || 'ธนากร ราชพันแสน';
  const driverVehicle = settings.driverSubInfo?.trim() || 'Scoopy-i';
  const welcomeText = settings.welcomeTitle.trim() || 'ยินดีต้อนรับ';
  const welcomeSub = settings.welcomeSubtitle.trim() || 'ขอบคุณที่ใช้บริการ';

  const isQrShowing = !completedTx && (method === 'promptpay' || method === 'split');

  const rawMarquee =
    media?.marqueeText?.trim() ||
    'สะดวก ปลอดภัย สแกนจ่ายได้ทุกธนาคาร · ตรวจสอบชื่อบัญชีก่อนยืนยันการโอนเงิน · ขอบคุณที่ใช้บริการครับ';

  // Remove "QR พร้อมเพย์" text from the marquee text on the scan screen
  const marqueeText =
    rawMarquee
      .replace(/QR\s*พร้อมเพย์/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim() || 'สะดวก ปลอดภัย สแกนจ่ายได้ทุกธนาคาร · ตรวจสอบยอดเงินก่อนยืนยัน · ขอบคุณที่ใช้บริการครับ';

  const marqueeSpeedKey =
    media?.marqueeSpeed === 'slow'
      ? 'slow'
      : media?.marqueeSpeed === 'fast'
        ? 'fast'
        : 'medium';

  const marqueeStyle = media?.marqueeStyle || 'scroll';
  const marqueeHorizClass =
    marqueeStyle === 'scroll-right'
      ? `animate-marquee-right-${marqueeSpeedKey}`
      : `animate-marquee-${marqueeSpeedKey}`;
  const marqueeVertClass =
    marqueeStyle === 'scroll-down'
      ? `animate-marquee-down-${marqueeSpeedKey}`
      : `animate-marquee-up-${marqueeSpeedKey}`;
  const marqueeBlinkClass =
    marqueeStyle === 'blink' || media?.marqueeBlink
      ? `animate-marquee-blink-${marqueeSpeedKey}`
      : '';

  const marqueeSize = media?.marqueeSize || 'md';
  const marqueeTextSizeClass =
    marqueeSize === 'sm'
      ? 'text-xs font-semibold'
      : marqueeSize === 'lg'
        ? 'text-base sm:text-lg font-bold'
        : marqueeSize === 'xl'
          ? 'text-lg sm:text-xl font-bold'
          : marqueeSize === '2xl'
            ? 'text-xl sm:text-2xl font-extrabold'
            : 'text-sm font-semibold';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 transition-opacity duration-300 ${
        isClosingEffect ? 'opacity-0' : 'opacity-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="หน้าต่างรับชำระเงิน"
    >
      <div
        ref={modalRef}
        className={`w-full sm:max-w-xl bg-white h-dvh sm:h-auto sm:max-h-[96vh] rounded-none sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col relative transition-all ${
          isClosingEffect ? 'animate-modal-exit' : ''
        }`}
      >
        {/* Top Brand Green Bar */}
        <div className="h-1.5 w-full bg-[#00B14F] shrink-0" />

        {/* Comprehensive Top Bar Showing All Header Info (Logo, Driver, Vehicle, Date/Time, Total Amount, Close) */}
        <div className="bg-gradient-to-r from-slate-50 via-white to-[#EAFBF1]/60 px-3.5 sm:px-5 py-2 sm:py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2.5 shrink-0">
          {/* Left: Framed Logo + Driver Info */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-slate-200/90 bg-white shadow-xs flex items-center justify-center overflow-hidden shrink-0">
              {settings.headerLogoDataUrl ? (
                <img
                  src={settings.headerLogoDataUrl}
                  alt="โลโก้ร้าน"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#EAFBF1] to-white text-[#00B14F]">
                  <User className="w-5 h-5" />
                </div>
              )}
            </div>

            <div className="flex flex-col items-start justify-center min-w-0">
              <p className="font-display font-extrabold text-sm sm:text-base text-[#1A1D1F] leading-snug truncate max-w-full">
                {driverName}
              </p>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-display font-bold text-xs text-[#00883D] leading-none">
                  {driverVehicle}
                </span>
                <span className="text-slate-300 text-xs">·</span>
                <time
                  dateTime={now.toISOString()}
                  className="text-[10px] sm:text-[11px] font-mono-tabular font-medium text-slate-500 leading-none whitespace-nowrap"
                >
                  {formatThaiDateTime(now)}
                </time>
              </div>
            </div>
          </div>

          {/* Right: Total Amount Badge + Welcome Greeting + Close Button */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {!completedTx && (
              <div className="flex flex-col items-end text-right">
                <span className="text-[10px] font-display font-semibold text-slate-500 leading-none">
                  ยอดชำระ
                </span>
                <span className="font-mono-tabular font-black text-lg sm:text-xl text-[#00883D] leading-tight">
                  {formatBaht(totalAmount)}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleNextCustomerWithEffect}
              aria-label="ปิดหน้าต่าง"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Running Marquee Text Bar Directly Under Driver Info (Active during QR display) */}
        {isQrShowing && (
          <div className="w-full bg-[#00883D] text-white py-1 px-3 overflow-hidden border-b border-[#007032] flex items-center shrink-0 shadow-2xs select-none">
            <div className="overflow-hidden flex-1 relative whitespace-nowrap text-xs">
              {marqueeStyle === 'scroll' || marqueeStyle === 'scroll-right' ? (
                <div
                  className={`flex w-max whitespace-nowrap will-change-transform ${marqueeHorizClass}`}
                >
                  <span
                    className={`font-display tracking-wide text-white/95 pr-12 ${marqueeTextSizeClass} ${marqueeBlinkClass}`}
                  >
                    {marqueeText}
                  </span>
                  <span
                    className={`font-display tracking-wide text-white/95 pr-12 ${marqueeTextSizeClass} ${marqueeBlinkClass}`}
                    aria-hidden="true"
                  >
                    {marqueeText}
                  </span>
                </div>
              ) : marqueeStyle === 'scroll-up' || marqueeStyle === 'scroll-down' ? (
                <div className="relative overflow-hidden w-full">
                  <div
                    className={`invisible font-display text-center truncate ${marqueeTextSizeClass}`}
                    aria-hidden="true"
                  >
                    {marqueeText}
                  </div>
                  <div
                    className={`absolute inset-x-0 top-0 flex flex-col will-change-transform ${marqueeVertClass}`}
                  >
                    <div
                      className={`font-display text-center truncate pb-2 text-white/95 ${marqueeTextSizeClass} ${marqueeBlinkClass}`}
                    >
                      {marqueeText}
                    </div>
                    <div
                      className={`font-display text-center truncate pb-2 text-white/95 ${marqueeTextSizeClass} ${marqueeBlinkClass}`}
                      aria-hidden="true"
                    >
                      {marqueeText}
                    </div>
                  </div>
                </div>
              ) : marqueeStyle === 'blink' ? (
                <div
                  className={`text-center font-display truncate text-white/95 ${marqueeTextSizeClass} animate-marquee-blink-${marqueeSpeedKey}`}
                >
                  {marqueeText}
                </div>
              ) : marqueeStyle === 'fade' ? (
                <div
                  className={`text-center font-display truncate text-white/95 ${marqueeTextSizeClass} animate-fade-cycle ${marqueeBlinkClass}`}
                >
                  {marqueeText}
                </div>
              ) : (
                <div
                  className={`text-center font-display truncate text-white/95 ${marqueeTextSizeClass} ${marqueeBlinkClass}`}
                >
                  {marqueeText}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal Action Status Banner (Shown when transaction is completed) */}
        {completedTx && (
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
            <span className="font-display font-bold text-sm text-slate-800">
              สถานะ: รับชำระเรียบร้อย
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-display font-semibold text-slate-600">
                ยอดรวม:
              </span>
              <span className="font-mono-tabular font-black text-xl text-[#00883D]">
                {formatBaht(totalAmount)}
              </span>
            </div>
          </div>
        )}

        {/* Toast / Action Feedback */}
        {actionFeedback && (
          <div className="bg-[#EAFBF1] border-b border-[#BBF7D0] px-4 py-2 text-center text-xs font-display font-semibold text-[#00883D] flex items-center justify-center gap-1.5 animate-fadeIn">
            <Check className="w-3.5 h-3.5 stroke-[2.8]" />
            <span>{actionFeedback}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-2.5 sm:p-4 overflow-y-auto flex-1 flex flex-col">
          {completedTx ? (
            <div className="flex flex-col items-center text-center py-1">
              <div className="relative mb-3">
                <div className="w-16 h-16 rounded-full bg-[#EAFBF1] flex items-center justify-center text-[#00B14F] shadow-xs">
                  <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
                </div>
                {isClosingEffect && (
                  <div className="absolute inset-0 rounded-full border-4 border-[#00B14F] animate-ripple-burst" />
                )}
              </div>

              <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#1A1D1F]">
                บันทึกยอดรับเงินเรียบร้อย
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                เลขที่รายการ {completedTx.receiptNo} · {formatThaiDateTime(completedTx.createdAt)}
              </p>

              {/* Receipt Breakdown Card */}
              <div className="w-full mt-4 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm sm:text-base space-y-2.5 text-left">
                <div className="flex justify-between items-center">
                  <span className="text-slate-700 font-medium">ช่องทางชำระเงิน</span>
                  <span className="font-display font-bold text-[#1A1D1F]">
                    {getPaymentMethodLabel(completedTx.method)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-700 font-semibold">ยอดรวมสุทธิ</span>
                  <span className="font-mono-tabular font-black text-2xl sm:text-3xl text-[#00B14F]">
                    {formatBaht(completedTx.totalAmount)}
                  </span>
                </div>

                {completedTx.cashPart > 0 && (
                  <div className="flex justify-between text-xs pt-2 border-t border-slate-200">
                    <span className="text-slate-500">ชำระด้วยเงินสด</span>
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      {formatBaht(completedTx.cashPart)}
                    </span>
                  </div>
                )}
                {completedTx.qrAmount > 0 && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">ชำระด้วย QR พร้อมเพย์</span>
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      {formatBaht(completedTx.qrAmount)}
                    </span>
                  </div>
                )}
                {completedTx.method === 'cash' && (
                  <>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">รับเงินสดมา</span>
                      <span className="font-mono-tabular text-slate-700">
                        {formatBaht(completedTx.cashReceived)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-[#00B14F]">
                      <span>เงินทอน</span>
                      <span className="font-mono-tabular">{formatBaht(completedTx.changeAmount)}</span>
                    </div>
                  </>
                )}
                {completedTx.note && (
                  <div className="flex justify-between text-xs pt-2 border-t border-slate-200">
                    <span className="text-slate-500">หมายเหตุ</span>
                    <span className="text-slate-700">{completedTx.note}</span>
                  </div>
                )}
              </div>

              {/* Instant Action Toolbar: บันทึกไฟล์ + แชร์ + พิมพ์สลิป */}
              <div className="w-full grid grid-cols-3 gap-2 mt-4">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleSaveSlipFile}
                  className="h-11 rounded-xl bg-white border border-slate-200 hover:border-[#00B14F]/40 hover:bg-[#EAFBF1] text-xs font-display font-bold text-slate-800 flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition-colors disabled:opacity-50"
                  title="บันทึกรูปภาพใบเสร็จลงแกลเลอรี่/เครื่อง"
                >
                  <Download className="w-4 h-4 text-[#00B14F]" />
                  <span>บันทึกไฟล์</span>
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleShareSlip}
                  className="h-11 rounded-xl bg-white border border-slate-200 hover:border-[#00B14F]/40 hover:bg-[#EAFBF1] text-xs font-display font-bold text-[#00883D] flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition-colors disabled:opacity-50"
                  title="แชร์ไฟล์ใบเสร็จไปยัง LINE หรือแอพในเครื่อง"
                >
                  <Share2 className="w-4 h-4 text-[#00883D]" />
                  <span>แชร์</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="h-11 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-display font-semibold text-slate-700 flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                >
                  <Printer className="w-4 h-4 text-slate-500" />
                  <span>พิมพ์สลิป</span>
                </button>
              </div>

              {/* Next Customer Button with Animation Effect */}
              <button
                type="button"
                onClick={handleNextCustomerWithEffect}
                className="w-full h-13 mt-4 rounded-xl bg-[#00B14F] hover:bg-[#009944] active:scale-[0.99] text-white font-display font-bold text-base flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>รับงาน / ลูกค้าถัดไป</span>
              </button>
            </div>
          ) : (
            <>
              {/* Payment Method Switcher (Cash, QR, Split, Calculator) */}
              <div className={`grid ${isQrShowing ? "grid-cols-3" : "grid-cols-4"} gap-1 p-0.5 bg-slate-100 rounded-xl mb-2 shrink-0`}>
                <button
                  type="button"
                  onClick={() => handleSelectTab('cash')}
                  className={`py-1.5 px-1 sm:px-2 rounded-lg text-[11px] sm:text-xs font-display font-bold flex items-center justify-center gap-1 transition-all whitespace-nowrap cursor-pointer ${
                    method === 'cash'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  <Banknote className={`w-3.5 h-3.5 shrink-0 ${method === 'cash' ? 'text-white' : 'text-emerald-600'}`} />
                  <span>เงินสด</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('promptpay')}
                  className={`py-1.5 px-1 sm:px-2 rounded-lg text-[11px] sm:text-xs font-display font-bold flex items-center justify-center gap-1 transition-all whitespace-nowrap cursor-pointer ${
                    method === 'promptpay'
                      ? 'bg-[#0052A5] text-white shadow-xs'
                      : 'text-[#0052A5] hover:bg-blue-50'
                  }`}
                >
                  <QrCode className={`w-3.5 h-3.5 shrink-0 ${method === 'promptpay' ? 'text-white' : 'text-[#0052A5]'}`} />
                  <span>QR พร้อมเพย์</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('split')}
                  className={`py-1.5 px-1 sm:px-2 rounded-lg text-[11px] sm:text-xs font-display font-bold flex items-center justify-center gap-1 transition-all whitespace-nowrap cursor-pointer ${
                    method === 'split'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-violet-700 hover:bg-violet-50'
                  }`}
                >
                  <Split className={`w-3.5 h-3.5 shrink-0 ${method === 'split' ? 'text-white' : 'text-violet-600'}`} />
                  <span>เงินสด+QR</span>
                </button>
                {!isQrShowing && (
                  <button
                    type="button"
                    onClick={() => handleSelectTab('calculator')}
                    className={`py-1.5 px-1 sm:px-2 rounded-lg text-[11px] sm:text-xs font-display font-bold flex items-center justify-center gap-1 transition-all whitespace-nowrap cursor-pointer ${
                      method === 'calculator'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-amber-800 hover:bg-amber-50'
                    }`}
                  >
                    <Calculator className={`w-3.5 h-3.5 shrink-0 ${method === 'calculator' ? 'text-white' : 'text-amber-600'}`} />
                    <span>เครื่องคิดเลข</span>
                  </button>
                )}
              </div>

              {/* Method 1: Cash */}
              {method === 'cash' && (
                <div className="space-y-4">
                  {/* Framed Cash Received & Change Verification Box (Moved Above Cash Input) */}
                  <div
                    className={`rounded-2xl border-2 p-3.5 sm:p-4 space-y-3 ${
                      isCashEmpty
                        ? 'bg-slate-50 border-slate-200'
                        : cashShort
                          ? 'bg-rose-50/75 border-rose-300'
                          : 'bg-[#EAFBF1]/80 border-[#00B14F]/45'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs sm:text-sm font-display font-bold text-slate-600 border-b border-slate-200/80 pb-2">
                      <span>ตรวจสอบยอดรับเงินสดและเงินทอน</span>
                      <span className="font-mono-tabular text-slate-900">
                        ยอดชำระ {formatBaht(totalAmount)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                      <div className="rounded-xl bg-white border border-slate-200 p-3 flex flex-col justify-between shadow-2xs">
                        <span className="text-xs sm:text-sm font-display font-bold text-slate-600">
                          จำนวนเงินที่รับมา
                        </span>
                        <span className="font-mono-tabular font-black text-2xl sm:text-3xl text-[#1A1D1F] tabular-nums mt-1 text-right truncate">
                          {isCashEmpty ? '—' : formatBaht(cashReceived)}
                        </span>
                      </div>

                      <div
                        className={`rounded-xl border p-3 flex flex-col justify-between shadow-2xs ${
                          isCashEmpty
                            ? 'bg-white border-slate-200 text-slate-500'
                            : cashShort
                              ? 'bg-rose-100/90 border-rose-300 text-rose-700'
                              : 'bg-emerald-600 border-emerald-700 text-white'
                        }`}
                      >
                        <span
                          className={`text-xs sm:text-sm font-display font-bold ${
                            isCashEmpty
                              ? 'text-slate-600'
                              : cashShort
                                ? 'text-rose-800'
                                : 'text-emerald-50'
                          }`}
                        >
                          {!isCashEmpty && cashShort ? 'ยอดเงินสดขาดอีก' : 'เงินทอนลูกค้า'}
                        </span>
                        <span className="font-mono-tabular font-black text-2xl sm:text-3xl tabular-nums mt-1 text-right truncate">
                          {isCashEmpty
                            ? '—'
                            : cashShort
                              ? formatBaht(totalAmount - cashReceived)
                              : formatBaht(changeAmount)}
                        </span>
                      </div>
                    </div>

                    {!isCashEmpty && (
                      <p
                        className={`text-xs sm:text-sm font-display font-bold text-center ${
                          cashShort ? 'text-rose-700' : 'text-[#00883D]'
                        }`}
                      >
                        {cashShort
                          ? `กรุณารับเงินเพิ่มอีก ${formatBaht(totalAmount - cashReceived)} เพื่อให้ครบยอดชำระ`
                          : `รับมา ${formatBaht(cashReceived)} − ยอดชำระ ${formatBaht(totalAmount)} = ทอน ${formatBaht(changeAmount)}`}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="cash-received-input"
                        className="text-sm sm:text-base font-display font-bold text-slate-800"
                      >
                        จำนวนเงินสดที่รับมา (บาท)
                      </label>
                      {!isCashEmpty && (
                        <button
                          type="button"
                          onClick={() => setCashInput('')}
                          className="text-xs font-display font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          ล้างช่องกรอก
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="cash-received-input"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        autoFocus
                        value={cashInput}
                        onChange={(e) => setCashInput(e.target.value)}
                        placeholder="กรอกจำนวนเงินที่รับมา..."
                        className="w-full h-16 px-4 pr-11 rounded-2xl border-2 border-slate-300 bg-white focus:border-[#00B14F] focus:ring-4 focus:ring-[#00B14F]/15 focus:outline-none font-mono-tabular font-black text-3xl sm:text-4xl text-right text-[#1A1D1F] placeholder:font-sans placeholder:text-base sm:placeholder:text-lg placeholder:font-medium placeholder:text-slate-400"
                      />
                      {!isCashEmpty && (
                        <button
                          type="button"
                          onClick={() => setCashInput('')}
                          aria-label="ล้างจำนวนเงิน"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCashInput(
                          totalAmount % 1 === 0 ? String(totalAmount) : totalAmount.toFixed(2),
                        )
                      }
                      className="h-11 rounded-xl bg-[#EAFBF1] hover:bg-[#D7F5E3] text-[#00883D] font-display font-extrabold text-sm cursor-pointer"
                    >
                      พอดี
                    </button>
                    {[20, 50, 100, 500, 1000].map((bill) => (
                      <button
                        key={bill}
                        type="button"
                        onClick={() => setCashInput(String(bill))}
                        className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-mono-tabular font-bold text-sm cursor-pointer"
                      >
                        ฿{bill}
                      </button>
                    ))}
                  </div>

                  <div>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="หมายเหตุรายการ (ไม่บังคับ)"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-[#00B14F] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Method 2: PromptPay QR (Scan Screen) */}
              {method === 'promptpay' && (
                <div className="flex flex-col items-center flex-1 justify-center space-y-1.5 py-0.5">
                  <PromptPayQr promptPayId={settings.promptPayId} amount={totalAmount} size={210} />

                  {/* High-visibility Account & Amount Box under QR */}
                  <div className="w-full max-w-sm rounded-2xl bg-gradient-to-b from-[#EAFBF1] to-white border-2 border-[#00B14F]/40 p-3 sm:p-3.5 text-center shadow-xs space-y-1.5">
                    {/* Account Name */}
                    <div className="flex flex-col items-center justify-center">
                      <span className="text-xs sm:text-sm font-display font-extrabold text-slate-600 leading-none">
                        ชื่อบัญชี:
                      </span>
                      <p className="font-display font-black text-lg sm:text-xl md:text-2xl text-[#1A1D1F] tracking-wide leading-tight mt-1">
                        {settings.promptPayAccountName || settings.storeName}
                      </p>
                    </div>

                    {/* PromptPay ID */}
                    <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm text-slate-600 font-mono-tabular">
                      <span className="font-semibold text-slate-500">เลขพร้อมเพย์:</span>
                      <span className="font-bold text-slate-800 tracking-wider">
                        {showFullPromptPay
                          ? formatPromptPayDisplay(settings.promptPayId)
                          : formatPromptPayMasked(settings.promptPayId)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowFullPromptPay((prev) => !prev)}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer transition-colors"
                        title={showFullPromptPay ? 'ซ่อนหมายเลขบางส่วน' : 'แสดงหมายเลขเต็ม'}
                        aria-label={showFullPromptPay ? 'ซ่อนหมายเลขบางส่วน' : 'แสดงหมายเลขเต็ม'}
                      >
                        {showFullPromptPay ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5 text-[#00883D]" />
                        )}
                      </button>
                    </div>

                    {/* Total Amount (Prominently Highlighted, Large & Clear) */}
                    <div className="pt-2 border-t-2 border-[#00B14F]/20 flex items-baseline justify-center gap-2">
                      <span className="text-sm sm:text-base font-display font-extrabold text-[#00883D] leading-none">
                        ยอดชำระ:
                      </span>
                      <span className="font-mono-tabular font-black text-3xl sm:text-4xl text-[#00883D] tracking-tight leading-none">
                        {formatBaht(totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* QR Image Quick Actions (บันทึกไฟล์ QR & แชร์) */}
                  <div className="w-full max-w-sm grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleSaveQrCard(totalAmount)}
                      className="h-8.5 rounded-lg bg-white border border-slate-200 hover:border-[#00B14F]/60 hover:bg-[#EAFBF1] text-xs font-display font-bold text-slate-800 flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition-colors disabled:opacity-50"
                      title="บันทึกรูปภาพ QR Code พร้อมเพย์ลงเครื่อง"
                    >
                      <Download className="w-3.5 h-3.5 text-[#00B14F]" />
                      <span>บันทึกไฟล์ QR</span>
                    </button>
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={() => handleShareQrCard(totalAmount)}
                      className="h-8.5 rounded-lg bg-white border border-slate-200 hover:border-[#00B14F]/60 hover:bg-[#EAFBF1] text-xs font-display font-bold text-[#00883D] flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition-colors disabled:opacity-50"
                      title="แชร์ QR Code ไปยังแอปอื่น"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#00883D]" />
                      <span>แชร์ QR</span>
                    </button>
                  </div>

                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="หมายเหตุรายการ (ไม่บังคับ)"
                    className="w-full max-w-sm h-8.5 px-3 rounded-lg border border-slate-200 text-xs focus:border-[#00B14F] focus:outline-none"
                  />
                </div>
              )}

              {/* Method 3: Split (Cash + PromptPay QR) */}
              {method === 'split' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                      <label className="block text-sm font-display font-bold text-slate-800 mb-1.5">
                        1. จ่ายด้วยเงินสด (บาท)
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        max={totalAmount}
                        value={splitCashInput}
                        onChange={(e) => setSplitCashInput(e.target.value)}
                        className="w-full h-13 px-3 rounded-xl bg-white border border-slate-300 font-mono-tabular font-black text-2xl text-right text-[#1A1D1F] focus:outline-none focus:border-[#00B14F]"
                      />
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#EAFBF1] border border-[#BBF7D0] flex flex-col justify-between">
                      <span className="text-sm font-display font-bold text-[#00883D]">
                        2. ยอดคงเหลือสแกน QR พร้อมเพย์
                      </span>
                      <div className="font-mono-tabular font-black text-3xl text-right text-[#00B14F] mt-1">
                        {formatBaht(splitQrRemaining)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSplitCashInput(String(Math.round((totalAmount / 2) * 100) / 100))
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      แบ่งครึ่ง 50%
                    </button>
                    {[20, 50, 100, 500]
                      .filter((v) => v < totalAmount)
                      .map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setSplitCashInput(String(v))}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-mono-tabular font-medium text-slate-700 cursor-pointer"
                        >
                          สด ฿{v}
                        </button>
                      ))}
                  </div>

                  {!splitCashValid ? (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 text-center">
                      กรุณาระบุยอดเงินสดมากกว่า 0 และน้อยกว่ายอดรวม ({formatBaht(totalAmount)}) เพื่อสร้าง QR สำหรับยอดที่เหลือ
                    </div>
                  ) : (
                    <div className="flex flex-col items-center pt-1 space-y-2">
                      <PromptPayQr
                        promptPayId={settings.promptPayId}
                        amount={splitQrRemaining}
                        size={176}
                      />
                      <p className="text-sm font-display font-bold text-slate-700">
                        สแกนจ่ายส่วนที่เหลือ{' '}
                        <span className="font-mono-tabular font-black text-xl sm:text-2xl text-[#00883D] ml-1">
                          {formatBaht(splitQrRemaining)}
                        </span>
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono-tabular">
                        <span>พร้อมเพย์:</span>
                        <span className="font-semibold text-slate-700">
                          {formatPromptPayMasked(settings.promptPayId)}
                        </span>
                      </div>
                      <div className="w-full grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isExporting}
                          onClick={() => handleSaveQrCard(splitQrRemaining)}
                          className="h-10 rounded-xl bg-white border border-slate-200 hover:border-[#00B14F]/60 hover:bg-[#EAFBF1] text-xs font-display font-bold text-slate-800 flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition-colors disabled:opacity-50"
                          title="บันทึกรูปภาพ QR Code พร้อมเพย์ลงเครื่อง"
                        >
                          <Download className="w-3.5 h-3.5 text-[#00B14F]" />
                          <span>บันทึกไฟล์ QR</span>
                        </button>
                        <button
                          type="button"
                          disabled={isExporting}
                          onClick={() => handleShareQrCard(splitQrRemaining)}
                          className="h-10 rounded-xl bg-white border border-slate-200 hover:border-[#00B14F]/60 hover:bg-[#EAFBF1] text-xs font-display font-bold text-[#00883D] flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition-colors disabled:opacity-50"
                          title="แชร์ QR Code ไปยังแอปอื่น"
                        >
                          <Share2 className="w-3.5 h-3.5 text-[#00883D]" />
                          <span>แชร์ QR</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="หมายเหตุรายการ (ไม่บังคับ)"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-[#00B14F] focus:outline-none"
                  />

                </div>
              )}
            </>
          )}
        </div>

        {/* Pinned Bottom Action Footer - Always visible directly without scrolling */}
        {!completedTx && (
          <div className="shrink-0 p-2.5 sm:p-3 bg-white border-t border-slate-200 shadow-md">
            {method === 'promptpay' && (
              <button
                type="button"
                onClick={handleConfirmPromptPay}
                className="w-full h-12 sm:h-13 px-3 sm:px-4 rounded-xl bg-[#00B14F] hover:bg-[#009944] active:scale-[0.99] text-white font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all select-none"
              >
                <CheckCircle2 className="w-5 h-5 stroke-[2.4] shrink-0" />
                <span className="whitespace-nowrap text-center">ยืนยันได้รับเงิน QR พร้อมเพย์แล้ว</span>
              </button>
            )}

            {method === 'cash' && (
              <button
                type="button"
                disabled={cashShort}
                onClick={handleConfirmCash}
                className="w-full h-12 sm:h-13 px-3 sm:px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 active:scale-[0.99] text-white font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all select-none"
              >
                <CheckCircle2 className="w-5 h-5 stroke-[2.4] shrink-0" />
                <span className="whitespace-nowrap text-center">ยืนยันรับเงินสด · {formatBaht(totalAmount)}</span>
              </button>
            )}

            {method === 'split' && (
              <button
                type="button"
                disabled={!splitCashValid}
                onClick={handleConfirmSplit}
                className="w-full h-12 sm:h-13 px-3 sm:px-4 rounded-xl bg-[#00B14F] hover:bg-[#009944] disabled:opacity-45 active:scale-[0.99] text-white font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all select-none"
              >
                <CheckCircle2 className="w-5 h-5 stroke-[2.4] shrink-0" />
                <span className="whitespace-nowrap text-center">
                  ยืนยันรับเงินสด {formatBaht(splitCashVal)} + QR {formatBaht(splitQrRemaining)}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
