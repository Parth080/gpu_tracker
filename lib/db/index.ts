import { createClient } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import * as schema from './schema';

type Db = LibSQLDatabase<typeof schema>;

let cached: Db | undefined;

function initDb(): Db {
  if (cached) return cached;
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url) {
    throw new Error(
      'TURSO_DATABASE_URL is not set. Copy .env.example to .env.local and add your Turso credentials.'
    );
  }
  const client = createClient({ url, authToken });
  cached = drizzle(client, { schema });
  return cached;
}

export const db = new Proxy({} as Db, {
  get(_target, prop, receiver) {
    return Reflect.get(initDb(), prop, receiver);
  },
}) as Db;

export * from './schema';
