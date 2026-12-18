import { useState } from 'react';
import { motion } from 'framer-motion';
import type { CurrencyCode, ExpenseCategory } from '../types/wallet';
import type { MonthSummary } from '../utils/analytics';
import { formatMoney } from '../utils/formatters';

interface SpendingChartsProps {
  summary: MonthSummary;
  currency: CurrencyCode;
  onSelectCategory?: (category: ExpenseCategory | null) => void;
}

export function SpendingCharts({ summary, currency, onSelectCategory }: SpendingChartsProps) {
  const [activeCat, setActiveCat] = useState<ExpenseCategory | null>(null);

  const size = 160;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Build SVG donut segments
  let cumulativePercent = 0;
  const segments = summary.categoryTotals.map((item) => {
    const startPercent = cumulativePercent;
    const fraction = summary.totalSpent > 0 ? item.amount / summary.totalSpent : 0;
    cumulativePercent += fraction;
    return {
      ...item,
      fraction,
      dashArray: `${fraction * circumference} ${circumference}`,
      dashOffset: -startPercent * circumference,
    };
  });

  const activeData = activeCat
    ? summary.categoryTotals.find((c) => c.category.id === activeCat)
    : null;

  const maxDaily = Math.max(1, ...summary.dailySeries.map((d) => d.amount));

  const handleToggleCategory = (catId: ExpenseCategory) => {
    const next = activeCat === catId ? null : catId;
    setActiveCat(next);
    onSelectCategory?.(next);
  };

  return (
    <div className="space-y-4">
      {/* Category Donut Breakdown */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="glass-card relative overflow-hidden rounded-3xl p-5"
      >
        <div className="amber-glow-bg pointer-events-none absolute inset-0" />
        <div className="relative z-10">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-white">Where Your Money Went</h2>
              <p className="text-xs text-[#94A3B8]">Tap any item to filter your spending list</p>
            </div>
            {activeCat && (
              <button
                onClick={() => handleToggleCategory(activeCat)}
                className="cursor-pointer rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-[#2DD4BF]"
              >
                Show All
              </button>
            )}
          </div>

          {summary.categoryTotals.length === 0 ? (
            <div className="flex h-40 items-center justify-center rounded-2xl border border-dashed border-white/10 text-xs text-[#64748B]">
              Add money spent to see where your salary goes
            </div>
          ) : (
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              {/* Donut SVG */}
              <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
                <svg width={size} height={size} className="-rotate-90">
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth={strokeWidth}
                  />
                  {segments.map((seg) => {
                    const isSelected = activeCat === seg.category.id;
                    const dimmed = activeCat !== null && !isSelected;
                    return (
                      <motion.circle
                        key={seg.category.id}
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={seg.category.color}
                        strokeWidth={isSelected ? strokeWidth + 3 : strokeWidth}
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: dimmed ? 0.28 : 1 }}
                        transition={{ duration: 0.35 }}
                        className="cursor-pointer"
                        onClick={() => handleToggleCategory(seg.category.id)}
                      />
                    );
                  })}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                  <span className="text-[11px] text-[#94A3B8]">
                    {activeData ? activeData.category.label : 'Total Spent'}
                  </span>
                  <span className="font-display mt-0.5 text-sm font-bold text-white tabular-nums">
                    {formatMoney(activeData ? activeData.amount : summary.totalSpent, currency)}
                  </span>
                  {activeData && (
                    <span className="mt-0.5 text-[10px] font-semibold text-[#2DD4BF]">
                      {activeData.percent}% of spend
                    </span>
                  )}
                </div>
              </div>

              {/* Legend List */}
              <div className="w-full flex-1 space-y-2">
                {summary.categoryTotals.slice(0, 6).map((item) => {
                  const isSelected = activeCat === item.category.id;
                  return (
                    <button
                      key={item.category.id}
                      onClick={() => handleToggleCategory(item.category.id)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-left transition-colors ${
                        isSelected
                          ? 'border border-[#2DD4BF]/40 bg-[#2DD4BF]/10'
                          : 'border border-transparent hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.category.color }}
                        />
                        <span className="text-xs font-medium text-white">
                          {item.category.emoji} {item.category.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs tabular-nums">
                        <span className="text-[#94A3B8]">{item.percent}%</span>
                        <span className="font-semibold text-white">
                          {formatMoney(item.amount, currency)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </motion.section>

      {/* Daily Spend Pulse Bar Chart */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.06 }}
        className="glass-card rounded-3xl p-5"
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-bold text-white">Money Spent Each Day</h3>
            <p className="text-[11px] text-[#94A3B8]">
              Average {formatMoney(summary.dailyAverageSpend, currency)}/day • {summary.noSpendDays} days with ₹0 spent
            </p>
          </div>
        </div>

        <div className="flex h-24 items-end gap-[3px] pt-2">
          {summary.dailySeries.map((point) => {
            const heightPct = point.amount > 0 ? Math.max(10, Math.round((point.amount / maxDaily) * 100)) : 4;
            const isSpike = point.amount > summary.dailySafeLimit && summary.dailySafeLimit > 0;
            return (
              <div
                key={point.day}
                title={`Day ${point.day}: ${formatMoney(point.amount, currency)}`}
                className="group relative flex h-full flex-1 flex-col items-center justify-end"
              >
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${heightPct}%` }}
                  transition={{ duration: 0.5, delay: point.day * 0.01 }}
                  className="w-full rounded-t-sm"
                  style={{
                    backgroundColor:
                      point.amount === 0
                        ? 'rgba(255,255,255,0.06)'
                        : isSpike
                          ? '#F59E0B'
                          : '#2DD4BF',
                  }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-[#64748B] tabular-nums">
          <span>Day 1</span>
          <span>Day 15</span>
          <span>Day {summary.daysInMonth}</span>
        </div>
      </motion.section>
    </div>
  );
}
