import fs from 'node:fs';
import path from 'node:path';
import { CAR_PRESETS } from '../src/data/initialData';
import { formatUzs } from '../src/utils/formatters';
import {
  createFeedbackRepo,
  getServicesList,
  getSiteSettings,
  processAssistantQuestion,
  setFeedbackTelegramDelivered,
} from './repository';
import { sendFeedbackToTelegramBot } from './telegramBot';

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    chat: { id: number };
    from?: { first_name?: string; last_name?: string; username?: string };
    text?: string;
    contact?: { phone_number?: string; first_name?: string };
  };
  callback_query?: {
    id: string;
    from: { first_name?: string; last_name?: string; username?: string };
    message?: { chat: { id: number }; message_id: number };
    data?: string;
  };
}

let pollingActive = false;
let lastUpdateOffset = 0;

function persistChatIdToEnv(chatId: string) {
  process.env.TELEGRAM_CHAT_ID = chatId;
  const envPath = path.resolve(process.cwd(), '.env');
  try {
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, 'utf-8');
    if (raw.includes('TELEGRAM_CHAT_ID=')) {
      const updated = raw.replace(
        /^TELEGRAM_CHAT_ID=.*$/m,
        `TELEGRAM_CHAT_ID=${chatId}`,
      );
      fs.writeFileSync(envPath, updated, 'utf-8');
    } else {
      fs.appendFileSync(envPath, `\nTELEGRAM_CHAT_ID=${chatId}\n`, 'utf-8');
    }
  } catch {
    // ignore fs write issues
  }
}

async function tgCall(method: string, body: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch {
    return null;
  }
}

function buildMainMenuMarkup() {
  const publicUrl = (process.env.PUBLIC_APP_URL || '').replace(/\/$/, '');
  const hasHttpsMiniApp = publicUrl.startsWith('https://');

  const rows: Array<Array<Record<string, unknown>>> = [];
  if (hasHttpsMiniApp) {
    rows.push([
      {
        text: 'Открыть Mini App сервисной книжки',
        web_app: { url: `${publicUrl}/tma` },
      },
    ]);
  }

  rows.push(
    [
      { text: 'Прайс-лист в сумах', callback_data: 'menu_prices' },
      { text: 'Табло 6 подъемников', callback_data: 'menu_bays' },
    ],
    [
      { text: 'Расчет ТО по авто', callback_data: 'menu_cars' },
      { text: 'Спросить ИИ-механика', callback_data: 'menu_ask' },
    ],
    [{ text: 'Быстрая запись в бокс (+998)', callback_data: 'menu_booking' }],
  );

  return { inline_keyboard: rows };
}

async function sendWelcomeDashboard(chatId: number, firstBindNotice = false) {
  const settings = await getSiteSettings();

  const bayBar = Array.from({ length: settings.totalBays }, (_, idx) =>
    idx < settings.freeBays ? '[СВОБОДЕН]' : '[В РАБОТЕ]',
  ).join(' ');

  const lines = [
    `<b>ПУЛЬТ ТЕХЦЕНТРА ${settings.brandName} | ТАШКЕНТ</b>`,
    '<code>------------------------------------</code>',
    `Адрес: <b>${settings.address}</b>`,
    `График: ${settings.workHours}`,
    `Мастер приемщик: <code>${settings.phone}</code>`,
    '',
    `<b>Статус ремзоны (${settings.freeBays} из ${settings.totalBays}):</b>`,
    `<code>${bayBar}</code>`,
    '',
    '<b>Акция:</b> ' + settings.promoBanner,
    '',
    'Выберите раздел ниже или просто напишите любой вопрос по ремонту и ценам в сумах прямо в этот чат:',
  ];

  if (firstBindNotice) {
    lines.push(
      '',
      `<i>Ваш Chat ID (${chatId}) автоматически подключен: теперь все заявки обратной связи с сайта и Mini App приходят прямо сюда.</i>`,
    );
  }

  await tgCall('sendMessage', {
    chat_id: chatId,
    text: lines.join('\n'),
    parse_mode: 'HTML',
    reply_markup: buildMainMenuMarkup(),
  });
}

async function handleBotUpdate(upd: TelegramUpdate) {
  if (upd.callback_query) {
    const cb = upd.callback_query;
    const chatId = cb.message?.chat.id;
    const data = cb.data || '';
    await tgCall('answerCallbackQuery', { callback_query_id: cb.id });
    if (!chatId) return;

    if (!process.env.TELEGRAM_CHAT_ID?.trim()) {
      persistChatIdToEnv(String(chatId));
    }

    if (data === 'menu_home') {
      await sendWelcomeDashboard(chatId, false);
      return;
    }

    if (data === 'menu_prices') {
      const services = await getServicesList();
      const lines = [
        '<b>ПРАЙС-ЛИСТ АВТОСЕРВИСА USTA AUTO (UZS)</b>',
        '<code>------------------------------------</code>',
        ...services.map(
          (s, i) =>
            `<b>${i + 1}. ${s.title}</b>\nСтоимость: <code>${formatUzs(s.priceUzs)}</code> | ${s.durationMinutes} мин | Гарантия ${s.warrantyMonths} мес.`,
        ),
      ];
      await tgCall('sendMessage', {
        chat_id: chatId,
        text: lines.join('\n\n'),
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [{ text: 'Записаться на ремонт', callback_data: 'menu_booking' }],
            [{ text: 'Назад в главный пульт', callback_data: 'menu_home' }],
          ],
        },
      });
      return;
    }

    if (data === 'menu_bays') {
      const settings = await getSiteSettings();
      const postLines = Array.from(
        { length: settings.totalBays },
        (_, idx) =>
          `Пост #${idx + 1}: <b>${idx < settings.freeBays ? 'Готов к заезду' : 'Идет обслуживание'}</b>`,
      );
      await tgCall('sendMessage', {
        chat_id: chatId,
        text: [
          '<b>ТЕЛЕМЕТРИЯ ПОДЪЕМНИКОВ В РЕАЛЬНОМ ВРЕМЕНИ</b>',
          '<code>------------------------------------</code>',
          ...postLines,
          '',
          `Прямой номер бокса: <code>${settings.phone}</code>`,
        ].join('\n'),
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [{ text: 'Забронировать свободный пост', callback_data: 'menu_booking' }],
            [{ text: 'Назад в главный пульт', callback_data: 'menu_home' }],
          ],
        },
      });
      return;
    }

    if (data === 'menu_cars') {
      await tgCall('sendMessage', {
        chat_id: chatId,
        text: [
          '<b>ВЫБЕРИТЕ МОДЕЛЬ АВТО ДЛЯ РАСЧЕТА ТО В СУМАХ</b>',
          'Нажмите на вашу машину, чтобы получить техкарту масла и стоимость комплекта:',
        ].join('\n'),
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            ...CAR_PRESETS.map((c) => [
              { text: c.model, callback_data: `car_${c.id}` },
            ]),
            [{ text: 'Назад в главный пульт', callback_data: 'menu_home' }],
          ],
        },
      });
      return;
    }

    if (data.startsWith('car_')) {
      const carId = data.replace('car_', '');
      const car = CAR_PRESETS.find((c) => c.id === carId) ?? CAR_PRESETS[0];
      const services = await getServicesList();
      const recServices = services.filter((s) =>
        car.recommendedServiceIds.includes(s.id),
      );
      const laborSum = recServices.reduce((acc, s) => acc + s.priceUzs, 0);
      const total = laborSum + car.basePartsUzs;

      await tgCall('sendMessage', {
        chat_id: chatId,
        text: [
          `<b>ТЕХКАРТА ТО: ${car.model}</b>`,
          '<code>------------------------------------</code>',
          `Двигатель: ${car.engine}`,
          `Регламент: каждые ${car.recommendedIntervalKm.toLocaleString('ru-RU')} км`,
          `Масло: <b>${car.oilVolumeLiters}</b>`,
          '',
          '<b>Рекомендуемые работы:</b>',
          ...recServices.map((s) => `- ${s.title}: ${formatUzs(s.priceUzs)}`),
          `Комплект масла и фильтров: ${formatUzs(car.basePartsUzs)}`,
          '',
          `<b>Итого под ключ: <code>${formatUzs(total)}</code></b>`,
        ].join('\n'),
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: `Записаться на ${car.model}`,
                callback_data: 'menu_booking',
              },
            ],
            [{ text: 'Выбрать другое авто', callback_data: 'menu_cars' }],
          ],
        },
      });
      return;
    }

    if (data === 'menu_ask') {
      await tgCall('sendMessage', {
        chat_id: chatId,
        text: [
          '<b>РЕЖИМ КОНСУЛЬТАЦИИ ИИ-АВТОМЕХАНИКА</b>',
          'Просто напишите ваш вопрос обычным сообщением в этот чат.',
          '',
          'Например: <i>Сколько стоит замена масла в АКПП на Кобальт?</i> или <i>Почему стучит передняя подвеска на мелких кочках?</i>',
        ].join('\n'),
        parse_mode: 'HTML',
      });
      return;
    }

    if (data === 'menu_booking') {
      await tgCall('sendMessage', {
        chat_id: chatId,
        text: [
          '<b>ОФОРМЛЕНИЕ ЗАЯВКИ НА СТО</b>',
          'Отправьте одним сообщением телефон в формате <code>+998 90 123-45-67</code> и марку авто, например:',
          '',
          '<code>Запись: +998 90 945-12-30, Cobalt, замена масла в АКПП завтра в 11:00</code>',
        ].join('\n'),
        parse_mode: 'HTML',
      });
      return;
    }
  }

  const msg = upd.message;
  if (!msg || !msg.text) return;

  const chatId = msg.chat.id;
  const text = msg.text.trim();
  const hadChatIdBefore = Boolean(process.env.TELEGRAM_CHAT_ID?.trim());
  if (!hadChatIdBefore) {
    persistChatIdToEnv(String(chatId));
  }

  if (text === '/start' || text === '/menu') {
    await sendWelcomeDashboard(chatId, !hadChatIdBefore);
    return;
  }

  if (text === '/prices') {
    const services = await getServicesList();
    const body = services
      .map((s) => `• <b>${s.title}</b>: <code>${formatUzs(s.priceUzs)}</code>`)
      .join('\n');
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `<b>ПРАЙС-ЛИСТ В СУМАХ</b>\n\n${body}`,
      parse_mode: 'HTML',
      reply_markup: buildMainMenuMarkup(),
    });
    return;
  }

  if (text === '/bays') {
    const settings = await getSiteSettings();
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `Сейчас свободно подъемников: <b>${settings.freeBays} из ${settings.totalBays}</b>.\nТелефон мастера: <code>${settings.phone}</code>`,
      parse_mode: 'HTML',
      reply_markup: buildMainMenuMarkup(),
    });
    return;
  }

  // Распознавание быстрой записи по тексту с номером +998
  if (/(\+?998[\s()-]*\d{2}[\s()-]*\d{3}[\s()-]*\d{2}[\s()-]*\d{2})/.test(text)) {
    const phoneMatch = text.match(
      /(\+?998[\s()-]*\d{2}[\s()-]*\d{3}[\s()-]*\d{2}[\s()-]*\d{2})/,
    );
    const extractedPhone = phoneMatch ? phoneMatch[1] : '+998';
    const senderName =
      [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ') ||
      msg.from?.username ||
      'Клиент Telegram';

    const created = await createFeedbackRepo({
      clientName: senderName,
      phone: extractedPhone,
      carModel: 'Из диалога Telegram-бота',
      serviceTitle: text,
      preferredTime: 'По согласованию',
      comment: 'Заявка отправлена напрямую через диалог @usta_auto_javdat_bot',
      origin: 'telegram_mini_app',
    });

    const settings = await getSiteSettings();
    const sentToAdmin = await sendFeedbackToTelegramBot(created, settings);
    await setFeedbackTelegramDelivered(created.id, sentToAdmin);

    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `<b>Наряд-заявка #${created.id} зарегистрирована!</b>\nОна добавлена в админ-панель СТО. Мастер свяжется с вами по номеру <code>${extractedPhone}</code>.`,
      parse_mode: 'HTML',
      reply_markup: buildMainMenuMarkup(),
    });
    return;
  }

  // Любой другой текст обрабатывается нашим ИИ-автомехаником (БД админки -> Gemini/Groq -> запись в БД)
  const sessionKey = `tg_${chatId}`;
  const reply = await processAssistantQuestion(sessionKey, text);
  const badge =
    reply.source === 'kb'
      ? 'База знаний СТО'
      : `ИИ-консультант (${reply.source}) | ответ сохранен в БД`;

  await tgCall('sendMessage', {
    chat_id: chatId,
    text: `<b>Ответ мастера (${badge}):</b>\n\n${reply.answer}`,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [
          { text: 'Записаться на подъемник', callback_data: 'menu_booking' },
          { text: 'Главный пульт', callback_data: 'menu_home' },
        ],
      ],
    },
  });
}

export async function initializeTelegramBotBranding() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return;

  await tgCall('setMyCommands', {
    commands: [
      { command: 'start', description: 'Главный пульт автосервиса USTA AUTO' },
      { command: 'prices', description: 'Прайс-лист на работы в сумах (UZS)' },
      { command: 'bays', description: 'Проверить свободные подъемники' },
    ],
  });

  await tgCall('setMyDescription', {
    description:
      'Цифровой пульт автосервиса USTA AUTO в Ташкенте (Чиланзар, Бунёдкор 42А).\n\n• Точные цены в узбекских сумах\n• Онлайн-консультация ИИ-автомеханика\n• Расчет ТО для Chevrolet, BYD, Kia, Hyundai\n• Запись на свободный подъемник без очереди',
  });

  await tgCall('setMyShortDescription', {
    short_description:
      'Автосервис USTA AUTO Ташкент: прайс в сумах, ИИ-механик и запись на СТО.',
  });
}

export function startTelegramBotInteractivePolling() {
  if (pollingActive) return;
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token || process.env.NODE_ENV === 'test') return;

  pollingActive = true;
  void initializeTelegramBotBranding();

  const pollLoop = async () => {
    while (pollingActive) {
      try {
        const res = await fetch(
          `https://api.telegram.org/bot${token}/getUpdates?offset=${lastUpdateOffset}&timeout=20`,
        );
        if (res.ok) {
          const data = (await res.json()) as {
            ok: boolean;
            result?: TelegramUpdate[];
          };
          if (data.ok && Array.isArray(data.result)) {
            for (const upd of data.result) {
              lastUpdateOffset = upd.update_id + 1;
              await handleBotUpdate(upd);
            }
          }
        }
      } catch {
        // краткая пауза при сетевой ошибке
        await new Promise((r) => setTimeout(r, 2500));
      }
      await new Promise((r) => setTimeout(r, 400));
    }
  };

  void pollLoop();
}
