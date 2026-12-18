import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BellRing,
  ChevronLeft,
  ChevronRight,
  Download,
  Lightbulb,
  Pencil,
  PieChart,
  PiggyBank,
  Plus,
  Settings,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  db,
  DEFAULT_SETTINGS,
  ensureSettings,
  getActiveProfile,
  seedSampleMonth,
  upsertSettings,
} from './db/database';
import type {
  ExpenseCategory,
  ExpenseTransaction,
  PaymentReminder,
  SalaryRecord,
  SavingsGoal,
  WalletSettings,
} from './types/wallet';
import { CATEGORY_MAP, computeMonthSummary, generateSavingsInsights } from './utils/analytics';
import {
  formatMoney,
  formatMonthLabel,
  getMonthKey,
  shiftMonthKey,
  todayISO,
} from './utils/formatters';
import { SalaryGaugeCard } from './components/SalaryGaugeCard';
import { BucketSplitCard } from './components/BucketSplitCard';
import { SpendingCharts } from './components/SpendingCharts';
import { TransactionList } from './components/TransactionList';
import { QuickAddSheet } from './components/QuickAddSheet';
import { SavingsCoachView } from './components/SavingsCoachView';
import { PaymentRemindersCard } from './components/PaymentRemindersCard';
import { SettingsModal } from './components/SettingsModal';
import { PinLockScreen } from './components/PinLockScreen';
import { OnboardingOverlay } from './components/OnboardingOverlay';

type AppTab = 'monitor' | 'spending' | 'save';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('monitor');
  const [monthKey, setMonthKey] = useState<string>(() => getMonthKey(new Date()));
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<'expense' | 'salary'>('expense');
  const [editingTx, setEditingTx] = useState<ExpenseTransaction | null>(null);
  const [editingSalary, setEditingSalary] = useState<SalaryRecord | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const activeProfile = getActiveProfile();

  useEffect(() => {
    void ensureSettings();
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const settings = useLiveQuery(() => db.settings.get('main'), []) ?? DEFAULT_SETTINGS;

  const salaries =
    useLiveQuery(
      () => db.salaries.where('monthKey').equals(monthKey).reverse().sortBy('createdAt'),
      [monthKey]
    ) ?? [];

  const transactions =
    useLiveQuery(
      () => db.transactions.where('monthKey').equals(monthKey).reverse().sortBy('date'),
      [monthKey]
    ) ?? [];

  const goals = useLiveQuery(() => db.savingsGoals.orderBy('createdAt').toArray(), []) ?? [];

  const reminders = useLiveQuery(() => db.reminders.orderBy('dueDay').toArray(), []) ?? [];

  const summary = useMemo(
    () => computeMonthSummary(monthKey, salaries, transactions, settings),
    [monthKey, salaries, transactions, settings]
  );

  const unpaidReminders = useMemo(
    () => reminders.filter((r) => r.lastPaidMonth !== monthKey),
    [reminders, monthKey]
  );

  const unpaidBillsTotal = useMemo(
    () => unpaidReminders.reduce((sum, r) => sum + r.amount, 0),
    [unpaidReminders]
  );

  const urgentReminders = useMemo(() => {
    const currentMonthKey = getMonthKey(new Date());
    const todayDay = new Date().getDate();
    return unpaidReminders.filter((r) => {
      if (monthKey < currentMonthKey) return true;
      if (monthKey === currentMonthKey) return r.dueDay <= todayDay;
      return false;
    });
  }, [unpaidReminders, monthKey]);

  const moneyInsights = useMemo(
    () => generateSavingsInsights(summary, settings, settings.currency, unpaidBillsTotal),
    [summary, settings, unpaidBillsTotal]
  );

  // If PIN is enabled and not unlocked yet, show lock screen
  if (settings.pinCode && !unlocked) {
    return <PinLockScreen expectedPin={settings.pinCode} onUnlock={() => setUnlocked(true)} />;
  }

  const openExpenseSheet = () => {
    setEditingTx(null);
    setEditingSalary(null);
    setSheetMode('expense');
    setSheetOpen(true);
  };

  const openSalarySheet = () => {
    setEditingTx(null);
    setEditingSalary(null);
    setSheetMode('salary');
    setSheetOpen(true);
  };

  const handleSaveExpense = async (
    data: Omit<ExpenseTransaction, 'id' | 'createdAt'>,
    existingId?: number
  ) => {
    if (existingId !== undefined) {
      await db.transactions.update(existingId, data);
    } else {
      await db.transactions.add({
        ...data,
        createdAt: Date.now(),
      });
    }
    await upsertSettings({ onboarded: true });
  };

  const handleSaveSalary = async (
    data: {
      amount: number;
      bonus: number;
      source: string;
      creditedDate: string;
    },
    existingId?: number
  ) => {
    const derivedMonth = data.creditedDate.slice(0, 7) || monthKey;
    if (existingId !== undefined) {
      await db.salaries.update(existingId, {
        monthKey: derivedMonth,
        amount: data.amount,
        bonus: data.bonus,
        source: data.source,
        creditedDate: data.creditedDate,
      });
    } else {
      await db.salaries.add({
        monthKey: derivedMonth,
        amount: data.amount,
        bonus: data.bonus,
        source: data.source,
        creditedDate: data.creditedDate,
        createdAt: Date.now(),
      });
    }
    await upsertSettings({ onboarded: true });
    setMonthKey(derivedMonth);
  };

  const handleDeleteTx = async (id: number) => {
    await db.transactions.delete(id);
  };

  const handleDeleteSalary = async (id: number) => {
    await db.salaries.delete(id);
  };

  const handleAddGoal = async (goal: Omit<SavingsGoal, 'id' | 'createdAt'>) => {
    await db.savingsGoals.add({ ...goal, createdAt: Date.now() });
  };

  const handleUpdateGoal = async (
    goalId: number,
    patch: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>
  ) => {
    await db.savingsGoals.update(goalId, patch);
  };

  const handleContributeGoal = async (goalId: number, addAmount: number) => {
    const existing = await db.savingsGoals.get(goalId);
    if (!existing) return;
    await db.savingsGoals.update(goalId, {
      savedAmount: existing.savedAmount + addAmount,
    });
  };

  const handleDeleteGoal = async (goalId: number) => {
    await db.savingsGoals.delete(goalId);
  };

  const handleAddReminder = async (
    data: Omit<PaymentReminder, 'id' | 'createdAt' | 'lastPaidMonth'>
  ) => {
    await db.reminders.add({
      ...data,
      lastPaidMonth: null,
      createdAt: Date.now(),
    });
  };

  const handleUpdateReminder = async (
    id: number,
    patch: Partial<Omit<PaymentReminder, 'id' | 'createdAt'>>
  ) => {
    await db.reminders.update(id, patch);
  };

  const handleDeleteReminder = async (id: number) => {
    await db.reminders.delete(id);
  };

  const handleMarkPaidAndLog = async (reminder: PaymentReminder) => {
    if (reminder.id === undefined) return;
    const catMeta = CATEGORY_MAP[reminder.category] ?? CATEGORY_MAP.bills;
    await db.transaction('rw', [db.reminders, db.transactions], async () => {
      await db.reminders.update(reminder.id!, { lastPaidMonth: monthKey });
      await db.transactions.add({
        monthKey,
        amount: reminder.amount,
        category: reminder.category,
        bucket: catMeta.defaultBucket,
        paymentMode: reminder.paymentMode,
        title: reminder.title,
        date: todayISO(),
        isRecurring: reminder.isRecurringMonthly,
        createdAt: Date.now(),
      });
    });
  };

  const handleUpdateSettings = async (patch: Partial<WalletSettings>) => {
    await upsertSettings(patch);
  };

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const showOnboarding =
    !settings.onboarded && salaries.length === 0 && transactions.length === 0;

  return (
    <div className="relative min-h-screen bg-[#090B0E] pb-28 md:pb-12 text-[#F8FAFC]">
      {/* Subtle top obsidian ambient lighting */}
      <div className="teal-glow-bg pointer-events-none fixed inset-x-0 top-0 h-80" />

      {/* Top Navigation Header — Adaptive Mobile & Desktop */}
      <header className="pt-safe sticky top-0 z-30 border-b border-white/[0.06] bg-[#090B0E]/85 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          {/* Brand Emblem */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2DD4BF]/30 bg-gradient-to-br from-[#1B2A32] to-[#0D131A] shadow-inner">
              <Wallet className="h-4 w-4 text-[#2DD4BF]" />
            </div>
            <div>
              <h1 className="font-display text-sm font-extrabold tracking-tight text-white">
                {settings.userName || 'My Salary Wallet'}
              </h1>
              <p className="text-[10px] font-medium text-[#64748B]">
                {activeProfile.name} • Saved on this phone
              </p>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <div className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1 md:flex">
            {(
              [
                { id: 'monitor', label: 'Home', icon: Wallet },
                { id: 'spending', label: 'Spending', icon: PieChart },
                { id: 'save', label: 'Tips & Goals', icon: PiggyBank },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'text-[#061317]' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktopNavPill"
                      className="teal-cta absolute inset-0 rounded-full"
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Desktop Month Switcher compact inline */}
            <div className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-1 lg:flex">
              <button
                type="button"
                onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
                className="cursor-pointer rounded-full p-1 text-[#94A3B8] hover:bg-white/10 hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-display min-w-[116px] text-center text-xs font-bold text-white">
                {formatMonthLabel(monthKey)}
              </span>
              <button
                type="button"
                onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
                className="cursor-pointer rounded-full p-1 text-[#94A3B8] hover:bg-white/10 hover:text-white"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={openExpenseSheet}
              className="teal-cta hidden cursor-pointer items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold md:inline-flex"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              Add Spend
            </button>

            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="teal-cta inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold"
              >
                <Download className="h-3 w-3" />
                Install App
              </button>
            )}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open Settings"
              className="glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:text-white"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Settings</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Month Switcher Pill */}
        <div className="mx-auto mt-2.5 flex max-w-2xl items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.025] px-2 py-1.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
            className="cursor-pointer rounded-xl p-1.5 text-[#94A3B8] hover:bg-white/5 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-display text-xs font-bold tracking-wide text-white">
            {formatMonthLabel(monthKey)}
          </span>
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
            className="cursor-pointer rounded-xl p-1.5 text-[#94A3B8] hover:bg-white/5 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area — Responsive Mobile to Desktop */}
      <main className="relative z-10 mx-auto max-w-6xl space-y-5 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        {showOnboarding && (
          <OnboardingOverlay
            currency={settings.currency}
            onStartOwn={openSalarySheet}
            onTryDemo={() => void seedSampleMonth(settings.currency === 'INR' ? 1 : 0.05)}
          />
        )}

        {/* Automatic "You Need to Pay This" Urgent Reminder Banner */}
        {urgentReminders.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F59E0B]/40 bg-gradient-to-r from-[#F59E0B]/15 via-[#F59E0B]/10 to-transparent px-4 py-3"
          >
            <div className="flex items-center gap-2.5">
              <BellRing className="h-4 w-4 shrink-0 text-[#FBBF24]" />
              <div className="text-xs">
                <span className="font-bold text-white">You need to pay today: </span>
                <span className="text-[#FDE68A]">
                  {urgentReminders
                    .slice(0, 2)
                    .map((r) => `${r.title} (${formatMoney(r.amount, settings.currency)})`)
                    .join(', ')}
                  {urgentReminders.length > 2 ? ` +${urgentReminders.length - 2} more` : ''}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleMarkPaidAndLog(urgentReminders[0])}
              className="teal-cta cursor-pointer rounded-full px-3.5 py-1.5 text-[11px] font-bold"
            >
              Pay {urgentReminders[0].title.split(' ')[0]} Now
            </button>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {activeTab === 'monitor' && (
            <motion.div
              key="tab-monitor"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start"
            >
              <div className="space-y-5 lg:col-span-5">
                <SalaryGaugeCard
                  summary={summary}
                  currency={settings.currency}
                  onAddExpense={openExpenseSheet}
                  onAddSalary={openSalarySheet}
                  onEditLatestSalary={
                    salaries.length > 0
                      ? () => {
                          setEditingTx(null);
                          setEditingSalary(salaries[0]);
                          setSheetMode('salary');
                          setSheetOpen(true);
                        }
                      : undefined
                  }
                />

                {/* Money Received (Salary & Bonus) */}
                {salaries.length > 0 && (
                  <section className="glass-card rounded-3xl p-4 sm:p-5">
                    <div className="mb-2.5 flex items-center justify-between">
                      <h2 className="font-display text-sm font-bold text-white">
                        Money Received ({salaries.length})
                      </h2>
                      <button
                        type="button"
                        onClick={openSalarySheet}
                        className="cursor-pointer text-xs font-semibold text-[#2DD4BF]"
                      >
                        + Add Salary
                      </button>
                    </div>
                    <div className="space-y-2">
                      {salaries.map((sal) => (
                        <div
                          key={sal.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-white">{sal.source}</p>
                            <p className="text-[11px] text-[#94A3B8]">
                              Received {sal.creditedDate}
                              {sal.bonus > 0
                                ? ` • Extra ${formatMoney(sal.bonus, settings.currency)}`
                                : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="mr-1 text-sm font-bold text-[#2DD4BF] tabular-nums">
                              +{formatMoney(sal.amount + sal.bonus, settings.currency)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTx(null);
                                setEditingSalary(sal);
                                setSheetMode('salary');
                                setSheetOpen(true);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/15"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            {sal.id !== undefined && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSalary(sal.id!)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/20 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                              >
                                <Trash2 className="h-3 w-3" />
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              <div className="space-y-5 lg:col-span-7">
                {/* Easy Ways to Manage Your Money */}
                <section className="glass-card relative overflow-hidden rounded-3xl p-4 sm:p-5">
                  <div className="teal-glow-bg pointer-events-none absolute inset-0" />
                  <div className="relative z-10">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-[#2DD4BF]" />
                        <h2 className="font-display text-sm font-bold text-white">
                          Easy Ways to Manage Your Money
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('save')}
                        className="cursor-pointer text-xs font-semibold text-[#2DD4BF]"
                      >
                        See All Tips →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {moneyInsights.slice(0, 2).map((tip) => (
                        <div
                          key={tip.id}
                          className="rounded-2xl border border-white/8 bg-white/[0.03] p-3"
                        >
                          <p className="text-xs font-bold text-white">{tip.title}</p>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#CBD5E1]">
                            {tip.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Bills & Payments Due */}
                <PaymentRemindersCard
                  reminders={reminders}
                  monthKey={monthKey}
                  currency={settings.currency}
                  remainingSalary={summary.remaining}
                  onAddReminder={handleAddReminder}
                  onUpdateReminder={handleUpdateReminder}
                  onDeleteReminder={handleDeleteReminder}
                  onMarkPaidAndLog={handleMarkPaidAndLog}
                />

                <BucketSplitCard
                  summary={summary}
                  settings={settings}
                  currency={settings.currency}
                  onUpdateSettings={handleUpdateSettings}
                />

                {/* Recent Activity */}
                <TransactionList
                  transactions={transactions.slice(0, 8)}
                  currency={settings.currency}
                  selectedCategory={null}
                  onDelete={handleDeleteTx}
                  onAddNew={openExpenseSheet}
                  onEdit={(tx) => {
                    setEditingSalary(null);
                    setEditingTx(tx);
                    setSheetOpen(true);
                  }}
                />
              </div>
            </motion.div>
          )}

          {activeTab === 'spending' && (
            <motion.div
              key="tab-spending"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start"
            >
              <div className="lg:col-span-5">
                <SpendingCharts
                  summary={summary}
                  currency={settings.currency}
                  onSelectCategory={setSelectedCategory}
                />
              </div>

              <div className="lg:col-span-7">
                <TransactionList
                  transactions={transactions}
                  currency={settings.currency}
                  selectedCategory={selectedCategory}
                  onDelete={handleDeleteTx}
                  onAddNew={openExpenseSheet}
                  onEdit={(tx) => {
                    setEditingSalary(null);
                    setEditingTx(tx);
                    setSheetOpen(true);
                  }}
                />
              </div>
            </motion.div>
          )}

          {activeTab === 'save' && (
            <motion.div
              key="tab-save"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <SavingsCoachView
                summary={summary}
                settings={settings}
                goals={goals}
                currency={settings.currency}
                unpaidBillsTotal={unpaidBillsTotal}
                onAddGoal={handleAddGoal}
                onUpdateGoal={handleUpdateGoal}
                onContributeGoal={handleContributeGoal}
                onDeleteGoal={handleDeleteGoal}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#0B0E13]/90 px-4 pt-2 backdrop-blur-xl md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {(
            [
              { id: 'monitor', label: 'Home', icon: Wallet },
              { id: 'spending', label: 'Spent', icon: PieChart },
              { id: 'add', label: 'Add', icon: Plus },
              { id: 'save', label: 'Tips', icon: PiggyBank },
            ] as const
          ).map((item) => {
            if (item.id === 'add') {
              return (
                <motion.button
                  key="nav-add"
                  whileTap={{ scale: 0.9 }}
                  onClick={openExpenseSheet}
                  aria-label="Quick Add Expense or Salary"
                  className="teal-cta -mt-5 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full shadow-xl"
                >
                  <Plus className="h-6 w-6 stroke-[2.5]" />
                </motion.button>
              );
            }

            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="relative flex cursor-pointer flex-col items-center gap-1 px-4 py-1.5"
              >
                {active && (
                  <motion.span
                    layoutId="bottomNavPill"
                    className="absolute inset-0 rounded-2xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/10"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  />
                )}
                <Icon
                  className={`relative z-10 h-5 w-5 transition-colors ${
                    active ? 'text-[#2DD4BF]' : 'text-[#64748B]'
                  }`}
                />
                <span
                  className={`relative z-10 text-[11px] font-semibold transition-colors ${
                    active ? 'text-white' : 'text-[#64748B]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Sheets */}
      <QuickAddSheet
        open={sheetOpen}
        initialMode={sheetMode}
        monthKey={monthKey}
        currency={settings.currency}
        editingTx={editingTx}
        editingSalary={editingSalary}
        onClose={() => {
          setSheetOpen(false);
          setEditingTx(null);
          setEditingSalary(null);
        }}
        onSaveExpense={handleSaveExpense}
        onSaveSalary={handleSaveSalary}
        onDeleteExpense={handleDeleteTx}
        onDeleteSalary={handleDeleteSalary}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
      />
    </div>
  );
}

export default App;
