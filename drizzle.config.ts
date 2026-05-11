import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

config({ path: '.env.local' });
config({ path: '.env' });

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  throw new Error(
    'TURSO_DATABASE_URL is not set. Add it to .env.local before running drizzle-kit.'
  );
}

const isLocalFile = url.startsWith('file:');

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: isLocalFile ? 'sqlite' : 'turso',
  dbCredentials: isLocalFile ? { url } : { url, authToken: authToken ?? '' },
  strict: true,
  verbose: true,
});
