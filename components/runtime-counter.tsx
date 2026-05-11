'use client';

import { useEffect, useState } from 'react';
import { formatDuration } from '@/lib/utils';

export function RuntimeCounter({ startedAt }: { startedAt: Date | string }) {
  const start = typeof startedAt === 'string' ? new Date(startedAt) : startedAt;
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = now === null ? 0 : now - start.getTime();
  return (
    <div className="font-mono text-sm font-medium tabular-nums" suppressHydrationWarning>
      {now === null ? ' ' : formatDuration(elapsed)}
    </div>
  );
}
