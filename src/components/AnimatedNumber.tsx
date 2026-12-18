import { useEffect, useState } from 'react';
import { animate } from 'framer-motion';
import type { CurrencyCode } from '../types/wallet';
import { formatMoney } from '../utils/formatters';

interface AnimatedNumberProps {
  value: number;
  currency: CurrencyCode;
  compact?: boolean;
  className?: string;
}

export function AnimatedNumber({
  value,
  currency,
  compact = false,
  className = '',
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const controls = animate(displayValue, value, {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayValue(latest),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span className={`tabular-nums ${className}`}>{formatMoney(displayValue, currency, compact)}</span>;
}
