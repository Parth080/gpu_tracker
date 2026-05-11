'use client';

import { useOptimistic, useTransition } from 'react';
import { toast } from 'sonner';
import type { Instance } from '@/lib/db';
import { createInstance, stopInstance, restartInstance } from '@/app/actions';
import type { CreateInstanceInput } from '@/lib/validators';
import { CreateInstanceForm } from './create-instance-form';
import { InstancesList } from './instances-list';

type OptimisticAction =
  | { type: 'add'; instance: Instance }
  | { type: 'stop'; id: string; at: Date }
  | { type: 'restart'; id: string; at: Date };

function reducer(state: Instance[], action: OptimisticAction): Instance[] {
  switch (action.type) {
    case 'add':
      return [action.instance, ...state];
    case 'stop':
      return state.map((i) =>
        i.id === action.id
          ? { ...i, status: 'stopped', stoppedAt: action.at, updatedAt: action.at }
          : i
      );
    case 'restart':
      return state.map((i) =>
        i.id === action.id
          ? {
              ...i,
              status: 'running',
              startedAt: action.at,
              stoppedAt: null,
              updatedAt: action.at,
            }
          : i
      );
  }
}

export function InstancesView({ initialInstances }: { initialInstances: Instance[] }) {
  const [optimistic, applyOptimistic] = useOptimistic(initialInstances, reducer);
  const [, startTransition] = useTransition();

  const running = optimistic.filter((i) => i.status === 'running');
  const stopped = optimistic.filter((i) => i.status === 'stopped');

  function handleCreate(input: CreateInstanceInput): Promise<boolean> {
    return new Promise((resolve) => {
      startTransition(async () => {
        const now = new Date();
        const tempInstance: Instance = {
          id: `optimistic-${crypto.randomUUID()}`,
          name: input.name,
          description: input.description || null,
          service: input.service,
          gpuType: input.gpuType,
          gpuCount: input.gpuCount,
          status: 'running',
          startedAt: now,
          stoppedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        applyOptimistic({ type: 'add', instance: tempInstance });

        const result = await createInstance(input);
        if (result.ok) {
          toast.success(`Started: ${input.name}`);
          resolve(true);
        } else {
          toast.error(result.error);
          resolve(false);
        }
      });
    });
  }

  function handleStop(id: string, name: string) {
    startTransition(async () => {
      applyOptimistic({ type: 'stop', id, at: new Date() });
      const result = await stopInstance(id);
      if (result.ok) {
        toast.success(`Stopped: ${name}`);
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleRestart(id: string, name: string) {
    startTransition(async () => {
      applyOptimistic({ type: 'restart', id, at: new Date() });
      const result = await restartInstance(id);
      if (result.ok) {
        toast.success(`Restarted: ${name}`);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <>
      <section className="mb-12">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-xl font-semibold">Running</h2>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
            {running.length}
          </span>
        </div>
        <InstancesList instances={running} variant="running" onStop={handleStop} />
      </section>

      <section className="mb-12">
        <h2 className="mb-4 text-xl font-semibold">Launch new instance</h2>
        <CreateInstanceForm onSubmit={handleCreate} />
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-xl font-semibold">History</h2>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            {stopped.length}
          </span>
        </div>
        <InstancesList instances={stopped} variant="stopped" onRestart={handleRestart} />
      </section>
    </>
  );
}
