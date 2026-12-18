import { motion } from 'framer-motion';
import type { CurrencyCode, WalletSettings } from '../types/wallet';
import type { MonthSummary } from '../utils/analytics';
import { formatMoney } from '../utils/formatters';

interface BucketSplitCardProps {
  summary: MonthSummary;
  settings: WalletSettings;
  currency: CurrencyCode;
}

export function BucketSplitCard({ summary, settings, currency }: BucketSplitCardProps) {
  const needsCap = Math.round((summary.totalSalary * settings.splitNeeds) / 100);
  const wantsCap = Math.round((summary.totalSalary * settings.splitWants) / 100);
  const savingsCap = Math.round((summary.totalSalary * settings.splitSavings) / 100);
  const actualProjectedSavings = Math.max(0, summary.projectedSavings);

  const buckets = [
    {
      label: `Needs (${settings.splitNeeds}%)`,
      spent: summary.needsSpent,
      cap: needsCap,
      color: '#2DD4BF',
      hint: 'Rent, groceries, bills, health',
    },
    {
      label: `Wants (${settings.splitWants}%)`,
      spent: summary.wantsSpent,
      cap: wantsCap,
      color: '#F59E0B',
      hint: 'Shopping, dining out, apps',
    },
    {
      label: `Savings Target (${settings.splitSavings}%)`,
      spent: actualProjectedSavings,
      cap: savingsCap,
      color: '#34D399',
      hint: 'Projected month-end savings',
      isSavings: true,
    },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.08 }}
      className="glass-card rounded-3xl p-5"
    >
      <div className="mb-3.5 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-white">Salary Flow Allocation</h2>
          <p className="text-xs text-[#94A3B8]">
            Auto-tracked against your {settings.splitNeeds}/{settings.splitWants}/{settings.splitSavings} rule
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        {buckets.map((b) => {
          const ratio = b.cap > 0 ? Math.min(100, Math.round((b.spent / b.cap) * 100)) : 0;
          const over = !b.isSavings && b.cap > 0 && b.spent > b.cap;

          return (
            <div key={b.label} className="space-y-1.5">
              <div className="flex items-baseline justify-between text-xs">
                <div>
                  <span className="font-semibold text-white">{b.label}</span>
                  <span className="ml-2 hidden text-[11px] text-[#64748B] sm:inline">{b.hint}</span>
                </div>
                <div className="tabular-nums font-medium">
                  <span className={over ? 'text-rose-400' : 'text-white'}>
                    {formatMoney(b.spent, currency)}
                  </span>
                  <span className="text-[#64748B]"> / {formatMoney(b.cap, currency)}</span>
                </div>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${ratio}%` }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: over ? '#F43F5E' : b.color,
                    boxShadow: `0 0 12px ${over ? '#F43F5E' : b.color}66`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
