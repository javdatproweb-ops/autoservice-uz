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
} from '../../server/repository';
import {
  configureTelegramBotProfile,
  sendFeedbackToTelegramBot,
  verifyTelegramWebAppInitData,
} from '../../server/telegramBot';
import type { FeedbackOrigin, FeedbackStatus } from '../../src/types/domain';

export default async (req: Request) => {
  const url = new URL(req.url);
  const pathname = url.pathname;
  const method = req.method.toUpperCase();

  try {
    if (pathname === '/api/health' && method === 'GET') {
      return Response.json({
        status: 'ok',
        service: 'usta-auto-netlify-api',
        botConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
        chatIdBound: Boolean(process.env.TELEGRAM_CHAT_ID?.trim()),
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === '/api/bootstrap' && method === 'GET') {
      const sessionId = url.searchParams.get('sessionId') ?? undefined;
      const payload = await getBootstrapPayload(sessionId);
      return Response.json(payload);
    }

    if (pathname === '/api/admin/settings' && method === 'PUT') {
      const body = await req.json();
      const updated = await updateSiteSettingsRepo(body ?? {});
      return Response.json(updated);
    }

    if (pathname === '/api/admin/services' && method === 'POST') {
      const body = await req.json();
      await upsertServiceRepo(body);
      return Response.json({ ok: true }, { status: 201 });
    }

    const serviceMatch = pathname.match(/^\/api\/admin\/services\/(\d+)$/);
    if (serviceMatch) {
      const id = Number.parseInt(serviceMatch[1], 10);
      if (method === 'PUT') {
        const body = await req.json();
        await upsertServiceRepo({ ...body, id });
        return Response.json({ ok: true });
      }
      if (method === 'DELETE') {
        await deleteServiceRepo(id);
        return Response.json({ ok: true });
      }
    }

    if (pathname === '/api/admin/kb') {
      if (method === 'GET') {
        return Response.json(await getKnowledgeBaseList());
      }
      if (method === 'POST') {
        const body = (await req.json()) as {
          question?: string;
          answer?: string;
        };
        if (!body.question?.trim() || !body.answer?.trim()) {
          return Response.json(
            { error: 'Вопрос и ответ обязательны' },
            { status: 400 },
          );
        }
        const created = await upsertKbRepo({
          question: body.question.trim(),
          answer: body.answer.trim(),
          source: 'admin',
        });
        return Response.json(created, { status: 201 });
      }
    }

    const kbMatch = pathname.match(/^\/api\/admin\/kb\/(\d+)$/);
    if (kbMatch) {
      const id = Number.parseInt(kbMatch[1], 10);
      if (method === 'PUT') {
        const body = (await req.json()) as {
          question?: string;
          answer?: string;
        };
        const updated = await upsertKbRepo({
          id,
          question: body.question?.trim() ?? '',
          answer: body.answer?.trim() ?? '',
        });
        return Response.json(updated);
      }
      if (method === 'DELETE') {
        await deleteKbRepo(id);
        return Response.json({ ok: true });
      }
    }

    if (pathname === '/api/chat/messages' && method === 'GET') {
      const sessionId = url.searchParams.get('sessionId') ?? undefined;
      const all = await getAllChatMessages(sessionId);
      return Response.json(
        sessionId ? all.filter((m) => m.sessionId === sessionId) : all,
      );
    }

    if (pathname === '/api/chat/ask' && method === 'POST') {
      const body = (await req.json()) as {
        sessionId?: string;
        question?: string;
      };
      if (!body.sessionId || !body.question?.trim()) {
        return Response.json(
          { error: 'sessionId и question обязательны' },
          { status: 400 },
        );
      }
      const result = await processAssistantQuestion(
        body.sessionId,
        body.question.trim(),
      );
      return Response.json(result);
    }

    const msgMatch = pathname.match(/^\/api\/chat\/messages\/(\d+)$/);
    if (msgMatch) {
      const id = Number.parseInt(msgMatch[1], 10);
      if (method === 'PATCH') {
        const body = (await req.json()) as {
          content?: string;
          regenerateReply?: boolean;
        };
        if (!body.content?.trim()) {
          return Response.json(
            { error: 'Текст сообщения пуст' },
            { status: 400 },
          );
        }
        await editChatMessageRepo(
          id,
          body.content.trim(),
          Boolean(body.regenerateReply),
        );
        return Response.json({ ok: true });
      }
      if (method === 'DELETE') {
        await deleteChatMessageRepo(id);
        return Response.json({ ok: true });
      }
    }

    if (pathname === '/api/feedback' && method === 'POST') {
      const body = (await req.json()) as {
        clientName?: string;
        phone?: string;
        carModel?: string;
        serviceTitle?: string;
        preferredTime?: string;
        comment?: string;
        origin?: FeedbackOrigin;
      };

      if (!body.clientName?.trim() || !body.phone?.trim()) {
        return Response.json(
          { error: 'Имя и телефон обязательны' },
          { status: 400 },
        );
      }

      const created = await createFeedbackRepo({
        clientName: body.clientName.trim(),
        phone: body.phone.trim(),
        carModel: body.carModel?.trim() || 'Не указана',
        serviceTitle: body.serviceTitle?.trim() || 'Консультация мастера',
        preferredTime: body.preferredTime?.trim() || 'По согласованию',
        comment: body.comment?.trim() || '',
        origin:
          body.origin === 'telegram_mini_app' ? 'telegram_mini_app' : 'web',
      });

      const settings = await getSiteSettings();
      const telegramSent = await sendFeedbackToTelegramBot(created, settings);
      if (telegramSent) {
        await setFeedbackTelegramDelivered(created.id, true);
      }

      return Response.json(
        { ok: true, id: created.id, telegramSent },
        { status: 201 },
      );
    }

    if (pathname === '/api/admin/feedback' && method === 'GET') {
      return Response.json(await getFeedbackList());
    }

    const fbMatch = pathname.match(/^\/api\/admin\/feedback\/(\d+)$/);
    if (fbMatch) {
      const id = Number.parseInt(fbMatch[1], 10);
      if (method === 'PATCH') {
        const body = (await req.json()) as { status?: FeedbackStatus };
        if (body.status) {
          await updateFeedbackStatusRepo(id, body.status);
        }
        return Response.json({ ok: true });
      }
      if (method === 'DELETE') {
        await deleteFeedbackRepo(id);
        return Response.json({ ok: true });
      }
    }

    if (pathname === '/api/tma/verify' && method === 'POST') {
      const body = (await req.json()) as { initData?: string };
      return Response.json({
        valid: verifyTelegramWebAppInitData(body.initData ?? ''),
      });
    }

    if (pathname === '/api/admin/telegram/setup-menu' && method === 'POST') {
      const body = (await req.json()) as { publicUrl?: string };
      const targetUrl =
        body.publicUrl?.trim() ||
        process.env.PUBLIC_APP_URL ||
        url.origin;
      const result = await configureTelegramBotProfile(targetUrl);
      return Response.json(result);
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 },
    );
  }
};

export const config = {
  path: '/api/*',
};
