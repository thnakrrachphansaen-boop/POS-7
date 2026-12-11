import * as XLSX from 'xlsx';
import type {StoreSettings, Transaction} from '../types/pos';
import {formatThaiDateTime, getPaymentMethodLabel} from './format';

export type ReportScope = 'summary' | 'all';

const money = (value: number) => Number((Number(value) || 0).toFixed(2));
const localDate = (value: string) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const localMonth = (value: string) => localDate(value).slice(0, 7);
const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char] || char));

function summarize(rows: Transaction[]) {
  return rows.reduce((acc, tx) => {
    acc.total += tx.totalAmount;
    acc.cash += tx.cashPart;
    acc.qr += tx.qrAmount;
    acc.count += 1;
    return acc;
  }, {total: 0, cash: 0, qr: 0, count: 0});
}

export function exportTransactionsXlsx(
  transactions: Transaction[],
  settings: StoreSettings,
  fromDate: string,
  toDate: string,
  scope: ReportScope,
): boolean {
  const wb = XLSX.utils.book_new();
  wb.Props = {Title: 'รายงานบัญชี POS-7', Subject: 'รายได้และประวัติบิล', Author: settings.storeName || 'POS-7'};
  const rows = [...transactions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const detailHeader = ['เลขที่บิล', 'วันที่', 'เวลา', 'วันที่และเวลา', 'ช่องทางชำระเงิน', 'ยอดชำระรวม (บาท)', 'เงินสด (บาท)', 'พร้อมเพย์ (บาท)', 'รับเงินสด (บาท)', 'เงินทอน (บาท)', 'หมายเหตุ'];
  const details = scope === 'all'
    ? [
        detailHeader,
        ...rows.map((tx) => {
          const date = new Date(tx.createdAt);
          return [tx.receiptNo, localDate(tx.createdAt), date.toLocaleTimeString('th-TH', {hour: '2-digit', minute: '2-digit'}), formatThaiDateTime(tx.createdAt), getPaymentMethodLabel(tx.method), money(tx.totalAmount), money(tx.cashPart), money(tx.qrAmount), money(tx.cashReceived), money(tx.changeAmount), tx.note || ''];
        }),
      ]
    : [detailHeader, ['รายงานสรุปเท่านั้น - ไม่รวมรายละเอียดบิล']];
  const detailSheet = XLSX.utils.aoa_to_sheet(details);
  detailSheet['!cols'] = [18, 14, 10, 22, 22, 18, 16, 18, 18, 16, 28].map((wch) => ({wch}));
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
    for (const col of ['B', 'C', 'D', 'E']) {
      const cell = `${col}${last + 1}`;
      sheet[cell] = {t: col === 'B' ? 'n' : 'n', f: `SUM(${col}2:${col}${last})`};
    }
    data.push(['รวมทั้งหมด']);
    sheet[`A${last + 1}`] = {t: 's', v: 'รวมทั้งหมด'};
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
  if (payment.length > 1) {
    paymentSheet['A5'] = {t: 's', v: 'รวมทั้งหมด'};
    paymentSheet['B5'] = {t: 'n', f: 'SUM(B2:B4)'};
    paymentSheet['C5'] = {t: 'n', f: 'SUM(C2:C4)'};
    paymentSheet['!ref'] = 'A1:C5';
  }
  paymentSheet['!cols'] = [{wch: 26}, {wch: 14}, {wch: 22}];
  XLSX.utils.book_append_sheet(wb, paymentSheet, 'สรุปช่องทางชำระเงิน');

  const fileName = `POS-7-รายงานบัญชี-${fromDate}-ถึง-${toDate}.xlsx`;
  const mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const base64 = XLSX.write(wb, {bookType: 'xlsx', type: 'base64', compression: true});
  const nativeBridge = (window as Window & {POS7FileBridge?: {saveFile?: (dataUrl: string, name: string, mime: string) => boolean}}).POS7FileBridge;
  if (nativeBridge?.saveFile) {
    return nativeBridge.saveFile(`data:${mimeType};base64,${base64}`, fileName, mimeType);
  }
  XLSX.writeFile(wb, fileName, {compression: true});
  return true;
}

export function openTransactionsPdf(
  transactions: Transaction[],
  settings: StoreSettings,
  fromDate: string,
  toDate: string,
  scope: ReportScope,
): boolean {
  const popup = window.open('', '_blank');
  if (!popup) return false;
  const summary = summarize(transactions);
  const paymentRows = (['cash', 'promptpay', 'split'] as const).map((method) => {
    const list = transactions.filter((tx) => tx.method === method);
    return `<tr><td>${escapeHtml(getPaymentMethodLabel(method))}</td><td>${list.length}</td><td>${list.reduce((sum, tx) => sum + tx.totalAmount, 0).toLocaleString('th-TH', {minimumFractionDigits: 2})}</td></tr>`;
  }).join('');
  const detailRows = scope === 'all' ? transactions.map((tx) => `<tr><td>${escapeHtml(tx.receiptNo)}</td><td>${escapeHtml(formatThaiDateTime(tx.createdAt))}</td><td>${escapeHtml(getPaymentMethodLabel(tx.method))}</td><td class="num">${tx.totalAmount.toLocaleString('th-TH', {minimumFractionDigits: 2})}</td></tr>`).join('') : '';
  const logo = settings.headerLogoDataUrl ? `<img class="logo" src="${settings.headerLogoDataUrl}" />` : '';
  const reportStoreName = (settings.storeName || '').trim();
  const shopLine = reportStoreName && !/^ยินดีต้อนรับ/.test(reportStoreName) ? `<div><b>${escapeHtml(reportStoreName)}</b></div>` : '';
  const dailyMap = new Map<string, number>();
  transactions.forEach((tx) => dailyMap.set(localDate(tx.createdAt), (dailyMap.get(localDate(tx.createdAt)) || 0) + tx.totalAmount));
  const dailyEntries = [...dailyMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const maxDaily = Math.max(1, ...dailyEntries.map(([, value]) => value));
  const chartBars = dailyEntries.map(([date, value]) => {
    const height = Math.max(5, Math.round((value / maxDaily) * 150));
    return `<div class="bar-wrap"><span class="bar-value">฿${value.toLocaleString('th-TH', {maximumFractionDigits: 0})}</span><div class="bar" style="height:${height}px"></div><span class="bar-label">${escapeHtml(date.slice(5))}</span></div>`;
  }).join('');
  popup.document.open();
  popup.document.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>รายงาน POS-7</title>
  <style>
  @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font-family:Prompt,"Noto Sans Thai",Tahoma,sans-serif;color:#17202a;font-size:12px;margin:0}
  header{display:flex;align-items:center;gap:14px;border-bottom:3px solid #00883d;padding-bottom:12px;margin-bottom:18px}.logo{width:64px;height:64px;object-fit:contain}
  h1{font-size:22px;margin:0;color:#00883d}h2{font-size:15px;margin:22px 0 8px}.muted{color:#64748b}.meta{margin-top:5px}
  .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0}.card{border:1px solid #dbe4e8;border-radius:10px;padding:12px}.card b{display:block;font-size:18px;color:#00883d;margin-top:5px}.chart{display:flex;align-items:flex-end;gap:8px;min-height:205px;padding:18px 8px 4px;border:1px solid #dbe4e8;border-radius:10px;overflow-x:auto}.bar-wrap{min-width:42px;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;height:180px}.bar{width:24px;max-width:80%;background:linear-gradient(180deg,#45d483,#00883d);border-radius:5px 5px 0 0;min-height:5px}.bar-value{font-size:9px;color:#475569;white-space:nowrap}.bar-label{font-size:9px;color:#64748b;white-space:nowrap}
  table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #dbe4e8;padding:7px;text-align:left}th{background:#eaf7ef;color:#14532d}.num{text-align:right}
  footer{margin-top:28px;text-align:center;color:#64748b;border-top:1px solid #dbe4e8;padding-top:10px}
  @media print{button{display:none}}
  </style></head><body>
  <header>${logo}<div><h1>รายงานรายได้ POS-7</h1>${shopLine}<div class="meta muted">ช่วงวันที่ ${escapeHtml(fromDate)} ถึง ${escapeHtml(toDate)} · จัดทำ ${escapeHtml(new Date().toLocaleString('th-TH'))}</div></div></header>
  <div class="cards"><div class="card">จำนวนบิล<b>${summary.count.toLocaleString('th-TH')}</b></div><div class="card">รายได้รวม<b>฿ ${summary.total.toLocaleString('th-TH',{minimumFractionDigits:2})}</b></div><div class="card">ยอดเงินสด + พร้อมเพย์<b>฿ ${(summary.cash + summary.qr).toLocaleString('th-TH',{minimumFractionDigits:2})}</b></div></div>
  <h2>กราฟรายได้รายวัน</h2><div class="chart">${chartBars}</div>
  <h2>สรุปยอดตามช่องทางชำระเงิน</h2><table><thead><tr><th>ช่องทาง</th><th>จำนวนบิล</th><th>ยอดรับชำระ (บาท)</th></tr></thead><tbody>${paymentRows}</tbody></table>
  ${scope === 'all' ? `<h2>รายละเอียดประวัติบิล</h2><table><thead><tr><th>เลขที่บิล</th><th>วันที่และเวลา</th><th>ช่องทางชำระเงิน</th><th class="num">ยอดชำระ (บาท)</th></tr></thead><tbody>${detailRows}</tbody></table>` : ''}
  <footer>${escapeHtml(settings.footerText || 'ขอบคุณที่ใช้บริการ')}</footer>
  <script>window.addEventListener('load',()=>setTimeout(()=>window.print(),350));</script></body></html>`);
  popup.document.close();
  return true;
}
