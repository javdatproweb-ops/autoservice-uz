import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  createFeedbackRepo,
  deleteChatMessageRepo,
  deleteFeedbackRepo,
  deleteKbRepo,
  deleteServiceRepo,
  editChatMessageRepo,
  getAllChatMessages,
  getBootstrapPayload,
  getFeedbackList,
  getKnowledgeBaseList,
  getSiteSettings,
  processAssistantQuestion,
  setFeedbackTelegramDelivered,
  updateFeedbackStatusRepo,
  updateSiteSettingsRepo,
  upsertKbRepo,
  upsertServiceRepo,
} from './repository';
import {
  configureTelegramBotProfile,
  sendFeedbackToTelegramBot,
  verifyTelegramWebAppInitData,
} from './telegramBot';
import { startTelegramBotInteractivePolling } from './botInteractive';
import type { FeedbackOrigin, FeedbackStatus } from '../src/types/domain';

dotenv.config();

let botStarted = false;

export function createApiApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  if (!botStarted) {
    botStarted = true;
    startTelegramBotInteractivePolling();
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'usta-auto-api',
      botConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
      chatIdBound: Boolean(process.env.TELEGRAM_CHAT_ID?.trim()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/bootstrap', async (req, res) => {
    try {
      const sessionId =
        typeof req.query.sessionId === 'string'
          ? req.query.sessionId
          : undefined;
      const payload = await getBootstrapPayload(sessionId);
      res.json(payload);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Bootstrap error',
      });
    }
  });

  app.put('/api/admin/settings', async (req, res) => {
    try {
      const updated = await updateSiteSettingsRepo(req.body ?? {});
      res.json(updated);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Settings update error',
      });
    }
  });

  app.post('/api/admin/services', async (req, res) => {
    try {
      await upsertServiceRepo(req.body);
      res.status(201).json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Service create error',
      });
    }
  });

  app.put('/api/admin/services/:id', async (req, res) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      await upsertServiceRepo({ ...req.body, id });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Service update error',
      });
    }
  });

  app.delete('/api/admin/services/:id', async (req, res) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      await deleteServiceRepo(id);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Service delete error',
      });
    }
  });

  app.get('/api/admin/kb', async (_req, res) => {
    const list = await getKnowledgeBaseList();
    res.json(list);
  });

  app.post('/api/admin/kb', async (req, res) => {
    try {
      const { question, answer } = req.body as {
        question?: string;
        answer?: string;
      };
      if (!question?.trim() || !answer?.trim()) {
        res.status(400).json({ error: 'Вопрос и ответ обязательны' });
        return;
      }
      const created = await upsertKbRepo({
        question: question.trim(),
        answer: answer.trim(),
        source: 'admin',
      });
      res.status(201).json(created);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'KB create error',
      });
    }
  });

  app.put('/api/admin/kb/:id', async (req, res) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      const { question, answer } = req.body as {
        question?: string;
        answer?: string;
      };
      if (!question?.trim() || !answer?.trim()) {
        res.status(400).json({ error: 'Вопрос и ответ обязательны' });
        return;
      }
      const updated = await upsertKbRepo({
        id,
        question: question.trim(),
        answer: answer.trim(),
      });
      res.json(updated);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'KB update error',
      });
    }
  });

  app.delete('/api/admin/kb/:id', async (req, res) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      await deleteKbRepo(id);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'KB delete error',
      });
    }
  });

  app.get('/api/chat/messages', async (req, res) => {
    const sessionId =
      typeof req.query.sessionId === 'string'
        ? req.query.sessionId
        : undefined;
    const all = await getAllChatMessages(sessionId);
    res.json(
      sessionId ? all.filter((m) => m.sessionId === sessionId) : all,
    );
  });

  app.post('/api/chat/ask', async (req, res) => {
    try {
      const { sessionId, question } = req.body as {
        sessionId?: string;
        question?: string;
      };
      if (!sessionId || !question?.trim()) {
        res.status(400).json({ error: 'sessionId и question обязательны' });
        return;
      }
      const result = await processAssistantQuestion(
        sessionId,
        question.trim(),
      );
      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Chat ask error',
      });
    }
  });

  app.patch('/api/chat/messages/:id', async (req, res) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      const { content, regenerateReply } = req.body as {
        content?: string;
        regenerateReply?: boolean;
      };
      if (!content?.trim()) {
        res.status(400).json({ error: 'Текст сообщения пуст' });
        return;
      }
      await editChatMessageRepo(id, content.trim(), Boolean(regenerateReply));
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Message edit error',
      });
    }
  });

  app.delete('/api/chat/messages/:id', async (req, res) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      await deleteChatMessageRepo(id);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Message delete error',
      });
    }
  });

  app.post('/api/feedback', async (req, res) => {
    try {
      const body = req.body as {
        clientName?: string;
        phone?: string;
        carModel?: string;
        serviceTitle?: string;
        preferredTime?: string;
        comment?: string;
        origin?: FeedbackOrigin;
      };

      if (!body.clientName?.trim() || !body.phone?.trim()) {
        res.status(400).json({ error: 'Имя и телефон обязательны' });
        return;
      }

      const created = await createFeedbackRepo({
        clientName: body.clientName.trim(),
        phone: body.phone.trim(),
        carModel: body.carModel?.trim() || 'Не указана',
        serviceTitle: body.serviceTitle?.trim() || 'Консультация мастера',
        preferredTime: body.preferredTime?.trim() || 'По согласованию',
        comment: body.comment?.trim() || '',
        origin: body.origin === 'telegram_mini_app' ? 'telegram_mini_app' : 'web',
      });

      const settings = await getSiteSettings();
      const telegramSent = await sendFeedbackToTelegramBot(created, settings);
      if (telegramSent) {
        await setFeedbackTelegramDelivered(created.id, true);
      }

      res.status(201).json({
        ok: true,
        id: created.id,
        telegramSent,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Feedback submit error',
      });
    }
  });

  app.get('/api/admin/feedback', async (_req, res) => {
    const list = await getFeedbackList();
    res.json(list);
  });

  app.patch('/api/admin/feedback/:id', async (req, res) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      const { status } = req.body as { status?: FeedbackStatus };
      if (!status) {
        res.status(400).json({ error: 'status обязателен' });
        return;
      }
      await updateFeedbackStatusRepo(id, status);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Feedback status error',
      });
    }
  });

  app.delete('/api/admin/feedback/:id', async (req, res) => {
    try {
      const id = Number.parseInt(req.params.id, 10);
      await deleteFeedbackRepo(id);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Feedback delete error',
      });
    }
  });

  app.post('/api/tma/verify', (req, res) => {
    const { initData } = req.body as { initData?: string };
    const valid = verifyTelegramWebAppInitData(initData ?? '');
    res.json({ valid });
  });

  app.post('/api/admin/telegram/setup-menu', async (req, res) => {
    const { publicUrl } = req.body as { publicUrl?: string };
    const targetUrl =
      publicUrl?.trim() || process.env.PUBLIC_APP_URL || 'http://localhost:5173';
    const result = await configureTelegramBotProfile(targetUrl);
    res.json(result);
  });

  app.get('/api/admin/integrations', (_req, res) => {
    res.json({
      neonConnected: Boolean(
        process.env.DATABASE_URL?.trim() &&
          !process.env.DATABASE_URL.includes('ep-example'),
      ),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      groqConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
      telegramTokenConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
      telegramChatIdBound: Boolean(process.env.TELEGRAM_CHAT_ID?.trim()),
      publicAppUrl:
        process.env.PUBLIC_APP_URL || 'https://autoservice-uz-javdat.netlify.app',
    });
  });

  return app;
}
