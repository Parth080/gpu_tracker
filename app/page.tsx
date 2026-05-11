import { desc } from 'drizzle-orm';
import { db, instances } from '@/lib/db';
import { InstancesView } from '@/components/instances-view';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const all = await db.select().from(instances).orderBy(desc(instances.startedAt));

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-10 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">GPU Usage Tracker</h1>
          <p className="mt-2 text-sm text-zinc-500">
            Track running GPU instances across Modal, Vast.ai, and Runpod for your team.
          </p>
        </div>
        <div className="hidden text-right text-xs text-zinc-400 sm:block">
          <div>{all.filter((i) => i.status === 'running').length} running</div>
          <div>{all.length} total</div>
        </div>
      </header>

      <InstancesView initialInstances={all} />

      <footer className="mt-16 border-t border-zinc-200 pt-6 text-center text-xs text-zinc-400 dark:border-zinc-800">
        Self-hosted GPU tracker · Next.js + Drizzle + Turso
      </footer>
    </main>
  );
}
