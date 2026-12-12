import React, {useState} from 'react';
import {Check, Download, QrCode, Share2, X} from 'lucide-react';
import type {StoreSettings} from '../types/pos';
import {formatPromptPayDisplay, validatePromptPayId} from '../utils/promptpay';
import {PromptPayQr} from './PromptPayQr';
import {downloadCanvasImage, generatePromptPayCardCanvas, shareCanvasImage} from '../utils/slipGenerator';
import {playSuccessChime} from '../utils/sound';

interface PersonalQrViewProps {
  settings: StoreSettings;
  onClose: () => void;
}

export const PersonalQrView: React.FC<PersonalQrViewProps> = ({settings, onClose}) => {
  const [personalQrMode, setPersonalQrMode] = useState<'open' | 'fixed'>('open');
  const [personalQrAmount, setPersonalQrAmount] = useState('');
  const [personalQrBusy, setPersonalQrBusy] = useState(false);
  const [personalQrFeedback, setPersonalQrFeedback] = useState('');
  const [personalQrNotice, setPersonalQrNotice] = useState<string | null>(null);

  return (
    <>
      {personalQrNotice && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-labelledby="personal-qr-notice-title">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check className="h-6 w-6" />
            </div>
            <h3 id="personal-qr-notice-title" className="text-base font-bold text-slate-900">บันทึกสำเร็จ</h3>
            <p className="mt-2 text-sm text-slate-600">{personalQrNotice}</p>
            <button type="button" autoFocus onClick={() => setPersonalQrNotice(null)} className="mt-5 h-11 w-full rounded-xl bg-[#00883D] text-sm font-bold text-white">OK</button>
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
                          <p className="text-[11px] text-slate-500">สร้าง QR เพื่อส่งให้เพื่อนสแกน ไม่บันทึกเป็นรายได้ร้าน</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setPersonalQrMode('open')}
                          className={`rounded-xl border p-3 text-left ${personalQrMode === 'open' ? 'border-[#00B14F] bg-emerald-50 text-[#00883D]' : 'border-slate-200 text-slate-600'}`}>
                          <span className="block text-sm font-bold">ไม่กำหนดยอด</span>
                          <span className="block text-[11px] mt-1">ให้ผู้โอนกรอกยอดเอง</span>
                        </button>
                        <button type="button" onClick={() => setPersonalQrMode('fixed')}
                          className={`rounded-xl border p-3 text-left ${personalQrMode === 'fixed' ? 'border-[#00B14F] bg-emerald-50 text-[#00883D]' : 'border-slate-200 text-slate-600'}`}>
                          <span className="block text-sm font-bold">กำหนดยอด</span>
                          <span className="block text-[11px] mt-1">ล็อกยอดและแสดงจำนวนเงินใน QR</span>
                        </button>
                      </div>
                      {personalQrMode === 'fixed' && (
                        <label className="block text-xs font-semibold text-slate-600 space-y-1">
                          จำนวนเงินที่ต้องการกำหนด (บาท)
                          <input type="number" min="0.01" step="0.01" inputMode="decimal" value={personalQrAmount}
                            onChange={(e) => setPersonalQrAmount(e.target.value)}
                            placeholder="กรอกจำนวนเงิน"
                            className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm text-slate-800" />
                        </label>
                      )}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex flex-col items-center gap-2">
                        <p className="text-xs font-semibold text-slate-700">ตัวอย่าง QR รับเงินส่วนตัว</p>
                        <PromptPayQr promptPayId={settings.promptPayId}
                          amount={personalQrMode === 'fixed' ? Math.max(0, Number(personalQrAmount) || 0) : 0}
                          size={180} />
                        <p className="text-[11px] text-slate-500 text-center">
                          {personalQrMode === 'fixed' ? 'QR กำหนดยอดและแสดงจำนวนเงินในภาพ' : 'QR ไม่กำหนดยอดเงิน'}
                        </p>
                        {personalQrMode === 'fixed' && <p className="text-sm font-extrabold text-[#00883D]">ยอดที่กำหนด ฿{Number(personalQrAmount || 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}</p>}
                        <p className="text-xs font-bold text-slate-800">{settings.promptPayAccountName || 'บัญชีรับเงินพร้อมเพย์'}</p>
                        <p className="text-[11px] font-mono text-slate-500">{formatPromptPayDisplay(settings.promptPayId)}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" disabled={personalQrBusy || !validatePromptPayId(settings.promptPayId).valid || (personalQrMode === 'fixed' && !(Number(personalQrAmount) > 0))}
                          onClick={async () => {
                            if (personalQrBusy) return;
                            setPersonalQrBusy(true); setPersonalQrFeedback('');
                            try {
                              const amount = personalQrMode === 'fixed' ? Number(personalQrAmount) : 0;
                              const canvas = await generatePromptPayCardCanvas(settings.promptPayId, amount, settings, true);
                              if (!canvas) throw new Error('สร้าง QR ไม่สำเร็จ');
                              const ok = await downloadCanvasImage(canvas, `POS-7-QR-ส่วนตัว-${personalQrMode}.png`);
                              setPersonalQrFeedback(ok ? '' : 'บันทึกภาพ QR ไม่สำเร็จ');
                              if (ok) {
                                playSuccessChime(settings.soundEnabled);
                                setPersonalQrNotice('บันทึกภาพ QR เรียบร้อยแล้ว');
                              }
                            } catch (error) { setPersonalQrFeedback(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด'); }
                            finally { setPersonalQrBusy(false); }
                          }}
                          className="h-11 rounded-xl bg-[#00883D] text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50">
                          <Download className="w-4 h-4" /> บันทึก QR
                        </button>
                        <button type="button" disabled={personalQrBusy || !validatePromptPayId(settings.promptPayId).valid || (personalQrMode === 'fixed' && !(Number(personalQrAmount) > 0))}
                          onClick={async () => {
                            if (personalQrBusy) return;
                            setPersonalQrBusy(true); setPersonalQrFeedback('');
                            try {
                              const amount = personalQrMode === 'fixed' ? Number(personalQrAmount) : 0;
                              const canvas = await generatePromptPayCardCanvas(settings.promptPayId, amount, settings, true);
                              if (!canvas) throw new Error('สร้าง QR ไม่สำเร็จ');
                              const result = await shareCanvasImage(canvas, `POS-7-QR-ส่วนตัว-${personalQrMode}.png`, 'QR รับเงินส่วนตัว POS-7', 'สแกน QR เพื่อโอนเงินผ่านพร้อมเพย์');
                              setPersonalQrFeedback(result.message);
                            } catch (error) { setPersonalQrFeedback(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด'); }
                            finally { setPersonalQrBusy(false); }
                          }}
                          className="h-11 rounded-xl border border-[#00883D] text-[#00883D] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50">
                          <Share2 className="w-4 h-4" /> แชร์ QR
                        </button>
                      </div>
                      {personalQrFeedback && <p role="status" className="text-xs text-center font-semibold text-[#00883D]">{personalQrFeedback}</p>}
                    </div>
          </div>
        </div>
      </div>
    </>
  );
};
