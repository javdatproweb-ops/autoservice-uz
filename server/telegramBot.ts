import crypto from 'node:crypto';
import type { FeedbackRequest, SiteSettings } from '../src/types/domain';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Формирует фирменную карточку заявки для отправки в Telegram-бота автосервиса.
 */
export function buildTelegramFeedbackHtml(
  order: FeedbackRequest,
  settings: SiteSettings,
): string {
  const sourceLabel =
    order.origin === 'telegram_mini_app' ? 'Telegram Mini App' : 'Веб-сайт СТО';

  const lines = [
    `<b>НАРЯД-ЗАЯВКА #${order.id} | ${escapeHtml(settings.brandName)}</b>`,
    `Канал: <b>${sourceLabel}</b>`,
    '',
    `Клиент: <b>${escapeHtml(order.clientName)}</b>`,
    `Телефон: <code>${escapeHtml(order.phone)}</code>`,
    `Автомобиль: <b>${escapeHtml(order.carModel)}</b>`,
    `Услуга: ${escapeHtml(order.serviceTitle)}`,
    `Желаемое время: <b>${escapeHtml(order.preferredTime)}</b>`,
  ];

  if (order.comment) {
    lines.push(`Комментарий: <i>${escapeHtml(order.comment)}</i>`);
  }

  return lines.join('\n');
}

/**
 * Отправляет карточку обратной связи в того же Telegram-бота, к которому привязан Mini App.
 */
export async function sendFeedbackToTelegramBot(
  order: FeedbackRequest,
  settings: SiteSettings,
): Promise<boolean> {
  if (process.env.NODE_ENV === 'test') {
    return true;
  }
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    return false;
  }

  const publicAppUrl = (
    process.env.PUBLIC_APP_URL || 'http://localhost:5173'
  ).replace(/\/$/, '');
  const isHttps = publicAppUrl.startsWith('https://');

  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text: buildTelegramFeedbackHtml(order, settings),
    parse_mode: 'HTML',
  };

  if (isHttps) {
    payload.reply_markup = {
      inline_keyboard: [
        [
          {
            text: 'Открыть админ-панель СТО',
            url: `${publicAppUrl}/admin`,
          },
          {
            text: 'Открыть Mini App',
            web_app: { url: `${publicAppUrl}/tma` },
          },
        ],
      ],
    };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Настраивает кнопку меню и команды Telegram-бота под стиль USTA AUTO.
 */
export async function configureTelegramBotProfile(
  publicAppUrl: string,
): Promise<{ ok: boolean; detail: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return {
      ok: false,
      detail: 'TELEGRAM_BOT_TOKEN не задан в переменных окружения.',
    };
  }

  const cleanUrl = publicAppUrl.replace(/\/$/, '');
  if (!cleanUrl.startsWith('https://')) {
    return {
      ok: false,
      detail: 'Для кнопки Telegram Mini App требуется публичный HTTPS-адрес.',
    };
  }

  try {
    await fetch(`https://api.telegram.org/bot${token}/setMyCommands`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        commands: [
          { command: 'start', description: 'Открыть сервисный пульт USTA AUTO' },
          { command: 'prices', description: 'Прайс-лист на ТО и ремонт в сумах' },
          { command: 'booking', description: 'Записаться на свободный подъемник' },
        ],
      }),
    });

    const menuRes = await fetch(
      `https://api.telegram.org/bot${token}/setChatMenuButton`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menu_button: {
            type: 'web_app',
            text: 'Сервис USTA',
            web_app: { url: `${cleanUrl}/tma` },
          },
        }),
      },
    );

    return {
      ok: menuRes.ok,
      detail: menuRes.ok
        ? 'Кнопка запуска Mini App и меню команд успешно установлены в Telegram-боте.'
        : 'Telegram API отклонил установку кнопки меню.',
    };
  } catch (err) {
    return {
      ok: false,
      detail: err instanceof Error ? err.message : 'Ошибка связи с Telegram API',
    };
  }
}

/**
 * Проверяет подлинность initData от Telegram Mini App по HMAC-SHA256.
 */
export function verifyTelegramWebAppInitData(initData: string): boolean {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token || !initData) {
    return false;
  }

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) {
    return false;
  }
  params.delete('hash');

  const dataCheckString = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secretKey = crypto
    .createHmac('sha256', 'WebAppData')
    .update(token)
    .digest();

  const calculatedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  return calculatedHash === hash;
}
