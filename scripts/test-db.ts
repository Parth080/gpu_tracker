import { config } from 'dotenv';
config({ path: '.env.local' });

import { eq, desc } from 'drizzle-orm';
import { db, instances, instanceLogs } from '../lib/db';

async function main() {
  console.log('1. Inserting test instance...');
  const [created] = await db
    .insert(instances)
    .values({
      name: 'test-llama-finetune',
      description: 'Quick smoke test',
      service: 'modal',
      gpuType: 'h100',
    })
    .returning();
  console.log('   created:', created);

  console.log('\n2. Inserting logs...');
  await db.insert(instanceLogs).values([
    {
      instanceId: created.id,
      eventType: 'created',
      message: 'Test instance created',
      metadata: { source: 'test-script' },
    },
    {
      instanceId: created.id,
      eventType: 'started',
      message: 'Started on Modal with H100',
      metadata: { service: 'modal', gpuType: 'h100' },
    },
  ]);
  console.log('   logs inserted');

  console.log('\n3. Querying all instances...');
  const all = await db.select().from(instances).orderBy(desc(instances.startedAt));
  console.log('   instance count:', all.length);
  console.log('   running:', all.filter((i) => i.status === 'running').length);

  console.log('\n4. Stopping the instance...');
  await db
    .update(instances)
    .set({ status: 'stopped', stoppedAt: new Date(), updatedAt: new Date() })
    .where(eq(instances.id, created.id));
  await db.insert(instanceLogs).values({
    instanceId: created.id,
    eventType: 'stopped',
    message: 'Stopped via test',
  });
  console.log('   stopped');

  console.log('\n5. Querying logs for this instance...');
  const logs = await db
    .select()
    .from(instanceLogs)
    .where(eq(instanceLogs.instanceId, created.id))
    .orderBy(desc(instanceLogs.createdAt));
  console.log('   log count:', logs.length);
  for (const log of logs) {
    console.log(`   - [${log.eventType}] ${log.message}`);
  }

  console.log('\n6. Cleaning up test row...');
  await db.delete(instances).where(eq(instances.id, created.id));
  console.log('   deleted');

  console.log('\nDONE — DB layer works end-to-end.');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
