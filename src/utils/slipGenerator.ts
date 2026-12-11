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

  // Header Title (Store Name / Welcome / Official Title)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px "Prompt", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ใบเสร็จรับเงินอิเล็กทรอนิกส์', 36, 52);

  ctx.font = '500 17px "Prompt", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  const subtitle = settings.welcomeTitle?.trim() || settings.storeName || 'Driver POS';
  ctx.fillText(subtitle, 36, 88);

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
  ctx.fillText('เลขที่รายการ', 52, 182);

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
  ctx.fillText(settings.footerText || 'ขอบคุณที่ใช้บริการ', width / 2, height - 28);

  return canvas;
}

/**
 * Generates an official PromptPay QR payment card on canvas ready for instant saving/sharing.
 */
export async function generatePromptPayCardCanvas(
  promptPayId: string,
  amount: number,
  settings: StoreSettings,
): Promise<HTMLCanvasElement | null> {
  const validation = validatePromptPayId(promptPayId);
  if (!validation.valid) return null;
  const payload = generatePromptPayPayload(promptPayId, amount);

  const canvas = document.createElement('canvas');
  const width = 560;
  const height = 920;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Full POS-7 payment card includes configured brand and driver information.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#00883D';
  ctx.fillRect(0, 0, width, 112);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = 'bold 29px "Prompt", sans-serif';
  ctx.fillText('POS-7 QR PAYMENT', width / 2, 48);
  ctx.font = '500 16px "Prompt", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fillText('สแกนจ่ายผ่านแอปธนาคารได้ทุกธนาคาร', width / 2, 82);

  let infoTop = 145;
  let hasLogo = false;
  if (settings.headerLogoDataUrl) {
    try {
      const logo = await loadImage(settings.headerLogoDataUrl);
      const logoSize = 76;
      const scale = Math.min(logoSize / logo.width, logoSize / logo.height);
      const logoW = logo.width * scale;
      const logoH = logo.height * scale;
      ctx.drawImage(logo, 38 + (logoSize - logoW) / 2, 132 + (logoSize - logoH) / 2, logoW, logoH);
      hasLogo = true;
      infoTop = 151;
    } catch {
      // Continue if the saved logo cannot be loaded.
    }
  }

  const textX = hasLogo ? 136 : width / 2;
  ctx.textAlign = hasLogo ? 'left' : 'center';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 22px "Prompt", sans-serif';
  const welcome = (settings.welcomeTitle || settings.storeName || 'POS-7').trim();
  ctx.fillText(welcome.slice(0, 32), textX, infoTop + 8, hasLogo ? 390 : 500);
  if (settings.welcomeSubtitle?.trim()) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 15px "Prompt", sans-serif';
    ctx.fillText(settings.welcomeSubtitle.trim().slice(0, 48), textX, infoTop + 34, hasLogo ? 390 : 500);
  }

  let y = hasLogo ? 230 : 208;
  if (settings.storeName?.trim() && settings.storeName.trim() !== welcome) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = '600 16px "Prompt", sans-serif';
    ctx.fillText(settings.storeName.trim().slice(0, 48), width / 2, y);
    y += 27;
  }
  if (settings.driverName?.trim()) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1E293B';
    ctx.font = 'bold 17px "Prompt", sans-serif';
    ctx.fillText(settings.driverName.trim().slice(0, 48), width / 2, y);
    y += 23;
  }
  if (settings.driverSubInfo?.trim()) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 14px "Prompt", sans-serif';
    ctx.fillText(settings.driverSubInfo.trim().slice(0, 60), width / 2, y);
    y += 25;
  }

  const accountName = settings.promptPayAccountName || settings.storeName || 'บัญชีรับเงินพร้อมเพย์';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 20px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(accountName.slice(0, 48), width / 2, y + 8);
  ctx.fillStyle = '#64748B';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText('พร้อมเพย์: ' + formatPromptPayMasked(promptPayId), width / 2, y + 36);

  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, payload, {
      width: 300,
      margin: 1,
      color: {dark: '#1A1D1F', light: '#FFFFFF'},
      errorCorrectionLevel: 'M',
    });
    const qrX = (width - 300) / 2;
    const qrY = y + 58;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(qrX - 14, qrY - 14, 328, 328, 18);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(qrCanvas, qrX, qrY);
  } catch {
    return null;
  }

  const amountY = y + 400;
  ctx.fillStyle = '#EAFBF1';
  ctx.beginPath();
  ctx.roundRect(32, amountY, width - 64, 82, 16);
  ctx.fill();
  ctx.strokeStyle = '#BBF7D0';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'center';
  if (amount > 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '500 15px "Prompt", sans-serif';
    ctx.fillText('ยอดชำระเงิน', width / 2, amountY + 28);
    ctx.fillStyle = '#00883D';
    ctx.font = 'bold 32px "JetBrains Mono", monospace';
    ctx.fillText(formatBaht(amount), width / 2, amountY + 64);
  } else {
    ctx.fillStyle = '#00883D';
    ctx.font = 'bold 22px "Prompt", sans-serif';
    ctx.fillText('สแกน QR เพื่อชำระเงิน', width / 2, amountY + 49);
  }

  ctx.fillStyle = '#64748B';
  ctx.font = '500 14px "Prompt", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText((settings.footerText || 'ขอบคุณที่ใช้บริการ').trim().slice(0, 64), width / 2, 880);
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
