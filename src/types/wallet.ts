export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED';

export type ExpenseCategory =
  | 'food'
  | 'bills'
  | 'transport'
  | 'shopping'
  | 'subscriptions'
  | 'health'
  | 'family'
  | 'entertainment'
  | 'other';

export type BucketType = 'needs' | 'wants' | 'savings';

export type PaymentMode = 'UPI' | 'Card' | 'Cash' | 'Bank';

export interface WalletSettings {
  id: string;
  currency: CurrencyCode;
  payday: number;
  splitNeeds: number;
  splitWants: number;
  splitSavings: number;
  pinCode: string | null;
  userName: string;
  onboarded: boolean;
}

export interface SalaryRecord {
  id?: number;
  monthKey: string; // YYYY-MM
  amount: number;
  bonus: number;
  creditedDate: string; // YYYY-MM-DD
  source: string;
  createdAt: number;
}

export interface ExpenseTransaction {
  id?: number;
  monthKey: string; // YYYY-MM
  amount: number;
  category: ExpenseCategory;
  bucket: BucketType;
  paymentMode: PaymentMode;
  title: string;
  date: string; // YYYY-MM-DD
  isRecurring: boolean;
  createdAt: number;
}

export interface SavingsGoal {
  id?: number;
  name: string;
  targetAmount: number;
  savedAmount: number;
  color: 'teal' | 'amber' | 'emerald' | 'sky';
  createdAt: number;
}

export interface CategoryMeta {
  id: ExpenseCategory;
  label: string;
  defaultBucket: BucketType;
  color: string;
  bgTint: string;
  emoji: string;
}

export interface SavingsInsight {
  id: string;
  severity: 'good' | 'warn' | 'alert' | 'tip';
  title: string;
  description: string;
  potentialMonthlySave?: number;
}

export interface PaymentReminder {
  id?: number;
  title: string;
  amount: number;
  dueDay: number; // 1..31
  category: ExpenseCategory;
  paymentMode: PaymentMode;
  isRecurringMonthly: boolean;
  lastPaidMonth: string | null; // YYYY-MM when paid
  notes: string;
  createdAt: number;
}
