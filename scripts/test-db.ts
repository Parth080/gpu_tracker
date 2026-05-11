import { config } from 'dotenv';
config({ path: '.env.local' });

import { eq, desc } from 'drizzle-orm';
import { db, instances, instanceLogs } from '../lib/db';

async function main() {
  console.log('1. Inserting via batch (create flow)...');
  const id = crypto.randomUUID();
  const now = new Date();
  await db.batch([
    db.insert(instances).values({
      id,
      name: 'test-restart-flow',
      description: 'Smoke test for restart',
      service: 'modal',
      gpuType: 'H100 80GB',
      status: 'running',
      startedAt: now,
      createdAt: now,
      updatedAt: now,
    }),
    db.insert(instanceLogs).values([
      { instanceId: id, eventType: 'created', message: 'created', createdAt: now },
      {
        instanceId: id,
        eventType: 'started',
        message: 'started',
        createdAt: new Date(now.getTime() + 1),
      },
    ]),
  ]);
  console.log('   ok');

  console.log('\n2. Stopping...');
  const stoppedAt = new Date(now.getTime() + 5000);
  await db.batch([
    db
      .update(instances)
      .set({ status: 'stopped', stoppedAt, updatedAt: stoppedAt })
      .where(eq(instances.id, id)),
    db.insert(instanceLogs).values({
      instanceId: id,
      eventType: 'stopped',
      message: 'stopped after 5s',
      createdAt: stoppedAt,
    }),
  ]);

  console.log('\n3. Restarting...');
  const restartedAt = new Date(stoppedAt.getTime() + 10000);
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
      message: 'restarted',
      createdAt: restartedAt,
    }),
  ]);

  console.log('\n4. Checking final state...');
  const [final] = await db.select().from(instances).where(eq(instances.id, id));
  console.log(`   status: ${final.status} (expected: running)`);
  console.log(`   stoppedAt: ${final.stoppedAt} (expected: null)`);
  console.log(`   startedAt: ${final.startedAt.toISOString()} (should be the restart time)`);

  const logs = await db
    .select()
    .from(instanceLogs)
    .where(eq(instanceLogs.instanceId, id))
    .orderBy(desc(instanceLogs.createdAt));
  console.log(`\n   ${logs.length} logs (expected: 4)`);
  for (const l of logs) console.log(`   - [${l.eventType}] ${l.message}`);

  console.log('\n5. Cleaning up...');
  await db.delete(instances).where(eq(instances.id, id));

  const assertions = [
    final.status === 'running',
    final.stoppedAt === null,
    logs.length === 4,
    logs[0].eventType === 'restarted',
  ];
  if (assertions.every((a) => a)) {
    console.log('\n✓ All assertions passed');
  } else {
    console.error('\n✗ FAILED — some assertions did not hold');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
