import React, {useMemo, useState} from 'react';
import {ArrowLeft, Delete, Calculator as CalculatorIcon, RotateCcw} from 'lucide-react';

const STORAGE_KEY = 'pos7_standalone_calculator_v1';
type Operator = '+' | '−' | '×' | '÷';

function calculate(expression: string): number | null {
  const normalized = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s/g, '');
  if (!normalized || !/^[0-9.+*/-]+$/.test(normalized)) return null;
  const tokens = normalized.match(/(?:\d+\.?\d*|\.\d+|[+*/-])/g);
  if (!tokens || tokens.join('') !== normalized) return null;
  const values: number[] = [];
  const ops: string[] = [];
  const precedence = (op: string) => (op === '+' || op === '-' ? 1 : 2);
  const apply = () => {
    const op = ops.pop();
    const b = values.pop();
    const a = values.pop();
    if (op == null || a == null || b == null) return false;
    if (op === '+') values.push(a + b);
    else if (op === '-') values.push(a - b);
    else if (op === '*') values.push(a * b);
    else if (op === '/') { if (b === 0) return false; values.push(a / b); }
    return true;
  };
  let expectNumber = true;
  for (const token of tokens) {
    if (/^(?:\d+\.?\d*|\.\d+)$/.test(token)) {
      if (!expectNumber) return null;
      values.push(Number(token)); expectNumber = false;
    } else {
      if (expectNumber) {
        if (token === '-' && values.length === 0) { values.push(0); }
        else return null;
      }
      while (ops.length && precedence(ops[ops.length - 1]) >= precedence(token)) if (!apply()) return null;
      ops.push(token); expectNumber = true;
    }
  }
  if (expectNumber) return null;
  while (ops.length) if (!apply()) return null;
  return values.length === 1 && Number.isFinite(values[0]) ? values[0] : null;
}

function loadSaved(): {expression: string; history: string[]} {
  try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); return {expression: typeof value.expression === 'string' ? value.expression : '0', history: Array.isArray(value.history) ? value.history : []}; }
  catch { return {expression: '0', history: []}; }
}

export const CalculatorView: React.FC<{onBack: () => void}> = ({onBack}) => {
  const [saved, setSaved] = useState(loadSaved);
  const {expression, history} = saved;
  const result = useMemo(() => calculate(expression), [expression]);
  const persist = (next: {expression: string; history: string[]}) => { setSaved(next); try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ } };
  const append = (value: string) => {
    let next = expression;
    if (/^[+−×÷]$/.test(value)) {
      if (/[+−×÷]$/.test(next)) next = next.slice(0, -1);
      if (next === '0' && value !== '−') return;
      next += value;
    } else if (value === '.') {
      const current = next.split(/[+−×÷]/).pop() || '';
      if (current.includes('.')) return;
      next = next === '0' ? '0.' : next + '.';
    } else next = next === '0' ? value : next + value;
    persist({...saved, expression: next});
  };
  const clear = () => persist({...saved, expression: '0'});
  const backspace = () => persist({...saved, expression: expression.length > 1 ? expression.slice(0, -1) : '0'});
  const equals = () => { if (result == null) return; const line = `${expression} = ${Number(result.toFixed(8))}`; persist({expression: String(Number(result.toFixed(8))), history: [line, ...history].slice(0, 12)}); };
  const keys = ['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','=','+'];
  return <section className="w-full max-w-xl mx-auto flex flex-col gap-4">
    <div className="flex items-center justify-between gap-3">
      <button onClick={onBack} className="h-10 px-3 rounded-xl bg-white border border-slate-200 flex items-center gap-2 font-bold text-sm"><ArrowLeft className="w-4 h-4 text-emerald-600"/>กลับหน้าคิดเงิน</button>
      <div className="flex items-center gap-2 text-violet-700 font-extrabold"><CalculatorIcon className="w-5 h-5"/>เครื่องคิดเลข</div>
    </div>
    <div className="rounded-2xl border-2 border-violet-500 bg-white shadow-sm overflow-hidden">
      <div className="bg-violet-600 text-white px-4 py-3 font-bold">สมการและผลลัพธ์</div>
      <div className="p-5 min-h-32 flex flex-col items-end justify-center gap-2">
        <div className="text-slate-500 text-xl sm:text-2xl font-semibold break-all text-right">{expression}</div>
        <div className="text-slate-900 text-4xl sm:text-5xl font-black tabular-nums break-all text-right">{result == null ? '—' : Number(result.toFixed(8)).toLocaleString('en-US')}</div>
      </div>
    </div>
    <div className="grid grid-cols-4 gap-2">
      {keys.map((key) => <button key={key} onClick={() => key === '=' ? equals() : append(key)} className={`h-16 rounded-2xl border font-extrabold text-2xl shadow-sm active:scale-[.98] ${key === '=' ? 'bg-violet-600 border-violet-700 text-white' : /^[+−×÷]$/.test(key) ? 'bg-violet-50 border-violet-200 text-violet-700' : 'bg-white border-slate-200 text-slate-900'}`}>{key}</button>)}
      <button onClick={backspace} className="col-span-2 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold flex items-center justify-center gap-2"><Delete className="w-4 h-4"/>ลบตัวล่าสุด</button>
      <button onClick={clear} className="col-span-2 h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold flex items-center justify-center gap-2"><RotateCcw className="w-4 h-4"/>ล้างค่า</button>
    </div>
    {history.length > 0 && <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="font-bold text-slate-700 mb-2">ประวัติการคำนวณ</div><div className="space-y-2">{history.map((item, i) => <div key={`${item}-${i}`} className="text-right font-mono text-slate-600 border-b border-slate-100 pb-2">{item}</div>)}</div></div>}
  </section>;
};
