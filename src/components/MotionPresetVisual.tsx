import React from 'react';
import type {MotionPresetId} from '../types/pos';

export interface MotionPresetMeta {
  id: MotionPresetId;
  title: string;
  desc: string;
  headline: string;
  subline: string;
  accentLine: string;
  accentColorClass: string;
  bgClass: string;
}

export const MOTION_PRESETS: MotionPresetMeta[] = [
  {
    id: 'convenience-promo',
    title: 'QR ลอยตัวคลาสสิก',
    desc: 'โทนเขียว Grab สดใส พร้อมการ์ด QR ลอยตัว',
    headline: 'สะดวก ง่าย จ่ายได้ทุกช่องทาง',
    subline: 'รับเงินสด · QR พร้อมเพย์ · และแบ่งจ่ายผสมได้ทันที',
    accentLine: 'DRIVER PARTNER PAY',
    accentColorClass: 'text-[#C6F6D5]',
    bgClass: 'from-[#007A37] via-[#009E47] to-[#00B14F]',
  },
  {
    id: 'promptpay-guide',
    title: 'สแกน QR แสงเลเซอร์',
    desc: 'ลำแสงสแกน QR เคลื่อนที่ขึ้นลงอัตโนมัติ',
    headline: 'สแกนจ่าย PromptPay ปลอดภัย 100%',
    subline: 'สร้าง QR ยอดเป๊ะ ไม่ต้องพิมพ์เลขเอง หรือแบ่งจ่ายเงินสดได้',
    accentLine: 'INSTANT QR SCAN',
    accentColorClass: 'text-[#A7F3D0]',
    bgClass: 'from-[#004D25] via-[#007A3B] to-[#059669]',
  },
  {
    id: 'express-ride',
    title: 'รถวิ่งรับส่งทันใจ',
    desc: 'ภาพรถเคลื่อนที่พร้อมวิวเมืองและถนนวิ่งต่อเนื่อง',
    headline: 'รับงานไว คิดเงินแม่นยำทุกเส้นทาง',
    subline: 'พร้อมรับชำระทันทีเมื่อถึงจุดหมาย ครบทั้งเงินสดและโอน QR',
    accentLine: 'EXPRESS ROUTE',
    accentColorClass: 'text-[#BBF7D0]',
    bgClass: 'from-[#0B291A] via-[#006834] to-[#00A84E]',
  },
  {
    id: 'cashless-coins',
    title: 'เหรียญบาท & ธนบัตรลอย',
    desc: 'เหรียญ ฿ และบัตรเงินสดเคลื่อนไหวดึงดูดสายตา',
    headline: 'รับได้ทั้งเงินสดและพร้อมเพย์',
    subline: 'คำนวณเงินทอนแม่นยำ พร้อมแบ่งจ่ายผสมได้ในบิลเดียว',
    accentLine: 'CASH & QR READY',
    accentColorClass: 'text-[#FDE68A]',
    bgClass: 'from-[#064E3B] via-[#047857] to-[#0D9488]',
  },
  {
    id: 'aurora-wave',
    title: 'คลื่นแสงมรกตพริ้วไหว',
    desc: 'คลื่นโค้ง 2 ชั้นเลื่อนผ่านนุ่มนวลสบายตา',
    headline: 'บริการรวดเร็ว ทันสมัย ใส่ใจทุกบริการ',
    subline: 'แตะตัวเลขคิดเงินและแสดงยอดชำระได้ทันทีบนหน้าจอ',
    accentLine: 'SMOOTH FLOW',
    accentColorClass: 'text-[#99F6E4]',
    bgClass: 'from-[#062C22] via-[#005E43] to-[#009E6D]',
  },
  {
    id: 'fresh-deals',
    title: 'เส้นทางนำทางโหมดเข้ม',
    desc: 'พื้นหลังสีเข้มตัดเส้นทาง GPS เคลื่อนไหว',
    headline: 'คล่องตัวทุกการรับชำระเงิน',
    subline: 'สรุปยอดและบันทึกประวัติบิลอัตโนมัติทุกครั้งที่ปิดรายการ',
    accentLine: 'SMART ROUTE MODE',
    accentColorClass: 'text-[#86EFAC]',
    bgClass: 'from-[#0A1612] via-[#0D3B26] to-[#007A3D]',
  },
  {
    id: 'cafe-warm',
    title: 'ร้านอาหารและคาเฟ่อบอุ่น',
    desc: 'โทนน้ำตาลทองพร้อมควันอุ่นลอยละมุน',
    headline: 'อิ่มอร่อย สแกนจ่ายง่ายในไม่กี่วินาที',
    subline: 'รองรับเงินสด พร้อมเพย์ และแบ่งจ่ายกับเพื่อนได้สะดวก',
    accentLine: 'FOOD & BEVERAGE',
    accentColorClass: 'text-[#FCD34D]',
    bgClass: 'from-[#3B2114] via-[#6B3A1E] to-[#9A5B25]',
  },
  {
    id: 'orbit-tech',
    title: 'วงโคจรดิจิทัลล้ำสมัย',
    desc: 'วงแหวนเรขาคณิตหมุนรอบจุดรับชำระเงิน',
    headline: 'ชำระเงินยุคใหม่ รวดเร็วทุกการสแกน',
    subline: 'เชื่อมต่อระบบ PromptPay มาตรฐาน EMVCo แม่นยำทุกยอด',
    accentLine: 'DIGITAL PAY ORBIT',
    accentColorClass: 'text-[#67E8F9]',
    bgClass: 'from-[#091C28] via-[#0B3B49] to-[#00796B]',
  },
  {
    id: 'grab-sticker-sheet',
    title: 'ไรเดอร์ Grab พร้อมรถ Scoopy-i',
    desc: 'ภาพตัวละครไรเดอร์ Grab พร้อมรถจักรยานยนต์คู่ใจ',
    headline: 'ไรเดอร์ Grab พร้อมให้บริการทุกออเดอร์',
    subline: 'รับงานไว ส่งไว ยิ้มสู้ทุกสถานการณ์ พร้อมสแกนจ่ายสะดวกปลอดภัย',
    accentLine: 'GRAB RIDER SCOOPY-I',
    accentColorClass: 'text-[#C6F6D5]',
    bgClass: 'from-[#006837] via-[#009E47] to-[#00B14F]',
  },
];

export function getMotionPresetMeta(presetId: MotionPresetId): MotionPresetMeta {
  return MOTION_PRESETS.find((p) => p.id === presetId) ?? MOTION_PRESETS[0];
}

interface MotionPresetVisualProps {
  presetId: MotionPresetId;
  isPlaying?: boolean;
  size?: 'banner' | 'thumb';
  customImageSrc?: string;
  customAccentLine?: string;
  customHeadline?: string;
  customSubline?: string;
}

export const MotionPresetVisual: React.FC<MotionPresetVisualProps> = ({
  presetId,
  isPlaying = true,
  size = 'banner',
  customImageSrc,
  customAccentLine,
  customHeadline,
  customSubline,
}) => {
  const preset = getMotionPresetMeta(presetId);
  const isThumb = size === 'thumb';
  const isCustomTemplate = presetId === 'grab-sticker-sheet';

  const displayAccentLine =
    isCustomTemplate && customAccentLine !== undefined && customAccentLine.trim() !== ''
      ? customAccentLine.trim()
      : preset.accentLine;
  const displayHeadline =
    isCustomTemplate && customHeadline !== undefined && customHeadline.trim() !== ''
      ? customHeadline.trim()
      : preset.headline;
  const displaySubline =
    isCustomTemplate && customSubline !== undefined && customSubline.trim() !== ''
      ? customSubline.trim()
      : preset.subline;
  const displayCustomImage =
    isCustomTemplate && customImageSrc?.trim() ? customImageSrc : '/grab_rider_character.jpg';

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br ${preset.bgClass} overflow-hidden select-none ${
        !isPlaying ? 'motion-paused' : ''
      }`}
    >
      {/* Subtle Infographic Motion Sheen & Floating Particles on Every Preset */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-sheen"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute top-4 left-1/3 w-2 h-2 rounded-full bg-white/30 animate-particle-1"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute bottom-6 left-1/2 w-2.5 h-2.5 rounded-full bg-emerald-200/25 animate-particle-2"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute top-8 right-1/4 w-1.5 h-1.5 rounded-full bg-white/35 animate-particle-3"
        aria-hidden="true"
      />

      {/* Background Animated Layer by Preset */}
      {presetId === 'convenience-promo' && (
        <>
          <div
            className="pointer-events-none absolute -right-12 -bottom-14 w-56 h-56 rounded-full border-[24px] border-white/10 animate-orbit-slow"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute left-1/4 -top-16 w-44 h-44 rounded-full bg-white/10 blur-xl animate-particle-2"
            aria-hidden="true"
          />
        </>
      )}

      {presetId === 'promptpay-guide' && (
        <>
          <div
            className="pointer-events-none absolute -left-10 -bottom-12 w-48 h-48 rounded-full border-2 border-dashed border-emerald-300/25 animate-orbit-slow"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute right-1/3 -top-10 w-36 h-36 rounded-full bg-emerald-300/15 blur-2xl animate-particle-1"
            aria-hidden="true"
          />
        </>
      )}

      {presetId === 'express-ride' && (
        <>
          {/* Scrolling city skyline silhouette */}
          <div className="pointer-events-none absolute inset-x-0 bottom-4 h-16 overflow-hidden opacity-25" aria-hidden="true">
            <div className="flex w-[200%] h-full animate-skyline-scroll">
              <svg viewBox="0 0 600 80" preserveAspectRatio="none" className="w-1/2 h-full fill-white">
                <rect x="10" y="32" width="28" height="48" rx="2" />
                <rect x="46" y="14" width="34" height="66" rx="2" />
                <rect x="92" y="38" width="24" height="42" rx="2" />
                <rect x="130" y="20" width="40" height="60" rx="2" />
                <rect x="184" y="42" width="30" height="38" rx="2" />
                <rect x="230" y="10" width="38" height="70" rx="2" />
                <rect x="282" y="30" width="26" height="50" rx="2" />
                <rect x="322" y="22" width="44" height="58" rx="2" />
                <rect x="380" y="40" width="30" height="40" rx="2" />
                <rect x="424" y="16" width="36" height="64" rx="2" />
                <rect x="476" y="34" width="28" height="46" rx="2" />
                <rect x="518" y="24" width="42" height="56" rx="2" />
              </svg>
              <svg viewBox="0 0 600 80" preserveAspectRatio="none" className="w-1/2 h-full fill-white">
                <rect x="10" y="32" width="28" height="48" rx="2" />
                <rect x="46" y="14" width="34" height="66" rx="2" />
                <rect x="92" y="38" width="24" height="42" rx="2" />
                <rect x="130" y="20" width="40" height="60" rx="2" />
                <rect x="184" y="42" width="30" height="38" rx="2" />
                <rect x="230" y="10" width="38" height="70" rx="2" />
                <rect x="282" y="30" width="26" height="50" rx="2" />
                <rect x="322" y="22" width="44" height="58" rx="2" />
                <rect x="380" y="40" width="30" height="40" rx="2" />
                <rect x="424" y="16" width="36" height="64" rx="2" />
                <rect x="476" y="34" width="28" height="46" rx="2" />
                <rect x="518" y="24" width="42" height="56" rx="2" />
              </svg>
            </div>
          </div>
          {/* Moving dashed road track */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-black/25 overflow-hidden flex items-center" aria-hidden="true">
            <div className="flex w-[200%] animate-road-scroll">
              <div className="w-1/2 flex justify-around">
                {Array.from({length: 8}).map((_, i) => (
                  <span key={i} className="w-6 h-1 rounded-full bg-white/55" />
                ))}
              </div>
              <div className="w-1/2 flex justify-around">
                {Array.from({length: 8}).map((_, i) => (
                  <span key={i} className="w-6 h-1 rounded-full bg-white/55" />
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {presetId === 'cashless-coins' && (
        <>
          <div
            className="pointer-events-none absolute -right-8 -top-10 w-44 h-44 rounded-full bg-amber-300/15 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute left-10 -bottom-10 w-40 h-40 rounded-full bg-emerald-300/15 blur-xl"
            aria-hidden="true"
          />
        </>
      )}

      {presetId === 'aurora-wave' && (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 overflow-hidden opacity-35" aria-hidden="true">
            <div className="flex w-[200%] h-full animate-wave-slow">
              <svg viewBox="0 0 600 100" preserveAspectRatio="none" className="w-1/2 h-full fill-emerald-300/40">
                <path d="M0,55 C150,15 300,95 450,55 C525,35 570,40 600,55 L600,100 L0,100 Z" />
              </svg>
              <svg viewBox="0 0 600 100" preserveAspectRatio="none" className="w-1/2 h-full fill-emerald-300/40">
                <path d="M0,55 C150,15 300,95 450,55 C525,35 570,40 600,55 L600,100 L0,100 Z" />
              </svg>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 overflow-hidden opacity-45" aria-hidden="true">
            <div className="flex w-[200%] h-full animate-wave-fast">
              <svg viewBox="0 0 600 100" preserveAspectRatio="none" className="w-1/2 h-full fill-teal-200/40">
                <path d="M0,45 C120,85 260,10 420,55 C510,80 565,55 600,45 L600,100 L0,100 Z" />
              </svg>
              <svg viewBox="0 0 600 100" preserveAspectRatio="none" className="w-1/2 h-full fill-teal-200/40">
                <path d="M0,45 C120,85 260,10 420,55 C510,80 565,55 600,45 L600,100 L0,100 Z" />
              </svg>
            </div>
          </div>
        </>
      )}

      {presetId === 'fresh-deals' && (
        <>
          <svg
            viewBox="0 0 400 180"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M-20,150 C80,145 120,55 220,70 C300,82 340,30 420,25"
              fill="none"
              stroke="#4ADE80"
              strokeWidth="4"
              strokeDasharray="10 8"
              className="animate-dash-flow"
            />
            <circle cx="220" cy="70" r="6" fill="#4ADE80" />
          </svg>
        </>
      )}

      {presetId === 'cafe-warm' && (
        <>
          <div
            className="pointer-events-none absolute -right-10 -bottom-10 w-52 h-52 rounded-full bg-amber-400/15 blur-2xl animate-particle-2"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute left-10 -top-10 w-36 h-36 rounded-full bg-orange-200/10 blur-xl animate-particle-1"
            aria-hidden="true"
          />
        </>
      )}

      {presetId === 'orbit-tech' && (
        <>
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)',
              backgroundSize: '18px 18px',
            }}
            aria-hidden="true"
          />
        </>
      )}

      {presetId === 'grab-sticker-sheet' && (
        <>
          {/* Animated road track & glowing ring behind custom rider scene */}
          <div
            className="pointer-events-none absolute -right-8 -top-8 w-52 h-52 rounded-full border-2 border-dashed border-emerald-200/30 animate-orbit-slow"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-black/20 overflow-hidden flex items-center"
            aria-hidden="true"
          >
            <div className="flex w-[200%] animate-road-scroll">
              <div className="w-1/2 flex justify-around">
                {Array.from({length: 8}).map((_, i) => (
                  <span key={i} className="w-5 h-1 rounded-full bg-white/45" />
                ))}
              </div>
              <div className="w-1/2 flex justify-around">
                {Array.from({length: 8}).map((_, i) => (
                  <span key={i} className="w-5 h-1 rounded-full bg-white/45" />
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Foreground Content + Right-Side Animated Visual */}
      <div
        className={`relative z-10 w-full h-full flex items-center justify-between ${
          isThumb ? 'px-2.5 py-2 gap-2' : 'px-5 sm:px-7 py-4 gap-3'
        }`}
      >
        {/* Left Text Copy (Animated Infographic Running Ticker) */}
        <div className={`${isThumb ? 'w-[63%]' : 'w-[62%] pr-2'} min-w-0 flex flex-col justify-center`}>
          <div className={`flex items-center gap-1.5 ${isThumb ? 'mb-0.5' : 'mb-1.5'}`}>
            {/* Animated Infographic Equalizer Bars */}
            <div className={`flex items-end gap-[2px] shrink-0 ${isThumb ? 'h-2' : 'h-3'}`} aria-hidden="true">
              <span className="w-[2px] h-full rounded-full bg-emerald-300 animate-info-bar-1" />
              <span className="w-[2px] h-full rounded-full bg-emerald-200 animate-info-bar-2" />
              <span className="w-[2px] h-full rounded-full bg-white animate-info-bar-3" />
              <span className="w-[2px] h-full rounded-full bg-emerald-300 animate-info-bar-4" />
            </div>
            <span
              className={`inline-block font-display font-bold tracking-[0.14em] truncate ${preset.accentColorClass} ${
                isThumb ? 'text-[8px]' : 'text-[10px] sm:text-xs'
              }`}
            >
              {displayAccentLine}
            </span>
          </div>

          {/* Running Headline Marquee */}
          <div className="w-full overflow-hidden whitespace-nowrap">
            <div className="flex w-max whitespace-nowrap will-change-transform animate-preset-headline-run">
              <h2
                className={`font-display font-extrabold text-white leading-snug ${
                  isThumb ? 'text-[11px] pr-8' : 'text-lg sm:text-2xl pr-14'
                }`}
              >
                {displayHeadline}
              </h2>
              <h2
                className={`font-display font-extrabold text-white leading-snug ${
                  isThumb ? 'text-[11px] pr-8' : 'text-lg sm:text-2xl pr-14'
                }`}
                aria-hidden="true"
              >
                {displayHeadline}
              </h2>
            </div>
          </div>

          {/* Running Subline Ticker */}
          <div className={`w-full overflow-hidden whitespace-nowrap ${isThumb ? 'mt-0.5' : 'mt-1.5'}`}>
            <div className="flex w-max whitespace-nowrap will-change-transform animate-preset-subline-run">
              <p
                className={`text-white/85 ${
                  isThumb ? 'text-[9px] pr-8' : 'text-xs sm:text-sm pr-14'
                }`}
              >
                {displaySubline}
              </p>
              <p
                className={`text-white/85 ${
                  isThumb ? 'text-[9px] pr-8' : 'text-xs sm:text-sm pr-14'
                }`}
                aria-hidden="true"
              >
                {displaySubline}
              </p>
            </div>
          </div>
        </div>

        {/* Right Hero Motion Graphic */}
        <div className="shrink-0 flex items-center justify-center">
          {presetId === 'convenience-promo' && (
            <div className="animate-gentle-float">
              <div
                className={`${
                  isThumb ? 'w-11 p-1 rounded-lg' : 'w-24 sm:w-28 p-1.5 rounded-2xl'
                } bg-[#1A1D1F] shadow-xl border border-white/25`}
              >
                <div className={`bg-white ${isThumb ? 'rounded-md p-1' : 'rounded-xl p-2'} flex flex-col items-center`}>
                  {!isThumb && (
                    <div className="w-full bg-[#00B14F] text-white text-[8px] font-bold text-center py-0.5 rounded-sm tracking-wider">
                      PromptPay QR
                    </div>
                  )}
                  <svg
                    viewBox="0 0 36 36"
                    className={isThumb ? 'w-7 h-7' : 'w-13 h-13 sm:w-15 sm:h-15 my-1'}
                    aria-hidden="true"
                  >
                    <rect x="2" y="2" width="10" height="10" rx="1.5" fill="none" stroke="#1A1D1F" strokeWidth="2.2" />
                    <rect x="5" y="5" width="4" height="4" fill="#1A1D1F" />
                    <rect x="24" y="2" width="10" height="10" rx="1.5" fill="none" stroke="#1A1D1F" strokeWidth="2.2" />
                    <rect x="27" y="5" width="4" height="4" fill="#1A1D1F" />
                    <rect x="2" y="24" width="10" height="10" rx="1.5" fill="none" stroke="#1A1D1F" strokeWidth="2.2" />
                    <rect x="5" y="27" width="4" height="4" fill="#1A1D1F" />
                    <rect x="15" y="4" width="3" height="3" fill="#1A1D1F" />
                    <rect x="15" y="10" width="3" height="6" fill="#1A1D1F" />
                    <rect x="14" y="19" width="8" height="3" fill="#00B14F" />
                    <rect x="25" y="16" width="4" height="4" fill="#1A1D1F" />
                    <rect x="15" y="26" width="6" height="4" fill="#1A1D1F" />
                    <rect x="24" y="24" width="9" height="9" rx="1.5" fill="#00B14F" />
                  </svg>
                  {!isThumb && <div className="w-full h-1 rounded-full bg-[#00B14F]/85" />}
                </div>
              </div>
            </div>
          )}

          {presetId === 'promptpay-guide' && (
            <div
              className={`relative ${
                isThumb ? 'w-12 h-12 rounded-xl p-1.5' : 'w-24 h-24 sm:w-28 sm:h-28 rounded-2xl p-2.5'
              } bg-white/95 shadow-xl border-2 border-[#6EE7B7] flex items-center justify-center overflow-hidden`}
            >
              <svg viewBox="0 0 36 36" className="w-full h-full" aria-hidden="true">
                <rect x="2" y="2" width="10" height="10" rx="1.5" fill="none" stroke="#064E3B" strokeWidth="2.2" />
                <rect x="5" y="5" width="4" height="4" fill="#064E3B" />
                <rect x="24" y="2" width="10" height="10" rx="1.5" fill="none" stroke="#064E3B" strokeWidth="2.2" />
                <rect x="27" y="5" width="4" height="4" fill="#064E3B" />
                <rect x="2" y="24" width="10" height="10" rx="1.5" fill="none" stroke="#064E3B" strokeWidth="2.2" />
                <rect x="5" y="27" width="4" height="4" fill="#064E3B" />
                <rect x="15" y="6" width="6" height="4" fill="#059669" />
                <rect x="15" y="14" width="6" height="6" rx="1" fill="#064E3B" />
                <rect x="24" y="15" width="8" height="4" fill="#059669" />
                <rect x="15" y="24" width="5" height="8" fill="#064E3B" />
                <rect x="24" y="24" width="9" height="9" rx="1.5" fill="#059669" />
              </svg>
              {/* Animated Laser Scan Beam */}
              <div
                className="pointer-events-none absolute inset-0 flex items-center px-1 animate-qr-laser"
                aria-hidden="true"
              >
                <div
                  className={`w-full ${
                    isThumb ? 'h-0.5' : 'h-1'
                  } rounded-full bg-[#00E676] shadow-[0_0_10px_2px_rgba(0,230,118,0.8)]`}
                />
              </div>
            </div>
          )}

          {presetId === 'express-ride' && (
            <div className="animate-vehicle-cruise">
              <svg
                viewBox="0 0 110 64"
                className={isThumb ? 'w-14 h-9' : 'w-28 h-16 sm:w-32 sm:h-20 drop-shadow-lg'}
                aria-hidden="true"
              >
                {/* Speed wind lines */}
                <rect x="2" y="20" width="14" height="3" rx="1.5" fill="#A7F3D0" opacity="0.85" />
                <rect x="6" y="30" width="10" height="3" rx="1.5" fill="#A7F3D0" opacity="0.65" />
                {/* Car / Express Van Body */}
                <path
                  d="M24 38 L30 20 C32 15 36 13 42 13 L72 13 C78 13 83 16 86 22 L96 27 C101 29 103 33 103 38 L103 44 C103 46 101 48 98 48 L24 48 C21 48 19 46 19 43 L19 40 C19 39 21 38 24 38 Z"
                  fill="#FFFFFF"
                />
                {/* Grab green stripe */}
                <rect x="21" y="34" width="80" height="6" rx="2" fill="#00B14F" />
                {/* Windshield & Window */}
                <path d="M35 18 L52 18 L52 30 L30 30 Z" fill="#0B291A" opacity="0.82" />
                <path d="M56 18 L73 18 L80 30 L56 30 Z" fill="#0B291A" opacity="0.82" />
                {/* Headlight */}
                <rect x="97" y="33" width="5" height="5" rx="1.5" fill="#FDE047" />
                {/* Wheels */}
                <circle cx="38" cy="48" r="9" fill="#1A1D1F" />
                <circle cx="38" cy="48" r="4" fill="#E2E8F0" />
                <circle cx="84" cy="48" r="9" fill="#1A1D1F" />
                <circle cx="84" cy="48" r="4" fill="#E2E8F0" />
              </svg>
            </div>
          )}

          {presetId === 'cashless-coins' && (
            <div className={`relative flex items-center justify-center ${isThumb ? 'w-14 h-12' : 'w-28 h-24 sm:w-32 sm:h-28'}`}>
              {/* Floating Baht Coin Back */}
              <div
                className={`animate-coin-bob-delay absolute ${
                  isThumb ? 'right-0 top-0 w-7 h-7 text-xs' : 'right-0 top-0 w-12 h-12 sm:w-14 sm:h-14 text-xl'
                } rounded-full bg-gradient-to-br from-[#FDE047] to-[#D97706] border-2 border-[#FEF08A] shadow-lg flex items-center justify-center font-display font-extrabold text-[#78350F]`}
              >
                ฿
              </div>
              {/* Stylized Banknote Card */}
              <div
                className={`animate-gentle-float ${
                  isThumb ? 'w-11 h-7 rounded-md p-1' : 'w-22 h-14 sm:w-24 sm:h-16 rounded-xl p-2'
                } bg-white/95 border border-emerald-200 shadow-xl flex flex-col justify-between -rotate-6`}
              >
                <div className="flex items-center justify-between">
                  <span className={`${isThumb ? 'text-[7px]' : 'text-[10px]'} font-bold text-[#047857]`}>
                    CASH + QR
                  </span>
                  <span className={`${isThumb ? 'w-2 h-2' : 'w-3.5 h-3.5'} rounded-full bg-[#00B14F]`} />
                </div>
                <div className={`${isThumb ? 'text-[9px]' : 'text-sm'} font-mono-tabular font-extrabold text-[#1A1D1F]`}>
                  ฿ 100+
                </div>
              </div>
              {/* Foreground Floating Coin */}
              <div
                className={`animate-coin-bob absolute ${
                  isThumb ? 'left-0 bottom-0 w-6 h-6 text-[10px]' : 'left-1 bottom-0 w-10 h-10 sm:w-12 sm:h-12 text-lg'
                } rounded-full bg-gradient-to-br from-[#FEF08A] to-[#F59E0B] border-2 border-white/90 shadow-lg flex items-center justify-center font-display font-extrabold text-[#78350F]`}
              >
                ฿
              </div>
            </div>
          )}

          {presetId === 'aurora-wave' && (
            <div className="animate-gentle-float">
              <div
                className={`${
                  isThumb ? 'w-12 h-12 rounded-xl' : 'w-24 h-24 sm:w-28 sm:h-28 rounded-3xl'
                } bg-white/15 backdrop-blur-md border border-white/25 flex flex-col items-center justify-center text-white shadow-lg`}
              >
                <span className={`font-display font-extrabold ${isThumb ? 'text-base' : 'text-3xl sm:text-4xl'}`}>
                  ฿
                </span>
                {!isThumb && (
                  <span className="text-[10px] font-display font-semibold tracking-wider text-emerald-100 mt-0.5">
                    PAY EASY
                  </span>
                )}
              </div>
            </div>
          )}

          {presetId === 'fresh-deals' && (
            <div className="animate-gentle-float">
              <div
                className={`${
                  isThumb ? 'w-12 h-12 rounded-xl' : 'w-24 h-24 sm:w-28 sm:h-28 rounded-2xl'
                } bg-[#112A20] border border-emerald-400/40 shadow-xl flex flex-col items-center justify-center gap-1`}
              >
                <svg viewBox="0 0 48 48" className={isThumb ? 'w-7 h-7' : 'w-14 h-14'} aria-hidden="true">
                  <circle cx="24" cy="24" r="18" fill="none" stroke="#10B981" strokeWidth="2" strokeDasharray="4 4" />
                  <path
                    d="M24 10 C18.5 10 14 14.5 14 20 C14 27.5 24 37 24 37 C24 37 34 27.5 34 20 C34 14.5 29.5 10 24 10 Z"
                    fill="#00B14F"
                  />
                  <circle cx="24" cy="20" r="4" fill="#FFFFFF" />
                </svg>
                {!isThumb && (
                  <span className="text-[10px] font-display font-bold text-emerald-300 tracking-wide">
                    ACTIVE ROUTE
                  </span>
                )}
              </div>
            </div>
          )}

          {presetId === 'cafe-warm' && (
            <div className={`relative flex items-center justify-center ${isThumb ? 'w-12 h-12' : 'w-24 h-24 sm:w-28 sm:h-28'}`}>
              {/* Rising Steam Wisps */}
              <svg
                viewBox="0 0 80 80"
                className={isThumb ? 'w-11 h-11' : 'w-24 h-24 sm:w-28 sm:h-28'}
                aria-hidden="true"
              >
                <path
                  d="M30 28 C27 22 33 17 30 11"
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="animate-steam-1"
                />
                <path
                  d="M44 26 C41 20 47 15 44 9"
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="animate-steam-2"
                />
                {/* Warm Coffee / Cup Icon */}
                <path
                  d="M20 34 L56 34 L53 56 C52.4 61 48.2 64 43 64 L33 64 C27.8 64 23.6 61 23 56 Z"
                  fill="#FFFBEB"
                />
                <path
                  d="M55 39 L60 39 C63.5 39 66 41.5 66 45 C66 48.5 63.5 51 60 51 L54 51"
                  fill="none"
                  stroke="#FFFBEB"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <rect x="18" y="66" width="40" height="4" rx="2" fill="#FCD34D" />
              </svg>
            </div>
          )}

          {presetId === 'orbit-tech' && (
            <div className={`relative flex items-center justify-center ${isThumb ? 'w-12 h-12' : 'w-24 h-24 sm:w-28 sm:h-28'}`}>
              {/* Outer Orbit Ring */}
              <div className="absolute inset-0 rounded-full border border-dashed border-cyan-300/45 animate-orbit-slow flex items-start justify-center">
                <span className={`${isThumb ? 'w-1.5 h-1.5' : 'w-2.5 h-2.5'} -mt-1 rounded-full bg-cyan-300`} />
              </div>
              {/* Inner Reverse Orbit Ring */}
              <div
                className={`absolute ${
                  isThumb ? 'inset-2' : 'inset-3.5'
                } rounded-full border border-emerald-300/50 animate-orbit-reverse flex items-end justify-center`}
              >
                <span className={`${isThumb ? 'w-1.5 h-1.5' : 'w-2 h-2'} -mb-1 rounded-full bg-[#00E676]`} />
              </div>
              {/* Center Core */}
              <div
                className={`${
                  isThumb ? 'w-6 h-6 text-[10px]' : 'w-11 h-11 sm:w-12 sm:h-12 text-lg'
                } rounded-full bg-white text-[#0B3B49] font-display font-extrabold flex items-center justify-center shadow-lg`}
              >
                QR
              </div>
            </div>
          )}

          {presetId === 'grab-sticker-sheet' && (
            <div className="animate-gentle-float">
              <div
                className={`${
                  isThumb ? 'w-16 h-14 rounded-xl' : 'w-28 h-28 sm:w-32 sm:h-32 rounded-2xl'
                } overflow-hidden shadow-xl border-2 border-white/40 bg-white/95 flex items-center justify-center p-1`}
              >
                <img
                  src={displayCustomImage}
                  alt={displayHeadline}
                  className="w-full h-full object-contain object-center drop-shadow-md"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
