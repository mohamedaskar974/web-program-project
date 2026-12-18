import Dexie, { type EntityTable } from 'dexie';
import type {
  ExpenseTransaction,
  PaymentReminder,
  SalaryRecord,
  SavingsGoal,
  WalletSettings,
} from '../types/wallet';
import { getMonthKey, todayISO } from '../utils/formatters';

export interface WalletProfile {
  id: string;
  name: string;
  dbName: string;
}

const PROFILES_KEY = 'pv_profiles_v1';
const ACTIVE_PROFILE_KEY = 'pv_active_profile_v1';

const DEFAULT_PROFILE: WalletProfile = {
  id: 'default',
  name: 'My Wallet',
  dbName: 'PulseVaultLocalDB',
};

export function getProfiles(): WalletProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [DEFAULT_PROFILE];
    const parsed = JSON.parse(raw) as WalletProfile[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEFAULT_PROFILE];
  } catch {
    return [DEFAULT_PROFILE];
  }
}

export function getActiveProfile(): WalletProfile {
  const profiles = getProfiles();
  try {
    const activeId = localStorage.getItem(ACTIVE_PROFILE_KEY);
    return profiles.find((p) => p.id === activeId) ?? profiles[0];
  } catch {
    return profiles[0];
  }
}

export function createProfile(name: string): WalletProfile {
  const profiles = getProfiles();
  const id = `u_${Date.now().toString(36)}`;
  const profile: WalletProfile = {
    id,
    name: name.trim() || `Wallet ${profiles.length + 1}`,
    dbName: `PulseVaultLocalDB_${id}`,
  };
  localStorage.setItem(PROFILES_KEY, JSON.stringify([...profiles, profile]));
  localStorage.setItem(ACTIVE_PROFILE_KEY, profile.id);
  return profile;
}

export function switchProfile(profileId: string): void {
  localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
  window.location.reload();
}

export async function deleteProfile(profileId: string): Promise<void> {
  if (profileId === 'default') return;
  const profiles = getProfiles();
  const target = profiles.find((p) => p.id === profileId);
  const next = profiles.filter((p) => p.id !== profileId);
  localStorage.setItem(PROFILES_KEY, JSON.stringify(next));
  if (getActiveProfile().id === profileId) {
    localStorage.setItem(ACTIVE_PROFILE_KEY, next[0]?.id ?? 'default');
  }
  if (target) {
    await Dexie.delete(target.dbName);
  }
  window.location.reload();
}

class PulseVaultDB extends Dexie {
  settings!: EntityTable<WalletSettings, 'id'>;
  salaries!: EntityTable<SalaryRecord, 'id'>;
  transactions!: EntityTable<ExpenseTransaction, 'id'>;
  savingsGoals!: EntityTable<SavingsGoal, 'id'>;
  reminders!: EntityTable<PaymentReminder, 'id'>;

  constructor(dbName: string) {
    super(dbName);
    this.version(1).stores({
      settings: 'id',
      salaries: '++id, monthKey, creditedDate',
      transactions: '++id, monthKey, category, bucket, date, isRecurring',
      savingsGoals: '++id, name, createdAt',
    });
    this.version(2).stores({
      settings: 'id',
      salaries: '++id, monthKey, creditedDate',
      transactions: '++id, monthKey, category, bucket, date, isRecurring',
      savingsGoals: '++id, name, createdAt',
      reminders: '++id, dueDay, lastPaidMonth, createdAt',
    });
  }
}

const activeProfile = getActiveProfile();
export const db = new PulseVaultDB(activeProfile.dbName);

export const DEFAULT_SETTINGS: WalletSettings = {
  id: 'main',
  currency: 'INR',
  payday: 1,
  splitNeeds: 50,
  splitWants: 30,
  splitSavings: 20,
  pinCode: null,
  userName: activeProfile.name,
  onboarded: false,
};

export async function ensureSettings(): Promise<WalletSettings> {
  try {
    if (navigator.storage?.persist) {
      void navigator.storage.persist();
    }
    const existing = await db.settings.get('main');
    if (existing) return existing;
    await db.settings.put(DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function upsertSettings(patch: Partial<WalletSettings>): Promise<WalletSettings> {
  const existing = (await db.settings.get('main')) ?? DEFAULT_SETTINGS;
  const next: WalletSettings = { ...existing, ...patch, id: 'main' };
  await db.settings.put(next);
  return next;
}

export async function seedSampleMonth(currencyAmountScale = 1): Promise<void> {
  const monthKey = getMonthKey(new Date());
  const now = Date.now();
  const baseDate = monthKey;

  const existingSalaries = await db.salaries.where('monthKey').equals(monthKey).count();
  if (existingSalaries === 0) {
    await db.salaries.add({
      monthKey,
      amount: Math.round(65000 * currencyAmountScale),
      bonus: Math.round(5000 * currencyAmountScale),
      creditedDate: `${baseDate}-01`,
      source: 'Monthly Salary',
      createdAt: now,
    });
  }

  const existingTx = await db.transactions.where('monthKey').equals(monthKey).count();
  if (existingTx === 0) {
    const sampleTx: Omit<ExpenseTransaction, 'id'>[] = [
      {
        monthKey,
        amount: Math.round(14500 * currencyAmountScale),
        category: 'bills',
        bucket: 'needs',
        paymentMode: 'Bank',
        title: 'Apartment Rent & Maintenance',
        date: `${baseDate}-02`,
        isRecurring: true,
        createdAt: now - 500000,
      },
      {
        monthKey,
        amount: Math.round(3200 * currencyAmountScale),
        category: 'bills',
        bucket: 'needs',
        paymentMode: 'UPI',
        title: 'Electricity & Fiber Internet',
        date: `${baseDate}-03`,
        isRecurring: true,
        createdAt: now - 400000,
      },
      {
        monthKey,
        amount: Math.round(2850 * currencyAmountScale),
        category: 'food',
        bucket: 'needs',
        paymentMode: 'UPI',
        title: 'Weekly Groceries & Fresh Produce',
        date: `${baseDate}-04`,
        isRecurring: false,
        createdAt: now - 300000,
      },
      {
        monthKey,
        amount: Math.round(1490 * currencyAmountScale),
        category: 'food',
        bucket: 'wants',
        paymentMode: 'UPI',
        title: 'Dinner Delivery & Coffee',
        date: `${baseDate}-05`,
        isRecurring: false,
        createdAt: now - 250000,
      },
      {
        monthKey,
        amount: Math.round(2200 * currencyAmountScale),
        category: 'transport',
        bucket: 'needs',
        paymentMode: 'Card',
        title: 'Fuel & Metro Pass',
        date: `${baseDate}-06`,
        isRecurring: false,
        createdAt: now - 200000,
      },
      {
        monthKey,
        amount: Math.round(998 * currencyAmountScale),
        category: 'subscriptions',
        bucket: 'wants',
        paymentMode: 'Card',
        title: 'Streaming & Cloud Apps',
        date: `${baseDate}-06`,
        isRecurring: true,
        createdAt: now - 150000,
      },
      {
        monthKey,
        amount: Math.round(3400 * currencyAmountScale),
        category: 'shopping',
        bucket: 'wants',
        paymentMode: 'Card',
        title: 'Sneakers & Essentials',
        date: todayISO(),
        isRecurring: false,
        createdAt: now - 100000,
      },
    ];
    await db.transactions.bulkAdd(sampleTx);
  }

  const existingGoals = await db.savingsGoals.count();
  if (existingGoals === 0) {
    await db.savingsGoals.bulkAdd([
      {
        name: 'Emergency Reserve',
        targetAmount: Math.round(150000 * currencyAmountScale),
        savedAmount: Math.round(48000 * currencyAmountScale),
        color: 'teal',
        createdAt: now - 100000,
      },
      {
        name: 'Travel & Upgrade Fund',
        targetAmount: Math.round(50000 * currencyAmountScale),
        savedAmount: Math.round(14500 * currencyAmountScale),
        color: 'amber',
        createdAt: now - 50000,
      },
    ]);
  }

  const existingReminders = await db.reminders.count();
  if (existingReminders === 0) {
    const todayDay = new Date().getDate();
    await db.reminders.bulkAdd([
      {
        title: 'Mobile Recharge & Data Plan',
        amount: Math.round(599 * currencyAmountScale),
        dueDay: todayDay,
        category: 'bills',
        paymentMode: 'UPI',
        isRecurringMonthly: true,
        lastPaidMonth: null,
        notes: 'Monthly mobile pack',
        createdAt: now - 30000,
      },
      {
        title: 'Credit Card / EMI Payment',
        amount: Math.round(4500 * currencyAmountScale),
        dueDay: Math.min(28, todayDay + 3),
        category: 'bills',
        paymentMode: 'Bank',
        isRecurringMonthly: true,
        lastPaidMonth: null,
        notes: 'Auto-reminder before due date',
        createdAt: now - 20000,
      },
      {
        title: 'Cloud & OTT Subscriptions',
        amount: Math.round(649 * currencyAmountScale),
        dueDay: Math.min(28, todayDay + 6),
        category: 'subscriptions',
        paymentMode: 'Card',
        isRecurringMonthly: true,
        lastPaidMonth: null,
        notes: 'Review before renewal',
        createdAt: now - 10000,
      },
    ]);
  }

  await upsertSettings({ onboarded: true });
}

export async function exportAllData(): Promise<string> {
  const [settings, salaries, transactions, savingsGoals, reminders] = await Promise.all([
    db.settings.toArray(),
    db.salaries.toArray(),
    db.transactions.toArray(),
    db.savingsGoals.toArray(),
    db.reminders.toArray(),
  ]);
  return JSON.stringify(
    {
      app: 'PulseVault',
      version: 2,
      exportedAt: new Date().toISOString(),
      settings,
      salaries,
      transactions,
      savingsGoals,
      reminders,
    },
    null,
    2
  );
}

export async function importAllData(jsonText: string): Promise<void> {
  const parsed = JSON.parse(jsonText) as {
    app?: string;
    settings?: WalletSettings[];
    salaries?: SalaryRecord[];
    transactions?: ExpenseTransaction[];
    savingsGoals?: SavingsGoal[];
    reminders?: PaymentReminder[];
  };
  if (parsed.app !== 'PulseVault') {
    throw new Error('Invalid PulseVault backup file.');
  }
  await db.transaction(
    'rw',
    [db.settings, db.salaries, db.transactions, db.savingsGoals, db.reminders],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.salaries.clear(),
        db.transactions.clear(),
        db.savingsGoals.clear(),
        db.reminders.clear(),
      ]);
      if (parsed.settings?.length) await db.settings.bulkPut(parsed.settings);
      if (parsed.salaries?.length) await db.salaries.bulkPut(parsed.salaries);
      if (parsed.transactions?.length) await db.transactions.bulkPut(parsed.transactions);
      if (parsed.savingsGoals?.length) await db.savingsGoals.bulkPut(parsed.savingsGoals);
      if (parsed.reminders?.length) await db.reminders.bulkPut(parsed.reminders);
    }
  );
}

export async function clearAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.settings, db.salaries, db.transactions, db.savingsGoals, db.reminders],
    async () => {
      await Promise.all([
        db.salaries.clear(),
        db.transactions.clear(),
        db.savingsGoals.clear(),
        db.reminders.clear(),
      ]);
      await db.settings.put({ ...DEFAULT_SETTINGS, onboarded: true });
    }
  );
}
