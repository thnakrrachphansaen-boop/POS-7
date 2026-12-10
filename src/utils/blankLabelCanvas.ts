import QRCode from 'qrcode';
import type {BlankCanvasElement, BlankIconName} from '../types/pos';
import {drawCode128Barcode} from './code128';

function getFontStack(family: BlankCanvasElement['fontFamily']): string {
  switch (family) {
    case 'ibm':
      return '"IBM Plex Sans Thai", "Prompt", sans-serif';
    case 'mono':
      return '"JetBrains Mono", ui-monospace, monospace';
    case 'sans':
      return 'ui-sans-serif, system-ui, sans-serif';
    case 'prompt':
    default:
      return '"Prompt", "IBM Plex Sans Thai", sans-serif';
  }
}

export function formatBlankTimeStamp(
  format: BlankCanvasElement['timeFormat'] = 'thai-short',
  date: Date = new Date(),
): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const yearFull = String(date.getFullYear() + 543);
  const year2 = yearFull.slice(-2);
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  const secs = String(date.getSeconds()).padStart(2, '0');

  if (format === 'time-only') return `${hours}:${mins}:${secs}`;
  if (format === 'date-only') return `${day}/${month}/${yearFull}`;
  if (format === 'thai-full') return `${day}/${month}/${yearFull} ${hours}:${mins}`;
  return `${day}/${month}/${year2} ${hours}:${mins}`;
}

function loadImageSafe(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function measureTextWithSpacing(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacingPx: number,
): number {
  if (!text) return 0;
  if (Math.abs(letterSpacingPx) < 0.1) {
    return ctx.measureText(text).width;
  }
  const chars = Array.from(text);
  let total = 0;
  chars.forEach((ch, idx) => {
    total += ctx.measureText(ch).width;
    if (idx < chars.length - 1) total += letterSpacingPx;
  });
  return total;
}

function drawTextWithSpacing(
  ctx: CanvasRenderingContext2D,
  text: string,
  startX: number,
  centerY: number,
  letterSpacingPx: number,
) {
  if (!text) return;
  if (Math.abs(letterSpacingPx) < 0.1) {
    ctx.fillText(text, startX, centerY);
    return;
  }
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  let curX = startX;
  for (const ch of Array.from(text)) {
    ctx.fillText(ch, curX, centerY);
    curX += ctx.measureText(ch).width + letterSpacingPx;
  }
  ctx.textAlign = prevAlign;
}

function wrapTextToWidth(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number,
  letterSpacingPx: number,
): string[] {
  const paragraphs = (rawText || '').split(/\r?\n/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const ch of Array.from(para)) {
      const candidate = current + ch;
      if (measureTextWithSpacing(ctx, candidate, letterSpacingPx) > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  filled: boolean,
  color: string,
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.lineWidth = Math.max(2, outerR * 0.16);
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawStampLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  title: string,
  subtitle?: string,
  invertedBadge?: boolean,
) {
  ctx.save();
  const pad = Math.max(4, Math.min(w, h) * 0.06);
  const bx = x + pad;
  const by = y + pad;
  const bw = Math.max(20, w - pad * 2);
  const bh = Math.max(16, h - pad * 2);
  const rad = Math.max(6, Math.min(bw, bh) * 0.14);

  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, rad);

  if (invertedBadge) {
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
  } else {
    ctx.lineWidth = Math.max(2.5, Math.min(bw, bh) * 0.06);
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillStyle = color;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let titleSize = Math.round(bh * (subtitle ? 0.44 : 0.54));
  while (titleSize > 10) {
    ctx.font = `900 ${titleSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
    if (ctx.measureText(title).width <= bw * 0.86) break;
    titleSize -= 1;
  }
  ctx.font = `900 ${titleSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
  ctx.fillText(title, x + w / 2, subtitle ? by + bh * 0.38 : by + bh * 0.52);

  if (subtitle) {
    let subSize = Math.max(9, Math.round(bh * 0.24));
    while (subSize > 8) {
      ctx.font = `700 ${subSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      if (ctx.measureText(subtitle).width <= bw * 0.88) break;
      subSize -= 1;
    }
    ctx.font = `700 ${subSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
    ctx.fillText(subtitle, x + w / 2, by + bh * 0.75);
  }

  ctx.restore();
}

export function drawBlankVectorIcon(
  ctx: CanvasRenderingContext2D,
  iconName: BlankIconName,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  filled: boolean,
  emojiChar?: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) * 0.4;
  ctx.lineWidth = Math.max(2.5, r * 0.14);

  switch (iconName) {
    case 'emoji': {
      const char = emojiChar || '😊';
      const emojiSz = Math.max(18, Math.round(Math.min(w, h) * 0.78));
      ctx.font = `${emojiSz}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(char, cx, cy + emojiSz * 0.04);
      break;
    }
    case 'stars5': {
      const outer = Math.max(8, Math.min(w / 12.5, h * 0.36));
      const inner = outer * 0.44;
      const gap = outer * 2.4;
      const startX = cx - gap * 2;
      for (let i = 0; i < 5; i++) {
        drawStarShape(ctx, startX + i * gap, cy, outer, inner, filled, color);
      }
      break;
    }
    case 'star': {
      drawStarShape(ctx, cx, cy, r, r * 0.44, filled, color);
      break;
    }
    case 'heart': {
      const s = r * 0.9;
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.78);
      ctx.bezierCurveTo(cx - s * 1.25, cy + s * 0.05, cx - s * 1.05, cy - s * 0.92, cx, cy - s * 0.32);
      ctx.bezierCurveTo(cx + s * 1.05, cy - s * 0.92, cx + s * 1.25, cy + s * 0.05, cx, cy + s * 0.78);
      ctx.closePath();
      if (filled) ctx.fill();
      else ctx.stroke();
      break;
    }
    case 'check': {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
      if (filled) {
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
      } else {
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.4, cy + r * 0.05);
      ctx.lineTo(cx - r * 0.1, cy + r * 0.36);
      ctx.lineTo(cx + r * 0.45, cy - r * 0.3);
      ctx.stroke();
      break;
    }
    case 'phone': {
      ctx.beginPath();
      ctx.roundRect(cx - r * 0.56, cy - r * 0.9, r * 1.12, r * 1.8, r * 0.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.58, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.24, cy - r * 0.62);
      ctx.lineTo(cx + r * 0.24, cy - r * 0.62);
      ctx.stroke();
      break;
    }
    case 'package': {
      const bw = r * 1.65;
      const bh = r * 1.4;
      ctx.strokeRect(cx - bw / 2, cy - bh / 2, bw, bh);
      ctx.beginPath();
      ctx.moveTo(cx - bw / 2, cy - bh * 0.16);
      ctx.lineTo(cx + bw / 2, cy - bh * 0.16);
      ctx.moveTo(cx - bw * 0.12, cy - bh / 2);
      ctx.lineTo(cx - bw * 0.12, cy - bh * 0.16);
      ctx.moveTo(cx + bw * 0.12, cy - bh / 2);
      ctx.lineTo(cx + bw * 0.12, cy - bh * 0.16);
      ctx.stroke();
      break;
    }
    case 'bike': {
      const wr = r * 0.34;
      ctx.beginPath();
      ctx.arc(cx - r * 0.58, cy + r * 0.35, wr, 0, Math.PI * 2);
      ctx.moveTo(cx + r * 0.58 + wr, cy + r * 0.35);
      ctx.arc(cx + r * 0.58, cy + r * 0.35, wr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.58, cy + r * 0.35);
      ctx.lineTo(cx - r * 0.12, cy - r * 0.28);
      ctx.lineTo(cx + r * 0.38, cy - r * 0.28);
      ctx.lineTo(cx + r * 0.58, cy + r * 0.35);
      ctx.moveTo(cx + r * 0.25, cy - r * 0.55);
      ctx.lineTo(cx + r * 0.48, cy - r * 0.55);
      ctx.stroke();
      break;
    }
    case 'utensils': {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.35, cy - r * 0.8);
      ctx.lineTo(cx - r * 0.35, cy + r * 0.8);
      ctx.moveTo(cx - r * 0.55, cy - r * 0.8);
      ctx.lineTo(cx - r * 0.55, cy - r * 0.2);
      ctx.lineTo(cx - r * 0.15, cy - r * 0.2);
      ctx.lineTo(cx - r * 0.15, cy - r * 0.8);
      ctx.moveTo(cx + r * 0.35, cy - r * 0.8);
      ctx.lineTo(cx + r * 0.35, cy + r * 0.8);
      ctx.moveTo(cx + r * 0.35, cy - r * 0.8);
      ctx.quadraticCurveTo(cx + r * 0.68, cy - r * 0.4, cx + r * 0.35, cy + r * 0.05);
      ctx.stroke();
      break;
    }
    case 'coffee': {
      ctx.strokeRect(cx - r * 0.65, cy - r * 0.2, r * 1.15, r * 0.95);
      ctx.beginPath();
      ctx.arc(cx + r * 0.52, cy + r * 0.22, r * 0.26, -Math.PI / 2, Math.PI / 2);
      ctx.moveTo(cx - r * 0.8, cy + r * 0.82);
      ctx.lineTo(cx + r * 0.72, cy + r * 0.82);
      ctx.moveTo(cx - r * 0.25, cy - r * 0.75);
      ctx.lineTo(cx - r * 0.2, cy - r * 0.42);
      ctx.moveTo(cx + r * 0.15, cy - r * 0.75);
      ctx.lineTo(cx + r * 0.2, cy - r * 0.42);
      ctx.stroke();
      break;
    }
    case 'alert': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.86);
      ctx.lineTo(cx + r * 0.9, cy + r * 0.74);
      ctx.lineTo(cx - r * 0.9, cy + r * 0.74);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.25);
      ctx.lineTo(cx, cy + r * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.52, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'arrow': {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.8, cy);
      ctx.lineTo(cx + r * 0.75, cy);
      ctx.moveTo(cx + r * 0.25, cy - r * 0.48);
      ctx.lineTo(cx + r * 0.78, cy);
      ctx.lineTo(cx + r * 0.25, cy + r * 0.48);
      ctx.stroke();
      break;
    }
    case 'wifi': {
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.55, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      [0.45, 0.78, 1.1].forEach((scale) => {
        ctx.beginPath();
        ctx.arc(cx, cy + r * 0.55, r * scale, -Math.PI * 0.78, -Math.PI * 0.22);
        ctx.stroke();
      });
      break;
    }
    case 'snowflake': {
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI / 3) * i;
        const dx = Math.cos(a) * r * 0.85;
        const dy = Math.sin(a) * r * 0.85;
        ctx.beginPath();
        ctx.moveTo(cx - dx, cy - dy);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'flame': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.9);
      ctx.bezierCurveTo(cx + r * 0.75, cy - r * 0.2, cx + r * 0.75, cy + r * 0.85, cx, cy + r * 0.85);
      ctx.bezierCurveTo(cx - r * 0.75, cy + r * 0.85, cx - r * 0.75, cy - r * 0.2, cx, cy - r * 0.9);
      ctx.closePath();
      if (filled) ctx.fill();
      else ctx.stroke();
      break;
    }
    case 'recycle': {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 1.75);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.35, cy - r * 0.75);
      ctx.lineTo(cx + r * 0.72, cy - r * 0.55);
      ctx.lineTo(cx + r * 0.42, cy - r * 0.25);
      ctx.stroke();
      break;
    }
    case 'thumbsup': {
      ctx.strokeRect(cx - r * 0.72, cy - r * 0.1, r * 0.42, r * 0.85);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.3, cy - r * 0.1);
      ctx.lineTo(cx - r * 0.05, cy - r * 0.8);
      ctx.lineTo(cx + r * 0.22, cy - r * 0.72);
      ctx.lineTo(cx + r * 0.12, cy - r * 0.18);
      ctx.lineTo(cx + r * 0.72, cy - r * 0.18);
      ctx.lineTo(cx + r * 0.58, cy + r * 0.75);
      ctx.lineTo(cx - r * 0.3, cy + r * 0.75);
      ctx.closePath();
      if (filled) ctx.fill();
      else ctx.stroke();
      break;
    }
    case 'clock': {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.5);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + r * 0.4, cy + r * 0.2);
      ctx.stroke();
      break;
    }
    case 'scissors': {
      ctx.beginPath();
      ctx.arc(cx - r * 0.45, cy - r * 0.45, r * 0.25, 0, Math.PI * 2);
      ctx.moveTo(cx - r * 0.45 + r * 0.25, cy + r * 0.45);
      ctx.arc(cx - r * 0.45, cy + r * 0.45, r * 0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.24, cy - r * 0.32);
      ctx.lineTo(cx + r * 0.75, cy + r * 0.48);
      ctx.moveTo(cx - r * 0.24, cy + r * 0.32);
      ctx.lineTo(cx + r * 0.75, cy - r * 0.48);
      ctx.stroke();
      break;
    }
    case 'tag': {
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.78, cy - r * 0.78);
      ctx.lineTo(cx + r * 0.05, cy - r * 0.78);
      ctx.lineTo(cx + r * 0.82, cy);
      ctx.lineTo(cx, cy + r * 0.82);
      ctx.lineTo(cx - r * 0.78, cy + r * 0.05);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - r * 0.38, cy - r * 0.38, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'location': {
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.22, r * 0.52, Math.PI, 0, false);
      ctx.quadraticCurveTo(cx + r * 0.52, cy + r * 0.32, cx, cy + r * 0.88);
      ctx.quadraticCurveTo(cx - r * 0.52, cy + r * 0.32, cx - r * 0.52, cy - r * 0.22);
      ctx.closePath();
      if (filled) ctx.fill();
      else ctx.stroke();
      ctx.beginPath();
      ctx.fillStyle = filled ? '#FFFFFF' : color;
      ctx.arc(cx, cy - r * 0.22, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'logo-grabfood': {
      drawStampLogo(ctx, x, y, w, h, color, 'GRAB FOOD', 'EXPRESS DELIVERY', true);
      break;
    }
    case 'logo-grabmart': {
      drawStampLogo(ctx, x, y, w, h, color, 'GRAB MART', 'FRESH & MART', true);
      break;
    }
    case 'logo-promptpay': {
      drawStampLogo(ctx, x, y, w, h, color, 'PromptPay', 'พร้อมเพย์ · สแกนจ่าย', false);
      break;
    }
    case 'logo-cod': {
      drawStampLogo(ctx, x, y, w, h, color, 'COD', 'เก็บเงินปลายทาง', true);
      break;
    }
    case 'logo-paid': {
      drawStampLogo(ctx, x, y, w, h, color, 'PAID', 'ชำระเงินแล้ว', false);
      break;
    }
    case 'logo-fragile': {
      drawStampLogo(ctx, x, y, w, h, color, 'FRAGILE', 'ระวังแตก ห้ามโยน', false);
      break;
    }
    case 'logo-vip': {
      drawStampLogo(ctx, x, y, w, h, color, '★ VIP ★', 'SPECIAL ORDER', true);
      break;
    }
    case 'logo-halal': {
      drawStampLogo(ctx, x, y, w, h, color, 'HALAL', 'ฮาลาล 100%', false);
      break;
    }
    case 'logo-fresh': {
      drawStampLogo(ctx, x, y, w, h, color, 'FRESH', 'สด สะอาด ปลอดภัย', false);
      break;
    }
    case 'logo-hot': {
      drawStampLogo(ctx, x, y, w, h, color, 'HOT!', 'เสิร์ฟร้อน · ส่งด่วน', true);
      break;
    }
    case 'logo-express': {
      drawStampLogo(ctx, x, y, w, h, color, 'EXPRESS', 'จัดส่งด่วนพิเศษ', true);
      break;
    }
    case 'logo-thankyou': {
      drawStampLogo(ctx, x, y, w, h, color, 'THANK YOU', 'ขอบคุณที่ใช้บริการ', false);
      break;
    }
  }

  ctx.restore();
}

export async function renderBlankCanvasLabel(
  elements: BlankCanvasElement[],
  widthMm: number,
  heightMm: number,
  options?: {monochrome?: boolean},
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const pxPerMm = 16;
  const width = Math.max(320, Math.round(widthMm * pxPerMm));
  const height = Math.max(320, Math.round(heightMm * pxPerMm));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Crisp pure white thermal label background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const fontScaleBase = Math.min(width, height) / 360;

  for (const el of elements) {
    const rawX = (el.xPct / 100) * width;
    const rawY = (el.yPct / 100) * height;
    const rawW = Math.max(24, (el.wPct / 100) * width);
    const rawH = Math.max(16, (el.hPct / 100) * height);

    const cx = rawX + rawW / 2;
    const cy = rawY + rawH / 2;
    const rad = (el.rotation * Math.PI) / 180;
    const swapped = el.rotation === 90 || el.rotation === 270;
    const boxW = swapped ? rawH : rawW;
    const boxH = swapped ? rawW : rawH;
    const bx = -boxW / 2;
    const by = -boxH / 2;

    const ink = options?.monochrome ? '#000000' : el.inkColor || '#000000';

    ctx.save();
    ctx.translate(cx, cy);
    if (rad !== 0) ctx.rotate(rad);

    // Optional background fill (inverted) or border
    if (el.inverted && (el.type === 'text' || el.type === 'time' || el.type === 'box')) {
      ctx.fillStyle = ink;
      ctx.fillRect(bx, by, boxW, boxH);
    } else if (el.bordered || el.type === 'box') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * 0.0055));
      ctx.strokeRect(bx, by, boxW, boxH);
    }

    if (el.type === 'divider') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(2.5, Math.round(Math.min(width, height) * 0.006));
      if (el.dashed !== false) {
        ctx.setLineDash([Math.round(width * 0.025), Math.round(width * 0.02)]);
      }
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + boxW, 0);
      ctx.stroke();
    } else if (el.type === 'icon') {
      drawBlankVectorIcon(
        ctx,
        el.iconName || 'stars5',
        bx,
        by,
        boxW,
        boxH,
        el.inverted ? '#FFFFFF' : ink,
        Boolean(el.bold),
        el.emojiChar,
      );
    } else if (el.type === 'barcode') {
      drawCode128Barcode(ctx, el.text || '885123456789', bx, by, boxW, boxH, {
        showText: el.showBarcodeText !== false,
        inkColor: ink,
        fontSize: Math.round(el.fontSize * fontScaleBase * 1.4),
      });
    } else if (el.type === 'qr') {
      const caption = el.subText?.trim() || '';
      const captionH = caption ? Math.max(20, Math.round(boxH * 0.18)) : 0;
      const qrDim = Math.max(32, Math.min(boxW, boxH - captionH));
      try {
        const qrDataUrl = await QRCode.toDataURL(el.text?.trim() || 'https://grab.com', {
          width: Math.max(180, Math.round(qrDim)),
          margin: 1,
          color: {dark: ink, light: '#FFFFFF'},
        });
        const qrImg = await loadImageSafe(qrDataUrl);
        ctx.drawImage(qrImg, -qrDim / 2, by + (boxH - captionH - qrDim) / 2, qrDim, qrDim);
      } catch {
        // Ignore transient QR generation error
      }
      if (caption) {
        const capFontSz = Math.max(11, Math.round(captionH * 0.68));
        ctx.fillStyle = ink;
        ctx.font = `700 ${capFontSz}px ${getFontStack(el.fontFamily)}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(caption, 0, by + boxH - captionH * 0.45, boxW * 0.96);
      }
    } else if (el.type === 'image') {
      if (el.imageDataUrl) {
        try {
          const img = await loadImageSafe(el.imageDataUrl);
          const aspect = (img.width || 1) / (img.height || 1);
          let drawW = boxW;
          let drawH = drawW / aspect;
          if (drawH > boxH) {
            drawH = boxH;
            drawW = drawH * aspect;
          }
          ctx.save();
          ctx.filter = 'grayscale(100%) contrast(125%)';
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();
        } catch {
          // Ignore image load error
        }
      }
    } else {
      // 'text' | 'time' | 'box'
      const textVal =
        el.type === 'time'
          ? el.text?.trim() || formatBlankTimeStamp(el.timeFormat)
          : el.text || '';
      const subVal = el.type === 'box' ? el.subText?.trim() || '' : '';

      const padX = el.inverted || el.bordered || el.type === 'box' ? Math.max(10, boxW * 0.05) : 4;
      const padY = el.inverted || el.bordered || el.type === 'box' ? Math.max(8, boxH * 0.08) : 2;
      const availW = Math.max(16, boxW - padX * 2);
      const availH = Math.max(14, boxH - padY * 2);

      const textColor = el.inverted ? '#FFFFFF' : ink;
      const weight = el.bold ? '800' : '500';
      const stylePrefix = el.italic ? 'italic ' : '';
      const fontStack = getFontStack(el.fontFamily);

      const baseFontPx = Math.max(12, Math.round(el.fontSize * fontScaleBase * 2.15));
      const letterSpPx = (el.letterSpacing || 0) * fontScaleBase * 1.3;

      ctx.fillStyle = textColor;
      ctx.textBaseline = 'middle';

      if (el.type === 'box' && subVal) {
        const subSz = Math.max(11, Math.round(baseFontPx * 0.56));
        ctx.font = `700 ${subSz}px ${fontStack}`;
        ctx.textAlign = 'center';
        ctx.fillText(subVal, 0, by + boxH * 0.26, availW);
      }

      // Auto-scale down only if multi-line block exceeds availH slightly, otherwise respect slider size
      let fontPx = baseFontPx;
      ctx.font = `${stylePrefix}${weight} ${fontPx}px ${fontStack}`;
      let lines = wrapTextToWidth(ctx, textVal, availW, letterSpPx);
      const lineStep = () => fontPx * Math.max(0.85, el.lineHeight || 1.2);
      const bodyTopOffset = el.type === 'box' && subVal ? boxH * 0.36 : 0;
      const targetAvailH = availH - bodyTopOffset;

      while (lines.length * lineStep() > targetAvailH && fontPx > 11) {
        fontPx -= 1;
        ctx.font = `${stylePrefix}${weight} ${fontPx}px ${fontStack}`;
        lines = wrapTextToWidth(ctx, textVal, availW, letterSpPx);
      }

      const totalTextH = lines.length * lineStep();
      let startY: number;
      if (el.type === 'box' && subVal) {
        startY = by + boxH * 0.67 - totalTextH / 2 + lineStep() / 2;
      } else if (el.vAlign === 'top') {
        startY = by + padY + lineStep() / 2;
      } else if (el.vAlign === 'bottom') {
        startY = by + boxH - padY - totalTextH + lineStep() / 2;
      } else {
        startY = -totalTextH / 2 + lineStep() / 2;
      }

      lines.forEach((line, idx) => {
        const lineY = startY + idx * lineStep();
        const lineW = measureTextWithSpacing(ctx, line, letterSpPx);
        let drawStartX: number;
        if (el.align === 'left') {
          drawStartX = bx + padX;
          ctx.textAlign = 'left';
        } else if (el.align === 'right') {
          drawStartX = bx + boxW - padX - lineW;
          ctx.textAlign = 'left';
        } else if (el.align === 'justify' && line.length > 1 && idx < lines.length - 1) {
          const chars = Array.from(line);
          const rawCharsW = chars.reduce((sum, c) => sum + ctx.measureText(c).width, 0);
          const extraSpace = Math.max(0, (availW - rawCharsW) / (chars.length - 1));
          drawTextWithSpacing(ctx, line, bx + padX, lineY, extraSpace);
          drawStartX = bx + padX;
        } else {
          drawStartX = -lineW / 2;
          ctx.textAlign = 'left';
        }

        if (!(el.align === 'justify' && line.length > 1 && idx < lines.length - 1)) {
          drawTextWithSpacing(ctx, line, drawStartX, lineY, letterSpPx);
        }

        // Underline & Strikethrough
        const lineDrawW =
          el.align === 'justify' && line.length > 1 && idx < lines.length - 1 ? availW : lineW;
        if (el.underline && line.trim()) {
          ctx.strokeStyle = textColor;
          ctx.lineWidth = Math.max(1.5, fontPx * 0.07);
          ctx.beginPath();
          ctx.moveTo(drawStartX, lineY + fontPx * 0.44);
          ctx.lineTo(drawStartX + lineDrawW, lineY + fontPx * 0.44);
          ctx.stroke();
        }
        if (el.strikethrough && line.trim()) {
          ctx.strokeStyle = textColor;
          ctx.lineWidth = Math.max(1.5, fontPx * 0.07);
          ctx.beginPath();
          ctx.moveTo(drawStartX, lineY);
          ctx.lineTo(drawStartX + lineDrawW, lineY);
          ctx.stroke();
        }
      });
    }

    ctx.restore();
  }

  return canvas;
}
