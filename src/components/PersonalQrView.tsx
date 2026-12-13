import React, {useState} from 'react';
import {Check, Download, QrCode, Share2} from 'lucide-react';
import type {StoreSettings} from '../types/pos';
import {formatPromptPayDisplay, validatePromptPayId} from '../utils/promptpay';
import {PromptPayQr} from './PromptPayQr';
import {downloadCanvasImage, generatePromptPayCardCanvas, shareCanvasImage} from '../utils/slipGenerator';
import {playSuccessChime} from '../utils/sound';

interface PersonalQrViewProps {
  settings: StoreSettings;
  onClose: () => void;
}
interface PersonalQrMetadata {
  transactionNo: string;
  createdAt: Date;
}
const createPersonalQrMetadata = (): PersonalQrMetadata => {
  const createdAt = new Date();
  const dayMonth = createdAt.toLocaleDateString('en-GB', {
    day: '2-digit', month: '2-digit', timeZone: 'Asia/Bangkok',
  }).replace(/\//g, '');
  const buddhistYear = createdAt.getFullYear() + 543;
  // Millisecond timestamp suffix is unique within the same Thai calendar date.
  const uniquePart = String(createdAt.getTime()).slice(-8).padStart(8, '0');
  return {transactionNo: `SC-${dayMonth}${buddhistYear}-${uniquePart}`, createdAt};
};
const formatCreatedAtThai = (date: Date): string => {
  const day = date.toLocaleDateString('th-TH-u-ca-buddhist', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Bangkok',
  });
  const time = date.toLocaleTimeString('th-TH', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false, timeZone: 'Asia/Bangkok',
  });
  return `${day} เวลา ${time} น.`;
};

export const PersonalQrView: React.FC<PersonalQrViewProps> = ({settings, onClose}) => {
  const [personalQrMode, setPersonalQrMode] = useState<'open' | 'fixed'>('open');
  const [personalQrAmount, setPersonalQrAmount] = useState('');
  const [personalQrBusy, setPersonalQrBusy] = useState(false);
  const [personalQrFeedback, setPersonalQrFeedback] = useState('');
  const [personalQrNotice, setPersonalQrNotice] = useState<string | null>(null);
  const [qrMetadata] = useState<PersonalQrMetadata>(() => createPersonalQrMetadata());

  const amount = personalQrMode === 'fixed' ? Number(personalQrAmount) : 0;
  const amountIsValid = personalQrMode === 'open' || (Number.isFinite(amount) && amount > 0);
  const promptPayValid = validatePromptPayId(settings.promptPayId).valid;
  const accountName = settings.promptPayAccountName || settings.storeName || 'บัญชีรับเงินพร้อมเพย์';
  const displayedAmount = amount > 0
    ? `฿${amount.toLocaleString('th-TH', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
    : 'ไม่กำหนดยอด';

  const createCard = async () => generatePromptPayCardCanvas(
    settings.promptPayId, amount, settings, true, accountName,
    {...qrMetadata, showVerification: false},
  );

  const handleSave = async () => {
    if (personalQrBusy) return;
    setPersonalQrBusy(true);
    setPersonalQrFeedback('');
    try {
      const canvas = await createCard();
      if (!canvas) throw new Error('สร้าง QR ไม่สำเร็จ กรุณาตรวจสอบการตั้งค่าพร้อมเพย์');
      const saved = await downloadCanvasImage(canvas, `POS-7-QR-รับเงินด่วน-${personalQrMode}.png`);
      if (!saved) throw new Error('บันทึกภาพ QR ไม่สำเร็จ');
      playSuccessChime(settings.soundEnabled);
      setPersonalQrNotice('บันทึกภาพ QR เรียบร้อยแล้ว');
    } catch (error) {
      setPersonalQrFeedback(error instanceof Error ? error.message : 'เกิดข้อผิดพลาดในการบันทึก QR');
    } finally {
      setPersonalQrBusy(false);
    }
  };

  const handleShare = async () => {
    if (personalQrBusy) return;
    setPersonalQrBusy(true);
    setPersonalQrFeedback('');
    try {
      const canvas = await createCard();
      if (!canvas) throw new Error('สร้าง QR ไม่สำเร็จ กรุณาตรวจสอบการตั้งค่าพร้อมเพย์');
      const result = await shareCanvasImage(
        canvas, `POS-7-QR-รับเงินด่วน-${personalQrMode}.png`,
        'POS-7 QR PAYMENT', 'สแกนจ่ายผ่านแอปธนาคารได้ทุกธนาคาร',
      );
      setPersonalQrFeedback(result.message);
      if (result.shared) playSuccessChime(settings.soundEnabled);
    } catch (error) {
      setPersonalQrFeedback(error instanceof Error ? error.message : 'ไม่สามารถแชร์ QR ได้');
    } finally {
      setPersonalQrBusy(false);
    }
  };

  return (
    <>
      {personalQrNotice && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-labelledby="personal-qr-notice-title">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Check className="h-6 w-6" /></div>
            <h3 id="personal-qr-notice-title" className="text-base font-bold text-slate-900">บันทึกสำเร็จ</h3>
            <p className="mt-2 text-sm text-slate-600">{personalQrNotice}</p>
            <button type="button" autoFocus onClick={() => setPersonalQrNotice(null)} className="mt-5 h-11 w-full rounded-xl bg-[#00883D] text-sm font-bold text-white">ตกลง</button>
          </div>
        </div>
      )}
      <div className="fixed inset-0 z-[85] overflow-y-auto bg-slate-50 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label="QR รับเงินด่วน">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-3 flex justify-end">
            <button type="button" onClick={onClose} className="h-10 w-10 rounded-full bg-white border border-slate-200 text-slate-700 text-xl shadow-sm" aria-label="ปิด QR">×</button>
          </div>
          <div className="w-full space-y-5">
            <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 text-left space-y-3">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-[#00883D]" />
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-800">QR รับเงินด่วน</h3>
                  <p className="text-[11px] text-slate-500">สร้าง QR เพื่อส่งให้ผู้โอน ไม่บันทึกเป็นรายได้ร้าน</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setPersonalQrMode('open')} aria-pressed={personalQrMode === 'open'}
                  className={`rounded-xl border p-3 text-left ${personalQrMode === 'open' ? 'border-[#00B14F] bg-emerald-50 text-[#00883D]' : 'border-slate-200 text-slate-600'}`}>
                  <span className="block text-sm font-bold">ไม่กำหนดยอด</span><span className="block text-[11px] mt-1">ให้ผู้โอนกรอกยอดเอง</span>
                </button>
                <button type="button" onClick={() => setPersonalQrMode('fixed')} aria-pressed={personalQrMode === 'fixed'}
                  className={`rounded-xl border p-3 text-left ${personalQrMode === 'fixed' ? 'border-[#00B14F] bg-emerald-50 text-[#00883D]' : 'border-slate-200 text-slate-600'}`}>
                  <span className="block text-sm font-bold">กำหนดยอด</span><span className="block text-[11px] mt-1">ล็อกยอดเงินใน QR</span>
                </button>
              </div>
              {personalQrMode === 'fixed' && (
                <label className="block text-xs font-semibold text-slate-600 space-y-1">
                  จำนวนเงินที่ต้องการกำหนด (บาท)
                  <input type="number" min="0.01" step="0.01" inputMode="decimal" value={personalQrAmount}
                    onChange={(e) => setPersonalQrAmount(e.target.value)} placeholder="กรอกจำนวนเงิน"
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm text-slate-800" />
                </label>
              )}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="bg-[#00883D] px-3 py-3 text-center text-white">
                  <p className="text-base font-extrabold tracking-wide">POS-7 QR PAYMENT</p>
                  <p className="mt-1 text-[11px] font-semibold">สแกนจ่ายผ่านแอปธนาคารได้ทุกธนาคาร</p>
                </div>
                <div className="flex flex-col items-center gap-2 p-3">
                  {promptPayValid ? (
                    <div className="rounded-xl border border-slate-100 bg-white p-2"><PromptPayQr promptPayId={settings.promptPayId} amount={amount} size={180} /></div>
                  ) : (
                    <div className="flex h-[196px] w-[196px] items-center justify-center rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">กรุณาตั้งค่าหมายเลขพร้อมเพย์ให้ถูกต้อง</div>
                  )}
                  <div className="w-full rounded-xl bg-emerald-50 px-3 py-2 text-center">
                    <p className="text-[11px] font-semibold text-slate-600">ยอดที่ต้องชำระ</p>
                    <p className="text-2xl font-extrabold text-[#00883D]">{displayedAmount}</p>
                  </div>
                  <div className="w-full space-y-1 text-center">
                    <p className="text-sm font-bold text-slate-900">{accountName}</p>
                    <p className="text-xs font-semibold text-slate-600">พร้อมเพย์: {formatPromptPayDisplay(settings.promptPayId)}</p>
                  </div>
                  <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    <div className="flex justify-between gap-2"><span className="text-slate-500">หมายเลขทำรายการ</span><span className="font-bold text-slate-800">{qrMetadata.transactionNo}</span></div>
                    <div className="mt-2 flex justify-between gap-2"><span className="text-slate-500">วัน/เวลา</span><span className="text-right font-semibold text-slate-800">{formatCreatedAtThai(qrMetadata.createdAt)}</span></div>
                  </div>
                  <div className="w-full rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <p className="text-xs font-extrabold text-amber-900">ตรวจสอบรายการ</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-amber-800">กรุณาตรวจสอบยอดเงินและหมายเลขทำรายการก่อนชำระเงิน</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={personalQrBusy || !promptPayValid || !amountIsValid} onClick={handleSave}
                  className="h-11 rounded-xl bg-[#00883D] text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"><Download className="w-4 h-4" /> บันทึก QR</button>
                <button type="button" disabled={personalQrBusy || !promptPayValid || !amountIsValid} onClick={handleShare}
                  className="h-11 rounded-xl border border-[#00883D] text-[#00883D] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"><Share2 className="w-4 h-4" /> แชร์ QR</button>
              </div>
              {personalQrFeedback && <p role="status" className="text-xs text-center font-semibold text-[#00883D]">{personalQrFeedback}</p>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
