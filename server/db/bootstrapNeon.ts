import { neon } from '@neondatabase/serverless';
import { getDb } from './client';
import { seedIfEmpty } from './autoSeed';

let initializedUrl = '';

export async function ensureNeonSchemaReady(): Promise<boolean> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || url.includes('ep-example.eu-central-1.aws.neon.tech')) {
    return false;
  }
  if (initializedUrl === url) {
    return true;
  }

  const sql = neon(url);

  await sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      id SERIAL PRIMARY KEY,
      brand_name TEXT NOT NULL DEFAULT 'USTA AUTO',
      hero_title TEXT NOT NULL,
      hero_subtitle TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      work_hours TEXT NOT NULL,
      free_bays INTEGER NOT NULL DEFAULT 3,
      total_bays INTEGER NOT NULL DEFAULT 6,
      promo_banner TEXT NOT NULL DEFAULT '',
      ai_provider TEXT NOT NULL DEFAULT 'gemini',
      telegram_bot_username TEXT NOT NULL DEFAULT 'usta_auto_javdat_bot',
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS services (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      price_uzs INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 45,
      warranty_months INTEGER NOT NULL DEFAULT 6,
      popular_models TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 1
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS knowledge_base (
      id SERIAL PRIMARY KEY,
      question TEXT NOT NULL,
      normalized_question TEXT NOT NULL,
      answer TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'admin',
      hits INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id SERIAL PRIMARY KEY,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'user',
      kb_entry_id INTEGER,
      is_edited BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS feedback_requests (
      id SERIAL PRIMARY KEY,
      client_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      car_model TEXT NOT NULL,
      service_title TEXT NOT NULL,
      preferred_time TEXT NOT NULL,
      comment TEXT NOT NULL DEFAULT '',
      origin TEXT NOT NULL DEFAULT 'web',
      status TEXT NOT NULL DEFAULT 'new',
      telegram_sent BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  if (getDb()) {
    await seedIfEmpty();
  }

  initializedUrl = url;
  return true;
}
