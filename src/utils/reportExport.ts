import * as XLSX from 'xlsx';
import {jsPDF} from 'jspdf';
import type {StoreSettings, Transaction} from '../types/pos';
import {formatThaiDateTime, getPaymentMethodLabel} from './format';

export type ReportScope = 'summary' | 'all';

const money = (value: number) => Number((Number(value) || 0).toFixed(2));
const localDate = (value: string) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const localMonth = (value: string) => localDate(value).slice(0, 7);

function summarize(rows: Transaction[]) {
  return rows.reduce((acc, tx) => {
    acc.total += tx.totalAmount;
    acc.cash += tx.cashPart;
    acc.qr += tx.qrAmount;
    acc.count += 1;
    return acc;
  }, {total: 0, cash: 0, qr: 0, count: 0});
}

async function saveDataUrl(dataUrl: string, fileName: string, mimeType: string): Promise<boolean> {
  const bridge = (window as Window & {
    POS7FileBridge?: {saveFile?: (data: string, name: string, mime: string) => boolean}
  }).POS7FileBridge;
  const isAndroidWebView = /Android/i.test(navigator.userAgent);

  // Android must save through MediaStore so files land in Downloads/POS-7.
  // Never let a missing native bridge fall through to an external browser URL.
  if (typeof bridge?.saveFile === 'function') {
    try {
      if (bridge.saveFile(dataUrl, fileName, mimeType) === true) return true;
      if (isAndroidWebView) return false;
    } catch {
      if (isAndroidWebView) return false;
    }
  } else if (isAndroidWebView) {
    return false;
  }

  // Browser fallback: wait for the data URL and trigger the actual download.
  try {
    const response = await fetch(dataUrl);
    if (!response.ok && response.status !== 0) return false;
    const blob = await response.blob();
    if (!blob.size) return false;
    const url = URL.createObjectURL(new Blob([blob], {type: mimeType}));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

export async function exportTransactionsXlsx(
  transactions: Transaction[],
  settings: StoreSettings,
  fromDate: string,
  toDate: string,
  scope: ReportScope,
): Promise<boolean> {
  try {
    const wb = XLSX.utils.book_new();
    wb.Props = {Title: 'รายงานบัญชี POS-7', Subject: 'รายได้และประวัติบิล', Author: settings.storeName || 'POS-7'};
    const rows = [...transactions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const detailHeader = ['เลขที่บิล', 'วันที่', 'เวลา', 'วันที่และเวลา', 'ช่องทางชำระเงิน', 'ยอดชำระรวม (บาท)', 'เงินสด (บาท)', 'พร้อมเพย์ (บาท)', 'รับเงินสด (บาท)', 'เงินทอน (บาท)', 'หมายเหตุ'];
    const details = scope === 'all'
      ? [detailHeader, ...rows.map((tx) => {
          const date = new Date(tx.createdAt);
          return [tx.receiptNo, localDate(tx.createdAt), date.toLocaleTimeString('th-TH', {hour: '2-digit', minute: '2-digit'}), formatThaiDateTime(tx.createdAt), getPaymentMethodLabel(tx.method), money(tx.totalAmount), money(tx.cashPart), money(tx.qrAmount), money(tx.cashReceived), money(tx.changeAmount), tx.note || ''];
        })]
      : [detailHeader, ['รายงานสรุปเท่านั้น - ไม่รวมรายละเอียดบิล']];
    const detailSheet = XLSX.utils.aoa_to_sheet(details);
    detailSheet['!cols'] = [18, 14, 10, 22, 22, 18, 16, 18, 18, 16, 28].map((wch) => ({wch}));
    detailSheet['!headerFooter'] = {oddFooter: '&C#POS-7', evenFooter: '&C#POS-7', firstFooter: '&C#POS-7'};
    XLSX.utils.book_append_sheet(wb, detailSheet, 'รายละเอียดบิล');

    const aggregate = (keyFn: (tx: Transaction) => string) => {
      const map = new Map<string, {count: number; total: number; cash: number; qr: number}>();
      rows.forEach((tx) => {
        const key = keyFn(tx);
        const value = map.get(key) || {count: 0, total: 0, cash: 0, qr: 0};
        value.count += 1; value.total += tx.totalAmount; value.cash += tx.cashPart; value.qr += tx.qrAmount;
        map.set(key, value);
      });
      return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    };
    const daily = [['วันที่', 'จำนวนบิล', 'รายได้รวม (บาท)', 'เงินสด (บาท)', 'พร้อมเพย์ (บาท)'],
      ...aggregate((tx) => localDate(tx.createdAt)).map(([date, v]) => [date, v.count, money(v.total), money(v.cash), money(v.qr)])];
    const monthly = [['เดือน', 'จำนวนบิล', 'รายได้รวม (บาท)', 'เงินสด (บาท)', 'พร้อมเพย์ (บาท)'],
      ...aggregate((tx) => localMonth(tx.createdAt)).map(([month, v]) => [month, v.count, money(v.total), money(v.cash), money(v.qr)])];
    const payment = [['ช่องทางชำระเงิน', 'จำนวนบิล', 'ยอดรับชำระ (บาท)'],
      ...(['cash', 'promptpay', 'split'] as const).map((method) => {
        const subset = rows.filter((tx) => tx.method === method);
        return [getPaymentMethodLabel(method), subset.length, money(subset.reduce((sum, tx) => sum + tx.totalAmount, 0))];
      })];
    const addTotalFormula = (data: (string | number)[][], sheet: XLSX.WorkSheet) => {
      if (data.length <= 1) return;
      const last = data.length;
      for (const col of ['B', 'C', 'D', 'E']) sheet[`${col}${last + 1}`] = {t: 'n', f: `SUM(${col}2:${col}${last})`};
      data.push(['รวมทั้งหมด']);
      sheet['A' + (last + 1)] = {t: 's', v: 'รวมทั้งหมด'};
      sheet['!ref'] = XLSX.utils.encode_range({s: {r: 0, c: 0}, e: {r: last, c: data[0].length - 1}});
    };
    const dailySheet = XLSX.utils.aoa_to_sheet(daily);
    addTotalFormula(daily, dailySheet);
    dailySheet['!cols'] = [{wch: 16}, {wch: 14}, {wch: 20}, {wch: 18}, {wch: 20}];
    XLSX.utils.book_append_sheet(wb, dailySheet, 'สรุปรายวัน');
    const monthlySheet = XLSX.utils.aoa_to_sheet(monthly);
    addTotalFormula(monthly, monthlySheet);
    monthlySheet['!cols'] = [{wch: 14}, {wch: 14}, {wch: 20}, {wch: 18}, {wch: 20}];
    XLSX.utils.book_append_sheet(wb, monthlySheet, 'สรุปรายเดือน');
    const paymentSheet = XLSX.utils.aoa_to_sheet(payment);
    paymentSheet['A5'] = {t: 's', v: 'รวมทั้งหมด'};
    paymentSheet['B5'] = {t: 'n', f: 'SUM(B2:B4)'};
    paymentSheet['C5'] = {t: 'n', f: 'SUM(C2:C4)'};
    paymentSheet['!ref'] = 'A1:C5';
    paymentSheet['!cols'] = [{wch: 26}, {wch: 14}, {wch: 22}];
    XLSX.utils.book_append_sheet(wb, paymentSheet, 'สรุปช่องทางชำระเงิน');

    // Print footer branding for the income-summary worksheets (centered on each printed page).
    [dailySheet, monthlySheet, paymentSheet].forEach((sheet) => {
      sheet['!headerFooter'] = {
        oddFooter: '&C#POS-7',
        evenFooter: '&C#POS-7',
        firstFooter: '&C#POS-7',
      };
    });

    const fileName = `POS-7-รายงานบัญชี-${fromDate}-ถึง-${toDate}.xlsx`;
    const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const base64 = XLSX.write(wb, {bookType: 'xlsx', type: 'base64', compression: true});
    return await saveDataUrl(`data:${mimeType};base64,${base64}`, fileName, mimeType);
  } catch { return false; }
}

async function drawReportPage(
  transactions: Transaction[],
  settings: StoreSettings,
  fromDate: string,
  toDate: string,
  pageKind: 'summary' | 'details',
  detailRows: Transaction[] = [],
  pageNumber = 1,
  generatedAt = '',
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ink = '#17202a';
  const green = '#00883d';
  const muted = '#64748b';
  const text = (value: unknown, x: number, y: number, size = 25, color = ink, weight = 400) => {
    ctx.font = `${weight} ${size}px Tahoma, "Noto Sans Thai", sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(String(value ?? ''), x, y);
  };
  const line = (x1: number, y1: number, x2: number, y2: number, color = '#dbe4e8', width = 2) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  const box = (x: number, y: number, w: number, h: number, fill = '#f8fafc') => {
    ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#dbe4e8'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  };
  if (pageKind === 'summary') {
    if (settings.headerLogoDataUrl) {
      try {
        const logo = new Image();
        await new Promise<void>((resolve) => { logo.onload = () => resolve(); logo.onerror = () => resolve(); logo.src = settings.headerLogoDataUrl!; });
        if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, 1038, 72, 112, 112);
      } catch { /* optional logo */ }
    }
    const driverName = settings.driverName?.trim() || '';
    text('รายงานรายได้ POS-7', 90, 125, 34, green, 700);
    text(driverName, 90, 170, 27, ink, 700);
    text(`ช่วงวันที่ ${fromDate} ถึง ${toDate}    จัดทำ ${generatedAt}`, 90, 220, 19, muted);
    line(90, 275, 1150, 275, green, 5);

    const totals = summarize(transactions);
    const cards = [
      ['จำนวนบิล', totals.count.toLocaleString('th-TH')],
      ['รายได้รวม', `฿ ${totals.total.toLocaleString('th-TH', {minimumFractionDigits: 2})}`],
      ['เงินสด + พร้อมเพย์', `฿ ${(totals.cash + totals.qr).toLocaleString('th-TH', {minimumFractionDigits: 2})}`],
    ];
    cards.forEach(([label, value], i) => {
      const x = 90 + i * 360;
      box(x, 315, 330, 142, '#f8fcf9');
      text(label, x + 22, 365, 22, muted, 600);
      text(value, x + 22, 420, 30, green, 700);
    });

    text('กราฟรายได้รายวัน', 90, 530, 30, ink, 700);
    box(90, 555, 1060, 355, '#ffffff');
    const dayMap = new Map<string, number>();
    transactions.forEach((tx) => dayMap.set(localDate(tx.createdAt), (dayMap.get(localDate(tx.createdAt)) || 0) + tx.totalAmount));
    const days = [...dayMap.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-14);
    const maxValue = Math.max(1, ...days.map(([, amount]) => amount));
    const plotBottom = 835;
    const slot = days.length ? 1000 / days.length : 1000;
    days.forEach(([date, amount], i) => {
      const barHeight = Math.max(8, amount / maxValue * 220);
      const x = 120 + i * slot + slot * 0.25;
      ctx.fillStyle = green;
      ctx.fillRect(x, plotBottom - barHeight, Math.max(18, slot * 0.5), barHeight);
      text(amount.toLocaleString('th-TH', {maximumFractionDigits: 0}), x - 8, plotBottom - barHeight - 12, 15, muted);
      text(date.slice(5), x - 5, 870, 15, muted);
    });

    text('สรุปยอดตามช่องทางชำระเงิน', 90, 985, 30, ink, 700);
    const paymentRows = (['cash', 'promptpay', 'split'] as const).map((method) => {
      const subset = transactions.filter((tx) => tx.method === method);
      return [getPaymentMethodLabel(method), subset.length, subset.reduce((sum, tx) => sum + tx.totalAmount, 0)];
    });
    const colX = [110, 600, 800];
    text('ช่องทางชำระเงิน', colX[0], 1040, 21, green, 700);
    text('จำนวนบิล', colX[1], 1040, 21, green, 700);
    text('ยอดรับชำระ (บาท)', colX[2], 1040, 21, green, 700);
    line(90, 1055, 1150, 1055);
    paymentRows.forEach((row, i) => {
      const y = 1105 + i * 58;
      text(row[0], colX[0], y, 22);
      text(row[1], colX[1], y, 22);
      text(Number(row[2]).toLocaleString('th-TH', {minimumFractionDigits: 2}), colX[2], y, 22);
      line(90, y + 20, 1150, y + 20);
    });
    ctx.save();
    ctx.textAlign = 'center';
    text('#POS-7', canvas.width / 2, 1630, 22, muted, 700);
    ctx.restore();
  } else {
    const driverName = settings.driverName?.trim() || '';
    text('รายละเอียดประวัติบิล POS-7', 90, 112, 38, green, 700);
    text(driverName, 90, 160, 27, ink, 700);
    text(`ช่วงวันที่ ${fromDate} ถึง ${toDate}    จัดทำ ${generatedAt}`, 90, 205, 19, muted);
    line(90, 245, 1150, 245, green, 5);
    const cols = [90, 300, 565, 830, 1030];
    text('เลขที่บิล', cols[0], 305, 19, green, 700);
    text('วันที่และเวลา', cols[1], 305, 19, green, 700);
    text('ช่องทาง', cols[2], 305, 19, green, 700);
    text('ยอดชำระ (บาท)', cols[3], 305, 19, green, 700);
    line(90, 325, 1150, 325, green, 3);
    detailRows.forEach((tx, i) => {
      const y = 375 + i * 45;
      text(tx.receiptNo, cols[0], y, 17);
      text(formatThaiDateTime(tx.createdAt), cols[1], y, 16);
      text(getPaymentMethodLabel(tx.method), cols[2], y, 17);
      text(tx.totalAmount.toLocaleString('th-TH', {minimumFractionDigits: 2}), cols[3], y, 17);
      line(90, y + 13, 1150, y + 13, '#e2e8f0', 1);
    });
    text(`หน้า ${pageNumber} · จำนวนรายการในหน้านี้ ${detailRows.length}`, 90, 1640, 18, muted);
    ctx.save();
    ctx.textAlign = 'center';
    text('#POS-7', canvas.width / 2, 1685, 22, muted, 700);
    ctx.restore();
  }
  return canvas;
}

export async function openTransactionsPdf(
  transactions: Transaction[],
  settings: StoreSettings,
  fromDate: string,
  toDate: string,
  scope: ReportScope,
): Promise<boolean> {
  try {
    const sorted = [...transactions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const pdf = new jsPDF({orientation: 'portrait', unit: 'mm', format: 'a4', compress: true});
    const generatedAt = new Date().toLocaleString('th-TH');
    const pages: Array<() => Promise<HTMLCanvasElement>> = [
      () => drawReportPage(sorted, settings, fromDate, toDate, 'summary', [], 1, generatedAt),
    ];
    if (scope === 'all') {
      const pageSize = 28;
      for (let i = 0; i < sorted.length; i += pageSize) {
        const pageRows = sorted.slice(i, i + pageSize);
        const pageNo = Math.floor(i / pageSize) + 1;
        pages.push(() => drawReportPage(sorted, settings, fromDate, toDate, 'details', pageRows, pageNo, generatedAt));
      }
    }
    for (let i = 0; i < pages.length; i++) {
      if (i > 0) pdf.addPage('a4', 'portrait');
      const pageCanvas = await pages[i]();
      pdf.addImage(pageCanvas.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }
    const dataUrl = pdf.output('datauristring');
    const fileName = `POS-7-รายงานรายได้-${fromDate}-ถึง-${toDate}.pdf`;
    return await saveDataUrl(dataUrl, fileName, 'application/pdf');
  } catch { return false; }
}
