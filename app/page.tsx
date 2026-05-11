import { desc } from 'drizzle-orm';
import { db, instances } from '@/lib/db';
import { CreateInstanceForm } from '@/components/create-instance-form';
import { InstancesList } from '@/components/instances-list';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const all = await db.select().from(instances).orderBy(desc(instances.startedAt));
  const running = all.filter((i) => i.status === 'running');
  const stopped = all.filter((i) => i.status === 'stopped');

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
          <div>{running.length} running</div>
          <div>{all.length} total</div>
        </div>
      </header>

      <section className="mb-12">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-xl font-semibold">Running</h2>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
            {running.length}
          </span>
        </div>
        <InstancesList instances={running} variant="running" />
      </section>

      <section className="mb-12">
        <h2 className="mb-4 text-xl font-semibold">Launch new instance</h2>
        <CreateInstanceForm />
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-xl font-semibold">History</h2>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            {stopped.length}
          </span>
        </div>
        <InstancesList instances={stopped} variant="stopped" />
      </section>

      <footer className="mt-16 border-t border-zinc-200 pt-6 text-center text-xs text-zinc-400 dark:border-zinc-800">
        Self-hosted GPU tracker · Next.js + Drizzle + Neon
      </footer>
    </main>
  );
}
