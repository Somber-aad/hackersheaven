'use client';

import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface Props {
  deadline: string | Date;
  style?: React.CSSProperties;
}

export default function DeadlineCountdown({ deadline, style }: Props) {
  const [display, setDisplay] = useState('');
  const [urgency, setUrgency] = useState<'green' | 'orange' | 'red'>('green');

  useEffect(() => {
    const tick = () => {
      const diff = new Date(deadline).getTime() - Date.now();
      if (diff <= 0) {
        setDisplay('Ended');
        setUrgency('red');
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const text = d > 0 ? `${d}d ${h}h ${m}m ${s}s remaining` : `${h}h ${m}m ${s}s remaining`;
      setDisplay(text);
      if (diff < 86400000) setUrgency('red');
      else if (diff < 259200000) setUrgency('orange');
      else setUrgency('green');
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  const color = urgency === 'red' ? '#ef4444' : urgency === 'orange' ? '#f97316' : '#22c55e';

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color, fontVariantNumeric: 'tabular-nums', ...style }}>
      <Clock size={12} />
      {display}
    </span>
  );
}
