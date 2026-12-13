import type {
  LabelOrientation,
  OrderServiceType,
  ThermalPaperPresetId,
} from '../types/pos';

export interface ThermalPaperOption {
  id: ThermalPaperPresetId;
  label: string;
  desc: string;
  widthMm: number;
  heightMm: number;
  category: 'sticker' | 'roll' | 'custom';
}

export const THERMAL_PAPER_PRESETS: ThermalPaperOption[] = [
  {
    id: '50x30',
    label: '50 × 30 มม.',
    desc: 'สติกเกอร์มาตรฐาน (ตามตัวอย่าง)',
    widthMm: 50,
    heightMm: 30,
    category: 'sticker',
  },
  {
    id: '40x30',
    label: '40 × 30 มม.',
    desc: 'สติกเกอร์ขนาดเล็ก',
    widthMm: 40,
    heightMm: 30,
    category: 'sticker',
  },
  {
    id: '58x40',
    label: '58 × 40 มม.',
    desc: 'สติกเกอร์หน้ากว้าง 58 มม.',
    widthMm: 58,
    heightMm: 40,
    category: 'sticker',
  },
  {
    id: '58-roll',
    label: '58 มม. (ม้วนต่อเนื่อง)',
    desc: 'กระดาษสลิปความร้อน 58 มม.',
    widthMm: 58,
    heightMm: 42,
    category: 'roll',
  },
  {
    id: '80x50',
    label: '80 × 50 มม.',
    desc: 'สติกเกอร์ขนาดใหญ่ 80 มม.',
    widthMm: 80,
    heightMm: 50,
    category: 'sticker',
  },
  {
    id: '80-roll',
    label: '80 มม. (ม้วนต่อเนื่อง)',
    desc: 'กระดาษสลิปความร้อน 80 มม.',
    widthMm: 80,
    heightMm: 55,
    category: 'roll',
  },
  {
    id: '100x150',
    label: '100 × 150 มม.',
    desc: 'ใบปะหน้าพัสดุ / ออเดอร์ใหญ่',
    widthMm: 100,
    heightMm: 150,
    category: 'sticker',
  },
  {
    id: 'custom',
    label: 'กำหนดขนาดเอง',
    desc: 'ระบุกว้าง × สูง (มม.)',
    widthMm: 60,
    heightMm: 40,
    category: 'custom',
  },
];

export interface OrderLabelData {
  service: OrderServiceType;
  headerTitle?: string;
  orderPrefix?: string;
  orderNumber: string;
  arrivalPrefix?: string;
  arrivalTimeText: string;
  paymentTitle?: string;
  paymentLabel: string;
  noteText?: string;
  thankLine1?: string;
  thankLine2?: string;
  showStars?: boolean;
  thankLine3?: string;
  orientation: LabelOrientation;
  widthMm: number;
  heightMm: number;
  marginTopMm?: number;
  marginRightMm?: number;
  marginBottomMm?: number;
  marginLeftMm?: number;
}

export function formatThaiShortArrivalTime(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const thaiYear2 = String((date.getFullYear() + 543) % 100).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${thaiYear2} ${hours}:${mins}`;
}

export function getOrientedPaperDimensions(
  baseWidthMm: number,
  baseHeightMm: number,
  orientation: LabelOrientation,
): {widthMm: number; heightMm: number} {
  const minSide = Math.max(20, Math.min(baseWidthMm, baseHeightMm));
  const maxSide = Math.max(20, Math.max(baseWidthMm, baseHeightMm));
  if (orientation === 'landscape') {
    return {widthMm: maxSide, heightMm: minSide};
  }
  return {widthMm: minSide, heightMm: maxSide};
}

function drawOutlineStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  lineWidth: number,
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = '#000000';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function fitTextSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight: string = '900',
  family: string = '"Prompt", "IBM Plex Sans Thai", sans-serif',
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

export async function generateOrderLabelCanvas(
  data: OrderLabelData,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Render at ~16 px/mm (roughly 400 DPI equivalent) for razor-sharp thermal printing
  const pxPerMm = 16;
  const width = Math.max(320, Math.round(data.widthMm * pxPerMm));
  const height = Math.max(320, Math.round(data.heightMm * pxPerMm));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  const pad = Math.round(Math.min(width, height) * 0.045);
  // Scale minimum font, header, and stroke sizes with the selected physical paper size.
  const paperScale = Math.sqrt((width * height) / (480 * 800));
  const minTextPx = Math.max(4, Math.round(10 * paperScale));
  const minHeaderPx = Math.max(6, Math.round(16 * paperScale));
  const minOrderPx = Math.max(7, Math.round(18 * paperScale));
  const minValuePx = Math.max(5, Math.round(13 * paperScale));
  const minStrokePx = Math.max(1, Math.round(2 * paperScale));

  // Pure white thermal background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Reserve a true printable area in millimetres and uniformly scale the full label into it.
  const maxMarginPx = Math.min(width, height) * 0.25;
  const marginTopPx = Math.min(maxMarginPx, Math.max(0, (data.marginTopMm ?? 0) * pxPerMm));
  const marginRightPx = Math.min(maxMarginPx, Math.max(0, (data.marginRightMm ?? 0) * pxPerMm));
  const marginBottomPx = Math.min(maxMarginPx, Math.max(0, (data.marginBottomMm ?? 0) * pxPerMm));
  const marginLeftPx = Math.min(maxMarginPx, Math.max(0, (data.marginLeftMm ?? 0) * pxPerMm));
  const printableWidth = Math.max(1, width - marginLeftPx - marginRightPx);
  const printableHeight = Math.max(1, height - marginTopPx - marginBottomPx);
  const contentScale = Math.min(printableWidth / width, printableHeight / height);
  const contentOffsetX = marginLeftPx + (printableWidth - width * contentScale) / 2;
  const contentOffsetY = marginTopPx + (printableHeight - height * contentScale) / 2;
  ctx.save();
  ctx.translate(contentOffsetX, contentOffsetY);
  ctx.scale(contentScale, contentScale);

  const defaultServiceTitle = data.service === 'GM' ? 'GRAB MART' : 'GRAB FOOD';
  const serviceTitle =
    data.headerTitle !== undefined ? data.headerTitle.trim() : defaultServiceTitle;

  const defaultPrefix = data.service === 'GM' ? '#GM-' : '#GF-';
  const orderPrefix = data.orderPrefix !== undefined ? data.orderPrefix : defaultPrefix;
  const orderText = `${orderPrefix}${data.orderNumber.trim()}`;

  const arrivalPrefix =
    data.arrivalPrefix !== undefined ? data.arrivalPrefix.trim() : 'คนขับมาถึงในเวลา:';
  const arrivalVal = data.arrivalTimeText.trim();
  const arrivalText = [arrivalPrefix, arrivalVal].filter(Boolean).join(' ');

  const payTitle = data.paymentTitle !== undefined ? data.paymentTitle.trim() : 'ชำระเงิน:';
  const payText = data.paymentLabel;
  const noteText = data.noteText?.trim() || '';

  const thankLine1 =
    data.thankLine1 !== undefined ? data.thankLine1 : 'ขอบคุณที่ใช้บริการ';
  const thankLine2 =
    data.thankLine2 !== undefined ? data.thankLine2 : 'หากประทับใจ กด';
  const showStars = data.showStars !== undefined ? data.showStars : true;
  const thankLine3 =
    data.thankLine3 !== undefined ? data.thankLine3 : 'ให้ไรเดอร์ ด้วยนะครับ';

  if (data.orientation === 'landscape') {
    const barX = pad;
    const barY = pad;
    const barW = width - pad * 2;
    const hasHeader = serviceTitle.length > 0;
    const barH = hasHeader ? Math.max(Math.round(44 * paperScale), Math.round(height * 0.19)) : 0;

    if (hasHeader) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(barX, barY, barW, barH);

      ctx.fillStyle = '#FFFFFF';
      const titleSize = fitTextSize(
        ctx,
        serviceTitle,
        barW * 0.88,
        Math.round(barH * 0.62),
        minHeaderPx,
        '900',
      );
      ctx.font = `900 ${titleSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(serviceTitle, width / 2, barY + barH / 2 + 1);
    }

    const bodyTop = hasHeader ? barY + barH + pad * 0.7 : pad;
    const bodyBottom = height - pad;
    const bodyH = bodyBottom - bodyTop;
    const splitX = Math.round(width * 0.53);

    // Vertical dashed divider
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(minStrokePx, Math.round(width * 0.004));
    ctx.setLineDash([Math.round(height * 0.03), Math.round(height * 0.024)]);
    ctx.beginPath();
    ctx.moveTo(splitX, bodyTop + 2);
    ctx.lineTo(splitX, bodyBottom - 2);
    ctx.stroke();
    ctx.restore();

    // Left column: Order Code + Arrival Time
    const leftCenterX = (pad + splitX) / 2;
    const leftAvailW = splitX - pad * 2;
    if (orderText.trim()) {
      const orderSize = fitTextSize(
        ctx,
        orderText,
        leftAvailW,
        Math.round(bodyH * 0.34),
        minOrderPx,
        '900',
      );
      ctx.fillStyle = '#000000';
      ctx.font = `900 ${orderSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        orderText,
        leftCenterX,
        arrivalText ? bodyTop + bodyH * 0.41 : bodyTop + bodyH * 0.5,
      );
    }

    if (arrivalText) {
      const arrivalSize = fitTextSize(
        ctx,
        arrivalText,
        leftAvailW,
        Math.round(bodyH * 0.095),
        minTextPx,
        '600',
      );
      ctx.fillStyle = '#000000';
      ctx.font = `600 ${arrivalSize}px "IBM Plex Sans Thai", "Prompt", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(arrivalText, leftCenterX, bodyTop + bodyH * 0.66);
    }

    // Right column: Payment box + Thank you + Stars
    const rightX = splitX + pad * 0.9;
    const rightW = width - pad - rightX;
    const rightCenterX = rightX + rightW / 2;
    const hasPayBox = payTitle.length > 0 || payText.trim().length > 0;
    const boxH = hasPayBox ? Math.round(bodyH * 0.29) : 0;

    if (hasPayBox) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(minStrokePx, Math.round(width * 0.004));
      ctx.strokeRect(rightX, bodyTop, rightW, boxH);

      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (payTitle) {
        const payTitleSize = fitTextSize(
          ctx,
          payTitle,
          rightW * 0.9,
          Math.max(Math.round(12 * paperScale), Math.round(boxH * 0.24)),
          minTextPx,
          '700',
        );
        ctx.font = `700 ${payTitleSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
        ctx.fillText(
          payTitle,
          rightCenterX,
          payText.trim() ? bodyTop + boxH * 0.27 : bodyTop + boxH * 0.5,
        );
      }

      if (payText.trim()) {
        const payValSize = fitTextSize(
          ctx,
          payText.trim(),
          rightW * 0.88,
          Math.round(boxH * 0.42),
          minValuePx,
          '900',
        );
        ctx.font = `900 ${payValSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
        ctx.fillText(
          payText.trim(),
          rightCenterX,
          payTitle ? bodyTop + boxH * 0.68 : bodyTop + boxH * 0.5,
        );
      }
    }

    const hasNote = noteText.length > 0;
    const noteTop = hasPayBox ? bodyTop + boxH + bodyH * 0.035 : bodyTop;
    const noteH = hasNote ? Math.round(bodyH * 0.18) : 0;
    if (hasNote) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(minStrokePx, Math.round(width * 0.004));
      ctx.strokeRect(rightX, noteTop, rightW, noteH);
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const noteTitleSize = fitTextSize(ctx, 'หมายเหตุ', rightW * 0.9, Math.round(noteH * 0.34), minTextPx, '700');
      ctx.font = `700 ${noteTitleSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText('หมายเหตุ', rightCenterX, noteTop + noteH * 0.3);
      const noteValueSize = fitTextSize(ctx, noteText, rightW * 0.9, Math.round(noteH * 0.38), minTextPx, '600');
      ctx.font = `600 ${noteValueSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText(noteText, rightCenterX, noteTop + noteH * 0.7);
    }
    const msgTop = hasNote
      ? noteTop + noteH + bodyH * 0.035
      : hasPayBox ? bodyTop + boxH + bodyH * 0.035 : bodyTop;
    const msgH = bodyBottom - msgTop;
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (thankLine1.trim()) {
      const thankSize = fitTextSize(
        ctx,
        thankLine1.trim(),
        rightW * 0.94,
        Math.round(msgH * 0.21),
        minTextPx,
        '800',
      );
      ctx.font = `800 ${thankSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText(thankLine1.trim(), rightCenterX, msgTop + msgH * 0.16);
    }

    if (thankLine2.trim()) {
      const subSize = fitTextSize(
        ctx,
        thankLine2.trim(),
        rightW * 0.92,
        Math.round(msgH * 0.17),
        minTextPx,
        '700',
      );
      ctx.font = `700 ${subSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText(thankLine2.trim(), rightCenterX, msgTop + msgH * 0.38);
    }

    if (showStars) {
      const starOuter = Math.max(Math.round(8 * paperScale), Math.min(Math.round(rightW * 0.072), Math.round(msgH * 0.14)));
      const starInner = starOuter * 0.44;
      const starGap = starOuter * 2.45;
      const starsStartX = rightCenterX - starGap * 2;
      const starY = msgTop + msgH * 0.63;
      for (let i = 0; i < 5; i++) {
        drawOutlineStar(
          ctx,
          starsStartX + i * starGap,
          starY,
          starOuter,
          starInner,
          Math.max(2, Math.round(starOuter * 0.18)),
        );
      }
    }

    if (thankLine3.trim()) {
      const footSize = fitTextSize(
        ctx,
        thankLine3.trim(),
        rightW * 0.94,
        Math.round(msgH * 0.17),
        minTextPx,
        '700',
      );
      ctx.font = `700 ${footSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText(thankLine3.trim(), rightCenterX, msgTop + msgH * 0.88);
    }
  } else {
    // Portrait layout
    const barX = pad;
    const barY = pad;
    const barW = width - pad * 2;
    const hasHeader = serviceTitle.length > 0;
    const barH = hasHeader ? Math.max(Math.round(44 * paperScale), Math.round(height * 0.13)) : 0;

    if (hasHeader) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(barX, barY, barW, barH);

      ctx.fillStyle = '#FFFFFF';
      const titleSize = fitTextSize(
        ctx,
        serviceTitle,
        barW * 0.88,
        Math.round(barH * 0.56),
        minHeaderPx,
        '900',
      );
      ctx.font = `900 ${titleSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(serviceTitle, width / 2, barY + barH / 2 + 1);
    }

    const bodyTop = hasHeader ? barY + barH + pad * 0.8 : pad;
    const bodyBottom = height - pad;
    const bodyH = bodyBottom - bodyTop;

    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (orderText.trim()) {
      const orderSize = fitTextSize(ctx, orderText, barW * 0.94, Math.round(bodyH * 0.2), minOrderPx, '900');
      ctx.font = `900 ${orderSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText(orderText, width / 2, bodyTop + bodyH * 0.14);
    }

    if (arrivalText) {
      const arrivalSize = fitTextSize(
        ctx,
        arrivalText,
        barW * 0.96,
        Math.round(bodyH * 0.056),
        minTextPx,
        '600',
      );
      ctx.font = `600 ${arrivalSize}px "IBM Plex Sans Thai", "Prompt", sans-serif`;
      ctx.fillText(arrivalText, width / 2, bodyTop + bodyH * 0.28);
    }

    const dividerY = bodyTop + bodyH * 0.36;
    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = Math.max(minStrokePx, Math.round(height * 0.003));
    ctx.setLineDash([Math.round(width * 0.03), Math.round(width * 0.022)]);
    ctx.beginPath();
    ctx.moveTo(pad, dividerY);
    ctx.lineTo(width - pad, dividerY);
    ctx.stroke();
    ctx.restore();

    const hasPayBox = payTitle.length > 0 || payText.trim().length > 0;
    const boxY = dividerY + bodyH * 0.05;
    const boxH = hasPayBox ? Math.round(bodyH * 0.18) : 0;

    if (hasPayBox) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(minStrokePx, Math.round(width * 0.005));
      ctx.strokeRect(pad, boxY, barW, boxH);

      if (payTitle) {
        const payTitleSize = fitTextSize(
          ctx,
          payTitle,
          barW * 0.9,
          Math.max(Math.round(12 * paperScale), Math.round(boxH * 0.24)),
          minTextPx,
          '700',
        );
        ctx.font = `700 ${payTitleSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
        ctx.fillText(payTitle, width / 2, payText.trim() ? boxY + boxH * 0.27 : boxY + boxH * 0.5);
      }

      if (payText.trim()) {
        const payValSize = fitTextSize(
          ctx,
          payText.trim(),
          barW * 0.9,
          Math.round(boxH * 0.42),
          minValuePx,
          '900',
        );
        ctx.font = `900 ${payValSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
        ctx.fillText(payText.trim(), width / 2, payTitle ? boxY + boxH * 0.68 : boxY + boxH * 0.5);
      }
    }

    const hasNote = noteText.length > 0;
    const noteY = boxY + boxH + bodyH * 0.035;
    const noteH = hasNote ? Math.round(bodyH * 0.14) : 0;
    if (hasNote) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(minStrokePx, Math.round(width * 0.005));
      ctx.strokeRect(pad, noteY, barW, noteH);
      const noteTitleSize = fitTextSize(ctx, 'หมายเหตุ', barW * 0.9, Math.round(noteH * 0.3), minTextPx, '700');
      ctx.font = `700 ${noteTitleSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText('หมายเหตุ', width / 2, noteY + noteH * 0.3);
      const noteValueSize = fitTextSize(ctx, noteText, barW * 0.92, Math.round(noteH * 0.34), minTextPx, '600');
      ctx.font = `600 ${noteValueSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText(noteText, width / 2, noteY + noteH * 0.7);
    }
    const msgTop = hasNote
      ? noteY + noteH + bodyH * 0.035
      : hasPayBox ? boxY + boxH + bodyH * 0.035 : boxY;
    const msgH = bodyBottom - msgTop;

    if (thankLine1.trim()) {
      const thankSize = fitTextSize(
        ctx,
        thankLine1.trim(),
        barW * 0.94,
        Math.round(msgH * 0.19),
        minTextPx,
        '800',
      );
      ctx.font = `800 ${thankSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText(thankLine1.trim(), width / 2, msgTop + msgH * 0.16);
    }

    if (thankLine2.trim()) {
      const subSize = fitTextSize(
        ctx,
        thankLine2.trim(),
        barW * 0.92,
        Math.round(msgH * 0.16),
        minTextPx,
        '700',
      );
      ctx.font = `700 ${subSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText(thankLine2.trim(), width / 2, msgTop + msgH * 0.37);
    }

    if (showStars) {
      const starOuter = Math.max(Math.round(9 * paperScale), Math.min(Math.round(barW * 0.068), Math.round(msgH * 0.13)));
      const starInner = starOuter * 0.44;
      const starGap = starOuter * 2.45;
      const starsStartX = width / 2 - starGap * 2;
      const starY = msgTop + msgH * 0.62;
      for (let i = 0; i < 5; i++) {
        drawOutlineStar(
          ctx,
          starsStartX + i * starGap,
          starY,
          starOuter,
          starInner,
          Math.max(2, Math.round(starOuter * 0.18)),
        );
      }
    }

    if (thankLine3.trim()) {
      const footSize = fitTextSize(
        ctx,
        thankLine3.trim(),
        barW * 0.94,
        Math.round(msgH * 0.16),
        minTextPx,
        '700',
      );
      ctx.font = `700 ${footSize}px "Prompt", "IBM Plex Sans Thai", sans-serif`;
      ctx.fillText(thankLine3.trim(), width / 2, msgTop + msgH * 0.87);
    }
  }

  ctx.restore();
  return canvas;
}

