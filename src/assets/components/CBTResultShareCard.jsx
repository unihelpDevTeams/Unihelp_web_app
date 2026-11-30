import React from 'react';
import { ArrowRight, BookOpenCheck, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

export const CBT_RESULT_POST_PREFIX = 'UNIHELP_CBT_RESULT_V1:';

export const encodeCbtResultPost = (result) => `${CBT_RESULT_POST_PREFIX}${JSON.stringify(result || {})}`;

export const decodeCbtResultPost = (content) => {
  if (typeof content !== 'string' || !content.startsWith(CBT_RESULT_POST_PREFIX)) return null;
  try {
    return JSON.parse(content.slice(CBT_RESULT_POST_PREFIX.length));
  } catch (_error) {
    return null;
  }
};

const readinessLabel = (percentage) => {
  if (percentage >= 80) return 'EXAM READY';
  if (percentage >= 50) return 'BUILDING MOMENTUM';
  return 'TIME TO LEVEL UP';
};

export default function CBTResultShareCard({ result = {}, compact = false }) {
  const percentage = Math.max(0, Math.min(100, Number(result.percentage) || 0));
  const score = Math.max(0, Number(result.score) || 0);
  const total = Math.max(0, Number(result.total) || 0);
  const stats = [
    { label: 'CORRECT', value: result.correct ?? score, color: 'text-lime-200' },
    { label: 'MISSED', value: result.incorrect ?? 0, color: 'text-orange-200' },
    { label: 'SKIPPED', value: result.skipped ?? 0, color: 'text-amber-200' },
  ];

  return (
    <Link to="/cbt-practice" className="block no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500" aria-label={`Open CBT practice from this ${percentage}% readiness result`}>
    <article className={`w-full overflow-hidden rounded-[20px] bg-[#123a35] text-white shadow-xl ${compact ? 'max-w-[360px]' : 'max-w-[590px]'}`} aria-label={`CBT practice result: ${percentage}% readiness`}>
      <div className="h-1.5 bg-[#f2be5c]" />
      <div className={`relative isolate overflow-hidden bg-gradient-to-br from-[#123a35] via-[#0d6157] to-[#087b70] ${compact ? 'p-4' : 'p-5 sm:p-6'}`}>
        <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full border-[22px] border-white/5" />
        <div className="relative flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#b9f27d] text-[#123a35]"><BookOpenCheck size={18} /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black tracking-[0.12em]">UNIHELP</p>
            <p className="text-[8px] font-extrabold tracking-[0.16em] text-emerald-100/80">CBT PRACTICE / READINESS CHECK</p>
          </div>
          <span className="rounded-full border border-white/25 px-2.5 py-1 text-[8px] font-black tracking-wider text-emerald-50">● PRACTICE</span>
        </div>

        <div className="relative mt-6 flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-black tracking-[0.16em] text-lime-200">{readinessLabel(percentage)}</p>
            <h2 className={`mt-1 font-black leading-[1.05] ${compact ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>Your exam<br />readiness</h2>
            {result.candidate ? <p className="mt-2 truncate text-[9px] font-black tracking-[0.08em] text-lime-200">PRACTICE BY {String(result.candidate).toUpperCase()}</p> : null}
            <p className="mt-1 line-clamp-2 text-xs font-semibold text-emerald-50/90">{result.course || 'Practice paper'}</p>
          </div>
          <div className="grid h-24 w-24 shrink-0 place-content-center rounded-full border-[6px] border-lime-200 border-r-white/25 bg-[#062d28]/30 text-center">
            <span className="text-2xl font-black">{percentage}%</span>
            <span className="text-[8px] font-black tracking-wider text-emerald-100">READY</span>
          </div>
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-lime-200" style={{ width: `${percentage}%` }} /></div>
        <p className="mt-1.5 text-[10px] font-bold text-emerald-50/90">{score} / {total} questions correct{result.time ? `  ·  ${result.time}` : ''}</p>

        <div className="mt-4 flex border-t border-white/15 pt-3">
          {stats.map((item) => <div key={item.label} className="flex-1"><p className={`text-lg font-black ${item.color}`}>{item.value}</p><p className="mt-0.5 text-[8px] font-extrabold tracking-wider text-emerald-50/75">{item.label}</p></div>)}
        </div>
        {result.note ? <p className="mt-3 line-clamp-2 text-xs font-semibold text-white">“{result.note}”</p> : null}
      </div>
      <div className="flex items-center gap-3 bg-[#f5f0dc] px-4 py-3 text-[#173b32]">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#d8edb4]"><Zap size={18} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black">Know your level before exam day.</p>
          <p className="mt-0.5 text-[9px] font-semibold leading-4 text-[#53695e]">Practice a paper and find out how ready you are.</p>
        </div>
        <ArrowRight className="shrink-0 text-[#e25e3e]" size={22} />
      </div>
    </article>
    </Link>
  );
}