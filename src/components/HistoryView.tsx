import React, {useMemo, useState} from 'react';
import {
  Banknote,
  Download,
  QrCode,
  Receipt,
  Search,
  Split,
  Trash2,
  Share2,
  X,
} from 'lucide-react';
import type {PaymentMethod, StoreSettings, Transaction} from '../types/pos';
import {
  formatBaht,
  formatThaiDateTime,
  getPaymentMethodLabel,
} from '../utils/format';
import {downloadCanvasImage, generateReceiptCanvas, shareCanvasImage} from '../utils/slipGenerator';
import {exportTransactionsXlsx, openTransactionsPdf, type ReportScope} from '../utils/reportExport';
import {playSuccessChime} from '../utils/sound';

interface HistoryViewProps {
  transactions: Transaction[];
  onClearAll: () => void;
  onDeleteOne: (id: string) => void;
  settings: StoreSettings;
  onNotify: (message: string) => void;
}

type FilterMode = 'all' | PaymentMethod;

const toDateInputValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  transactions,
  onClearAll,
  onDeleteOne,
  settings,
  onNotify,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [search, setSearch] = useState<string>('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [reportScope, setReportScope] = useState<ReportScope>('all');
  const [reportFrom, setReportFrom] = useState(() => toDateInputValue(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [reportTo, setReportTo] = useState(() => toDateInputValue(new Date()));

  const handleReceiptExport = async (share: boolean) => {
    if (!selectedTx || receiptBusy) return;
    setReceiptBusy(true);
    try {
      const canvas = await generateReceiptCanvas(selectedTx, settings);
      const fileName = `POS-7-receipt-${selectedTx.receiptNo}.png`;
      if (share) {
        const result = await shareCanvasImage(canvas, fileName, `ใบเสร็จ ${selectedTx.receiptNo}`, `ใบเสร็จรับเงิน POS-7 ยอด ${formatBaht(selectedTx.totalAmount)}`);
        onNotify(result.message);
      } else {
        const saved = await downloadCanvasImage(canvas, fileName);
        if (saved) playSuccessChime(settings.soundEnabled);
        onNotify(saved ? 'บันทึกใบเสร็จสำเร็จ' : 'ไม่สามารถบันทึกใบเสร็จได้');
      }
    } catch {
      onNotify('เกิดข้อผิดพลาดในการสร้างใบเสร็จ');
    } finally {
      setReceiptBusy(false);
    }
  };

  const handleReportExport = async (format: 'pdf' | 'xlsx') => {
    if (exportBusy) return;
    if (!reportFrom || !reportTo || reportFrom > reportTo) {
      onNotify('กรุณาเลือกช่วงวันที่ให้ถูกต้อง');
      return;
    }
    setExportBusy(true);
    try {
      const selected = transactions.filter((tx) => {
        const date = new Date(tx.createdAt);
        const local = toDateInputValue(date);
        return local >= reportFrom && local <= reportTo;
      });
      if (selected.length === 0) {
        onNotify('ไม่พบรายการรับชำระเงินในช่วงวันที่เลือก');
        return;
      }
      if (format === 'pdf') {
        const saved = await openTransactionsPdf(selected, settings, reportFrom, reportTo, reportScope);
        if (!saved) {
          onNotify('ไม่สามารถบันทึกไฟล์ PDF ได้ กรุณาลองอีกครั้ง');
          return;
        }
        playSuccessChime(settings.soundEnabled);
        onNotify('บันทึกไฟล์ PDF ลงใน Downloads/POS-7 เรียบร้อยแล้ว');
      } else {
        const saved = await exportTransactionsXlsx(selected, settings, reportFrom, reportTo, reportScope);
        if (!saved) {
          onNotify('ไม่สามารถบันทึกไฟล์ Excel ได้ กรุณาตรวจสอบสิทธิ์การบันทึกไฟล์');
          return;
        }
        playSuccessChime(settings.soundEnabled);
        onNotify('บันทึกไฟล์ Excel (.xlsx) ลงใน Downloads/POS-7 เรียบร้อยแล้ว');
      }
      setExportOpen(false);
    } catch (error) {
      onNotify(format === 'pdf' ? 'ไม่สามารถสร้างรายงาน PDF ได้' : 'ไม่สามารถสร้างไฟล์ Excel ได้');
    } finally {
      setExportBusy(false);
    }
  };

  const summary = useMemo(() => {
    return transactions.reduce(
      (acc, tx) => {
        acc.total += tx.totalAmount;
        acc.cash += tx.cashPart;
        acc.qr += tx.qrAmount;
        acc.count += 1;
        return acc;
      },
      {total: 0, cash: 0, qr: 0, count: 0},
    );
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (filter !== 'all' && t.method !== filter) return false;
      if (!q) return true;
      return (
        t.receiptNo.toLowerCase().includes(q) ||
        (t.note && t.note.toLowerCase().includes(q)) ||
        getPaymentMethodLabel(t.method).toLowerCase().includes(q)
      );
    });
  }, [transactions, filter, search]);

  return (
    <div className="w-full space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">รายได้รวมทั้งหมด</p>
          <p className="font-mono-tabular font-bold text-xl sm:text-2xl text-[#00B14F] mt-1">
            {formatBaht(summary.total)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">จำนวนรายการ</p>
          <p className="font-mono-tabular font-bold text-xl sm:text-2xl text-[#1A1D1F] mt-1">
            {summary.count.toLocaleString('th-TH')} <span className="text-sm font-normal text-slate-500">รายการ</span>
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">รับชำระเงินสดรวม</p>
          <p className="font-mono-tabular font-bold text-xl sm:text-2xl text-[#00883D] mt-1">
            {formatBaht(summary.cash)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">รับชำระ QR พร้อมเพย์รวม</p>
          <p className="font-mono-tabular font-bold text-xl sm:text-2xl text-[#1A1D1F] mt-1">
            {formatBaht(summary.qr)}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(
              [
                {id: 'all', label: 'ทั้งหมด'},
                {id: 'cash', label: 'เงินสด'},
                {id: 'promptpay', label: 'QR พร้อมเพย์'},
                {id: 'split', label: 'เงินสด+QR'},
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filter === item.id
                    ? 'bg-white text-[#00883D] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาเลขที่รายการ / หมายเหตุ"
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:border-[#00B14F] focus:outline-none"
              />
            </div>

            {transactions.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-display font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">ดาวน์โหลด</span>
                </button>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="h-9 px-3 rounded-xl border border-rose-200 hover:bg-rose-50 text-xs font-display font-semibold text-rose-600 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">ล้างประวัติ</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmClear(false);
                      }}
                      className="h-9 px-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      ยืนยันลบทั้งหมด
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="h-9 px-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-display font-semibold text-sm text-slate-600">
              {transactions.length === 0
                ? 'ยังไม่มีประวัติการรับชำระเงิน'
                : 'ไม่พบรายการที่ตรงกับตัวกรอง'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              เมื่อทำรายการรับชำระเงินในหน้าแรก ข้อมูลจะแสดงที่นี่อัตโนมัติ
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((tx) => (
              <button
                key={tx.id}
                type="button"
                onClick={() => setSelectedTx(tx)}
                className={`w-full py-3 px-2 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer rounded-xl border ${
                  tx.method === 'cash'
                    ? 'bg-emerald-50/70 hover:bg-emerald-100 border-emerald-200'
                    : tx.method === 'promptpay'
                      ? 'bg-blue-50/70 hover:bg-blue-100 border-blue-200'
                      : 'bg-violet-50/70 hover:bg-violet-100 border-violet-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    tx.method === 'cash'
                      ? 'bg-emerald-600 text-white'
                      : tx.method === 'promptpay'
                        ? 'bg-[#0052A5] text-white'
                        : 'bg-violet-600 text-white'
                  }`}>
                    {tx.method === 'cash' ? (
                      <Banknote className="w-5 h-5" />
                    ) : tx.method === 'promptpay' ? (
                      <QrCode className="w-5 h-5" />
                    ) : (
                      <Split className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono-tabular font-bold text-sm text-[#1A1D1F]">
                        {tx.receiptNo}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs font-medium text-slate-600">
                        {getPaymentMethodLabel(tx.method)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2 truncate">
                      <span>{formatThaiDateTime(tx.createdAt)}</span>
                      {tx.note && (
                        <>
                          <span>·</span>
                          <span className="text-slate-500 truncate">{tx.note}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className={`font-mono-tabular font-bold text-base ${
                    tx.method === 'cash'
                      ? 'text-emerald-700'
                      : tx.method === 'promptpay'
                        ? 'text-[#0052A5]'
                        : 'text-violet-700'
                  }`}>
                    {formatBaht(tx.totalAmount)}
                  </p>
                  {tx.method === 'split' && (
                    <p className="text-[11px] font-mono-tabular text-slate-500">
                      สด {formatBaht(tx.cashPart, false)} / QR {formatBaht(tx.qrAmount, false)}
                    </p>
                  )}
                  {tx.method === 'cash' && tx.changeAmount > 0 && (
                    <p className="text-[11px] font-mono-tabular text-slate-500">
                      ทอน {formatBaht(tx.changeAmount, false)}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {exportOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" role="dialog" aria-modal="true" aria-label="ส่งออกรายงาน">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#1A1D1F]">ดาวน์โหลดรายงาน</h3>
              <button type="button" onClick={() => setExportOpen(false)} className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer" aria-label="ปิด">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                  ตั้งแต่วันที่
                  <input type="date" value={reportFrom} max={reportTo || undefined} onChange={(e) => setReportFrom(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm text-slate-800" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                  ถึงวันที่
                  <input type="date" value={reportTo} min={reportFrom || undefined} onChange={(e) => setReportTo(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm text-slate-800" />
                </label>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">ข้อมูลที่ต้องการส่งออก</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setReportScope('summary')} className={`rounded-xl border p-3 text-left ${reportScope === 'summary' ? 'border-[#00B14F] bg-emerald-50 text-[#00883D]' : 'border-slate-200 text-slate-600'}`}>
                    <span className="block text-sm font-bold">เฉพาะสรุปรายได้</span>
                    <span className="block text-[11px] mt-1">ยอดรวมและช่องทางชำระ</span>
                  </button>
                  <button type="button" onClick={() => setReportScope('all')} className={`rounded-xl border p-3 text-left ${reportScope === 'all' ? 'border-[#00B14F] bg-emerald-50 text-[#00883D]' : 'border-slate-200 text-slate-600'}`}>
                    <span className="block text-sm font-bold">ประวัติบิลทั้งหมด</span>
                    <span className="block text-[11px] mt-1">สรุปพร้อมรายละเอียดบิล</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button type="button" disabled={exportBusy} onClick={() => handleReportExport('pdf')} className="h-12 rounded-xl bg-[#B91C1C] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                  <Download className="w-4 h-4" /> บันทึก PDF
                </button>
                <button type="button" disabled={exportBusy} onClick={() => handleReportExport('xlsx')} className="h-12 rounded-xl bg-[#00883D] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                  <Download className="w-4 h-4" /> บันทึก Excel
                </button>
              </div>
              <p className="text-[11px] text-slate-400 text-center">ใช้ข้อมูลบิลจริงที่บันทึกใน POS-7 เท่านั้น</p>
            </div>
          </div>
        </div>
      )}

      {selectedTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#1A1D1F]">
                รายละเอียดใบเสร็จ {selectedTx.receiptNo}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">วันที่และเวลา</span>
                <span className="font-medium text-slate-800">
                  {formatThaiDateTime(selectedTx.createdAt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ช่องทางชำระเงิน</span>
                <span className="font-semibold text-[#1A1D1F]">
                  {getPaymentMethodLabel(selectedTx.method)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <span className="text-slate-600 font-medium">ยอดรวมสุทธิ</span>
                <span className="font-mono-tabular font-bold text-lg text-[#00B14F]">
                  {formatBaht(selectedTx.totalAmount)}
                </span>
              </div>
              {selectedTx.cashPart > 0 && (
                <div className="flex justify-between text-xs text-slate-600">
                  <span>ยอดชำระด้วยเงินสด</span>
                  <span className="font-mono-tabular font-semibold">{formatBaht(selectedTx.cashPart)}</span>
                </div>
              )}
              {selectedTx.qrAmount > 0 && (
                <div className="flex justify-between text-xs text-slate-600">
                  <span>ยอดชำระด้วย QR พร้อมเพย์</span>
                  <span className="font-mono-tabular font-semibold">{formatBaht(selectedTx.qrAmount)}</span>
                </div>
              )}
              {selectedTx.method === 'cash' && (
                <>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>รับเงินสดมา</span>
                    <span className="font-mono-tabular">{formatBaht(selectedTx.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold text-[#00B14F]">
                    <span>เงินทอน</span>
                    <span className="font-mono-tabular">{formatBaht(selectedTx.changeAmount)}</span>
                  </div>
                </>
              )}
              {selectedTx.note && (
                <div className="flex justify-between text-xs pt-2 border-t border-slate-100">
                  <span className="text-slate-500">หมายเหตุ</span>
                  <span className="text-slate-800">{selectedTx.note}</span>
                </div>
              )}

              <div className="pt-4 grid grid-cols-2 gap-2">
                <button type="button" disabled={receiptBusy} onClick={() => handleReceiptExport(false)} className="h-10 rounded-xl bg-[#00883D] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50">
                  <Download className="w-4 h-4" /> บันทึกใบเสร็จ
                </button>
                <button type="button" disabled={receiptBusy} onClick={() => handleReceiptExport(true)} className="h-10 rounded-xl bg-[#0052A5] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50">
                  <Share2 className="w-4 h-4" /> แชร์ไฟล์
                </button>
                <button type="button" onClick={() => { onDeleteOne(selectedTx.id); setSelectedTx(null); }} className="h-10 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-display font-semibold cursor-pointer">
                  ลบบิลนี้
                </button>
                <button type="button" onClick={() => setSelectedTx(null)} className="h-10 rounded-xl bg-[#00B14F] text-white font-display font-semibold text-sm cursor-pointer">
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
