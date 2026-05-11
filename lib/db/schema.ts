import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

const cuid = () => crypto.randomUUID();

export const instances = sqliteTable(
  'instances',
  {
    id: text('id').primaryKey().$defaultFn(cuid),
    name: text('name').notNull(),
    description: text('description'),
    service: text('service').notNull(),
    gpuType: text('gpu_type').notNull(),
    gpuCount: integer('gpu_count').notNull().default(1),
    status: text('status').notNull().default('running'),
    startedAt: integer('started_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    stoppedAt: integer('stopped_at', { mode: 'timestamp_ms' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index('idx_instances_status').on(t.status),
    index('idx_instances_started_at').on(t.startedAt),
  ]
);

export const instanceLogs = sqliteTable(
  'instance_logs',
  {
    id: text('id').primaryKey().$defaultFn(cuid),
    instanceId: text('instance_id')
      .notNull()
      .references(() => instances.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    message: text('message').notNull(),
    metadata: text('metadata', { mode: 'json' }).$type<Record<string, unknown>>().default({}),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index('idx_logs_instance_id').on(t.instanceId),
    index('idx_logs_created_at').on(t.createdAt),
  ]
);

export type Instance = typeof instances.$inferSelect;
export type InstanceInsert = typeof instances.$inferInsert;
export type InstanceLog = typeof instanceLogs.$inferSelect;
export type InstanceLogInsert = typeof instanceLogs.$inferInsert;
