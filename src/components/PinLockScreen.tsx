import { useState } from 'react';
import { motion } from 'framer-motion';
import { Delete, Shield } from 'lucide-react';

interface PinLockScreenProps {
  expectedPin: string;
  onUnlock: () => void;
}

export function PinLockScreen({ expectedPin, onUnlock }: PinLockScreenProps) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  const handleDigit = (d: string) => {
    if (entered.length >= 4) return;
    const next = entered + d;
    setEntered(next);
    setError(false);

    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => {
          setEntered('');
          setError(false);
        }, 550);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090B0E] px-6">
      <div className="teal-glow-bg pointer-events-none absolute inset-0" />
      <motion.div
        animate={error ? { x: [-8, 8, -6, 6, 0] } : {}}
        transition={{ duration: 0.35 }}
        className="relative z-10 flex w-full max-w-xs flex-col items-center"
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF]">
          <Shield className="h-7 w-7" />
        </div>
        <h1 className="font-display text-xl font-bold text-white">PulseVault Locked</h1>
        <p className="mt-1 text-xs text-[#94A3B8]">
          {error ? 'Incorrect PIN, try again' : 'Enter your 4-digit local PIN'}
        </p>

        {/* PIN Dots */}
        <div className="my-7 flex gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-3.5 w-3.5 rounded-full border transition-all ${
                i < entered.length
                  ? error
                    ? 'border-rose-400 bg-rose-400 scale-110'
                    : 'border-[#2DD4BF] bg-[#2DD4BF] scale-110'
                  : 'border-white/25 bg-transparent'
              }`}
            />
          ))}
        </div>

        {/* Keypad */}
        <div className="grid w-full grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <motion.button
              key={n}
              whileTap={{ scale: 0.92 }}
              onClick={() => handleDigit(n)}
              className="glass-card flex h-14 cursor-pointer items-center justify-center rounded-2xl text-xl font-bold text-white"
            >
              {n}
            </motion.button>
          ))}
          <div />
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => handleDigit('0')}
            className="glass-card flex h-14 cursor-pointer items-center justify-center rounded-2xl text-xl font-bold text-white"
          >
            0
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => setEntered((p) => p.slice(0, -1))}
            className="glass-card flex h-14 cursor-pointer items-center justify-center rounded-2xl text-[#94A3B8]"
          >
            <Delete className="h-5 w-5" />
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
