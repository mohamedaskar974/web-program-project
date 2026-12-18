import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Bell,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  Undo2,
} from 'lucide-react';
import type {
  CurrencyCode,
  ExpenseCategory,
  PaymentMode,
  PaymentReminder,
} from '../types/wallet';
import { CATEGORIES_LIST, CATEGORY_MAP } from '../utils/analytics';
import { formatMoney, getCurrencySymbol, getMonthKey } from '../utils/formatters';

interface PaymentRemindersCardProps {
  reminders: PaymentReminder[];
  monthKey: string;
  currency: CurrencyCode;
  remainingSalary: number;
  onAddReminder: (data: Omit<PaymentReminder, 'id' | 'createdAt' | 'lastPaidMonth'>) => Promise<void>;
  onUpdateReminder: (
    id: number,
    patch: Partial<Omit<PaymentReminder, 'id' | 'createdAt'>>
  ) => Promise<void>;
  onDeleteReminder: (id: number) => Promise<void>;
  onMarkPaidAndLog: (reminder: PaymentReminder) => Promise<void>;
}

const PAYMENT_MODES: PaymentMode[] = ['UPI', 'Card', 'Cash', 'Bank'];

export function PaymentRemindersCard({
  reminders,
  monthKey,
  currency,
  remainingSalary,
  onAddReminder,
  onUpdateReminder,
  onDeleteReminder,
  onMarkPaidAndLog,
}: PaymentRemindersCardProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState(String(Math.min(28, new Date().getDate())));
  const [category, setCategory] = useState<ExpenseCategory>('bills');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [isRecurringMonthly, setIsRecurringMonthly] = useState(true);
  const [notes, setNotes] = useState('');
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const symbol = getCurrencySymbol(currency);
  const currentMonthKey = getMonthKey(new Date());
  const todayDay = new Date().getDate();

  const classified = useMemo(() => {
    return reminders
      .map((r) => {
        const isPaid = r.lastPaidMonth === monthKey;
        let status: 'paid' | 'overdue' | 'today' | 'soon' | 'upcoming' = 'upcoming';
        if (isPaid) {
          status = 'paid';
        } else if (monthKey < currentMonthKey) {
          status = 'overdue';
        } else if (monthKey === currentMonthKey) {
          const diff = r.dueDay - todayDay;
          if (diff < 0) status = 'overdue';
          else if (diff === 0) status = 'today';
          else if (diff <= 5) status = 'soon';
          else status = 'upcoming';
        }
        return { ...r, isPaid, status };
      })
      .sort((a, b) => {
        const order = { overdue: 0, today: 1, soon: 2, upcoming: 3, paid: 4 };
        if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
        return a.dueDay - b.dueDay;
      });
  }, [reminders, monthKey, currentMonthKey, todayDay]);

  const unpaidItems = classified.filter((r) => !r.isPaid);
  const totalUnpaidDue = unpaidItems.reduce((sum, r) => sum + r.amount, 0);
  const urgentItems = unpaidItems.filter((r) => r.status === 'overdue' || r.status === 'today');
  const freeCashAfterBills = remainingSalary - totalUnpaidDue;

  // Send one local browser notification per session if urgent bills exist and permission granted
  useEffect(() => {
    if (notifPerm !== 'granted' || urgentItems.length === 0) return;
    const key = `pv_notified_${currentMonthKey}_${todayDay}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    const first = urgentItems[0];
    try {
      new Notification('PulseVault Payment Reminder', {
        body: `You need to pay ${first.title} (${formatMoney(first.amount, currency)})${
          urgentItems.length > 1 ? ` + ${urgentItems.length - 1} more due` : ''
        }.`,
        icon: '/pwa-192x192.png',
      });
    } catch {
      // Ignore environments where Notification constructor is restricted
    }
  }, [notifPerm, urgentItems, currentMonthKey, todayDay, currency]);

  const requestAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setDueDay(String(Math.min(28, todayDay)));
    setCategory('bills');
    setPaymentMode('UPI');
    setIsRecurringMonthly(true);
    setNotes('');
    setShowForm(false);
  };

  const openEdit = (r: PaymentReminder) => {
    if (r.id === undefined) return;
    setEditingId(r.id);
    setTitle(r.title);
    setAmount(String(r.amount));
    setDueDay(String(r.dueDay));
    setCategory(r.category);
    setPaymentMode(r.paymentMode);
    setIsRecurringMonthly(r.isRecurringMonthly);
    setNotes(r.notes);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    const numDay = Math.max(1, Math.min(31, Number(dueDay) || 1));
    if (!title.trim() || !numAmount || numAmount <= 0) return;

    if (editingId !== null) {
      await onUpdateReminder(editingId, {
        title: title.trim(),
        amount: numAmount,
        dueDay: numDay,
        category,
        paymentMode,
        isRecurringMonthly,
        notes: notes.trim(),
      });
    } else {
      await onAddReminder({
        title: title.trim(),
        amount: numAmount,
        dueDay: numDay,
        category,
        paymentMode,
        isRecurringMonthly,
        notes: notes.trim(),
      });
    }
    resetForm();
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass-card relative overflow-hidden rounded-3xl p-5"
    >
      <div className="amber-glow-bg pointer-events-none absolute inset-0" />

      <div className="relative z-10">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/15 text-[#FBBF24]">
              <BellRing className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Bills &amp; Payments Due
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Reminds you what to pay &amp; shows money left after bills
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {notifPerm !== 'unsupported' && notifPerm !== 'granted' && (
              <button
                type="button"
                onClick={requestAlerts}
                className="glass-pill inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#FBBF24] hover:bg-white/10"
              >
                <Bell className="h-3 w-3" />
                Turn On Alerts
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (showForm) resetForm();
                else setShowForm(true);
              }}
              className="glass-pill inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#2DD4BF] hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" />
              {showForm ? 'Close' : 'Add Bill'}
            </button>
          </div>
        </div>

        {/* Auto-Computed "You Need to Pay" Summary Strip */}
        <div className="mb-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-[#F59E0B]/25 bg-[#F59E0B]/[0.08] px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-[#FBBF24]">Still Need to Pay</p>
            <p className="mt-0.5 text-base font-extrabold text-white tabular-nums">
              {formatMoney(totalUnpaidDue, currency)}
            </p>
            <p className="text-[10px] text-[#CBD5E1]">
              {unpaidItems.length} unpaid {unpaidItems.length === 1 ? 'bill' : 'bills'}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-[#94A3B8]">Left After Paying Bills</p>
            <p
              className={`mt-0.5 text-base font-extrabold tabular-nums ${
                freeCashAfterBills < 0 ? 'text-rose-400' : 'text-[#2DD4BF]'
              }`}
            >
              {formatMoney(freeCashAfterBills, currency)}
            </p>
            <p className="text-[10px] text-[#94A3B8]">
              {freeCashAfterBills < 0 ? 'Not enough salary for bills!' : 'Safe to use or save'}
            </p>
          </div>
        </div>

        {/* Add / Edit Payment Reminder Form */}
        <AnimatePresence>
          {showForm && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSubmit}
              className="mb-4 space-y-2.5 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
            >
              <p className="text-xs font-bold text-white">
                {editingId !== null ? 'Edit Payment Reminder' : 'New Payment / Product Due'}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Product or Bill (e.g., Rent, EMI, Recharge)"
                  className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]/50"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={`Amount (${symbol})`}
                    className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white outline-none tabular-nums"
                  />
                  <input
                    type="number"
                    min={1}
                    max={31}
                    required
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    title="Due day of month (1-31)"
                    placeholder="Day"
                    className="w-20 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 text-center text-xs text-white outline-none tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-xs text-white outline-none"
                >
                  {CATEGORIES_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.label}
                    </option>
                  ))}
                </select>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                  className="rounded-xl border border-white/10 bg-[#141922] px-3 py-2 text-xs text-white outline-none"
                >
                  {PAYMENT_MODES.map((pm) => (
                    <option key={pm} value={pm}>
                      Pay via {pm}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={isRecurringMonthly}
                    onChange={(e) => setIsRecurringMonthly(e.target.checked)}
                    className="accent-[#2DD4BF]"
                  />
                  Repeat every month
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="cursor-pointer rounded-full border border-white/10 px-3 py-1.5 text-xs text-[#94A3B8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="teal-cta cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold"
                  >
                    {editingId !== null ? 'Update Reminder' : 'Save Reminder'}
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Reminders List */}
        {classified.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-6 text-center text-xs text-[#64748B]">
            Add rent, EMIs, recharges, or product payments so the tracker reminds you automatically.
          </div>
        ) : (
          <div className="space-y-2">
            {classified.map((r) => {
              const cat = CATEGORY_MAP[r.category] ?? CATEGORY_MAP.other;
              const badge =
                r.status === 'paid'
                  ? { label: 'Paid', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25' }
                  : r.status === 'overdue'
                    ? { label: `Overdue (Day ${r.dueDay})`, cls: 'bg-rose-500/20 text-rose-300 border-rose-500/35' }
                    : r.status === 'today'
                      ? { label: 'Pay Today!', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/35' }
                      : r.status === 'soon'
                        ? { label: `Due Day ${r.dueDay}`, cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/25' }
                        : { label: `Day ${r.dueDay}`, cls: 'bg-white/5 text-[#94A3B8] border-white/10' };

              return (
                <div
                  key={r.id ?? r.createdAt}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                    r.status === 'overdue'
                      ? 'border-rose-500/30 bg-rose-500/[0.06]'
                      : r.status === 'today'
                        ? 'border-amber-500/30 bg-amber-500/[0.06]'
                        : 'border-white/[0.06] bg-white/[0.025]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base"
                      style={{ backgroundColor: cat.bgTint }}
                    >
                      {r.status === 'overdue' ? (
                        <AlertCircle className="h-4 w-4 text-rose-400" />
                      ) : r.status === 'paid' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <CalendarClock className="h-4 w-4 text-[#FBBF24]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p
                          className={`truncate text-xs font-semibold ${
                            r.isPaid ? 'text-[#94A3B8] line-through' : 'text-white'
                          }`}
                        >
                          {r.title}
                        </p>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#94A3B8] tabular-nums">
                        {formatMoney(r.amount, currency)} • {r.paymentMode}
                        {r.isRecurringMonthly ? ' • Monthly' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!r.isPaid ? (
                      <button
                        type="button"
                        onClick={() => void onMarkPaidAndLog(r)}
                        className="teal-cta cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold"
                      >
                        Pay Now
                      </button>
                    ) : (
                      r.id !== undefined && (
                        <button
                          type="button"
                          onClick={() => void onUpdateReminder(r.id!, { lastPaidMonth: null })}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:bg-white/10"
                        >
                          <Undo2 className="h-3 w-3" />
                          Undo
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/15"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    {r.id !== undefined && (
                      <button
                        type="button"
                        onClick={() => void onDeleteReminder(r.id!)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/20 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3 w-3" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </motion.section>
  );
}
