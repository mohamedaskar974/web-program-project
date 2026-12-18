import type {
  CategoryMeta,
  CurrencyCode,
  ExpenseCategory,
  ExpenseTransaction,
  SalaryRecord,
  SavingsInsight,
  WalletSettings,
} from '../types/wallet';
import { formatMoney, getDaysInMonth, getMonthKey } from './formatters';

export const CATEGORY_MAP: Record<ExpenseCategory, CategoryMeta> = {
  food: {
    id: 'food',
    label: 'Food & Dining',
    defaultBucket: 'needs',
    color: '#2DD4BF',
    bgTint: 'rgba(45, 212, 191, 0.14)',
    emoji: '🍽️',
  },
  bills: {
    id: 'bills',
    label: 'Rent & Bills',
    defaultBucket: 'needs',
    color: '#38BDF8',
    bgTint: 'rgba(56, 189, 248, 0.14)',
    emoji: '⚡',
  },
  transport: {
    id: 'transport',
    label: 'Travel & Fuel',
    defaultBucket: 'needs',
    color: '#60A5FA',
    bgTint: 'rgba(96, 165, 250, 0.14)',
    emoji: '🚕',
  },
  shopping: {
    id: 'shopping',
    label: 'Shopping',
    defaultBucket: 'wants',
    color: '#F59E0B',
    bgTint: 'rgba(245, 158, 11, 0.14)',
    emoji: '🛍️',
  },
  subscriptions: {
    id: 'subscriptions',
    label: 'Subscriptions',
    defaultBucket: 'wants',
    color: '#FB923C',
    bgTint: 'rgba(251, 146, 60, 0.14)',
    emoji: '📺',
  },
  health: {
    id: 'health',
    label: 'Health & Care',
    defaultBucket: 'needs',
    color: '#34D399',
    bgTint: 'rgba(52, 211, 153, 0.14)',
    emoji: '💊',
  },
  family: {
    id: 'family',
    label: 'Family & Home',
    defaultBucket: 'needs',
    color: '#A78BFA',
    bgTint: 'rgba(167, 139, 250, 0.14)',
    emoji: '🏠',
  },
  entertainment: {
    id: 'entertainment',
    label: 'Fun & Outings',
    defaultBucket: 'wants',
    color: '#F472B6',
    bgTint: 'rgba(244, 114, 182, 0.14)',
    emoji: '🎬',
  },
  other: {
    id: 'other',
    label: 'Other',
    defaultBucket: 'wants',
    color: '#94A3B8',
    bgTint: 'rgba(148, 163, 184, 0.14)',
    emoji: '🧾',
  },
};

export const CATEGORIES_LIST = Object.values(CATEGORY_MAP);

export interface MonthSummary {
  totalSalary: number;
  baseSalary: number;
  totalBonus: number;
  totalSpent: number;
  remaining: number;
  spentPercent: number;
  daysInMonth: number;
  daysElapsed: number;
  daysRemaining: number;
  dailySafeLimit: number;
  dailyAverageSpend: number;
  projectedMonthEndSpend: number;
  projectedSavings: number;
  targetSavingsAmount: number;
  needsSpent: number;
  wantsSpent: number;
  savingsAllocated: number;
  recurringTotal: number;
  noSpendDays: number;
  categoryTotals: {
    category: CategoryMeta;
    amount: number;
    percent: number;
    count: number;
  }[];
  dailySeries: { day: number; amount: number }[];
}

export function computeMonthSummary(
  monthKey: string,
  salaries: SalaryRecord[],
  transactions: ExpenseTransaction[],
  settings: WalletSettings
): MonthSummary {
  const baseSalary = salaries.reduce((sum, s) => sum + s.amount, 0);
  const totalBonus = salaries.reduce((sum, s) => sum + s.bonus, 0);
  const totalSalary = baseSalary + totalBonus;

  const totalSpent = transactions.reduce((sum, t) => sum + t.amount, 0);
  const remaining = totalSalary - totalSpent;
  const spentPercent = totalSalary > 0 ? Math.min(100, Math.round((totalSpent / totalSalary) * 100)) : 0;

  const daysInMonth = getDaysInMonth(monthKey);
  const currentMonthKey = getMonthKey(new Date());
  const todayDay = new Date().getDate();

  let daysElapsed = daysInMonth;
  let daysRemaining = 0;

  if (monthKey === currentMonthKey) {
    daysElapsed = Math.max(1, todayDay);
    daysRemaining = Math.max(1, daysInMonth - todayDay + 1);
  } else if (monthKey > currentMonthKey) {
    daysElapsed = 1;
    daysRemaining = daysInMonth;
  }

  const targetSavingsAmount = Math.round((totalSalary * settings.splitSavings) / 100);
  const spendableAfterSavings = Math.max(0, totalSalary - targetSavingsAmount - totalSpent);
  const dailySafeLimit =
    totalSalary > 0
      ? Math.max(0, Math.round(spendableAfterSavings / Math.max(1, daysRemaining)))
      : 0;

  const dailyAverageSpend = Math.round(totalSpent / Math.max(1, daysElapsed));
  const projectedMonthEndSpend =
    monthKey === currentMonthKey ? dailyAverageSpend * daysInMonth : totalSpent;
  const projectedSavings = totalSalary - projectedMonthEndSpend;

  let needsSpent = 0;
  let wantsSpent = 0;
  let savingsAllocated = 0;
  let recurringTotal = 0;

  const catTotalsMap = new Map<ExpenseCategory, { amount: number; count: number }>();
  const daySpendMap = new Map<number, number>();

  for (const tx of transactions) {
    if (tx.bucket === 'needs') needsSpent += tx.amount;
    else if (tx.bucket === 'wants') wantsSpent += tx.amount;
    else savingsAllocated += tx.amount;

    if (tx.isRecurring) recurringTotal += tx.amount;

    const prevCat = catTotalsMap.get(tx.category) ?? { amount: 0, count: 0 };
    catTotalsMap.set(tx.category, { amount: prevCat.amount + tx.amount, count: prevCat.count + 1 });

    const dayNum = Number(tx.date.split('-')[2] || 1);
    daySpendMap.set(dayNum, (daySpendMap.get(dayNum) ?? 0) + tx.amount);
  }

  let noSpendDays = 0;
  for (let d = 1; d <= daysElapsed; d++) {
    if (!daySpendMap.has(d)) noSpendDays++;
  }

  const categoryTotals = Array.from(catTotalsMap.entries())
    .map(([catId, info]) => ({
      category: CATEGORY_MAP[catId],
      amount: info.amount,
      percent: totalSpent > 0 ? Math.round((info.amount / totalSpent) * 100) : 0,
      count: info.count,
    }))
    .sort((a, b) => b.amount - a.amount);

  const dailySeries: { day: number; amount: number }[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    dailySeries.push({ day: d, amount: daySpendMap.get(d) ?? 0 });
  }

  return {
    totalSalary,
    baseSalary,
    totalBonus,
    totalSpent,
    remaining,
    spentPercent,
    daysInMonth,
    daysElapsed,
    daysRemaining,
    dailySafeLimit,
    dailyAverageSpend,
    projectedMonthEndSpend,
    projectedSavings,
    targetSavingsAmount,
    needsSpent,
    wantsSpent,
    savingsAllocated,
    recurringTotal,
    noSpendDays,
    categoryTotals,
    dailySeries,
  };
}

export function generateSavingsInsights(
  summary: MonthSummary,
  settings: WalletSettings,
  currency: CurrencyCode,
  unpaidBillsTotal = 0
): SavingsInsight[] {
  const insights: SavingsInsight[] = [];

  if (summary.totalSalary <= 0) {
    insights.push({
      id: 'no-salary',
      severity: 'tip',
      title: 'Log this month’s salary first',
      description:
        'Add your credited salary so PulseVault can calculate your daily safe-to-spend cap and savings targets.',
    });
    return insights;
  }

  // 0. Upcoming Unpaid Bills Management Suggestion
  if (unpaidBillsTotal > 0) {
    const freeCash = summary.remaining - unpaidBillsTotal;
    const safeDailyAfterBills = Math.max(
      0,
      Math.round(Math.max(0, freeCash - summary.targetSavingsAmount) / Math.max(1, summary.daysRemaining))
    );
    insights.push({
      id: 'bills-reserve',
      severity: freeCash < 0 ? 'alert' : 'tip',
      title:
        freeCash < 0
          ? `Reserve ${formatMoney(unpaidBillsTotal, currency)} for unpaid bills immediately`
          : `Set aside ${formatMoney(unpaidBillsTotal, currency)} for upcoming dues`,
      description:
        freeCash < 0
          ? `Your remaining salary (${formatMoney(summary.remaining, currency)}) is short by ${formatMoney(Math.abs(freeCash), currency)} to cover upcoming bills. Pause all non-essential spending.`
          : `After paying upcoming bills, you have ${formatMoney(freeCash, currency)} left. Keep daily discretionary spending under ${formatMoney(safeDailyAfterBills, currency)}/day to protect your savings.`,
    });
  }

  // 1. Pace / Burn-Rate Warning or Praise
  const expectedPacePercent = Math.round((summary.daysElapsed / summary.daysInMonth) * 100);
  if (summary.projectedSavings < summary.targetSavingsAmount) {
    const gap = summary.targetSavingsAmount - summary.projectedSavings;
    const dailyTrim = Math.ceil(gap / Math.max(1, summary.daysRemaining));
    insights.push({
      id: 'pace-alert',
      severity: summary.remaining < 0 ? 'alert' : 'warn',
      title: 'Spending pace threatens your savings goal',
      description: `At ${formatMoney(summary.dailyAverageSpend, currency)}/day, you may miss your ${settings.splitSavings}% savings goal by ${formatMoney(gap, currency)}. Trimming ${formatMoney(dailyTrim, currency)}/day puts you back on track.`,
      potentialMonthlySave: gap,
    });
  } else {
    insights.push({
      id: 'pace-good',
      severity: 'good',
      title: 'You are ahead of your savings target',
      description: `Great discipline! You’re on track to save ${formatMoney(summary.projectedSavings, currency)} this month (${expectedPacePercent}% of the month elapsed, ${summary.spentPercent}% of salary used).`,
    });
  }

  // 2. Wants vs Target Split
  const wantsBudget = Math.round((summary.totalSalary * settings.splitWants) / 100);
  if (summary.wantsSpent > wantsBudget && wantsBudget > 0) {
    const over = summary.wantsSpent - wantsBudget;
    insights.push({
      id: 'wants-over',
      severity: 'warn',
      title: 'Lifestyle (“Wants”) bucket exceeded',
      description: `Non-essential spending hit ${formatMoney(summary.wantsSpent, currency)} vs your ${settings.splitWants}% limit (${formatMoney(wantsBudget, currency)}). Pause impulse buys to recover ${formatMoney(over, currency)}.`,
      potentialMonthlySave: over,
    });
  }

  // 3. Top Discretionary Leak
  const topDiscretionary = summary.categoryTotals.find(
    (c) => c.category.defaultBucket === 'wants' || c.category.id === 'food'
  );
  if (topDiscretionary && topDiscretionary.amount > 0) {
    const twentyPercentCut = Math.round(topDiscretionary.amount * 0.2);
    insights.push({
      id: 'top-leak',
      severity: 'tip',
      title: `Cut 20% from ${topDiscretionary.category.label}`,
      description: `${topDiscretionary.category.label} took ${topDiscretionary.percent}% of your spending (${formatMoney(topDiscretionary.amount, currency)}). Trimming 20% saves ${formatMoney(twentyPercentCut, currency)}/mo (${formatMoney(twentyPercentCut * 12, currency)}/year).`,
      potentialMonthlySave: twentyPercentCut,
    });
  }

  // 4. Recurring Subscriptions Check
  if (summary.recurringTotal > 0) {
    const recPct = Math.round((summary.recurringTotal / summary.totalSalary) * 100);
    insights.push({
      id: 'recurring',
      severity: recPct > 45 ? 'warn' : 'tip',
      title: `${recPct}% locked in fixed bills & subscriptions`,
      description: `${formatMoney(summary.recurringTotal, currency)} goes to recurring commitments. Audit unused streaming or app plans once a quarter to unlock instant savings.`,
    });
  }

  // 5. No-Spend Streak Praise
  if (summary.noSpendDays >= 2) {
    insights.push({
      id: 'nospend',
      severity: 'good',
      title: `${summary.noSpendDays} Zero-Spend Days this month`,
      description:
        'Each zero-spend day stretches your daily safe limit and builds compounding savings momentum.',
    });
  }

  return insights;
}
