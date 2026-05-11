import type { Instance } from '@/lib/db';
import { InstanceCard } from './instance-card';

type ListProps = {
  instances: Instance[];
} & (
  | { variant: 'running'; onStop: (id: string, name: string) => void; onRestart?: never }
  | { variant: 'stopped'; onRestart: (id: string, name: string) => void; onStop?: never }
);

export function InstancesList(props: ListProps) {
  const { instances, variant } = props;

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
      {instances.map((inst) =>
        props.variant === 'running' ? (
          <InstanceCard key={inst.id} instance={inst} onStop={props.onStop} />
        ) : (
          <InstanceCard key={inst.id} instance={inst} onRestart={props.onRestart} />
        )
      )}
    </div>
  );
}
