import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Pencil,
  PiggyBank,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { CurrencyCode, SavingsGoal, WalletSettings } from '../types/wallet';
import type { MonthSummary } from '../utils/analytics';
import { generateSavingsInsights } from '../utils/analytics';
import { formatMoney, getCurrencySymbol } from '../utils/formatters';

interface SavingsCoachViewProps {
  summary: MonthSummary;
  settings: WalletSettings;
  goals: SavingsGoal[];
  currency: CurrencyCode;
  unpaidBillsTotal?: number;
  onAddGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateGoal: (
    goalId: number,
    patch: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>
  ) => Promise<void>;
  onContributeGoal: (goalId: number, addAmount: number) => Promise<void>;
  onDeleteGoal: (goalId: number) => Promise<void>;
}

const GOAL_COLORS: Record<SavingsGoal['color'], string> = {
  teal: '#2DD4BF',
  amber: '#F59E0B',
  emerald: '#34D399',
  sky: '#38BDF8',
};

export function SavingsCoachView({
  summary,
  settings,
  goals,
  currency,
  unpaidBillsTotal = 0,
  onAddGoal,
  onUpdateGoal,
  onContributeGoal,
  onDeleteGoal,
}: SavingsCoachViewProps) {
  const [showNewGoal, setShowNewGoal] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<number | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('');
  const [goalColor, setGoalColor] = useState<SavingsGoal['color']>('teal');
  const [depositInputs, setDepositInputs] = useState<Record<number, string>>({});

  const insights = generateSavingsInsights(summary, settings, currency, unpaidBillsTotal);
  const symbol = getCurrencySymbol(currency);

  const openCreateForm = () => {
    setEditingGoalId(null);
    setGoalName('');
    setGoalTarget('');
    setGoalSaved('');
    setGoalColor('teal');
    setShowNewGoal((prev) => !prev);
  };

  const openEditGoal = (g: SavingsGoal) => {
    if (g.id === undefined) return;
    setEditingGoalId(g.id);
    setGoalName(g.name);
    setGoalTarget(String(g.targetAmount));
    setGoalSaved(String(g.savedAmount));
    setGoalColor(g.color);
    setShowNewGoal(true);
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(goalTarget);
    if (!goalName.trim() || !targetNum || targetNum <= 0) return;
    if (editingGoalId !== null) {
      await onUpdateGoal(editingGoalId, {
        name: goalName.trim(),
        targetAmount: targetNum,
        savedAmount: Math.max(0, Number(goalSaved) || 0),
        color: goalColor,
      });
    } else {
      await onAddGoal({
        name: goalName.trim(),
        targetAmount: targetNum,
        savedAmount: Math.max(0, Number(goalSaved) || 0),
        color: goalColor,
      });
    }
    setEditingGoalId(null);
    setGoalName('');
    setGoalTarget('');
    setGoalSaved('');
    setShowNewGoal(false);
  };

  const handleDeposit = async (goalId: number) => {
    const val = Number(depositInputs[goalId]);
    if (!val || val <= 0) return;
    await onContributeGoal(goalId, val);
    setDepositInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
      {/* Smart On-Device Savings Coach */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="glass-card relative overflow-hidden rounded-3xl p-5"
      >
        <div className="teal-glow-bg pointer-events-none absolute inset-0" />
        <div className="relative z-10">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#2DD4BF]">
                <Sparkles className="h-3 w-3" />
                <span>Money Advice</span>
              </div>
              <h2 className="font-display text-base font-bold text-white">
                Tips to Save More Money
              </h2>
            </div>
          </div>

          <div className="space-y-2.5">
            {insights.map((ins, idx) => {
              const Icon =
                ins.severity === 'good'
                  ? CheckCircle2
                  : ins.severity === 'alert' || ins.severity === 'warn'
                    ? AlertTriangle
                    : Lightbulb;
              const accent =
                ins.severity === 'good'
                  ? 'border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300'
                  : ins.severity === 'alert'
                    ? 'border-rose-400/25 bg-rose-400/[0.07] text-rose-300'
                    : ins.severity === 'warn'
                      ? 'border-amber-400/25 bg-amber-400/[0.07] text-amber-300'
                      : 'border-cyan-400/20 bg-cyan-400/[0.06] text-cyan-300';

              return (
                <motion.div
                  key={ins.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.06 }}
                  className={`rounded-2xl border p-3.5 ${accent}`}
                >
                  <div className="flex items-start gap-2.5">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white">{ins.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                        {ins.description}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* Savings Vaults / Goals */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
        className="glass-card rounded-3xl p-5"
      >
        <div className="mb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PiggyBank className="h-5 w-5 text-[#2DD4BF]" />
            <div>
              <h2 className="font-display text-base font-bold text-white">My Savings Goals</h2>
              <p className="text-xs text-[#94A3B8]">Save money for things you plan to buy</p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="glass-pill inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#2DD4BF] hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5" />
            New Goal
          </button>
        </div>

        {showNewGoal && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            onSubmit={handleCreateGoal}
            className="mb-4 space-y-2.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
          >
            <input
              type="text"
              required
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="Goal name (e.g., Emergency Fund, Bike)"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white outline-none focus:border-[#2DD4BF]/50"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder={`Target (${symbol})`}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white outline-none tabular-nums"
              />
              <input
                type="number"
                value={goalSaved}
                onChange={(e) => setGoalSaved(e.target.value)}
                placeholder={`Saved so far (${symbol})`}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white outline-none tabular-nums"
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {(['teal', 'amber', 'emerald', 'sky'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setGoalColor(c)}
                    className={`h-6 w-6 cursor-pointer rounded-full border-2 ${
                      goalColor === c ? 'border-white scale-110' : 'border-transparent opacity-60'
                    }`}
                    style={{ backgroundColor: GOAL_COLORS[c] }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                {editingGoalId !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGoalId(null);
                      setShowNewGoal(false);
                    }}
                    className="cursor-pointer rounded-full border border-white/10 px-3 py-1.5 text-xs text-[#94A3B8] hover:text-white"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  className="teal-cta cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold"
                >
                  {editingGoalId !== null ? 'Save Vault' : 'Create Vault'}
                </button>
              </div>
            </div>
          </motion.form>
        )}

        {goals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-6 text-center text-xs text-[#64748B]">
            Create a savings vault to lock away part of your monthly salary.
          </div>
        ) : (
          <div className="space-y-3">
            {goals.map((g) => {
              const pct = Math.min(100, Math.round((g.savedAmount / Math.max(1, g.targetAmount)) * 100));
              const color = GOAL_COLORS[g.color] ?? GOAL_COLORS.teal;
              return (
                <div
                  key={g.id}
                  className="rounded-2xl border border-white/8 bg-white/[0.025] p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">{g.name}</h3>
                      <p className="mt-0.5 text-xs text-[#94A3B8] tabular-nums">
                        {formatMoney(g.savedAmount, currency)} of{' '}
                        {formatMoney(g.targetAmount, currency)} ({pct}%)
                      </p>
                    </div>
                    {g.id !== undefined && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditGoal(g)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/15"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(g.id!)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/20 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.7 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}66` }}
                    />
                  </div>

                  {g.id !== undefined && (
                    <div className="mt-3 flex items-center gap-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        value={depositInputs[g.id] ?? ''}
                        onChange={(e) =>
                          setDepositInputs((prev) => ({ ...prev, [g.id!]: e.target.value }))
                        }
                        placeholder={`Add ${symbol} to vault`}
                        className="w-full rounded-xl border border-white/8 bg-white/[0.04] px-3 py-1.5 text-xs text-white outline-none tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeposit(g.id!)}
                        className="cursor-pointer rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2DD4BF]/20 hover:text-[#2DD4BF]"
                      >
                        + Deposit
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </motion.section>
    </div>
  );
}
