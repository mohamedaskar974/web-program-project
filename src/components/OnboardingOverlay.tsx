import { motion } from 'framer-motion';
import { BellRing, Database, ShieldCheck, Sparkles } from 'lucide-react';
import type { CurrencyCode } from '../types/wallet';

interface OnboardingOverlayProps {
  currency: CurrencyCode;
  onStartOwn: () => void;
  onTryDemo: () => void;
}

export function OnboardingOverlay({
  onStartOwn,
  onTryDemo,
}: OnboardingOverlayProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card relative overflow-hidden rounded-3xl p-6"
    >
      <div className="teal-glow-bg pointer-events-none absolute inset-0" />
      <div className="amber-glow-bg pointer-events-none absolute inset-0" />

      <div className="relative z-10">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3 py-1 text-[11px] font-semibold text-[#2DD4BF]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Simple Personal Salary Tracker</span>
        </div>

        <h2 className="font-display mt-3 text-2xl font-extrabold leading-tight text-white">
          Track Your Salary, Spending &amp; Bills Easily
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
          See how much money is left, where you spent your salary, which bills you need to pay, and
          easy ways to save money. Everything stays private on your phone, and you can edit or
          correct any number anytime.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
            <Database className="h-4 w-4 text-[#2DD4BF]" />
            <p className="mt-1.5 text-xs font-semibold text-white">Saved on Your Phone</p>
            <p className="text-[11px] text-[#94A3B8]">Your data stays private</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
            <BellRing className="h-4 w-4 text-[#F59E0B]" />
            <p className="mt-1.5 text-xs font-semibold text-white">Bill Reminders</p>
            <p className="text-[11px] text-[#94A3B8]">Never miss due payments</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <p className="mt-1.5 text-xs font-semibold text-white">Edit Anything Anytime</p>
            <p className="text-[11px] text-[#94A3B8]">Easy fix if you type wrong</p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onStartOwn}
            className="teal-cta flex-1 cursor-pointer rounded-full px-5 py-3 text-sm font-bold"
          >
            + Add My Salary Now
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onTryDemo}
            className="glass-pill cursor-pointer rounded-full px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            Load Example Month
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
