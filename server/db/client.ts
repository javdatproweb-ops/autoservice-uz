import dotenv from 'dotenv';
import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

dotenv.config();

let cachedDb: NeonHttpDatabase<typeof schema> | null = null;
let cachedUrl = '';

export function getDb(): NeonHttpDatabase<typeof schema> | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || url.includes('ep-example.eu-central-1.aws.neon.tech')) {
    return null;
  }
  if (cachedDb && cachedUrl === url) {
    return cachedDb;
  }
  const sql = neon(url);
  cachedDb = drizzle(sql, { schema });
  cachedUrl = url;
  return cachedDb;
}
