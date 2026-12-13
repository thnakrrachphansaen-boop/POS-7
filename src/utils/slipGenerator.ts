import QRCode from 'qrcode';
import type {StoreSettings, Transaction} from '../types/pos';
import {formatBaht, formatThaiDateTime, getPaymentMethodLabel} from './format';
import {
  formatPromptPayDisplay,
  formatPromptPayMasked,
  generatePromptPayPayload,
  validatePromptPayId,
} from './promptpay';

/**
 * Generates an official, high-resolution digital slip on an HTML5 canvas.
 * Per user request: Does NOT display driver personal info or vehicle info.
 */
export async function generateReceiptCanvas(
  tx: Transaction,
  settings: StoreSettings,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  const width = 640;
  const height = 720;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Clean Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // 2. Header Grab Green Banner
  ctx.fillStyle = '#00B14F';
  ctx.fillRect(0, 0, width, 124);

  // Decorative header curve/shine
  ctx.fillStyle = '#00883D';
  ctx.beginPath();
  ctx.arc(width - 30, -25, 100, 0, Math.PI * 2);
  ctx.fill();

  // Header Title (Official Receipt Title)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px "Prompt", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ใบเสร็จรับเงินอิเล็กทรอนิกส์', 36, 52);

  // Optional Store / Brand Logo if present (Top right corner of banner)
  if (settings.headerLogoDataUrl) {
    try {
      const logoImg = await loadImage(settings.headerLogoDataUrl);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(width - 96, 26, 64, 64, 12);
      ctx.clip();
      ctx.drawImage(logoImg, width - 96, 26, 64, 64);
      ctx.restore();
    } catch {
      // Ignore logo load failure
    }
  }

  // 3. Receipt Info Box (No Driver Personal Info)
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(32, 146, width - 64, 96, 16);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Receipt Number
  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px "Prompt", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('หมายเลขทำรายการ', 52, 182);

  ctx.fillStyle = '#1A1D1F';
  ctx.font = 'bold 17px "JetBrains Mono", monospace';
  ctx.fillText(tx.receiptNo, 52, 212);

  // Date / Time
  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px "Prompt", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('วันเวลาที่ทำรายการ', width - 52, 182);

  ctx.fillStyle = '#1A1D1F';
  ctx.font = 'bold 15px "JetBrains Mono", monospace';
  ctx.fillText(formatThaiDateTime(tx.createdAt), width - 52, 212);

  // 4. Payment Breakdown Details
  const startY = 270;

  // Payment Method
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "Prompt", sans-serif';
  ctx.fillText('ช่องทางชำระเงิน', 36, startY);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1A1D1F';
  ctx.font = 'bold 16px "Prompt", sans-serif';
  ctx.fillText(getPaymentMethodLabel(tx.method), width - 36, startY);

  // Dashed Divider Line
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.setLineDash([5, 5]);
  ctx.moveTo(36, startY + 24);
  ctx.lineTo(width - 36, startY + 24);
  ctx.stroke();
  ctx.setLineDash([]);

  // Total Amount (Big & Bold Highlight)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1A1D1F';
  ctx.font = 'bold 20px "Prompt", sans-serif';
  ctx.fillText('ยอดรวมทั้งสิ้น', 36, startY + 74);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#00B14F';
  ctx.font = 'bold 36px "JetBrains Mono", monospace';
  ctx.fillText(formatBaht(tx.totalAmount), width - 36, startY + 76);

  // Cash / PromptPay breakdown rows
  let rowY = startY + 120;
  if (tx.cashPart > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '500 16px "Prompt", sans-serif';
    ctx.fillText('ชำระด้วยเงินสด', 36, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(formatBaht(tx.cashPart), width - 36, rowY);
    rowY += 32;
  }

  if (tx.qrAmount > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '500 16px "Prompt", sans-serif';
    ctx.fillText('ชำระด้วย QR พร้อมเพย์', 36, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(formatBaht(tx.qrAmount), width - 36, rowY);
    rowY += 32;
  }

  if (tx.method === 'cash') {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '500 16px "Prompt", sans-serif';
    ctx.fillText('รับเงินสดมา', 36, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(formatBaht(tx.cashReceived), width - 36, rowY);
    rowY += 32;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#00883D';
    ctx.font = 'bold 16px "Prompt", sans-serif';
    ctx.fillText('เงินทอน', 36, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#00883D';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.fillText(formatBaht(tx.changeAmount), width - 36, rowY);
    rowY += 32;
  }

  if (tx.qrAmount > 0 || tx.method === 'promptpay') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(32, rowY + 6, width - 64, 48, 12);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '500 14px "Prompt", sans-serif';
    const ppAccount = settings.promptPayAccountName || 'บัญชีรับเงินพร้อมเพย์';
    ctx.fillText(`บัญชี: ${ppAccount}`, 48, rowY + 36);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#00883D';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText(formatPromptPayMasked(settings.promptPayId), width - 48, rowY + 36);
    rowY += 66;
  }

  // Optional Note
  if (tx.note) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '500 14px "Prompt", sans-serif';
    ctx.fillText(`หมายเหตุ: ${tx.note}`, 36, rowY + 14);
  }

  // Footer Tagline
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, height - 64, width, 64);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, height - 64);
  ctx.lineTo(width, height - 64);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#00883D';
  ctx.font = 'bold 15px "Prompt", sans-serif';
  ctx.fillText('สำหรับทำรายการ', width / 2, height - 42);
  ctx.font = 'bold 14px "Prompt", sans-serif';
  ctx.fillText(settings.footerText || 'ขอบคุณที่ใช้บริการ', width / 2, height - 18);

  return canvas;
}

/**
 * Generates an official PromptPay QR payment card on canvas ready for instant saving/sharing.
 */
export interface PromptPayCardMetadata {
  transactionNo: string;
  createdAt: Date;
  showVerification?: boolean;
  purposeLabel?: string;
}

/** Generates the saved PromptPay QR image using the existing PromptPay payload generator. */
export async function generatePromptPayCardCanvas(
  promptPayId: string,
  amount: number,
  settings: StoreSettings,
  showAmount = true,
  accountNameOverride?: string,
  metadata?: PromptPayCardMetadata,
): Promise<HTMLCanvasElement | null> {
  const validation = validatePromptPayId(promptPayId);
  if (!validation.valid) return null;
  const payload = generatePromptPayPayload(promptPayId, amount);

  const canvas = document.createElement('canvas');
  const width = 720;
  const height = 1020;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#00883D';
  ctx.fillRect(0, 0, width, 112);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = 'bold 32px "Prompt", sans-serif';
  ctx.fillText('POS-7 QR PAYMENT', width / 2, 48);
  ctx.font = '600 19px "Prompt", sans-serif';
  ctx.fillText('สแกนจ่ายผ่านแอปธนาคารได้ทุกธนาคาร', width / 2, 82);

  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, payload, {
      width: 300, margin: 2,
      color: {dark: '#1A1D1F', light: '#FFFFFF'},
      errorCorrectionLevel: 'M',
    });
    const qrX = (width - 300) / 2;
    const qrY = 132;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(qrX - 14, qrY - 14, 328, 328, 18);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(qrCanvas, qrX, qrY);
  } catch {
    return null;
  }

  const accountName = (accountNameOverride || settings.promptPayAccountName || settings.storeName || 'บัญชีรับเงินพร้อมเพย์').trim();
  const amountLabel = amount > 0 && showAmount ? formatBaht(amount) : 'ไม่กำหนดยอด';

  ctx.fillStyle = '#64748B';
  ctx.font = '600 17px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ยอดที่ต้องชำระ', width / 2, 486);
  ctx.fillStyle = '#00883D';
  ctx.font = 'bold 34px "Prompt", sans-serif';
  ctx.fillText(amountLabel, width / 2, 530);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "Prompt", sans-serif';
  ctx.fillText('ชื่อบัญชี', width / 2, 580);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 22px "Prompt", sans-serif';
  ctx.fillText(accountName.slice(0, 48), width / 2, 615, 640);

  ctx.fillStyle = '#00883D';
  ctx.font = 'bold 20px "Prompt", sans-serif';
  ctx.fillText(`พร้อมเพย์: ${formatPromptPayDisplay(promptPayId)}`, width / 2, 660, 650);

  const transactionNo = metadata?.transactionNo || '—';
  const createdAt = metadata?.createdAt || new Date();
  const dateText = createdAt.toLocaleDateString('th-TH-u-ca-buddhist', {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Bangkok',
  });
  const timeText = createdAt.toLocaleTimeString('th-TH', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false, timeZone: 'Asia/Bangkok',
  });

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(32, 688, width - 64, 100, 14);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px "Prompt", sans-serif';
  ctx.fillText('หมายเลขทำรายการ', 52, 720);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 17px "JetBrains Mono", monospace';
  ctx.fillText(transactionNo, width - 52, 720);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px "Prompt", sans-serif';
  ctx.fillText('วัน/เวลา', 52, 760);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 15px "Prompt", sans-serif';
  ctx.fillText(`${dateText} เวลา ${timeText} น.`, width - 52, 760);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#00883D';
  ctx.font = 'bold 24px "Prompt", sans-serif';
  ctx.fillText(metadata?.purposeLabel || 'สำหรับรับเงิน', width / 2, 830);

  if (metadata?.showVerification !== false) {
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 17px "Prompt", sans-serif';
    ctx.fillText('ตรวจสอบรายการ', width / 2, 890);
    ctx.font = '500 16px "Prompt", sans-serif';
    ctx.fillText('กรุณาตรวจสอบยอดเงินและหมายเลขทำรายการก่อนชำระเงิน', width / 2, 922, 660);
    ctx.fillStyle = '#00883D';
    ctx.font = 'bold 22px "Prompt", sans-serif';
    ctx.fillText('ขอบคุณที่ใช้บริการ', width / 2, 975);
  } else {
    ctx.fillStyle = '#00883D';
    ctx.font = 'bold 24px "Prompt", sans-serif';
    ctx.fillText('ขอบคุณที่ใช้บริการ', width / 2, 922);
  }
  return canvas;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/**
 * Downloads a canvas directly as a PNG file to the device.
 */
export async function downloadCanvasImage(
  canvas: HTMLCanvasElement,
  fileName = 'slip.png',
): Promise<boolean> {
  try {
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png', 0.98);
    });
    if (!blob) return false;

    // Native Android bridge writes directly into Downloads/SMART POS when running in the APK.
    const nativeBridge = (window as Window & {POS7FileBridge?: {savePng: (dataUrl: string, name: string) => boolean}}).POS7FileBridge;
    if (nativeBridge?.savePng) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('ไฟล์ไม่สมบูรณ์'));
        reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ'));
        reader.readAsDataURL(blob);
      });
      if (nativeBridge.savePng(dataUrl, fileName)) return true;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}

/**
 * Shares an image file to the device's native share sheet (LINE, WhatsApp, Files, etc.)
 * Falls back to direct download and clipboard copy if Web Share with files is not supported.
 */
export async function shareCanvasImage(
  canvas: HTMLCanvasElement,
  fileName = 'receipt.png',
  title = 'ใบเสร็จรับเงิน',
  text = 'ใบเสร็จรับเงิน Grab Driver POS',
): Promise<{shared: boolean; message: string}> {
  try {
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/png', 0.98);
    });

    if (!blob) {
      return {shared: false, message: 'ไม่สามารถสร้างไฟล์รูปภาพได้'};
    }

    const file = new File([blob], fileName, {type: 'image/png'});

    // Prefer the native Android share sheet in the installed APK.
    const nativeBridge = (window as Window & {POS7FileBridge?: {sharePng?: (dataUrl: string, name: string) => boolean}}).POS7FileBridge;
    if (nativeBridge?.sharePng) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('ไฟล์ไม่สมบูรณ์'));
        reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ'));
        reader.readAsDataURL(blob);
      });
      if (nativeBridge.sharePng(dataUrl, fileName)) {
        return {shared: true, message: 'เปิดเมนูแชร์ไฟล์แล้ว'};
      }
    }

    // 1. Try Web Share API with File
    if (
      typeof navigator !== 'undefined' &&
      navigator.canShare &&
      navigator.canShare({files: [file]})
    ) {
      await navigator.share({
        title,
        text,
        files: [file],
      });
      return {shared: true, message: 'แชร์ไฟล์เรียบร้อย'};
    }

    // 2. Fallback: Try Web Share with text/url
    if (typeof navigator !== 'undefined' && navigator.share) {
      await navigator.share({
        title,
        text,
      });
      await downloadCanvasImage(canvas, fileName);
      return {shared: true, message: 'แชร์ข้อความและบันทึกรูปลงเครื่องแล้ว'};
    }

    // 3. Fallback: Direct Download
    const downloaded = await downloadCanvasImage(canvas, fileName);
    if (downloaded) {
      return {shared: true, message: 'บันทึกรูปใบเสร็จลงเครื่องเรียบร้อย'};
    }
    return {shared: false, message: 'ไม่สามารถแชร์หรือบันทึกรูปได้'};
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {shared: false, message: 'ยกเลิกการแชร์'};
    }
    await downloadCanvasImage(canvas, fileName);
    return {shared: true, message: 'บันทึกรูปใบเสร็จลงเครื่องเรียบร้อย'};
  }
}
