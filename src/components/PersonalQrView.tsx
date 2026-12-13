import React, {useState} from 'react';
import {Check, Download, QrCode, Share2} from 'lucide-react';
import type {StoreSettings} from '../types/pos';
import {formatPromptPayDisplay, formatPromptPayMasked, validatePromptPayId} from '../utils/promptpay';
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
    {...qrMetadata, showVerification: true},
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
      <div className="fixed inset-0 z-[85] h-[100dvh] overflow-y-auto overscroll-contain bg-[#F2F5F7] px-0 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label="QR รับเงินด่วน">
        <div className="mx-auto flex min-h-full w-full max-w-sm flex-col px-3">
          <div className="mb-2 flex shrink-0 items-center justify-between rounded-2xl bg-[#00883D] px-4 py-3 text-white shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15"><QrCode className="h-5 w-5" /></div>
              <div>
                <h3 className="font-display text-base font-extrabold">QR รับเงินด่วน</h3>
                <p className="mt-0.5 text-[11px] text-white/85">สแกนจ่ายผ่านแอปธนาคาร</p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-2xl leading-none text-white" aria-label="ปิด QR">×</button>
          </div>

          <div className="flex flex-1 flex-col gap-2.5">
            <section className="shrink-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <p className="mb-3 text-xs font-bold text-slate-700">เลือกรูปแบบยอดเงิน</p>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                <button type="button" onClick={() => setPersonalQrMode('open')} aria-pressed={personalQrMode === 'open'}
                  className={`min-h-11 rounded-lg px-2 py-2 text-center text-xs font-bold transition-colors ${personalQrMode === 'open' ? 'bg-white text-[#00883D] shadow-sm ring-1 ring-slate-200' : 'text-slate-500'}`}>
                  ไม่กำหนดยอด
                </button>
                <button type="button" onClick={() => setPersonalQrMode('fixed')} aria-pressed={personalQrMode === 'fixed'}
                  className={`min-h-11 rounded-lg px-2 py-2 text-center text-xs font-bold transition-colors ${personalQrMode === 'fixed' ? 'bg-white text-[#00883D] shadow-sm ring-1 ring-slate-200' : 'text-slate-500'}`}>
                  กำหนดยอด
                </button>
              </div>
              {personalQrMode === 'fixed' && (
                <label className="mt-3 block space-y-1.5 text-xs font-semibold text-slate-600">
                  จำนวนเงินที่ต้องการกำหนด (บาท)
                  <div className="flex h-12 items-center rounded-xl border border-slate-200 bg-white px-3 focus-within:border-[#00883D]">
                    <span className="mr-2 text-sm font-bold text-slate-400">฿</span>
                    <input type="number" min="0.01" step="0.01" inputMode="decimal" value={personalQrAmount}
                      onChange={(e) => setPersonalQrAmount(e.target.value)} placeholder="0.00"
                      className="h-full min-w-0 flex-1 bg-transparent text-lg font-bold text-slate-900 outline-none" />
                  </div>
                </label>
              )}
            </section>

            <section className="min-h-0 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-4 py-3 text-center">
                <p className="text-[11px] font-semibold text-slate-500">บัญชีผู้รับเงิน</p>
                <p className="mt-1 text-sm font-extrabold text-slate-900">{accountName}</p>
                <p className="mt-1 text-xs font-semibold text-slate-600">พร้อมเพย์ {settings.maskPromptPayId !== false ? formatPromptPayMasked(settings.promptPayId) : formatPromptPayDisplay(settings.promptPayId)}</p>
              </div>
              <div className="flex flex-col items-center px-3 pb-2.5 pt-2.5 text-center">
                {personalQrMode === 'fixed' && amount > 0 && (
                  <div className="mb-3 w-full rounded-xl bg-emerald-50 px-3 py-2">
                    <p className="text-[11px] font-semibold text-slate-500">ยอดที่ต้องชำระ</p>
                    <p className="mt-0.5 text-2xl font-extrabold text-[#00883D]">{displayedAmount}</p>
                  </div>
                )}
                {promptPayValid ? (
                  <div className="rounded-2xl border border-slate-100 bg-white p-2 shadow-[0_2px_12px_rgba(15,23,42,0.05)]">
                    <PromptPayQr promptPayId={settings.promptPayId} amount={amount} size={190} />
                  </div>
                ) : (
                  <div className="flex h-[236px] w-[236px] items-center justify-center rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">กรุณาตั้งค่าหมายเลขพร้อมเพย์ให้ถูกต้อง</div>
                )}
                <p className="mt-3 text-[11px] font-medium text-slate-500">เปิดแอปธนาคารแล้วสแกน QR เพื่อชำระเงิน</p>
                <p className="mt-1 text-[10px] text-slate-400">โปรดตรวจสอบชื่อบัญชีและยอดเงินก่อนยืนยันการโอน</p>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={personalQrBusy || !promptPayValid || !amountIsValid} onClick={handleSave}
                className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#00883D] text-sm font-bold text-white shadow-sm disabled:opacity-50"><Download className="h-4 w-4" /> บันทึก QR</button>
              <button type="button" disabled={personalQrBusy || !promptPayValid || !amountIsValid} onClick={handleShare}
                className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#00883D] bg-white text-sm font-bold text-[#00883D] disabled:opacity-50"><Share2 className="h-4 w-4" /> แชร์ QR</button>
            </div>
            {personalQrFeedback && <p role="status" className="rounded-xl bg-white px-3 py-2 text-center text-xs font-semibold text-[#00883D] shadow-sm">{personalQrFeedback}</p>}
          </div>
        </div>
      </div>
    </>
  );
};
