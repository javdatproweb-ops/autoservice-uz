import dotenv from 'dotenv';
import { eq, inArray, like } from 'drizzle-orm';
import { getDb } from '../server/db/client';
import {
  chatMessagesTable,
  feedbackRequestsTable,
  knowledgeBaseTable,
  siteSettingsTable,
} from '../server/db/schema';
import { INITIAL_SITE_SETTINGS } from '../src/data/initialData';

dotenv.config();

async function cleanupE2eArtifacts() {
  const db = getDb();
  if (!db) return;

  await db
    .update(siteSettingsTable)
    .set({ heroTitle: INITIAL_SITE_SETTINGS.heroTitle });

  await db
    .delete(feedbackRequestsTable)
    .where(
      inArray(feedbackRequestsTable.clientName, [
        'Жавдат Тест',
        'Клиент из Mini App',
      ]),
    );

  await db
    .delete(knowledgeBaseTable)
    .where(
      like(
        knowledgeBaseTable.question,
        'Сколько стоит проверка кондиционера на трассе%',
      ),
    );

  await db
    .delete(knowledgeBaseTable)
    .where(
      eq(
        knowledgeBaseTable.question,
        'Сколько стоит замена антифриза на Tracker?',
      ),
    );

  await db
    .delete(chatMessagesTable)
    .where(like(chatMessagesTable.sessionId, 'sess_%'));

  console.log('Тестовые E2E-записи очищены из облачной БД Neon.');
}

cleanupE2eArtifacts().catch((err) => {
  console.error(err);
  process.exit(1);
});
