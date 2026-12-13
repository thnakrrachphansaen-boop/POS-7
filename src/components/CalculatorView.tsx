import React, {useMemo, useState} from 'react';
import {ArrowLeft, Calculator as CalculatorIcon} from 'lucide-react';
import {playClearBeep, playKeypadBeep} from '../utils/sound';
function calculate(expression: string): number | null {
 const s=expression.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\s/g,'');
 if(!s||!/^[0-9.+*/-]+$/.test(s)) return null;
 const t=s.match(/(?:\d+\.?\d*|\.\d+|[+*/-])/g); if(!t||t.join('')!==s)return null;
 const v:number[]=[],o:string[]=[]; const prec=(x:string)=>x==='+'||x==='-'?1:2;
 const apply=()=>{const op=o.pop(),b=v.pop(),a=v.pop();if(op==null||a==null||b==null)return false;
 if(op==='+')v.push(a+b);else if(op==='-')v.push(a-b);else if(op==='*')v.push(a*b);else if(op==='/'){if(b===0)return false;v.push(a/b);}return true;};
 let expect=true; for(const x of t){if(/^(?:\d+\.?\d*|\.\d+)$/.test(x)){if(!expect)return null;v.push(Number(x));expect=false;}else{if(expect){if(x==='-'&&v.length===0)v.push(0);else return null;}while(o.length&&prec(o[o.length-1])>=prec(x))if(!apply())return null;o.push(x);expect=true;}}
 if(expect)return null;while(o.length)if(!apply())return null;return v.length===1&&Number.isFinite(v[0])?v[0]:null;
}
const fmt=(n:number)=>Number(n.toFixed(8)).toLocaleString('en-US',{maximumFractionDigits:8});
export const CalculatorView:React.FC<{onBack:()=>void;soundEnabled?:boolean}>=({onBack,soundEnabled=true})=>{
 const [expression,setExpression]=useState('0');const [evaluated,setEvaluated]=useState(false);const result=useMemo(()=>calculate(expression),[expression]);
 const append=(key:string)=>{const op=/^[+−×÷]$/.test(key);let next=expression;if(evaluated){next=op&&result!=null?String(Number(result.toFixed(8))):'0';setEvaluated(false);}
 if(op){if(/[+−×÷]$/.test(next))next=next.slice(0,-1);if(next==='0'&&key!=='−')return;next+=key;}
 else if(key==='.'){const cur=next.split(/[+−×÷]/).pop()||'';if(cur.includes('.'))return;next=next==='0'?'0.':next+'.';}
 else next=next==='0'?key:next+key;setExpression(next);};
 const clear=()=>{setExpression('0');setEvaluated(false);};const del=()=>{setExpression(expression.length>1?expression.slice(0,-1):'0');setEvaluated(false);};
 const equal=()=>{if(result!=null){setExpression(fmt(result).replace(/,/g,''));setEvaluated(true);}};
 const toggleSign=()=>{const parts=expression.split(/([+−×÷])/);const last=parts[parts.length-1];if(!last)return;parts[parts.length-1]=last.startsWith('-')?last.slice(1):'-'+last;setExpression(parts.join(''));setEvaluated(false);};
 const percent=()=>{const parts=expression.split(/([+−×÷])/);const last=Number(parts[parts.length-1]);if(Number.isFinite(last)){parts[parts.length-1]=String(last/100);setExpression(parts.join(''));setEvaluated(false);}};
 const keys=['AC','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','='];
 const handleKeyPress=(key:string)=>{if(key==='AC')playClearBeep(soundEnabled);else playKeypadBeep(soundEnabled);if(key==='AC')clear();else if(key==='±')toggleSign();else if(key==='%')percent();else if(key==='=')equal();else append(key);};
 return <section className="w-full max-w-xl mx-auto min-h-full flex flex-col gap-3 sm:gap-4">
 <div className="flex items-center justify-between shrink-0"><div className="flex items-center gap-2 text-slate-800 font-extrabold"><CalculatorIcon className="w-5 h-5"/>เครื่องคิดเลข</div><span className="text-xs text-slate-500">คำนวณแบบเรียลไทม์</span></div>
 <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden shrink-0"><div className="bg-slate-900 text-white px-4 py-2.5 font-bold text-sm">เครื่องคิดเลข</div><div className="px-4 py-5 min-h-32 sm:min-h-40 flex flex-col items-end justify-center gap-2"><div className="w-full min-h-7 text-slate-500 text-lg sm:text-2xl font-semibold break-all text-right">{expression}</div><div aria-live="polite" className="w-full text-slate-900 text-4xl sm:text-5xl font-black tabular-nums break-all text-right">{result==null?'—':fmt(result)}</div></div></div>
 <div className="grid grid-cols-4 gap-2 sm:gap-3">{keys.map(k=><button key={k} type="button" onClick={()=>handleKeyPress(k)} className={'min-w-0 h-[clamp(58px,9dvh,78px)] rounded-full border font-extrabold text-xl sm:text-2xl shadow-sm active:scale-[.96] touch-manipulation '+(k==='0'?'col-span-2 ':'')+(k==='='?'bg-[#00B14F] border-[#00883D] text-white':k==='AC'||k==='±'||k==='%'?'bg-slate-200 border-slate-300 text-slate-800':/^[+−×÷]$/.test(k)?'bg-[#E8F5EC] border-[#D2E8D8] text-[#00883D]':'bg-white border-slate-200 text-slate-900')}>{k}</button>)}</div>
 <div className="mt-auto flex justify-end"><button type="button" onClick={() => { playKeypadBeep(soundEnabled); onBack(); }} className="h-12 px-5 rounded-full bg-[#00B14F] text-white border border-[#00883D] flex items-center gap-2 font-bold text-sm"><ArrowLeft className="w-4 h-4"/>กลับหน้าคิดเงิน</button></div></section>;
};
