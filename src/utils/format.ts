import type {PaymentMethod, Transaction} from '../types/pos';

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function formatBaht(amount: number, includeSymbol = true): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = safe.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return includeSymbol ? `฿ ${formatted}` : formatted;
}

export function formatThaiDateTime(dateInput: Date | string): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const day = d.getDate().toString().padStart(2, '0');
  const month = THAI_MONTHS_SHORT[d.getMonth()];
  const yearBE = d.getFullYear() + 543;
  const hours = d.getHours().toString().padStart(2, '0');
  const mins = d.getMinutes().toString().padStart(2, '0');
  return `${day} ${month} ${yearBE} ${hours}:${mins}`;
}

export function generateReceiptNo(existingCount: number): string {
  const now = new Date();
  const y = (now.getFullYear() + 543).toString().slice(-2);
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  const d = now.getDate().toString().padStart(2, '0');
  const seq = (existingCount + 1).toString().padStart(4, '0');
  return `POS-${y}${m}${d}-${seq}`;
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'cash':
      return 'เงินสด';
    case 'promptpay':
      return 'QR พร้อมเพย์';
    case 'split':
      return 'เงินสด + พร้อมเพย์';
  }
}

export function exportTransactionsCsv(transactions: Transaction[]): void {
  const headers = [
    'เลขที่ใบเสร็จ',
    'วันเวลา',
    'ช่องทางชำระเงิน',
    'ยอดรวม (บาท)',
    'ชำระด้วยเงินสด (บาท)',
    'ชำระด้วยพร้อมเพย์ (บาท)',
    'รับเงินสดมา (บาท)',
    'เงินทอน (บาท)',
    'หมายเหตุ',
  ];
  const rows = transactions.map((t) => [
    t.receiptNo,
    formatThaiDateTime(t.createdAt),
    getPaymentMethodLabel(t.method),
    t.totalAmount.toFixed(2),
    t.cashPart.toFixed(2),
    t.qrAmount.toFixed(2),
    t.cashReceived.toFixed(2),
    t.changeAmount.toFixed(2),
    `"${(t.note || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pos-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
