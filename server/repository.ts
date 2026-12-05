import fs from 'node:fs';
import path from 'node:path';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { getDb } from './db/client';
import { ensureNeonSchemaReady } from './db/bootstrapNeon';
import {
  chatMessagesTable,
  feedbackRequestsTable,
  knowledgeBaseTable,
  servicesTable,
  siteSettingsTable,
} from './db/schema';
import { generateMechanicAiAnswer } from './aiAgent';
import {
  INITIAL_FEEDBACK_REQUESTS,
  INITIAL_KNOWLEDGE_BASE,
  INITIAL_SERVICES,
  INITIAL_SITE_SETTINGS,
} from '../src/data/initialData';
import type {
  AiProvider,
  ChatMessage,
  FeedbackOrigin,
  FeedbackRequest,
  FeedbackStatus,
  KbSource,
  KnowledgeBaseItem,
  MessageSource,
  ServiceCategory,
  ServiceItem,
  SiteSettings,
} from '../src/types/domain';
import { normalizeQuestionText } from '../src/utils/formatters';

interface LocalSnapshot {
  settings: SiteSettings;
  services: ServiceItem[];
  knowledgeBase: KnowledgeBaseItem[];
  chatMessages: ChatMessage[];
  feedbackRequests: FeedbackRequest[];
}

const LOCAL_STORE_PATH = path.resolve(process.cwd(), '.local-store.json');

function loadLocalStore(): LocalSnapshot {
  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      const raw = fs.readFileSync(LOCAL_STORE_PATH, 'utf-8');
      return JSON.parse(raw) as LocalSnapshot;
    }
  } catch {
    // fallback to defaults
  }

  return {
    settings: { ...INITIAL_SITE_SETTINGS },
    services: [...INITIAL_SERVICES],
    knowledgeBase: [...INITIAL_KNOWLEDGE_BASE],
    chatMessages: [],
    feedbackRequests: [...INITIAL_FEEDBACK_REQUESTS],
  };
}

const memoryStore: LocalSnapshot = loadLocalStore();

function persistLocalStore() {
  try {
    fs.writeFileSync(
      LOCAL_STORE_PATH,
      JSON.stringify(memoryStore, null, 2),
      'utf-8',
    );
  } catch {
    // ignore fs errors in read-only serverless environments
  }
}

export function findBestKbMatch(
  question: string,
  kbItems: KnowledgeBaseItem[],
): KnowledgeBaseItem | null {
  const normalized = normalizeQuestionText(question);
  if (!normalized) return null;

  const exact = kbItems.find((kb) => kb.normalizedQuestion === normalized);
  if (exact) return exact;

  const qWords = normalized.split(' ').filter((w) => w.length >= 3);
  if (qWords.length === 0) return null;

  let best: KnowledgeBaseItem | null = null;
  let bestScore = 0;

  for (const item of kbItems) {
    const iWords = item.normalizedQuestion
      .split(' ')
      .filter((w) => w.length >= 3);
    if (iWords.length === 0) continue;

    let overlap = 0;
    for (const qw of qWords) {
      if (
        iWords.some(
          (iw) =>
            iw === qw ||
            (qw.length >= 4 &&
              iw.length >= 4 &&
              (iw.startsWith(qw.slice(0, 4)) || qw.startsWith(iw.slice(0, 4)))),
        )
      ) {
        overlap += 1;
      }
    }

    const score = overlap / Math.max(qWords.length, Math.min(iWords.length, 6));
    if (score >= 0.55 && score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return best;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const db = getDb();
  if (db) {
    const rows = await db
      .select()
      .from(siteSettingsTable)
      .orderBy(asc(siteSettingsTable.id))
      .limit(1);
    if (rows[0]) {
      const r = rows[0];
      return {
        id: r.id,
        brandName: r.brandName,
        heroTitle: r.heroTitle,
        heroSubtitle: r.heroSubtitle,
        phone: r.phone,
        address: r.address,
        workHours: r.workHours,
        freeBays: r.freeBays,
        totalBays: r.totalBays,
        promoBanner: r.promoBanner,
        aiProvider: (r.aiProvider as AiProvider) || 'gemini',
        telegramBotUsername: r.telegramBotUsername,
        updatedAt: r.updatedAt.toISOString(),
      };
    }
  }
  return memoryStore.settings;
}

export async function getServicesList(): Promise<ServiceItem[]> {
  const db = getDb();
  if (db) {
    const rows = await db
      .select()
      .from(servicesTable)
      .orderBy(asc(servicesTable.sortOrder), asc(servicesTable.id));
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category as ServiceCategory,
      priceUzs: r.priceUzs,
      durationMinutes: r.durationMinutes,
      warrantyMonths: r.warrantyMonths,
      popularModels: r.popularModels,
      description: r.description,
      sortOrder: r.sortOrder,
    }));
  }
  return memoryStore.services;
}

export async function getKnowledgeBaseList(): Promise<KnowledgeBaseItem[]> {
  const db = getDb();
  if (db) {
    const rows = await db
      .select()
      .from(knowledgeBaseTable)
      .orderBy(desc(knowledgeBaseTable.id));
    return rows.map((r) => ({
      id: r.id,
      question: r.question,
      normalizedQuestion: r.normalizedQuestion,
      answer: r.answer,
      source: r.source as KbSource,
      hits: r.hits,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  }
  return memoryStore.knowledgeBase;
}

export async function getAllChatMessages(
  ensureSessionId?: string,
): Promise<ChatMessage[]> {
  const db = getDb();
  if (db) {
    if (ensureSessionId) {
      const existing = await db
        .select()
        .from(chatMessagesTable)
        .where(eq(chatMessagesTable.sessionId, ensureSessionId))
        .limit(1);
      if (existing.length === 0) {
        await db.insert(chatMessagesTable).values({
          sessionId: ensureSessionId,
          role: 'assistant',
          content:
            'Здравствуйте. Я дежурный ИИ-механик автосервиса USTA AUTO в Ташкенте. Назовите модель автомобиля или симптом, и я рассчитаю стоимость работ в сумах.',
          source: 'kb',
          kbEntryId: null,
          isEdited: false,
        });
      }
    }
    const rows = await db
      .select()
      .from(chatMessagesTable)
      .orderBy(asc(chatMessagesTable.id));
    return rows.map((r) => ({
      id: r.id,
      sessionId: r.sessionId,
      role: r.role as 'user' | 'assistant',
      content: r.content,
      source: r.source as MessageSource,
      kbEntryId: r.kbEntryId,
      isEdited: r.isEdited,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  if (
    ensureSessionId &&
    !memoryStore.chatMessages.some((m) => m.sessionId === ensureSessionId)
  ) {
    const nextId =
      memoryStore.chatMessages.reduce((max, m) => Math.max(max, m.id), 0) + 1;
    const now = new Date().toISOString();
    memoryStore.chatMessages.push({
      id: nextId,
      sessionId: ensureSessionId,
      role: 'assistant',
      content:
        'Здравствуйте. Я дежурный ИИ-механик автосервиса USTA AUTO в Ташкенте. Назовите модель автомобиля или симптом, и я рассчитаю стоимость работ в сумах.',
      source: 'kb',
      kbEntryId: null,
      isEdited: false,
      createdAt: now,
      updatedAt: now,
    });
    persistLocalStore();
  }

  return memoryStore.chatMessages;
}

export async function getFeedbackList(): Promise<FeedbackRequest[]> {
  const db = getDb();
  if (db) {
    const rows = await db
      .select()
      .from(feedbackRequestsTable)
      .orderBy(desc(feedbackRequestsTable.id));
    return rows.map((r) => ({
      id: r.id,
      clientName: r.clientName,
      phone: r.phone,
      carModel: r.carModel,
      serviceTitle: r.serviceTitle,
      preferredTime: r.preferredTime,
      comment: r.comment,
      origin: r.origin as FeedbackOrigin,
      status: r.status as FeedbackStatus,
      telegramSent: r.telegramSent,
      createdAt: r.createdAt.toISOString(),
    }));
  }
  return memoryStore.feedbackRequests;
}

export async function getBootstrapPayload(sessionId?: string) {
  await ensureNeonSchemaReady().catch(() => false);
  const dbConnected = Boolean(getDb());
  const [settings, services, knowledgeBase, allChatMessages, feedbackRequests] =
    await Promise.all([
      getSiteSettings(),
      getServicesList(),
      getKnowledgeBaseList(),
      getAllChatMessages(sessionId),
      getFeedbackList(),
    ]);

  return {
    dbConnected,
    settings,
    services,
    knowledgeBase,
    allChatMessages,
    feedbackRequests,
  };
}

export async function updateSiteSettingsRepo(
  patch: Partial<SiteSettings>,
): Promise<SiteSettings> {
  const db = getDb();
  const current = await getSiteSettings();
  const next: SiteSettings = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };

  if (db) {
    await db
      .update(siteSettingsTable)
      .set({
        brandName: next.brandName,
        heroTitle: next.heroTitle,
        heroSubtitle: next.heroSubtitle,
        phone: next.phone,
        address: next.address,
        workHours: next.workHours,
        freeBays: next.freeBays,
        totalBays: next.totalBays,
        promoBanner: next.promoBanner,
        aiProvider: next.aiProvider,
        telegramBotUsername: next.telegramBotUsername,
        updatedAt: new Date(),
      })
      .where(eq(siteSettingsTable.id, current.id));
    return getSiteSettings();
  }

  memoryStore.settings = next;
  persistLocalStore();
  return next;
}

export async function upsertServiceRepo(
  input: Omit<ServiceItem, 'id'> & { id?: number },
): Promise<void> {
  const db = getDb();
  if (db) {
    if (input.id) {
      await db
        .update(servicesTable)
        .set({
          title: input.title,
          category: input.category,
          priceUzs: input.priceUzs,
          durationMinutes: input.durationMinutes,
          warrantyMonths: input.warrantyMonths,
          popularModels: input.popularModels,
          description: input.description,
          sortOrder: input.sortOrder,
        })
        .where(eq(servicesTable.id, input.id));
    } else {
      await db.insert(servicesTable).values({
        title: input.title,
        category: input.category,
        priceUzs: input.priceUzs,
        durationMinutes: input.durationMinutes,
        warrantyMonths: input.warrantyMonths,
        popularModels: input.popularModels,
        description: input.description,
        sortOrder: input.sortOrder,
      });
    }
    return;
  }

  if (input.id) {
    memoryStore.services = memoryStore.services.map((s) =>
      s.id === input.id ? { ...input, id: input.id } : s,
    );
  } else {
    const nextId =
      memoryStore.services.reduce((max, s) => Math.max(max, s.id), 0) + 1;
    memoryStore.services.push({ ...input, id: nextId });
  }
  persistLocalStore();
}

export async function deleteServiceRepo(id: number): Promise<void> {
  const db = getDb();
  if (db) {
    await db.delete(servicesTable).where(eq(servicesTable.id, id));
    return;
  }
  memoryStore.services = memoryStore.services.filter((s) => s.id !== id);
  persistLocalStore();
}

export async function upsertKbRepo(
  input: Pick<KnowledgeBaseItem, 'question' | 'answer'> & {
    id?: number;
    source?: KbSource;
  },
): Promise<KnowledgeBaseItem> {
  const normalized = normalizeQuestionText(input.question);
  const db = getDb();
  if (db) {
    if (input.id) {
      const [updated] = await db
        .update(knowledgeBaseTable)
        .set({
          question: input.question,
          normalizedQuestion: normalized,
          answer: input.answer,
          updatedAt: new Date(),
        })
        .where(eq(knowledgeBaseTable.id, input.id))
        .returning();
      return {
        id: updated.id,
        question: updated.question,
        normalizedQuestion: updated.normalizedQuestion,
        answer: updated.answer,
        source: updated.source as KbSource,
        hits: updated.hits,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    }

    const [inserted] = await db
      .insert(knowledgeBaseTable)
      .values({
        question: input.question,
        normalizedQuestion: normalized,
        answer: input.answer,
        source: input.source ?? 'admin',
        hits: input.source && input.source !== 'admin' ? 1 : 0,
      })
      .returning();

    return {
      id: inserted.id,
      question: inserted.question,
      normalizedQuestion: inserted.normalizedQuestion,
      answer: inserted.answer,
      source: inserted.source as KbSource,
      hits: inserted.hits,
      createdAt: inserted.createdAt.toISOString(),
      updatedAt: inserted.updatedAt.toISOString(),
    };
  }

  const now = new Date().toISOString();
  if (input.id) {
    let updatedItem: KnowledgeBaseItem | null = null;
    memoryStore.knowledgeBase = memoryStore.knowledgeBase.map((kb) => {
      if (kb.id === input.id) {
        updatedItem = {
          ...kb,
          question: input.question,
          normalizedQuestion: normalized,
          answer: input.answer,
          updatedAt: now,
        };
        return updatedItem;
      }
      return kb;
    });
    persistLocalStore();
    if (updatedItem) return updatedItem;
  }

  const nextId =
    memoryStore.knowledgeBase.reduce((max, kb) => Math.max(max, kb.id), 0) + 1;
  const created: KnowledgeBaseItem = {
    id: nextId,
    question: input.question,
    normalizedQuestion: normalized,
    answer: input.answer,
    source: input.source ?? 'admin',
    hits: input.source && input.source !== 'admin' ? 1 : 0,
    createdAt: now,
    updatedAt: now,
  };
  memoryStore.knowledgeBase = [created, ...memoryStore.knowledgeBase];
  persistLocalStore();
  return created;
}

export async function deleteKbRepo(id: number): Promise<void> {
  const db = getDb();
  if (db) {
    await db.delete(knowledgeBaseTable).where(eq(knowledgeBaseTable.id, id));
    return;
  }
  memoryStore.knowledgeBase = memoryStore.knowledgeBase.filter(
    (kb) => kb.id !== id,
  );
  persistLocalStore();
}

export async function processAssistantQuestion(
  sessionId: string,
  question: string,
): Promise<{
  answer: string;
  source: MessageSource;
  kbEntryId: number | null;
}> {
  const [settings, services, kbItems] = await Promise.all([
    getSiteSettings(),
    getServicesList(),
    getKnowledgeBaseList(),
  ]);

  // Гарантируем приветственное сообщение сессии
  await getAllChatMessages(sessionId);

  const matched = findBestKbMatch(question, kbItems);
  const db = getDb();

  let answerText = '';
  let replySource: MessageSource = 'kb';
  let kbEntryId: number | null = null;

  if (matched) {
    answerText = matched.answer;
    replySource = 'kb';
    kbEntryId = matched.id;

    if (db) {
      await db
        .update(knowledgeBaseTable)
        .set({ hits: sql`${knowledgeBaseTable.hits} + 1` })
        .where(eq(knowledgeBaseTable.id, matched.id));
    } else {
      memoryStore.knowledgeBase = memoryStore.knowledgeBase.map((kb) =>
        kb.id === matched.id ? { ...kb, hits: kb.hits + 1 } : kb,
      );
    }
  } else {
    const aiResult = await generateMechanicAiAnswer(
      question,
      settings.aiProvider,
      settings,
      services,
    );
    answerText = aiResult.answer;
    replySource = aiResult.providerUsed;

    const kbSource: KbSource =
      aiResult.providerUsed === 'gemini'
        ? 'ai_gemini'
        : aiResult.providerUsed === 'groq'
          ? 'ai_groq'
          : 'ai_fallback';

    // Автоматически сохраняем новый вопрос и ответ ИИ в нашу БД вопросов
    const savedKb = await upsertKbRepo({
      question,
      answer: answerText,
      source: kbSource,
    });
    kbEntryId = savedKb.id;
  }

  if (db) {
    await db.insert(chatMessagesTable).values([
      {
        sessionId,
        role: 'user',
        content: question,
        source: 'user',
        kbEntryId: null,
        isEdited: false,
      },
      {
        sessionId,
        role: 'assistant',
        content: answerText,
        source: replySource,
        kbEntryId,
        isEdited: false,
      },
    ]);
  } else {
    const baseId = memoryStore.chatMessages.reduce(
      (max, m) => Math.max(max, m.id),
      0,
    );
    const now = new Date().toISOString();
    memoryStore.chatMessages.push(
      {
        id: baseId + 1,
        sessionId,
        role: 'user',
        content: question,
        source: 'user',
        kbEntryId: null,
        isEdited: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: baseId + 2,
        sessionId,
        role: 'assistant',
        content: answerText,
        source: replySource,
        kbEntryId,
        isEdited: false,
        createdAt: now,
        updatedAt: now,
      },
    );
    persistLocalStore();
  }

  return { answer: answerText, source: replySource, kbEntryId };
}

export async function editChatMessageRepo(
  id: number,
  newContent: string,
  regenerateReply = false,
): Promise<void> {
  const db = getDb();
  if (db) {
    const [updated] = await db
      .update(chatMessagesTable)
      .set({
        content: newContent,
        isEdited: true,
        updatedAt: new Date(),
      })
      .where(eq(chatMessagesTable.id, id))
      .returning();

    if (updated && regenerateReply && updated.role === 'user') {
      const [settings, services, kbItems, sessionMsgs] = await Promise.all([
        getSiteSettings(),
        getServicesList(),
        getKnowledgeBaseList(),
        db
          .select()
          .from(chatMessagesTable)
          .where(eq(chatMessagesTable.sessionId, updated.sessionId))
          .orderBy(asc(chatMessagesTable.id)),
      ]);

      const idx = sessionMsgs.findIndex((m) => m.id === id);
      const nextBotMsg =
        idx >= 0 && sessionMsgs[idx + 1]?.role === 'assistant'
          ? sessionMsgs[idx + 1]
          : null;

      if (nextBotMsg) {
        const matched = findBestKbMatch(newContent, kbItems);
        let newReply = '';
        let newSource: MessageSource = 'kb';
        if (matched) {
          newReply = matched.answer;
          newSource = 'kb';
        } else {
          const aiRes = await generateMechanicAiAnswer(
            newContent,
            settings.aiProvider,
            settings,
            services,
          );
          newReply = aiRes.answer;
          newSource = aiRes.providerUsed;
          await upsertKbRepo({
            question: newContent,
            answer: newReply,
            source:
              aiRes.providerUsed === 'gemini'
                ? 'ai_gemini'
                : aiRes.providerUsed === 'groq'
                  ? 'ai_groq'
                  : 'ai_fallback',
          });
        }
        await db
          .update(chatMessagesTable)
          .set({
            content: newReply,
            source: newSource,
            isEdited: true,
            updatedAt: new Date(),
          })
          .where(eq(chatMessagesTable.id, nextBotMsg.id));
      }
    }
    return;
  }

  const now = new Date().toISOString();
  const targetIndex = memoryStore.chatMessages.findIndex((m) => m.id === id);
  if (targetIndex === -1) return;

  const targetMsg = memoryStore.chatMessages[targetIndex];
  memoryStore.chatMessages[targetIndex] = {
    ...targetMsg,
    content: newContent,
    isEdited: true,
    updatedAt: now,
  };

  if (regenerateReply && targetMsg.role === 'user') {
    const nextMsg = memoryStore.chatMessages[targetIndex + 1];
    if (nextMsg && nextMsg.role === 'assistant') {
      const matched = findBestKbMatch(newContent, memoryStore.knowledgeBase);
      if (matched) {
        memoryStore.chatMessages[targetIndex + 1] = {
          ...nextMsg,
          content: matched.answer,
          source: 'kb',
          isEdited: true,
          updatedAt: now,
        };
      } else {
        const aiRes = await generateMechanicAiAnswer(
          newContent,
          memoryStore.settings.aiProvider,
          memoryStore.settings,
          memoryStore.services,
        );
        await upsertKbRepo({
          question: newContent,
          answer: aiRes.answer,
          source:
            aiRes.providerUsed === 'gemini'
              ? 'ai_gemini'
              : aiRes.providerUsed === 'groq'
                ? 'ai_groq'
                : 'ai_fallback',
        });
        memoryStore.chatMessages[targetIndex + 1] = {
          ...nextMsg,
          content: aiRes.answer,
          source: aiRes.providerUsed,
          isEdited: true,
          updatedAt: now,
        };
      }
    }
  }

  persistLocalStore();
}

export async function deleteChatMessageRepo(id: number): Promise<void> {
  const db = getDb();
  if (db) {
    await db.delete(chatMessagesTable).where(eq(chatMessagesTable.id, id));
    return;
  }
  memoryStore.chatMessages = memoryStore.chatMessages.filter(
    (m) => m.id !== id,
  );
  persistLocalStore();
}

export async function createFeedbackRepo(input: {
  clientName: string;
  phone: string;
  carModel: string;
  serviceTitle: string;
  preferredTime: string;
  comment: string;
  origin: FeedbackOrigin;
}): Promise<FeedbackRequest> {
  const db = getDb();
  if (db) {
    const [inserted] = await db
      .insert(feedbackRequestsTable)
      .values({
        clientName: input.clientName,
        phone: input.phone,
        carModel: input.carModel,
        serviceTitle: input.serviceTitle,
        preferredTime: input.preferredTime,
        comment: input.comment,
        origin: input.origin,
        status: 'new',
        telegramSent: false,
      })
      .returning();

    return {
      id: inserted.id,
      clientName: inserted.clientName,
      phone: inserted.phone,
      carModel: inserted.carModel,
      serviceTitle: inserted.serviceTitle,
      preferredTime: inserted.preferredTime,
      comment: inserted.comment,
      origin: inserted.origin as FeedbackOrigin,
      status: inserted.status as FeedbackStatus,
      telegramSent: inserted.telegramSent,
      createdAt: inserted.createdAt.toISOString(),
    };
  }

  const nextId =
    memoryStore.feedbackRequests.reduce((max, f) => Math.max(max, f.id), 0) + 1;
  const created: FeedbackRequest = {
    id: nextId,
    ...input,
    status: 'new',
    telegramSent: false,
    createdAt: new Date().toISOString(),
  };
  memoryStore.feedbackRequests = [created, ...memoryStore.feedbackRequests];
  persistLocalStore();
  return created;
}

export async function setFeedbackTelegramDelivered(
  id: number,
  sent: boolean,
): Promise<void> {
  const db = getDb();
  if (db) {
    await db
      .update(feedbackRequestsTable)
      .set({ telegramSent: sent })
      .where(eq(feedbackRequestsTable.id, id));
    return;
  }
  memoryStore.feedbackRequests = memoryStore.feedbackRequests.map((f) =>
    f.id === id ? { ...f, telegramSent: sent } : f,
  );
  persistLocalStore();
}

export async function updateFeedbackStatusRepo(
  id: number,
  status: FeedbackStatus,
): Promise<void> {
  const db = getDb();
  if (db) {
    await db
      .update(feedbackRequestsTable)
      .set({ status })
      .where(eq(feedbackRequestsTable.id, id));
    return;
  }
  memoryStore.feedbackRequests = memoryStore.feedbackRequests.map((f) =>
    f.id === id ? { ...f, status } : f,
  );
  persistLocalStore();
}

export async function deleteFeedbackRepo(id: number): Promise<void> {
  const db = getDb();
  if (db) {
    await db
      .delete(feedbackRequestsTable)
      .where(eq(feedbackRequestsTable.id, id));
    return;
  }
  memoryStore.feedbackRequests = memoryStore.feedbackRequests.filter(
    (f) => f.id !== id,
  );
  persistLocalStore();
}
