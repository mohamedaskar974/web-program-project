import { motion } from 'framer-motion';
import { Database, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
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
          <span>100% On-Device Personal Wallet</span>
        </div>

        <h2 className="font-display mt-3 text-2xl font-extrabold leading-tight text-white">
          Monitor Every Rupee of Your Monthly Salary
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
          Track where your salary goes, get live daily safe-to-spend limits, and discover exact
          ways to save more—with your database stored privately inside your phone.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
            <Database className="h-4 w-4 text-[#2DD4BF]" />
            <p className="mt-1.5 text-xs font-semibold text-white">In-App Local DB</p>
            <p className="text-[11px] text-[#94A3B8]">Zero external servers</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
            <Smartphone className="h-4 w-4 text-[#F59E0B]" />
            <p className="mt-1.5 text-xs font-semibold text-white">iOS & Android</p>
            <p className="text-[11px] text-[#94A3B8]">Install via Home Screen</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <p className="mt-1.5 text-xs font-semibold text-white">Savings Coach</p>
            <p className="text-[11px] text-[#94A3B8]">Smart burn-rate alerts</p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onStartOwn}
            className="teal-cta flex-1 cursor-pointer rounded-full px-5 py-3 text-sm font-bold"
          >
            Enter This Month’s Salary
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onTryDemo}
            className="glass-pill cursor-pointer rounded-full px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            Try Sample Month
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
