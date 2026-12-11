import React, {useCallback, useEffect, useState} from 'react';
import {Banknote, Calculator as CalculatorIcon, CheckCircle2, Delete, Printer, QrCode, Split} from 'lucide-react';
import type {AppThemeId, MediaSettings, PaymentMethod, Transaction} from '../types/pos';
import {formatBaht, formatThaiDateTime, getPaymentMethodLabel} from '../utils/format';
import {playClearBeep, playKeypadBeep} from '../utils/sound';
import {MediaBanner} from './MediaBanner';

interface PosTerminalProps {
  media: MediaSettings;
  uploadedVideoUrl: string | null;
  themeId: AppThemeId;
  soundEnabled: boolean;
  recentTransactions: Transaction[];
  resetSignal: number;
  onCheckout: (amount: number, initialMethod: PaymentMethod) => void;
  onOpenOrderLabel: () => void;
  onOpenCalculator: () => void;
  onOpenVideoStudio: () => void;
  onOpenHistory: () => void;
}

export const PosTerminal: React.FC<PosTerminalProps> = ({
  media,
  uploadedVideoUrl,
  themeId,
  soundEnabled,
  recentTransactions,
  resetSignal,
  onCheckout,
  onOpenOrderLabel,
  onOpenCalculator,
  onOpenVideoStudio,
  onOpenHistory,
}) => {
  const [inputStr, setInputStr] = useState<string>('0');
  // Keep each action's original identity color, independent of the selected app theme.
  const cashActionStyle: React.CSSProperties = {background: 'linear-gradient(135deg, #047857 0%, #34D399 100%)', borderColor: '#047857'};
  const qrActionStyle: React.CSSProperties = {background: 'linear-gradient(135deg, #0052A5 0%, #3B82F6 100%)', borderColor: '#003F80'};
  const splitActionStyle: React.CSSProperties = {background: 'linear-gradient(135deg, #6D28D9 0%, #A78BFA 100%)', borderColor: '#5B21B6'};
  const calculatorActionStyle: React.CSSProperties = {background: 'linear-gradient(135deg, #7C3AED 0%, #C4B5FD 100%)', borderColor: '#6D28D9'};
  const printerActionStyle: React.CSSProperties = {background: 'linear-gradient(135deg, #EA580C 0%, #FDBA74 100%)', borderColor: '#C2410C'};

  useEffect(() => {
    if (resetSignal > 0) {
      setInputStr('0');
    }
  }, [resetSignal]);

  const currentEntry = parseFloat(inputStr) || 0;
  const totalDue = Math.round(currentEntry * 100) / 100;

  const handleDigit = useCallback(
    (digit: string) => {
      playKeypadBeep(soundEnabled);
      setInputStr((prev) => {
        if (digit === '.') {
          if (prev.includes('.')) return prev;
          return prev + '.';
        }
        if (prev === '0') {
          if (digit === '0' || digit === '00') return '0';
          return digit;
        }
        const dotIdx = prev.indexOf('.');
        if (dotIdx !== -1) {
          const decimals = prev.slice(dotIdx + 1);
          if (decimals.length >= 2) return prev;
          if (digit === '00') {
            return decimals.length === 0 ? prev + '00' : prev + '0';
          }
        }
        const intPart = dotIdx !== -1 ? prev.slice(0, dotIdx) : prev;
        if (intPart.length >= 7 && dotIdx === -1) return prev;
        return prev + digit;
      });
    },
    [soundEnabled],
  );

  const handleBackspace = useCallback(() => {
    playKeypadBeep(soundEnabled);
    setInputStr((prev) => {
      if (prev.length <= 1) return '0';
      const next = prev.slice(0, -1);
      return next === '' ? '0' : next;
    });
  }, [soundEnabled]);

  const handleClear = useCallback(() => {
    playClearBeep(soundEnabled);
    setInputStr('0');
  }, [soundEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleDigit('.');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter' && totalDue > 0) {
        e.preventDefault();
        onCheckout(totalDue, 'promptpay');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, handleClear, onCheckout, totalDue]);

  return (
    <div data-selected-theme={themeId} className="pos-home-grid w-full grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-5 items-stretch">
      {/* Left / Top Column: Video Banner + Desktop Recent Transactions */}
      <div className="pos-banner-column lg:col-span-6 flex flex-col gap-3 lg:gap-4 min-h-0">
        <div className="pos-media-banner min-h-0">
        <MediaBanner
          media={media}
          uploadedVideoUrl={uploadedVideoUrl}
          onOpenStudio={onOpenVideoStudio}
        />
        </div>

        {/* Desktop Recent Bills Card */}
        <div className="hidden lg:flex flex-col gap-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-extrabold text-base sm:text-lg text-[#1A1D1F]">
              รายการรับชำระล่าสุด
            </h3>
            <button
              type="button"
              onClick={onOpenHistory}
              className="text-xs sm:text-sm font-bold text-[#00883D] hover:underline cursor-pointer whitespace-nowrap"
            >
              ดูประวัติทั้งหมด
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">ยังไม่มีประวัติการรับชำระในวันนี้</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransactions.slice(0, 4).map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0" />
                    <span className="font-mono-tabular text-slate-900 font-semibold">{tx.receiptNo}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-700 font-medium truncate">{getPaymentMethodLabel(tx.method)}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-slate-500 hidden xl:inline">{formatThaiDateTime(tx.createdAt)}</span>
                    <span className="font-mono-tabular font-extrabold text-sm sm:text-base text-[#1A1D1F]">
                      {formatBaht(tx.totalAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right / Main Register Column: Amount Display + Swapped Ergonomic Keypad + Direct Pay Actions */}
      <div className="pos-main-column lg:col-span-6 flex flex-col gap-2.5 min-h-0">
        <div className="w-full rounded-2xl overflow-hidden border-2 border-[#00B14F] bg-white shadow-xs">
          <div className="bg-[#00B14F] px-4 py-1.5 flex items-center justify-center">
            <h2 className="font-display font-extrabold text-base sm:text-lg text-white tracking-wide text-center">
              ยอดที่ต้องชำระ
            </h2>
          </div>

          <div className="px-4 py-2 sm:py-3 flex flex-col items-center justify-center bg-white">
            <div className="flex items-baseline justify-center gap-1.5 sm:gap-2 w-full min-w-0 overflow-hidden">
              <span className="font-display font-black text-[clamp(1.8rem,6.8vw,3.4rem)] text-[#00B14F] select-none shrink-0">
                ฿
              </span>
              <span
                className="flex-1 min-w-0 font-display font-black text-[clamp(2.1rem,9.4vw,4.2rem)] text-[#1A1D1F] tabular-nums tracking-tight text-center whitespace-nowrap" style={Math.floor(Math.abs(totalDue)).toString().length > 3 ? {fontSize: "clamp(1.45rem, 6.4vw, 3.1rem)"} : undefined}
                data-testid="amount-display"
              >
                {formatBaht(totalDue, false)}
              </span>
            </div>
          </div>
        </div>

        {/* Direct Payment Channels: Uniform 1, 2, 3, 4 Single Row (Compact Icons, Uncrowded Labels) */}
        <div className="pos-payment-actions grid grid-cols-5 w-full items-stretch gap-1.5">
          <button
            type="button"
            disabled={totalDue <= 0}
            onClick={() => { playKeypadBeep(soundEnabled); onCheckout(totalDue, 'cash'); }}
            style={cashActionStyle}
            className="h-full min-h-[clamp(40px,5dvh,50px)] w-full min-w-0 rounded-xl border text-white flex flex-col items-center justify-center gap-0.5 disabled:opacity-45 shadow-xs pos-key cursor-pointer px-1 transition-all hover:brightness-105 active:brightness-95"
          >
            <Banknote className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0" />
            <span className="font-display font-bold text-[clamp(7px,1.8vw,10px)] leading-[1.05] text-center whitespace-normal break-words px-0.5">
              เงินสด
            </span>
          </button>
          <button
            type="button"
            disabled={totalDue <= 0}
            onClick={() => { playKeypadBeep(soundEnabled); onCheckout(totalDue, 'promptpay'); }}
            style={qrActionStyle}
            className="h-full min-h-[clamp(40px,5dvh,50px)] w-full min-w-0 rounded-xl border text-white flex flex-col items-center justify-center gap-0.5 disabled:opacity-45 shadow-xs pos-key cursor-pointer px-1 transition-all hover:brightness-105 active:brightness-95"
          >
            <QrCode className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0" />
            <span className="font-display font-bold text-[clamp(7px,1.8vw,10px)] leading-[1.05] text-center whitespace-normal break-words px-0.5">
              QR พร้อมเพย์
            </span>
          </button>
          <button
            type="button"
            disabled={totalDue <= 0}
            onClick={() => { playKeypadBeep(soundEnabled); onCheckout(totalDue, 'split'); }}
            style={splitActionStyle}
            className="h-full min-h-[clamp(40px,5dvh,50px)] w-full min-w-0 rounded-xl border text-white flex flex-col items-center justify-center gap-0.5 disabled:opacity-45 shadow-xs pos-key cursor-pointer px-1 transition-all hover:brightness-105 active:brightness-95"
          >
            <Split className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0" />
            <span className="font-display font-bold text-[clamp(7px,1.8vw,10px)] leading-[1.05] text-center whitespace-normal break-words px-0.5">
              เงินสด+QR
            </span>
          </button>
          <button
            type="button"
            onClick={() => { playKeypadBeep(soundEnabled); onOpenCalculator(); }}
            style={calculatorActionStyle}
            className="h-full min-h-[clamp(40px,5dvh,50px)] w-full min-w-0 rounded-xl border text-white flex flex-col items-center justify-center gap-0.5 shadow-xs pos-key cursor-pointer px-1 transition-all hover:brightness-105 active:brightness-95"
          >
            <CalculatorIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0" />
            <span className="font-display font-bold text-[clamp(7px,1.8vw,10px)] leading-[1.05] text-center whitespace-normal break-words px-0.5">
              เครื่องคิดเลข
            </span>
          </button>
          <button
            type="button"
            onClick={() => { playKeypadBeep(soundEnabled); onOpenOrderLabel(); }}
            style={printerActionStyle}
            className="h-full min-h-[clamp(40px,5dvh,50px)] w-full min-w-0 rounded-xl border text-white flex flex-col items-center justify-center gap-0.5 shadow-xs pos-key cursor-pointer px-1 transition-all hover:brightness-105 active:brightness-95"
          >
            <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white shrink-0" />
            <span className="font-display font-bold text-[clamp(7px,1.8vw,10px)] leading-[1.05] text-center whitespace-normal break-words px-0.5">
              พิมพ์ออเดอร์
            </span>
          </button>
        </div>

        {/* Main 4x4 Ergonomic Keypad (Clear moved to top-right away from Pay; Backspace in middle; . next to 0/00) */}
        <div className="pos-keypad grid grid-cols-4 grid-rows-4 gap-1.5 sm:gap-2 flex-1 min-h-0">
          {['7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-[clamp(84px,11dvh,108px)] rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 font-display font-extrabold text-2xl sm:text-3xl text-[#1A1D1F] tabular-nums pos-key cursor-pointer"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="h-[clamp(84px,11dvh,108px)] rounded-2xl bg-[#EAFBF1] border border-[#BBF7D0] hover:bg-[#D7F5E3] font-display font-extrabold text-base sm:text-lg text-[#00883D] pos-key cursor-pointer whitespace-nowrap"
          >
            ล้างค่า
          </button>

          {['4', '5', '6'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-[clamp(84px,11dvh,108px)] rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 font-display font-bold text-2xl sm:text-3xl text-[#1A1D1F] tabular-nums pos-key cursor-pointer"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="ลบตัวเลขล่าสุด"
            className="h-[clamp(84px,11dvh,108px)] rounded-2xl bg-[#FEE2E2] border border-[#FECACA] hover:bg-[#FECACA] flex items-center justify-center text-[#DC2626] pos-key cursor-pointer"
          >
            <Delete className="w-6 h-6 stroke-[2.2]" />
          </button>

          <div className="col-span-3 row-span-2 min-h-0 grid grid-cols-3 grid-rows-2 gap-2.5 sm:gap-3">
            {['1', '2', '3'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className="h-[clamp(84px,11dvh,108px)] rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 font-display font-bold text-2xl sm:text-3xl text-[#1A1D1F] tabular-nums pos-key cursor-pointer"
              >
                {d}
              </button>
            ))}

            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="h-[clamp(84px,11dvh,108px)] rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 font-display font-bold text-2xl sm:text-3xl text-[#1A1D1F] tabular-nums pos-key cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => handleDigit('00')}
              className="h-[clamp(84px,11dvh,108px)] rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 font-display font-bold text-2xl sm:text-3xl text-[#1A1D1F] tabular-nums pos-key cursor-pointer"
            >
              00
            </button>
            <button
              type="button"
              onClick={() => handleDigit('.')}
              aria-label="จุดทศนิยม"
              className="h-[clamp(84px,11dvh,108px)] rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 font-display font-bold text-2xl sm:text-3xl text-[#1A1D1F] pos-key cursor-pointer"
            >
              .
            </button>
          </div>

          <button
            type="button"
            disabled={totalDue <= 0}
            onClick={() => onCheckout(totalDue, 'promptpay')}
            className="row-span-2 h-full min-h-[168px] sm:min-h-[216px] rounded-2xl bg-gradient-to-b from-[#00C853] to-[#00B14F] hover:from-[#00D259] hover:to-[#009F47] disabled:opacity-45 text-white flex flex-col items-center justify-center gap-1.5 p-2 pos-key-grab cursor-pointer overflow-hidden transition-all select-none"
          >
            <QrCode className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.2] shrink-0" />
            <div className="flex flex-col items-center justify-center text-center leading-tight min-w-0 w-full px-0.5">
              <span className="font-display font-extrabold text-[clamp(13px,3.5vw,17px)] leading-tight tracking-normal text-center whitespace-normal break-words">
                รับชำระเงิน
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
