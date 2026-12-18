import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Pencil } from 'lucide-react';
import type { CurrencyCode, WalletSettings } from '../types/wallet';
import type { MonthSummary } from '../utils/analytics';
import { formatMoney } from '../utils/formatters';

interface BucketSplitCardProps {
  summary: MonthSummary;
  settings: WalletSettings;
  currency: CurrencyCode;
  onUpdateSettings?: (patch: Partial<WalletSettings>) => Promise<void>;
}

export function BucketSplitCard({
  summary,
  settings,
  currency,
  onUpdateSettings,
}: BucketSplitCardProps) {
  const [editingSplit, setEditingSplit] = useState(false);

  const needsCap = Math.round((summary.totalSalary * settings.splitNeeds) / 100);
  const wantsCap = Math.round((summary.totalSalary * settings.splitWants) / 100);
  const savingsCap = Math.round((summary.totalSalary * settings.splitSavings) / 100);
  const actualProjectedSavings = Math.max(0, summary.projectedSavings);

  const handleSplitChange = async (needs: number, wants: number) => {
    if (!onUpdateSettings) return;
    const clampedNeeds = Math.max(10, Math.min(80, needs));
    const clampedWants = Math.max(5, Math.min(90 - clampedNeeds, wants));
    const savings = Math.max(5, 100 - clampedNeeds - clampedWants);
    await onUpdateSettings({
      splitNeeds: clampedNeeds,
      splitWants: clampedWants,
      splitSavings: savings,
    });
  };

  const buckets = [
    {
      label: `Daily Needs (${settings.splitNeeds}%)`,
      spent: summary.needsSpent,
      cap: needsCap,
      color: '#2DD4BF',
      hint: 'Rent, food, bills, health',
    },
    {
      label: `Extra Spending (${settings.splitWants}%)`,
      spent: summary.wantsSpent,
      cap: wantsCap,
      color: '#F59E0B',
      hint: 'Shopping, outings, plans',
    },
    {
      label: `Target to Save (${settings.splitSavings}%)`,
      spent: actualProjectedSavings,
      cap: savingsCap,
      color: '#34D399',
      hint: 'Expected savings this month',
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
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-white">How Your Salary Is Divided</h2>
          <p className="text-xs text-[#94A3B8]">
            Plan: {settings.splitNeeds}% Needs • {settings.splitWants}% Extra • {settings.splitSavings}% Save
          </p>
        </div>

        {onUpdateSettings && (
          <button
            type="button"
            onClick={() => setEditingSplit(!editingSplit)}
            className="glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#2DD4BF] hover:bg-white/10"
          >
            {editingSplit ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Done
              </>
            ) : (
              <>
                <Pencil className="h-3 w-3" />
                Edit %
              </>
            )}
          </button>
        )}
      </div>

      {editingSplit && onUpdateSettings && (
        <div className="mb-4 space-y-2.5 rounded-2xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.06] p-3.5">
          <div>
            <div className="flex justify-between text-xs text-white">
              <span>Daily Needs %</span>
              <span className="font-bold text-[#2DD4BF]">{settings.splitNeeds}%</span>
            </div>
            <input
              type="range"
              min={20}
              max={75}
              step={5}
              value={settings.splitNeeds}
              onChange={(e) => void handleSplitChange(Number(e.target.value), settings.splitWants)}
              className="w-full accent-[#2DD4BF]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs text-white">
              <span>Extra Spending %</span>
              <span className="font-bold text-[#F59E0B]">{settings.splitWants}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={60}
              step={5}
              value={settings.splitWants}
              onChange={(e) => void handleSplitChange(settings.splitNeeds, Number(e.target.value))}
              className="w-full accent-[#F59E0B]"
            />
          </div>
          <p className="text-[11px] text-[#CBD5E1]">
            Savings Target automatically adjusts to <strong className="text-emerald-300">{settings.splitSavings}%</strong>.
          </p>
        </div>
      )}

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
