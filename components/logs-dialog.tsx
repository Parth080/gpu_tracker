'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { format } from 'date-fns';
import { getInstanceLogs } from '@/app/actions';
import type { Instance, InstanceLog } from '@/lib/db';
import { SERVICE_LABELS } from '@/lib/constants';
import { cn } from '@/lib/utils';

const TS = 'yyyy-MM-dd HH:mm:ss';

export function LogsDialog({
  open,
  onOpenChange,
  instance,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  instance: Instance;
}) {
  const [logs, setLogs] = useState<InstanceLog[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setLogs(null);
    getInstanceLogs(instance.id)
      .then((data) => {
        if (!cancelled) setLogs(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, instance.id]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onOpenChange(false);
    }
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  const startedAt =
    typeof instance.startedAt === 'string' ? new Date(instance.startedAt) : instance.startedAt;
  const stoppedAt = instance.stoppedAt
    ? typeof instance.stoppedAt === 'string'
      ? new Date(instance.stoppedAt)
      : instance.stoppedAt
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="logs-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-zinc-200 bg-white shadow-xl sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h2 id="logs-title" className="truncate text-lg font-semibold">
              {instance.name}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {SERVICE_LABELS[instance.service] ?? instance.service} ·{' '}
              {instance.gpuCount > 1 && `${instance.gpuCount}× `}
              {instance.gpuType}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close logs"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {instance.description && (
            <div className="mb-4 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-700 dark:bg-zinc-950/60 dark:text-zinc-300">
              {instance.description}
            </div>
          )}

          {loading ? (
            <div className="py-8 text-center text-sm text-zinc-500">Loading logs...</div>
          ) : !logs || logs.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-500">No logs.</div>
          ) : (
            <ol className="space-y-3">
              {logs.map((log) => {
                const ts =
                  typeof log.createdAt === 'string' ? new Date(log.createdAt) : log.createdAt;
                const metaKeys = log.metadata ? Object.keys(log.metadata) : [];
                return (
                  <li
                    key={log.id}
                    className="border-l-2 border-zinc-200 pl-3 dark:border-zinc-800"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                          log.eventType === 'created' &&
                            'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
                          log.eventType === 'started' &&
                            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
                          log.eventType === 'restarted' &&
                            'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
                          log.eventType === 'stopped' &&
                            'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
                          log.eventType !== 'created' &&
                            log.eventType !== 'started' &&
                            log.eventType !== 'restarted' &&
                            log.eventType !== 'stopped' &&
                            'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                        )}
                      >
                        {log.eventType}
                      </span>
                      <span className="text-xs text-zinc-400 tabular-nums">
                        {format(ts, TS)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm">{log.message}</p>
                    {metaKeys.length > 0 && (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-[11px] text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">
                          metadata
                        </summary>
                        <pre className="mt-1 max-h-40 overflow-auto rounded bg-zinc-50 p-2 text-[11px] dark:bg-zinc-950/60">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      </details>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="border-t border-zinc-200 px-6 py-3 text-[11px] text-zinc-500 dark:border-zinc-800">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span>
              ID: <span className="font-mono">{instance.id.slice(0, 8)}</span>
            </span>
            <span>Started: {format(startedAt, TS)}</span>
            {stoppedAt && <span>Stopped: {format(stoppedAt, TS)}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
