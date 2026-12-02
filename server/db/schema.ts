import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const siteSettingsTable = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  brandName: text('brand_name').notNull().default('USTA AUTO'),
  heroTitle: text('hero_title').notNull(),
  heroSubtitle: text('hero_subtitle').notNull(),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  workHours: text('work_hours').notNull(),
  freeBays: integer('free_bays').notNull().default(3),
  totalBays: integer('total_bays').notNull().default(6),
  promoBanner: text('promo_banner').notNull().default(''),
  aiProvider: text('ai_provider').notNull().default('gemini'),
  telegramBotUsername: text('telegram_bot_username')
    .notNull()
    .default('usta_auto_tashkent_bot'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const servicesTable = pgTable('services', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  priceUzs: integer('price_uzs').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(45),
  warrantyMonths: integer('warranty_months').notNull().default(6),
  popularModels: text('popular_models').notNull().default(''),
  description: text('description').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(1),
});

export const knowledgeBaseTable = pgTable('knowledge_base', {
  id: serial('id').primaryKey(),
  question: text('question').notNull(),
  normalizedQuestion: text('normalized_question').notNull(),
  answer: text('answer').notNull(),
  source: text('source').notNull().default('admin'),
  hits: integer('hits').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const chatMessagesTable = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull(),
  role: text('role').notNull(),
  content: text('content').notNull(),
  source: text('source').notNull().default('user'),
  kbEntryId: integer('kb_entry_id'),
  isEdited: boolean('is_edited').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const feedbackRequestsTable = pgTable('feedback_requests', {
  id: serial('id').primaryKey(),
  clientName: text('client_name').notNull(),
  phone: text('phone').notNull(),
  carModel: text('car_model').notNull(),
  serviceTitle: text('service_title').notNull(),
  preferredTime: text('preferred_time').notNull(),
  comment: text('comment').notNull().default(''),
  origin: text('origin').notNull().default('web'),
  status: text('status').notNull().default('new'),
  telegramSent: boolean('telegram_sent').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
