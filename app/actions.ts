'use server';

import { revalidatePath } from 'next/cache';
import { desc, eq } from 'drizzle-orm';
import { db, instances, instanceLogs } from '@/lib/db';
import { createInstanceSchema } from '@/lib/validators';
import { SERVICE_LABELS } from '@/lib/constants';
import { formatDuration } from '@/lib/utils';

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string };

export async function createInstance(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = createInstanceSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue?.message ?? 'Invalid input' };
  }
  const { name, description, service, gpuType, gpuCount } = parsed.data;

  const id = crypto.randomUUID();
  const now = new Date();
  const serviceLabel = SERVICE_LABELS[service] ?? service;
  const gpuDescription = gpuCount > 1 ? `${gpuCount}× ${gpuType}` : gpuType;

  try {
    await db.batch([
      db.insert(instances).values({
        id,
        name,
        description: description || null,
        service,
        gpuType,
        gpuCount,
        status: 'running',
        startedAt: now,
        createdAt: now,
        updatedAt: now,
      }),
      db.insert(instanceLogs).values([
        {
          instanceId: id,
          eventType: 'created',
          message: `Instance "${name}" created`,
          metadata: {
            name,
            description: description || null,
            service,
            serviceLabel,
            gpuType,
            gpuCount,
          },
          createdAt: now,
        },
        {
          instanceId: id,
          eventType: 'started',
          message: `Started on ${serviceLabel} with ${gpuDescription}`,
          metadata: {
            service,
            serviceLabel,
            gpuType,
            gpuCount,
            startedAt: now.toISOString(),
          },
          createdAt: new Date(now.getTime() + 1),
        },
      ]),
    ]);

    revalidatePath('/');
    return { ok: true, data: { id } };
  } catch (err) {
    console.error('createInstance failed', err);
    return { ok: false, error: 'Failed to create instance. Check server logs.' };
  }
}

export async function stopInstance(id: string): Promise<ActionResult> {
  if (!id || typeof id !== 'string') {
    return { ok: false, error: 'Invalid id' };
  }

  try {
    const [existing] = await db
      .select()
      .from(instances)
      .where(eq(instances.id, id))
      .limit(1);

    if (!existing) {
      return { ok: false, error: 'Instance not found' };
    }
    if (existing.status === 'stopped') {
      return { ok: false, error: 'Instance already stopped' };
    }

    const stoppedAt = new Date();
    const runtimeMs = stoppedAt.getTime() - existing.startedAt.getTime();

    await db.batch([
      db
        .update(instances)
        .set({ status: 'stopped', stoppedAt, updatedAt: stoppedAt })
        .where(eq(instances.id, id)),
      db.insert(instanceLogs).values({
        instanceId: id,
        eventType: 'stopped',
        message: `Stopped after ${formatDuration(runtimeMs)}`,
        metadata: {
          stoppedAt: stoppedAt.toISOString(),
          startedAt: existing.startedAt.toISOString(),
          runtimeMs,
          runtimeHuman: formatDuration(runtimeMs),
        },
        createdAt: stoppedAt,
      }),
    ]);

    revalidatePath('/');
    return { ok: true };
  } catch (err) {
    console.error('stopInstance failed', err);
    return { ok: false, error: 'Failed to stop instance. Check server logs.' };
  }
}

export async function restartInstance(id: string): Promise<ActionResult> {
  if (!id || typeof id !== 'string') {
    return { ok: false, error: 'Invalid id' };
  }

  try {
    const [existing] = await db
      .select()
      .from(instances)
      .where(eq(instances.id, id))
      .limit(1);

    if (!existing) {
      return { ok: false, error: 'Instance not found' };
    }
    if (existing.status === 'running') {
      return { ok: false, error: 'Instance is already running' };
    }

    const restartedAt = new Date();
    const previousRuntimeMs =
      existing.stoppedAt && existing.startedAt
        ? existing.stoppedAt.getTime() - existing.startedAt.getTime()
        : 0;

    await db.batch([
      db
        .update(instances)
        .set({
          status: 'running',
          startedAt: restartedAt,
          stoppedAt: null,
          updatedAt: restartedAt,
        })
        .where(eq(instances.id, id)),
      db.insert(instanceLogs).values({
        instanceId: id,
        eventType: 'restarted',
        message: `Restarted (previous run: ${formatDuration(previousRuntimeMs)})`,
        metadata: {
          restartedAt: restartedAt.toISOString(),
          previousStartedAt: existing.startedAt?.toISOString() ?? null,
          previousStoppedAt: existing.stoppedAt?.toISOString() ?? null,
          previousRuntimeMs,
          previousRuntimeHuman: formatDuration(previousRuntimeMs),
        },
        createdAt: restartedAt,
      }),
    ]);

    revalidatePath('/');
    return { ok: true };
  } catch (err) {
    console.error('restartInstance failed', err);
    return { ok: false, error: 'Failed to restart instance. Check server logs.' };
  }
}

export async function getInstanceLogs(id: string) {
  if (!id || typeof id !== 'string') return [];
  return db
    .select()
    .from(instanceLogs)
    .where(eq(instanceLogs.instanceId, id))
    .orderBy(desc(instanceLogs.createdAt));
}
