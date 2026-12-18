import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pencil, Repeat, Search, Trash2 } from 'lucide-react';
import type { CurrencyCode, ExpenseCategory, ExpenseTransaction } from '../types/wallet';
import { CATEGORY_MAP } from '../utils/analytics';
import { formatMoney, formatShortDate } from '../utils/formatters';

interface TransactionListProps {
  transactions: ExpenseTransaction[];
  currency: CurrencyCode;
  selectedCategory: ExpenseCategory | null;
  onDelete: (id: number) => void;
  onEdit?: (tx: ExpenseTransaction) => void;
}

export function TransactionList({
  transactions,
  currency,
  selectedCategory,
  onDelete,
  onEdit,
}: TransactionListProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (selectedCategory && tx.category !== selectedCategory) return false;
      if (!q) return true;
      const catLabel = CATEGORY_MAP[tx.category]?.label.toLowerCase() ?? '';
      return (
        tx.title.toLowerCase().includes(q) ||
        catLabel.includes(q) ||
        tx.paymentMode.toLowerCase().includes(q)
      );
    });
  }, [transactions, selectedCategory, query]);

  return (
    <section className="glass-card rounded-3xl p-5">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-white">Spending Ledger</h2>
          <p className="text-xs text-[#94A3B8]">
            {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'} stored locally
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative mb-3.5">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search merchant, category, UPI/Card..."
          className="w-full rounded-2xl border border-white/8 bg-white/[0.04] py-2.5 pr-4 pl-10 text-xs text-white placeholder-[#64748B] outline-none transition-colors focus:border-[#2DD4BF]/50"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 py-8 text-center text-xs text-[#64748B]">
          No spending entries match this filter.
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {filtered.map((tx) => {
              const meta = CATEGORY_MAP[tx.category] ?? CATEGORY_MAP.other;
              return (
                <motion.div
                  key={tx.id ?? tx.createdAt}
                  layout
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -30, scale: 0.95 }}
                  transition={{ duration: 0.25 }}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3 transition-colors hover:bg-white/[0.05]"
                >
                  <button
                    type="button"
                    onClick={() => onEdit?.(tx)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg"
                      style={{ backgroundColor: meta.bgTint }}
                    >
                      {meta.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-white">{tx.title}</p>
                        {tx.isRecurring && (
                          <Repeat className="h-3 w-3 shrink-0 text-[#38BDF8]" aria-label="Recurring" />
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#94A3B8]">
                        <span>{meta.label}</span>
                        <span>•</span>
                        <span>{formatShortDate(tx.date)}</span>
                        <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] text-[#CBD5E1]">
                          {tx.paymentMode}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className="mr-1 text-sm font-bold text-white tabular-nums">
                      -{formatMoney(tx.amount, currency)}
                    </span>
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(tx)}
                        aria-label="Edit transaction"
                        title="Edit amount or details"
                        className="cursor-pointer rounded-xl p-1.5 text-[#94A3B8] transition-colors hover:bg-[#2DD4BF]/15 hover:text-[#2DD4BF]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {tx.id !== undefined && (
                      <button
                        type="button"
                        onClick={() => onDelete(tx.id!)}
                        aria-label="Delete transaction"
                        title="Remove entry"
                        className="cursor-pointer rounded-xl p-1.5 text-[#64748B] transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
