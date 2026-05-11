import type { Instance } from '@/lib/db';
import { InstanceCard } from './instance-card';

export function InstancesList({
  instances,
  variant,
}: {
  instances: Instance[];
  variant: 'running' | 'stopped';
}) {
  if (instances.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
        <p className="text-sm text-zinc-500">
          {variant === 'running'
            ? 'No instances running. Launch one below.'
            : 'No historical instances yet.'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {instances.map((inst) => (
        <InstanceCard key={inst.id} instance={inst} />
      ))}
    </div>
  );
}
