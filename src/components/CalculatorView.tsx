import React, {useMemo, useState} from 'react';
import {ArrowLeft, Delete, Calculator as CalculatorIcon, RotateCcw} from 'lucide-react';

const STORAGE_KEY = 'pos7_standalone_calculator_v1';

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
    else if (op === '/') {
      if (b === 0) return false;
      values.push(a / b);
    }
    return true;
  };

  let expectNumber = true;
  for (const token of tokens) {
    if (/^(?:\d+\.?\d*|\.\d+)$/.test(token)) {
      if (!expectNumber) return null;
      values.push(Number(token));
      expectNumber = false;
    } else {
      if (expectNumber) {
        if (token === '-' && values.length === 0) values.push(0);
        else return null;
      }
      while (ops.length && precedence(ops[ops.length - 1]) >= precedence(token)) {
        if (!apply()) return null;
      }
      ops.push(token);
      expectNumber = true;
    }
  }
  if (expectNumber) return null;
  while (ops.length) if (!apply()) return null;
  return values.length === 1 && Number.isFinite(values[0]) ? values[0] : null;
}

function loadSaved(): {expression: string; history: string[]} {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      expression: typeof value.expression === 'string' ? value.expression : '0',
      history: Array.isArray(value.history) ? value.history.slice(0, 12) : [],
    };
  } catch {
    return {expression: '0', history: []};
  }
}

const formatResult = (value: number) => Number(value.toFixed(8)).toLocaleString('en-US', {
  maximumFractionDigits: 8,
});

export const CalculatorView: React.FC<{onBack: () => void}> = ({onBack}) => {
  const [saved, setSaved] = useState(loadSaved);
  const [evaluated, setEvaluated] = useState(false);
  const {expression, history} = saved;
  const result = useMemo(() => calculate(expression), [expression]);

  const persist = (next: {expression: string; history: string[]}) => {
    setSaved(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Keep the calculator usable when storage is unavailable.
    }
  };

  const append = (value: string) => {
    let next = expression;
    const isOperator = /^[+−×÷]$/.test(value);

    if (evaluated) {
      if (isOperator && result != null) next = String(Number(result.toFixed(8)));
      else if (!isOperator) next = '0';
      setEvaluated(false);
    }

    if (isOperator) {
      if (/[+−×÷]$/.test(next)) next = next.slice(0, -1);
      if (next === '0' && value !== '−') return;
      next += value;
    } else if (value === '.') {
      const current = next.split(/[+−×÷]/).pop() || '';
      if (current.includes('.')) return;
      next = next === '0' ? '0.' : next + '.';
    } else {
      next = next === '0' ? value : next + value;
    }
    persist({...saved, expression: next});
  };

  const clear = () => {
    setEvaluated(false);
    persist({...saved, expression: '0'});
  };

  const backspace = () => {
    setEvaluated(false);
    persist({...saved, expression: expression.length > 1 ? expression.slice(0, -1) : '0'});
  };

  const equals = () => {
    if (result == null) return;
    const line = `${expression} = ${formatResult(result)}`;
    persist({...saved, history: [line, ...history].slice(0, 12)});
    setEvaluated(true);
  };

  const keys = ['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','=','+'];

  return (
    <section className="w-full max-w-xl mx-auto min-h-full flex flex-col gap-3 sm:gap-4">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 text-violet-700 font-extrabold text-base sm:text-lg">
          <CalculatorIcon className="w-5 h-5" />
          <span>เครื่องคิดเลข</span>
        </div>
        <span className="text-xs text-slate-500">คำนวณแบบเรียลไทม์</span>
      </div>

      <div className="rounded-2xl border-2 border-violet-500 bg-white shadow-sm overflow-hidden shrink-0">
        <div className="bg-violet-600 text-white px-4 py-2.5 font-bold text-sm">สมการและผลลัพธ์</div>
        <div className="px-4 py-4 sm:px-5 sm:py-5 min-h-28 sm:min-h-36 flex flex-col items-end justify-center gap-2">
          <div className="w-full min-h-7 text-slate-500 text-lg sm:text-2xl font-semibold break-all text-right tabular-nums">
            {expression}{result != null ? ' =' : ''}
          </div>
          <div aria-live="polite" className="w-full text-slate-900 text-4xl sm:text-5xl font-black tabular-nums break-all text-right leading-tight">
            {result == null ? '—' : formatResult(result)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {keys.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => key === '=' ? equals() : append(key)}
            className={`min-w-0 h-[clamp(48px,8.2dvh,68px)] rounded-xl sm:rounded-2xl border font-extrabold text-xl sm:text-2xl shadow-sm active:scale-[.97] transition-transform touch-manipulation ${key === '=' ? 'bg-violet-600 border-violet-700 text-white' : /^[+−×÷]$/.test(key) ? 'bg-violet-50 border-violet-200 text-violet-700' : 'bg-white border-slate-200 text-slate-900'}`}
          >
            {key}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 shrink-0">
        <button type="button" onClick={backspace} className="h-11 sm:h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold flex items-center justify-center gap-2 active:scale-[.98]">
          <Delete className="w-4 h-4" />ลบตัวล่าสุด
        </button>
        <button type="button" onClick={clear} className="h-11 sm:h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold flex items-center justify-center gap-2 active:scale-[.98]">
          <RotateCcw className="w-4 h-4" />ล้างค่า
        </button>
      </div>

      {history.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-3 shrink-0 max-h-28 overflow-y-auto">
          <div className="font-bold text-slate-700 text-sm mb-2">ประวัติการคำนวณ</div>
          <div className="space-y-1.5">
            {history.map((item, index) => (
              <div key={`${item}-${index}`} className="text-right text-sm font-mono text-slate-600 border-b border-slate-100 pb-1.5">{item}</div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto pt-1 pb-1 flex justify-end shrink-0">
        <button type="button" onClick={onBack} className="h-11 px-4 rounded-xl bg-[#00B14F] hover:bg-[#009944] text-white border border-[#00883D] shadow-sm flex items-center justify-center gap-2 font-bold text-sm active:scale-[.98]">
          <ArrowLeft className="w-4 h-4" />
          กลับหน้าคิดเงิน
        </button>
      </div>
    </section>
  );
};
