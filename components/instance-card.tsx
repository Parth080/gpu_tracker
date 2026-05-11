'use client';

import { useState } from 'react';
import { Cpu, FileText, Play, Server, Square } from 'lucide-react';
import type { Instance } from '@/lib/db';
import { SERVICE_LABELS } from '@/lib/constants';
import { RuntimeCounter } from './runtime-counter';
import { LogsDialog } from './logs-dialog';
import { cn, formatDuration } from '@/lib/utils';

type CardProps = {
  instance: Instance;
} & (
  | { onStop: (id: string, name: string) => void; onRestart?: never }
  | { onRestart: (id: string, name: string) => void; onStop?: never }
);

export function InstanceCard(props: CardProps) {
  const { instance } = props;
  const [logsOpen, setLogsOpen] = useState(false);
  const isRunning = instance.status === 'running';
  const isOptimistic = instance.id.startsWith('optimistic-');

  function handleStop() {
    if (isOptimistic) return;
    if (!('onStop' in props) || !props.onStop) return;
    if (!confirm(`Stop "${instance.name}"?`)) return;
    props.onStop(instance.id, instance.name);
  }

  function handleRestart() {
    if (isOptimistic) return;
    if (!('onRestart' in props) || !props.onRestart) return;
    if (!confirm(`Restart "${instance.name}"?`)) return;
    props.onRestart(instance.id, instance.name);
  }

  const startedAt =
    typeof instance.startedAt === 'string' ? new Date(instance.startedAt) : instance.startedAt;
  const stoppedAt = instance.stoppedAt
    ? typeof instance.stoppedAt === 'string'
      ? new Date(instance.stoppedAt)
      : instance.stoppedAt
    : null;
  const finalRuntime = stoppedAt ? stoppedAt.getTime() - startedAt.getTime() : 0;

  return (
    <>
      <div
        className={cn(
          'group relative flex flex-col rounded-xl border bg-white p-4 shadow-sm transition dark:bg-zinc-900',
          isRunning
            ? 'border-emerald-200 dark:border-emerald-900/60'
            : 'border-zinc-200 dark:border-zinc-800',
          isOptimistic && 'opacity-70'
        )}
      >
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-medium" title={instance.name}>
              {instance.name}
            </h3>
            {instance.description && (
              <p
                className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400"
                title={instance.description}
              >
                {instance.description}
              </p>
            )}
          </div>
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
              isRunning
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
            )}
          >
            <span
              className={cn(
                'size-1.5 rounded-full',
                isRunning ? 'animate-pulse bg-emerald-500' : 'bg-zinc-400'
              )}
            />
            {isRunning ? 'Running' : 'Stopped'}
          </span>
        </div>

        <div className="mb-3 space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <Server className="size-3.5 shrink-0" />
            <span>{SERVICE_LABELS[instance.service] ?? instance.service}</span>
          </div>
          <div className="flex items-center gap-2">
            <Cpu className="size-3.5 shrink-0" />
            <span>
              {instance.gpuCount > 1 && (
                <span className="font-semibold">{instance.gpuCount}× </span>
              )}
              {instance.gpuType}
            </span>
          </div>
        </div>

        <div className="mb-4 rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-950/60">
          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
            Runtime
          </div>
          {isRunning ? (
            <RuntimeCounter startedAt={startedAt} />
          ) : (
            <div className="font-mono text-sm font-medium tabular-nums">
              {formatDuration(finalRuntime)}
            </div>
          )}
        </div>

        <div className="mt-auto flex gap-2">
          <button
            type="button"
            onClick={() => setLogsOpen(true)}
            disabled={isOptimistic}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-300 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:focus:ring-zinc-700"
          >
            <FileText className="size-3.5" />
            Logs
          </button>
          {isRunning && 'onStop' in props && props.onStop && (
            <button
              type="button"
              onClick={handleStop}
              disabled={isOptimistic}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-300 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/60 dark:focus:ring-red-900"
            >
              <Square className="size-3.5" />
              Stop
            </button>
          )}
          {!isRunning && 'onRestart' in props && props.onRestart && (
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/60 dark:focus:ring-emerald-900"
            >
              <Play className="size-3.5" />
              Restart
            </button>
          )}
        </div>
      </div>

      <LogsDialog open={logsOpen} onOpenChange={setLogsOpen} instance={instance} />
    </>
  );
}
