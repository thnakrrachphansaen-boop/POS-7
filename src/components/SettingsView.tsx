import React, {useRef, useState} from 'react';
import {BellRing, Bluetooth, Check, Download, ImagePlus, Palette, QrCode, RotateCcw, Share2, SlidersHorizontal, Smartphone, Store, Trash2, Volume2, VolumeX, WalletCards, X} from 'lucide-react';
import type {StoreSettings} from '../types/pos';
import {formatPromptPayDisplay, validatePromptPayId} from '../utils/promptpay';
import {PromptPayQr} from './PromptPayQr';
import {downloadCanvasImage, generatePromptPayCardCanvas, shareCanvasImage} from '../utils/slipGenerator';
import {playSuccessChime} from '../utils/sound';

interface SettingsViewProps {
  settings: StoreSettings;
  onUpdate: (next: StoreSettings) => void;
  onResetDefaults: () => void;
  onOpenKPlusSettings: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdate,
  onResetDefaults,
  onOpenKPlusSettings,
}) => {
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [personalQrMode, setPersonalQrMode] = useState<'open' | 'fixed'>('open');
  const [personalQrAmount, setPersonalQrAmount] = useState('');
  const [personalQrBusy, setPersonalQrBusy] = useState(false);
  const [personalQrFeedback, setPersonalQrFeedback] = useState('');
  const [personalQrNotice, setPersonalQrNotice] = useState<string | null>(null);
  const [printerDevice, setPrinterDevice] = useState<any>(null);
  const [printerStatus, setPrinterStatus] = useState('ยังไม่ได้เชื่อมต่อ');
  const [printerBusy, setPrinterBusy] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const saveSoundTimerRef = useRef<number | null>(null);
  const ppValidation = validatePromptPayId(settings.promptPayId);

  const handleFieldChange = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => {
    onUpdate({...settings, [key]: value});
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
    if (saveSoundTimerRef.current !== null) window.clearTimeout(saveSoundTimerRef.current);
    const soundAfterSave = key === 'soundEnabled' ? Boolean(value) : settings.soundEnabled;
    saveSoundTimerRef.current = window.setTimeout(() => playSuccessChime(soundAfterSave), 700);
  };

  const connectBlePrinter = async () => {
    const bluetooth = (navigator as any).bluetooth;
    if (!bluetooth?.requestDevice) { setPrinterStatus('WebView นี้ไม่รองรับ Bluetooth LE'); return; }
    setPrinterBusy(true);
    try {
      const device = await bluetooth.requestDevice({acceptAllDevices: true, optionalServices: ['battery_service']});
      device.addEventListener('gattserverdisconnected', () => { setPrinterDevice(null); setPrinterStatus('ตัดการเชื่อมต่อแล้ว'); });
      if (!device.gatt) throw new Error('อุปกรณ์ไม่มี GATT service');
      await device.gatt.connect();
      setPrinterDevice(device);
      setPrinterStatus('เชื่อมต่อ BLE แล้ว: ' + (device.name || 'Bluetooth device'));
    } catch (error) { setPrinterStatus(error instanceof Error ? error.message : 'ไม่สามารถเชื่อมต่อได้'); }
    finally { setPrinterBusy(false); }
  };
  const disconnectBlePrinter = () => {
    try { printerDevice?.gatt?.disconnect(); }
    finally { setPrinterDevice(null); setPrinterStatus('ตัดการเชื่อมต่อแล้ว'); }
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          handleFieldChange('headerLogoDataUrl', canvas.toDataURL('image/png'));
        } else {
          handleFieldChange('headerLogoDataUrl', result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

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
    <div className="w-full space-y-5">
              <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#1A1D1F]">
              ตั้งค่าร้านค้าและอุปกรณ์
            </h2>
            <p className="text-xs text-slate-500">
              ข้อมูลถูกบันทึกอัตโนมัติลงในอุปกรณ์ของคุณ
            </p>
          </div>
          {savedFeedback && (
            <span className="text-xs font-semibold text-[#00B14F] flex items-center gap-1">
              <Check className="w-4 h-4" />
              บันทึกแล้ว
            </span>
          )}
        </div>

        <details className="rounded-xl border border-slate-200 overflow-hidden">
          <summary className="p-4 text-sm font-bold text-slate-800 cursor-pointer"><span className="inline-flex items-center gap-2"><BellRing className="w-4 h-4 text-[#00883D]" />การแจ้งเตือนและ K PLUS</span></summary>
          <div className="px-4 pb-4 space-y-4"><div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm text-slate-900">แจ้งเตือนเงินเข้าจาก K PLUS</h3>
            <p className="text-xs text-slate-600 mt-1">เปิดสิทธิ์ Notification Access เพื่อให้ POS-7 ตรวจจับข้อความแจ้งเตือนเงินเข้าและเปรียบเทียบยอดชำระ</p>
          </div>
          <button type="button" onClick={onOpenKPlusSettings} className="shrink-0 h-10 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold">ตั้งค่าสิทธิ์ K PLUS</button>
        </div></div>
        </details>

        <details className="rounded-xl border border-slate-200 overflow-hidden">
          <summary className="p-4 text-sm font-bold text-slate-800 cursor-pointer"><span className="inline-flex items-center gap-2"><QrCode className="w-4 h-4 text-[#00883D]" />หน้าจอหลัก</span></summary>
          <div className="px-4 pb-4 pt-3 space-y-4">
            <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 text-left space-y-3">
                      <div className="flex items-center gap-2">
                        <QrCode className="w-5 h-5 text-[#00883D]" />
                        <div>
                          <h3 className="font-display font-bold text-sm text-slate-800">QR รับเงินส่วนตัว</h3>
                          <p className="text-[11px] text-slate-500">ใช้บัญชีส่วนตัวแยกจากบัญชีรับเงินของร้านค้า</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block text-xs font-semibold text-slate-700">เบอร์มือถือ / เลขพร้อมเพย์ส่วนตัว
                          <input type="text" inputMode="numeric" value={settings.personalQrPromptPayId ?? ''} onChange={(e) => handleFieldChange('personalQrPromptPayId', e.target.value)} placeholder="กรอกเลขพร้อมเพย์ส่วนตัว" className="mt-1 w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-mono-tabular" />
                        </label>
                        <label className="block text-xs font-semibold text-slate-700">ชื่อบัญชี QR ส่วนตัว
                          <input type="text" value={settings.personalQrAccountName ?? ''} onChange={(e) => handleFieldChange('personalQrAccountName', e.target.value)} placeholder="ชื่อเจ้าของบัญชีส่วนตัว" className="mt-1 w-full h-11 px-3 rounded-xl border border-slate-200 text-sm" />
                        </label>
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
                        <PromptPayQr promptPayId={(settings.personalQrPromptPayId ?? '')}
                          amount={personalQrMode === 'fixed' ? Math.max(0, Number(personalQrAmount) || 0) : 0}
                          size={180} />
                        <p className="text-[11px] text-slate-500 text-center">
                          {personalQrMode === 'fixed' ? 'QR กำหนดยอดและแสดงจำนวนเงินในภาพ' : 'QR ไม่กำหนดยอดเงิน'}
                        </p>
                        {personalQrMode === 'fixed' && <p className="text-sm font-extrabold text-[#00883D]">ยอดที่กำหนด ฿{Number(personalQrAmount || 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}</p>}
                        <p className="text-xs font-bold text-slate-800">{settings.personalQrAccountName || 'บัญชีรับเงินพร้อมเพย์'}</p>
                        <p className="text-[11px] font-mono text-slate-500">{formatPromptPayDisplay((settings.personalQrPromptPayId ?? ''))}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" disabled={personalQrBusy || !validatePromptPayId(settings.personalQrPromptPayId ?? '').valid || (personalQrMode === 'fixed' && !(Number(personalQrAmount) > 0))}
                          onClick={async () => {
                            if (personalQrBusy) return;
                            setPersonalQrBusy(true); setPersonalQrFeedback('');
                            try {
                              const amount = personalQrMode === 'fixed' ? Number(personalQrAmount) : 0;
                              const canvas = await generatePromptPayCardCanvas(settings.personalQrPromptPayId ?? '', amount, settings, true, settings.personalQrAccountName);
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
                        <button type="button" disabled={personalQrBusy || !validatePromptPayId(settings.personalQrPromptPayId ?? '').valid || (personalQrMode === 'fixed' && !(Number(personalQrAmount) > 0))}
                          onClick={async () => {
                            if (personalQrBusy) return;
                            setPersonalQrBusy(true); setPersonalQrFeedback('');
                            try {
                              const amount = personalQrMode === 'fixed' ? Number(personalQrAmount) : 0;
                              const canvas = await generatePromptPayCardCanvas(settings.personalQrPromptPayId ?? '', amount, settings, true);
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
        </details>

                <details className="rounded-xl border border-slate-200 overflow-hidden">
          <summary className="p-4 text-sm font-bold text-slate-800 cursor-pointer"><span className="inline-flex items-center gap-2"><Palette className="w-4 h-4 text-[#00883D]" />ธีมสีแอป POS-7</span></summary>
          <div className="px-4 pb-4 space-y-3">
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div>
            <h3 className="font-display font-bold text-sm text-[#1A1D1F]">ธีมสีแอป POS-7</h3>
            <p className="text-xs text-slate-500 mt-1">เลือกสีหลักแบบไล่ระดับ 2 เฉดสีให้เหมาะกับธุรกิจ</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {([
              {id: 'green', label: 'เขียวธุรกิจ', start: '#006B35', end: '#45D483'},
              {id: 'blue', label: 'น้ำเงินบริการ', start: '#064A91', end: '#49B9E8'},
              {id: 'orange', label: 'ส้มเดลิเวอรี', start: '#A94312', end: '#FFB45C'},
              {id: 'purple', label: 'ม่วงพรีเมียม', start: '#5830A0', end: '#B98AF5'},
              {id: 'teal', label: 'เขียวเทอร์ควอยซ์', start: '#006D77', end: '#48C6C2'},
              {id: 'red', label: 'แดงพลังงาน', start: '#9B1C31', end: '#F26A78'},
              {id: 'gold', label: 'ทองหรูหรา', start: '#8C5A00', end: '#F5C451'},
              {id: 'graphite', label: 'เทาโมเดิร์น', start: '#263238', end: '#78909C'},
              {id: 'navy', label: 'กรมท่า', start: '#0F172A', end: '#64748B'},
              {id: 'pink', label: 'ชมพู', start: '#9D174D', end: '#F9A8D4'},
              {id: 'cyan', label: 'ฟ้าไซแอน', start: '#155E75', end: '#67E8F9'},
              {id: 'lime', label: 'เขียวไลม์', start: '#365314', end: '#A3E635'},
              {id: 'indigo', label: 'คราม', start: '#3730A3', end: '#818CF8'},
              {id: 'rose', label: 'โรส', start: '#9F1239', end: '#FDA4AF'},
              {id: 'amber', label: 'อำพัน', start: '#92400E', end: '#FCD34D'},
              {id: 'midnight', label: 'มิดไนท์', start: '#111827', end: '#4B5563'},
            ] as const).map((theme) => (
              <button key={theme.id} type="button" onClick={() => handleFieldChange('themeId', theme.id)} aria-pressed={(settings.themeId || 'green') === theme.id} className={`rounded-xl border p-2 text-left transition-all ${(settings.themeId || 'green') === theme.id ? 'border-slate-900 ring-2 ring-slate-200' : 'border-slate-200'}`}>
                <span className="block h-8 rounded-lg" style={{background: `linear-gradient(135deg, ${theme.start}, ${theme.end})`}} />
                <span className="block text-xs font-semibold text-slate-700 mt-2">{theme.label}</span>
                <span className="block text-[10px] text-slate-500">{(settings.themeId || 'green') === theme.id ? 'กำลังใช้งาน' : 'เลือกธีมนี้'}</span>
              </button>
            ))}
          </div>
        </div>
          </div>
        </details>

<details className="rounded-xl border border-slate-200 overflow-hidden">
          <summary className="p-4 text-sm font-bold text-slate-800 cursor-pointer"><span className="inline-flex items-center gap-2"><Store className="w-4 h-4 text-[#00883D]" />โปรไฟล์ร้านค้าและหน้าจอ</span></summary>
          <div className="px-4 pb-4 space-y-4">        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><label className="block text-xs font-semibold text-slate-700 mb-1.5">ชื่อร้าน / ชื่อกิจการ (แสดงด้านบนซ้าย)</label><input type="text" value={settings.storeName} onChange={(e) => handleFieldChange('storeName', e.target.value)} placeholder="กรอกชื่อร้านค้า (ไม่บังคับ)" className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-[#00B14F] focus:outline-none" /></div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ข้อความกล่องด้านบน (เช่น ยินดีต้อนรับ)
            </label>
            <div className="relative">
              <input
                type="text"
                value={settings.welcomeTitle}
                onChange={(e) => handleFieldChange('welcomeTitle', e.target.value)}
                placeholder="เว้นว่างได้หากต้องการลบข้อความ"
                className="w-full h-11 pl-3.5 pr-9 rounded-xl border border-slate-200 text-sm focus:border-[#00B14F] focus:outline-none"
              />
              {settings.welcomeTitle && (
                <button
                  type="button"
                  onClick={() => handleFieldChange('welcomeTitle', '')}
                  aria-label="ลบข้อความด้านบน"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ข้อความรองด้านบน (ไม่บังคับ)
            </label>
            <div className="relative">
              <input
                type="text"
                value={settings.welcomeSubtitle}
                onChange={(e) => handleFieldChange('welcomeSubtitle', e.target.value)}
                placeholder="เว้นว่างได้หากต้องการลบข้อความ"
                className="w-full h-11 pl-3.5 pr-9 rounded-xl border border-slate-200 text-sm focus:border-[#00B14F] focus:outline-none"
              />
              {settings.welcomeSubtitle && (
                <button
                  type="button"
                  onClick={() => handleFieldChange('welcomeSubtitle', '')}
                  aria-label="ลบข้อความรองด้านบน"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ที่อยู่ร้านค้า (ไม่บังคับ)
            </label>
            <div className="relative">
              <input
                type="text"
                value={settings.driverSubInfo ?? ''}
                onChange={(e) => handleFieldChange('driverSubInfo', e.target.value)}
                placeholder="เช่น เลขที่บ้าน ถนน แขวง / ตำบล เขต / อำเภอ"
                className="w-full h-11 pl-3.5 pr-9 rounded-xl border border-slate-200 text-sm focus:border-[#00B14F] focus:outline-none"
              />
              {settings.driverSubInfo && (
                <button
                  type="button"
                  onClick={() => handleFieldChange('driverSubInfo', '')}
                  aria-label="ลบข้อมูลรถ"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="sm:col-span-2 rounded-xl border border-slate-200 px-3.5 py-3 flex items-center justify-between gap-3">
            <div><p className="text-sm font-semibold text-slate-800">แสดงวันและเวลาบนแถบด้านบน</p><p className="text-xs text-slate-500 mt-0.5">เปิดหรือซ่อนวันที่และเวลาปัจจุบัน</p></div>
            <button type="button" role="switch" aria-checked={settings.showHeaderDateTime !== false} onClick={() => handleFieldChange("showHeaderDateTime", settings.showHeaderDateTime === false)} className={"w-12 h-7 rounded-full p-1 transition-colors shrink-0 " + (settings.showHeaderDateTime !== false ? "bg-[#00B14F]" : "bg-slate-300")}><span className={"block w-5 h-5 rounded-full bg-white shadow-xs transition-transform " + (settings.showHeaderDateTime !== false ? "translate-x-5" : "translate-x-0")} /></button>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ข้อความท้ายหน้าจอ (Footer)
            </label>
            <div className="relative">
              <input
                type="text"
                value={settings.footerText}
                onChange={(e) => handleFieldChange('footerText', e.target.value)}
                placeholder="เว้นว่างได้หากต้องการลบข้อความ"
                className="w-full h-11 pl-3.5 pr-9 rounded-xl border border-slate-200 text-sm focus:border-[#00B14F] focus:outline-none"
              />
              {settings.footerText && (
                <button
                  type="button"
                  onClick={() => handleFieldChange('footerText', '')}
                  aria-label="ลบข้อความท้ายหน้าจอ"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="sm:col-span-2 pt-1">
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              รูปภาพ / โลโก้ หน้าข้อความด้านบน
            </label>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleLogoFileChange}
              className="hidden"
            />
            <div className="flex items-center gap-3 flex-wrap">
              <div className="w-14 h-14 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                {settings.headerLogoDataUrl ? (
                  <img
                    src={settings.headerLogoDataUrl}
                    alt="ตัวอย่างโลโก้"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImagePlus className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="h-10 px-4 rounded-xl bg-[#EAFBF1] hover:bg-[#D7F5E3] text-[#00883D] text-xs font-display font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ImagePlus className="w-4 h-4" />
                <span>{settings.headerLogoDataUrl ? 'เปลี่ยนรูป / โลโก้' : 'อัปโหลดรูป / โลโก้'}</span>
              </button>
              {settings.headerLogoDataUrl && (
                <button
                  type="button"
                  onClick={() => handleFieldChange('headerLogoDataUrl', '')}
                  className="h-10 px-3 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-display font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ลบรูป</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div>
            <h3 className="font-display font-bold text-sm text-[#1A1D1F]">ขนาดข้อความภายในแอป</h3>
            <p className="text-xs text-slate-500 mt-1">ปรับขนาดตัวอักษรและชื่อเมนูให้เหมาะกับหน้าจอมือถือ</p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[90, 100, 110, 120].map((scale) => (
              <button key={scale} type="button" aria-pressed={(settings.fontScale ?? 100) === scale}
                onClick={() => handleFieldChange('fontScale', scale)}
                className={`h-11 rounded-xl border text-sm font-bold transition-colors ${(settings.fontScale ?? 100) === scale ? 'bg-[#EAFBF1] border-[#00B14F] text-[#00883D]' : 'bg-white border-slate-200 text-slate-600'}`}>
                {scale === 90 ? 'เล็ก' : scale === 100 ? 'ปกติ' : scale === 110 ? 'ใหญ่' : 'ใหญ่มาก'}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">ค่าเริ่มต้น 100% · ปรับได้ทันทีและบันทึกในอุปกรณ์</p>
        </div>

</div>
        </details>
        <details className="rounded-xl border border-slate-200 overflow-hidden">
          <summary className="p-4 text-sm font-bold text-slate-800 cursor-pointer"><span className="inline-flex items-center gap-2"><WalletCards className="w-4 h-4 text-[#00883D]" />บัญชีรับเงินพร้อมเพย์</span></summary>
          <div className="px-4 pb-4">
      <div className="pt-3 border-t border-slate-100 space-y-4">
          <h3 className="font-display font-bold text-sm text-[#1A1D1F]">
            บัญชีรับเงิน QR พร้อมเพย์ (PromptPay)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                เบอร์มือถือ (10 หลัก) หรือ เลขผู้เสียภาษี (13 หลัก)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={settings.promptPayId}
                onChange={(e) => handleFieldChange('promptPayId', e.target.value)}
                placeholder="เช่น 0812345678"
                className={`w-full h-11 px-3.5 rounded-xl border text-sm font-mono-tabular focus:outline-none ${
                  ppValidation.valid
                    ? 'border-slate-200 focus:border-[#00B14F]'
                    : 'border-amber-400 focus:border-amber-600 bg-amber-50/40'
                }`}
              />
              {!ppValidation.valid && (
                <p className="text-[11px] text-amber-700 mt-1">{ppValidation.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                ชื่อบัญชีแสดงบนหน้าจอ QR
              </label>
              <input
                type="text"
                value={settings.promptPayAccountName}
                onChange={(e) => handleFieldChange('promptPayAccountName', e.target.value)}
                placeholder="เช่น พาร์ทเนอร์คนขับ"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:border-[#00B14F] focus:outline-none"
              />
            </div>
          </div>
        </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col items-center text-center">
        <h3 className="font-display font-bold text-base text-[#1A1D1F] mb-1">
          ตัวอย่าง QR พร้อมเพย์หน้าร้าน
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          ทดสอบสแกนด้วยแอปธนาคาร (ตัวอย่างยอด ฿ 1.00)
        </p>

        <PromptPayQr promptPayId={settings.promptPayId} amount={1} size={196} />

        <div className="mt-4 text-xs text-slate-600 space-y-0.5">
          <p className="font-semibold text-[#1A1D1F]">
            {settings.promptPayAccountName || settings.storeName}
          </p>
          <p className="font-mono-tabular text-slate-500">
            หมายเลขพร้อมเพย์: {formatPromptPayDisplay(settings.promptPayId)}
          </p>
        </div>


      </div>
</div>
        </details>
        <details className="rounded-xl border border-slate-200 overflow-hidden">
          <summary className="p-4 text-sm font-bold text-slate-800 cursor-pointer"><span className="inline-flex items-center gap-2"><SlidersHorizontal className="w-4 h-4 text-[#00883D]" />อุปกรณ์และการทำงาน</span></summary>
          <div className="px-4 pb-4 space-y-4">        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAFBF1] flex items-center justify-center text-[#00883D]"><Bluetooth className="w-5 h-5" /></div>
            <div><p className="font-display font-semibold text-sm text-slate-800">เครื่องพิมพ์ Bluetooth (BLE)</p><p className="text-xs text-slate-500">ค้นหาและเชื่อมต่ออุปกรณ์ Bluetooth Low Energy</p></div>
          </div>
          <p className="text-xs text-slate-600 break-words">{printerStatus}</p>
          <div className="flex gap-2">
            <button type="button" disabled={printerBusy || !!printerDevice} onClick={connectBlePrinter} className="h-10 px-4 rounded-xl bg-[#00883D] text-white text-sm font-bold disabled:opacity-50">{printerBusy ? 'กำลังค้นหา…' : 'ค้นหา / เชื่อมต่อ'}</button>
            <button type="button" disabled={!printerDevice} onClick={disconnectBlePrinter} className="h-10 px-4 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold disabled:opacity-50">ตัดการเชื่อมต่อ</button>
          </div>
          <p className="text-[11px] text-amber-700">ข้อจำกัด: ใช้ได้เฉพาะอุปกรณ์ที่รองรับ BLE และ Android WebView ที่อนุญาต Web Bluetooth เท่านั้น เครื่องพิมพ์ Bluetooth Classic (SPP) และรุ่นที่ใช้ SDK เฉพาะยังไม่รองรับในส่วนนี้</p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAFBF1] flex items-center justify-center text-[#00B14F]">
              {settings.soundEnabled ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400" />
              )}
            </div>
            <div>
              <p className="font-display font-semibold text-sm text-slate-800">
                เสียงปุ่มกดและเสียงแจ้งเตือนรับเงิน
              </p>
              <p className="text-xs text-slate-500">
                เปิดเสียงติ๊ดเวลาสัมผัสปุ่มตัวเลขและเสียงเมื่อชำระเงินสำเร็จ
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            onClick={() => handleFieldChange('soundEnabled', !settings.soundEnabled)}
            className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
              settings.soundEnabled ? 'bg-[#00B14F]' : 'bg-slate-300'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAFBF1] flex items-center justify-center text-[#00883D]"><Smartphone className="w-5 h-5" /></div>
            <div>
              <p className="font-display font-semibold text-sm text-slate-800">ไม่ปิดหน้าจอขณะใช้งาน</p>
              <p className="text-xs text-slate-500">ป้องกันหน้าจอดับระหว่างเปิดแอป (ขึ้นอยู่กับการรองรับของอุปกรณ์)</p>
            </div>
          </div>
          <button type="button" role="switch" aria-checked={!!settings.keepScreenOn}
            onClick={() => handleFieldChange('keepScreenOn', !settings.keepScreenOn)}
            className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${settings.keepScreenOn ? 'bg-[#00B14F]' : 'bg-slate-300'}`}>
            <div className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${settings.keepScreenOn ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAFBF1] flex items-center justify-center text-[#00883D]"><RotateCcw className="w-5 h-5" /></div>
            <div><p className="font-display font-semibold text-sm text-slate-800">โหมดหมุนหน้าจออัตโนมัติ</p><p className="text-xs text-slate-500">อนุญาตให้หน้าจอ POS-7 เปลี่ยนแนวตั้ง / แนวนอนตามอุปกรณ์</p></div>
          </div>
          <button type="button" role="switch" aria-checked={!!settings.autoRotateScreen} onClick={() => handleFieldChange('autoRotateScreen', !settings.autoRotateScreen)} className={"w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 " + (settings.autoRotateScreen ? "bg-[#00B14F]" : "bg-slate-300")}>
            <div className={"w-5 h-5 rounded-full bg-white shadow-xs transition-transform " + (settings.autoRotateScreen ? "translate-x-5" : "translate-x-0")} />
          </button>
        </div><div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onResetDefaults}
            className="h-10 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-display font-semibold text-slate-600 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>คืนค่าเริ่มต้น</span>
          </button>
        </div>
</div>
        </details>
      </div>


      </div>
    </div>
    </>
  );
};
