import { motion } from 'framer-motion';
import { ArrowDownLeft, ArrowUpRight, Flame, ShieldCheck, Sparkles } from 'lucide-react';
import type { CurrencyCode } from '../types/wallet';
import type { MonthSummary } from '../utils/analytics';
import { AnimatedNumber } from './AnimatedNumber';

interface SalaryGaugeCardProps {
  summary: MonthSummary;
  currency: CurrencyCode;
  onAddExpense: () => void;
  onAddSalary: () => void;
}

export function SalaryGaugeCard({
  summary,
  currency,
  onAddExpense,
  onAddSalary,
}: SalaryGaugeCardProps) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(100, Math.max(0, summary.spentPercent));
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const isOverBudget = summary.remaining < 0;
  const isCaution = !isOverBudget && pct >= 75;

  const ringColor = isOverBudget
    ? '#F43F5E'
    : isCaution
      ? '#F59E0B'
      : '#2DD4BF';

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card relative overflow-hidden rounded-3xl p-5"
    >
      {/* Ambient radial glows matching reference UI */}
      <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#39A9B9]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-[#F59E0B]/10 blur-3xl" />

      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
            <Sparkles className="h-3 w-3 text-[#2DD4BF]" />
            <span>On-Device Salary Monitor</span>
          </div>

          <p className="text-xs text-[#94A3B8]">Remaining This Month</p>
          <div className="mt-0.5 text-3xl font-extrabold tracking-tight text-white">
            <AnimatedNumber value={summary.remaining} currency={currency} />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2DD4BF]/10 px-2.5 py-1 font-medium text-[#2DD4BF]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Safe/day: <AnimatedNumber value={summary.dailySafeLimit} currency={currency} />
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1 text-[#94A3B8]">
              <Flame className="h-3.5 w-3.5 text-[#F59E0B]" />
              {summary.daysRemaining}d left
            </span>
          </div>
        </div>

        {/* Animated Circular Salary Ring */}
        <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
          <svg className="h-32 w-32 -rotate-90" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="10"
            />
            <motion.circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              style={{
                filter: `drop-shadow(0 0 10px ${ringColor}66)`,
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-xl font-bold text-white tabular-nums">{pct}%</span>
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#94A3B8]">
              Used
            </span>
          </div>
        </div>
      </div>

      {/* Credited vs Spent Strip */}
      <div className="relative z-10 mt-4 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
            <ArrowDownLeft className="h-3.5 w-3.5 text-[#2DD4BF]" />
            <span>Salary Credited</span>
          </div>
          <div className="mt-1 text-base font-bold text-white">
            <AnimatedNumber value={summary.totalSalary} currency={currency} />
          </div>
        </div>

        <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
            <ArrowUpRight className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>Salary Spent</span>
          </div>
          <div className="mt-1 text-base font-bold text-white">
            <AnimatedNumber value={summary.totalSpent} currency={currency} />
          </div>
        </div>
      </div>

      {/* Action Buttons matching Bothalk Pill Style */}
      <div className="relative z-10 mt-4 flex items-center gap-2.5">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onAddExpense}
          className="teal-cta flex-1 cursor-pointer rounded-full px-4 py-2.5 text-sm font-bold transition-shadow hover:shadow-lg"
        >
          + Log Expense
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onAddSalary}
          className="glass-pill cursor-pointer rounded-full px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
        >
          + Credit Salary
        </motion.button>
      </div>
    </motion.section>
  );
}
