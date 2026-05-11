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
  const { name, description, service, gpuType } = parsed.data;

  try {
    const [created] = await db
      .insert(instances)
      .values({
        name,
        description: description || null,
        service,
        gpuType,
        status: 'running',
      })
      .returning();

    await db.insert(instanceLogs).values([
      {
        instanceId: created.id,
        eventType: 'created',
        message: `Instance "${name}" created`,
        metadata: {
          name,
          description: description || null,
          service,
          serviceLabel: SERVICE_LABELS[service] ?? service,
          gpuType,
        },
      },
      {
        instanceId: created.id,
        eventType: 'started',
        message: `Started on ${SERVICE_LABELS[service] ?? service} with ${gpuType}`,
        metadata: {
          service,
          serviceLabel: SERVICE_LABELS[service] ?? service,
          gpuType,
          startedAt: created.startedAt.toISOString(),
        },
      },
    ]);

    revalidatePath('/');
    return { ok: true, data: { id: created.id } };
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

    await db
      .update(instances)
      .set({ status: 'stopped', stoppedAt, updatedAt: stoppedAt })
      .where(eq(instances.id, id));

    await db.insert(instanceLogs).values({
      instanceId: id,
      eventType: 'stopped',
      message: `Stopped after ${formatDuration(runtimeMs)}`,
      metadata: {
        stoppedAt: stoppedAt.toISOString(),
        startedAt: existing.startedAt.toISOString(),
        runtimeMs,
        runtimeHuman: formatDuration(runtimeMs),
      },
    });

    revalidatePath('/');
    return { ok: true };
  } catch (err) {
    console.error('stopInstance failed', err);
    return { ok: false, error: 'Failed to stop instance. Check server logs.' };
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
