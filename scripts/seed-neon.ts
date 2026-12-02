import dotenv from 'dotenv';
import { count } from 'drizzle-orm';
import { getDb } from '../server/db/client';
import {
  feedbackRequestsTable,
  knowledgeBaseTable,
  servicesTable,
  siteSettingsTable,
} from '../server/db/schema';
import {
  INITIAL_FEEDBACK_REQUESTS,
  INITIAL_KNOWLEDGE_BASE,
  INITIAL_SERVICES,
  INITIAL_SITE_SETTINGS,
} from '../src/data/initialData';

dotenv.config();

async function seedNeonDatabase() {
  const db = getDb();
  if (!db) {
    throw new Error(
      'DATABASE_URL не настроен. Сначала создайте БД через Neon CLI и добавьте DATABASE_URL в .env.',
    );
  }

  const [{ value: settingsCount }] = await db
    .select({ value: count() })
    .from(siteSettingsTable);

  if (settingsCount === 0) {
    await db.insert(siteSettingsTable).values({
      brandName: INITIAL_SITE_SETTINGS.brandName,
      heroTitle: INITIAL_SITE_SETTINGS.heroTitle,
      heroSubtitle: INITIAL_SITE_SETTINGS.heroSubtitle,
      phone: INITIAL_SITE_SETTINGS.phone,
      address: INITIAL_SITE_SETTINGS.address,
      workHours: INITIAL_SITE_SETTINGS.workHours,
      freeBays: INITIAL_SITE_SETTINGS.freeBays,
      totalBays: INITIAL_SITE_SETTINGS.totalBays,
      promoBanner: INITIAL_SITE_SETTINGS.promoBanner,
      aiProvider: INITIAL_SITE_SETTINGS.aiProvider,
      telegramBotUsername: INITIAL_SITE_SETTINGS.telegramBotUsername,
    });
    console.log('Записаны стартовые настройки сайта в site_settings.');
  }

  const [{ value: srvCount }] = await db
    .select({ value: count() })
    .from(servicesTable);

  if (srvCount === 0) {
    await db.insert(servicesTable).values(
      INITIAL_SERVICES.map((s) => ({
        title: s.title,
        category: s.category,
        priceUzs: s.priceUzs,
        durationMinutes: s.durationMinutes,
        warrantyMonths: s.warrantyMonths,
        popularModels: s.popularModels,
        description: s.description,
        sortOrder: s.sortOrder,
      })),
    );
    console.log(`Добавлено ${INITIAL_SERVICES.length} услуг в services.`);
  }

  const [{ value: kbCount }] = await db
    .select({ value: count() })
    .from(knowledgeBaseTable);

  if (kbCount === 0) {
    await db.insert(knowledgeBaseTable).values(
      INITIAL_KNOWLEDGE_BASE.map((kb) => ({
        question: kb.question,
        normalizedQuestion: kb.normalizedQuestion,
        answer: kb.answer,
        source: kb.source,
        hits: kb.hits,
      })),
    );
    console.log(
      `Добавлено ${INITIAL_KNOWLEDGE_BASE.length} вопросов-ответов в knowledge_base.`,
    );
  }

  const [{ value: fbCount }] = await db
    .select({ value: count() })
    .from(feedbackRequestsTable);

  if (fbCount === 0) {
    await db.insert(feedbackRequestsTable).values(
      INITIAL_FEEDBACK_REQUESTS.map((fb) => ({
        clientName: fb.clientName,
        phone: fb.phone,
        carModel: fb.carModel,
        serviceTitle: fb.serviceTitle,
        preferredTime: fb.preferredTime,
        comment: fb.comment,
        origin: fb.origin,
        status: fb.status,
        telegramSent: fb.telegramSent,
      })),
    );
    console.log('Добавлена тестовая заявка в feedback_requests.');
  }

  console.log('Сидирование облачной БД Neon успешно завершено.');
}

seedNeonDatabase().catch((err) => {
  console.error('Ошибка сидирования Neon:', err);
  process.exit(1);
});
