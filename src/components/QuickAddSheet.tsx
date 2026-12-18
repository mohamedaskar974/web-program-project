import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Pencil, Repeat, Trash2, X } from 'lucide-react';
import type {
  BucketType,
  CurrencyCode,
  ExpenseCategory,
  ExpenseTransaction,
  PaymentMode,
  SalaryRecord,
} from '../types/wallet';
import { CATEGORIES_LIST, CATEGORY_MAP } from '../utils/analytics';
import { getCurrencySymbol, todayISO } from '../utils/formatters';

interface QuickAddSheetProps {
  open: boolean;
  initialMode: 'expense' | 'salary';
  monthKey: string;
  currency: CurrencyCode;
  editingTx?: ExpenseTransaction | null;
  editingSalary?: SalaryRecord | null;
  onClose: () => void;
  onSaveExpense: (data: Omit<ExpenseTransaction, 'id' | 'createdAt'>, existingId?: number) => Promise<void>;
  onSaveSalary: (
    data: { amount: number; bonus: number; source: string; creditedDate: string },
    existingId?: number
  ) => Promise<void>;
  onDeleteExpense?: (id: number) => Promise<void>;
  onDeleteSalary?: (id: number) => Promise<void>;
}

const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Card', 'Cash', 'Bank'];

export function QuickAddSheet({
  open,
  initialMode,
  monthKey,
  currency,
  editingTx,
  editingSalary,
  onClose,
  onSaveExpense,
  onSaveSalary,
  onDeleteExpense,
  onDeleteSalary,
}: QuickAddSheetProps) {
  const [mode, setMode] = useState<'expense' | 'salary'>(initialMode);

  // Expense form state
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [bucket, setBucket] = useState<BucketType>('needs');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [date, setDate] = useState(todayISO());
  const [isRecurring, setIsRecurring] = useState(false);

  // Salary form state
  const [salaryAmount, setSalaryAmount] = useState('');
  const [bonusAmount, setBonusAmount] = useState('');
  const [salarySource, setSalarySource] = useState('Monthly Salary');
  const [creditedDate, setCreditedDate] = useState(todayISO());

  useEffect(() => {
    if (!open) return;
    if (editingTx) {
      setMode('expense');
      setAmount(String(editingTx.amount));
      setTitle(editingTx.title);
      setCategory(editingTx.category);
      setBucket(editingTx.bucket);
      setPaymentMode(editingTx.paymentMode);
      setDate(editingTx.date);
      setIsRecurring(editingTx.isRecurring);
    } else if (editingSalary) {
      setMode('salary');
      setSalaryAmount(String(editingSalary.amount));
      setBonusAmount(editingSalary.bonus ? String(editingSalary.bonus) : '');
      setSalarySource(editingSalary.source);
      setCreditedDate(editingSalary.creditedDate);
    } else {
      setMode(initialMode);
      setAmount('');
      setTitle('');
      setCategory('food');
      setBucket(CATEGORY_MAP.food.defaultBucket);
      setPaymentMode('UPI');
      setDate(todayISO());
      setIsRecurring(false);
      setSalaryAmount('');
      setBonusAmount('');
      setSalarySource('Monthly Salary');
      setCreditedDate(todayISO());
    }
  }, [open, initialMode, editingTx, editingSalary]);

  const symbol = getCurrencySymbol(currency);

  const handleCategoryChange = (cat: ExpenseCategory) => {
    setCategory(cat);
    setBucket(CATEGORY_MAP[cat].defaultBucket);
  };

  const quickAmounts = currency === 'INR' ? [100, 500, 1000, 2500] : [10, 25, 50, 100];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'expense') {
      const num = Number(amount);
      if (!num || num <= 0) return;
      const derivedMonthKey = date.slice(0, 7) || monthKey;
      await onSaveExpense(
        {
          monthKey: derivedMonthKey,
          amount: num,
          category,
          bucket,
          paymentMode,
          title: title.trim() || CATEGORY_MAP[category].label,
          date,
          isRecurring,
        },
        editingTx?.id
      );
      onClose();
    } else {
      const base = Number(salaryAmount) || 0;
      const bonus = Number(bonusAmount) || 0;
      if (base <= 0 && bonus <= 0) return;
      await onSaveSalary(
        {
          amount: base,
          bonus,
          source: salarySource.trim() || 'Monthly Salary',
          creditedDate,
        },
        editingSalary?.id
      );
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="glass-card relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border-t border-white/15 p-5 pb-8 sm:rounded-3xl"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

            <div className="mb-4 flex items-center justify-between">
              {!editingTx && !editingSalary ? (
                <div className="flex rounded-full border border-white/10 bg-white/[0.04] p-1">
                  {(['expense', 'salary'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setMode(tab)}
                      className={`relative cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                        mode === tab ? 'text-[#061317]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {mode === tab && (
                        <motion.span
                          layoutId="sheetModePill"
                          className="teal-cta absolute inset-0 rounded-full"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        />
                      )}
                      <span className="relative z-10">
                        {tab === 'expense' ? 'Add Money Spent' : 'Add Salary'}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Pencil className="h-4 w-4 text-[#2DD4BF]" />
                  <h3 className="font-display text-base font-bold text-white">
                    {editingTx ? 'Edit Money Spent' : 'Edit Salary Amount'}
                  </h3>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-full bg-white/5 p-2 text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'expense' ? (
                <>
                  {/* Amount Input */}
                  <div>
                    <label className="text-[11px] font-medium text-[#94A3B8]">Amount ({symbol})</label>
                    <div className="mt-1 flex items-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 focus-within:border-[#2DD4BF]/60">
                      <span className="mr-2 text-xl font-bold text-[#2DD4BF]">{symbol}</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        required
                        autoFocus
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0"
                        className="w-full bg-transparent text-2xl font-extrabold text-white outline-none tabular-nums placeholder:text-white/20"
                      />
                    </div>
                    <div className="mt-2 flex gap-2">
                      {quickAmounts.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setAmount(String((Number(amount) || 0) + q))}
                          className="cursor-pointer rounded-full border border-white/8 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#2DD4BF]/40 hover:text-white"
                        >
                          +{symbol}
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="text-[11px] font-medium text-[#94A3B8]">
                      Product / Item / Where Spent
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Headphones, Groceries, Rent, Coffee..."
                      className="mt-1 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] outline-none focus:border-[#2DD4BF]/60"
                    />
                  </div>

                  {/* Category Grid */}
                  <div>
                    <label className="text-[11px] font-medium text-[#94A3B8]">Category</label>
                    <div className="mt-1.5 grid grid-cols-3 gap-2">
                      {CATEGORIES_LIST.map((c) => {
                        const active = category === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleCategoryChange(c.id)}
                            className={`cursor-pointer rounded-2xl border px-2.5 py-2 text-left text-xs transition-all ${
                              active
                                ? 'border-[#2DD4BF]/60 bg-[#2DD4BF]/15 text-white'
                                : 'border-white/8 bg-white/[0.03] text-[#94A3B8] hover:bg-white/[0.06]'
                            }`}
                          >
                            <span className="mr-1">{c.emoji}</span>
                            <span className="font-medium">{c.label.split(' ')[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bucket & Payment Mode */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-medium text-[#94A3B8]">Spending Type</label>
                      <div className="mt-1 flex gap-1.5">
                        {(
                          [
                            { id: 'needs', label: 'Daily Need' },
                            { id: 'wants', label: 'Extra Want' },
                          ] as const
                        ).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setBucket(b.id)}
                            className={`flex-1 cursor-pointer rounded-xl border py-2 text-xs font-semibold ${
                              bucket === b.id
                                ? 'border-[#2DD4BF]/60 bg-[#2DD4BF]/15 text-[#2DD4BF]'
                                : 'border-white/8 bg-white/[0.03] text-[#94A3B8]'
                            }`}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-[#94A3B8]">Date</label>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-white/8 bg-white/[0.04] px-3 py-1.5 text-xs text-white outline-none"
                      />
                    </div>
                  </div>

                  {/* Payment Mode + Recurring */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      {PAYMENT_MODES.map((pm) => (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => setPaymentMode(pm)}
                          className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-medium ${
                            paymentMode === pm
                              ? 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#FBBF24]'
                              : 'border-white/8 bg-white/[0.03] text-[#94A3B8]'
                          }`}
                        >
                          {pm}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsRecurring(!isRecurring)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium ${
                        isRecurring
                          ? 'border-[#38BDF8]/60 bg-[#38BDF8]/15 text-[#38BDF8]'
                          : 'border-white/8 bg-white/[0.03] text-[#94A3B8]'
                      }`}
                    >
                      <Repeat className="h-3 w-3" />
                      Every Month
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Salary Form */}
                  <div>
                    <label className="text-[11px] font-medium text-[#94A3B8]">
                      Salary Amount Received ({symbol})
                    </label>
                    <div className="mt-1 flex items-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 focus-within:border-[#2DD4BF]/60">
                      <span className="mr-2 text-xl font-bold text-[#2DD4BF]">{symbol}</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        required
                        autoFocus
                        value={salaryAmount}
                        onChange={(e) => setSalaryAmount(e.target.value)}
                        placeholder="65000"
                        className="w-full bg-transparent text-2xl font-extrabold text-white outline-none tabular-nums placeholder:text-white/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-medium text-[#94A3B8]">
                        Bonus / Side Income ({symbol})
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        value={bonusAmount}
                        onChange={(e) => setBonusAmount(e.target.value)}
                        placeholder="0"
                        className="mt-1 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white outline-none tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#94A3B8]">Credit Date</label>
                      <input
                        type="date"
                        value={creditedDate}
                        onChange={(e) => setCreditedDate(e.target.value)}
                        className="mt-1 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs text-white outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-[#94A3B8]">Source Label</label>
                    <input
                      type="text"
                      value={salarySource}
                      onChange={(e) => setSalarySource(e.target.value)}
                      placeholder="e.g., Monthly Salary, Freelance"
                      className="mt-1 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white outline-none"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center gap-2.5">
                {editingTx?.id !== undefined && onDeleteExpense && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteExpense(editingTx.id!);
                      onClose();
                    }}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-4 py-3 text-sm font-bold text-rose-300 hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                )}
                {editingSalary?.id !== undefined && onDeleteSalary && (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteSalary(editingSalary.id!);
                      onClose();
                    }}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-4 py-3 text-sm font-bold text-rose-300 hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                )}
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="teal-cta flex-1 cursor-pointer rounded-full py-3 text-sm font-bold"
                >
                  {mode === 'expense'
                    ? editingTx
                      ? 'Save Changes'
                      : 'Save Spending'
                    : editingSalary
                      ? 'Save Salary Changes'
                      : 'Save Salary'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
