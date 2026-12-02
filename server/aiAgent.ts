import type { AiProvider, ServiceItem, SiteSettings } from '../src/types/domain';
import { formatUzs } from '../src/utils/formatters';

interface AiReplyResult {
  answer: string;
  providerUsed: 'gemini' | 'groq' | 'local_agent';
}

function buildSystemPrompt(
  settings: SiteSettings,
  services: ServiceItem[],
): string {
  const priceLines = services
    .map(
      (s) =>
        `- ${s.title}: ${formatUzs(s.priceUzs)} (${s.durationMinutes} мин, гарантия ${s.warrantyMonths} мес., авто: ${s.popularModels})`,
    )
    .join('\n');

  return [
    `Ты опытный мастер-консультант автосервиса ${settings.brandName} в Ташкенте.`,
    `Адрес: ${settings.address}. График: ${settings.workHours}. Телефон: ${settings.phone}.`,
    `Свободно подъемников сейчас: ${settings.freeBays} из ${settings.totalBays}.`,
    'Правила ответа:',
    '1. Отвечай строго на русском языке, конкретно, вежливо, без воды и без эмодзи.',
    '2. Все цены называй исключительно в узбекских сумах (например: 220 000 сум).',
    '3. Опирайся на актуальный прайс-лист ниже. Если точной работы нет в списке, дай ориентир в сумах для рынка Ташкента и предложи осмотр на подъемнике за 150 000 сум.',
    '4. Объем ответа: 2-4 информативных предложения.',
    '',
    'Актуальный прайс-лист СТО:',
    priceLines,
  ].join('\n');
}

async function callGeminiFlashLite(
  question: string,
  systemPrompt: string,
  apiKey: string,
): Promise<string | null> {
  const candidateModels = [
    'gemini-3.1-flash-lite-preview',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash-lite',
  ];

  for (const model of candidateModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: question }],
            },
          ],
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 360,
          },
        }),
      });

      if (!res.ok) {
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('')
        .trim();

      if (text) {
        return text;
      }
    } catch {
      // Переход к следующему алиасу модели
    }
  }

  return null;
}

async function callGroq(
  question: string,
  systemPrompt: string,
  apiKey: string,
): Promise<string | null> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.35,
        max_tokens: 360,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: question },
        ],
      }),
    });

    if (!res.ok) {
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch {
    return null;
  }
}

function buildSmartWorkshopFallback(
  question: string,
  settings: SiteSettings,
  services: ServiceItem[],
): string {
  const q = question.toLowerCase();

  if (q.includes('руль') || q.includes('бьет') || q.includes('вибрац') || q.includes('тормоз')) {
    return `Биение руля при торможении чаще всего связано с короблением передних тормозных дисков или подклиниванием направляющих суппортов. В ${settings.brandName} замена колодок с профилактикой суппортов стоит 160 000 сум, а проверка подвески и биения ступиц на подъемнике занимает 30 минут. Записаться можно по номеру ${settings.phone}.`;
  }

  if (q.includes('кондиционер') || q.includes('фреон') || q.includes('печк')) {
    return `Полная заправка автокондиционера с вакуумированием трассы и проверкой герметичности стоит 390 000 сум и занимает около 50 минут. Работаем со всеми марками на хладагентах R134a и R1234yf с гарантией 6 месяцев. Ждем вас по адресу: ${settings.address}.`;
  }

  if (q.includes('масло') || q.includes('то ') || q.includes('фильтр')) {
    return `Плановое ТО с заменой моторного масла и трех фильтров в ${settings.brandName} стоит 220 000 сум за работу (около 45 минут). Масла 5W-30 и 0W-20 с допуском под Chevrolet, BYD, Kia и Hyundai есть в наличии на складе. Для записи звоните ${settings.phone}.`;
  }

  if (q.includes('ремзон') || q.includes('присутств') || q.includes('рядом')) {
    return `Да, вы можете свободно находиться в чистой ремзоне рядом с подъемником во время осмотра и ремонта вашего автомобиля. Мастер покажет состояние деталей вживую и согласует смету в сумах до начала работ. Сейчас свободно постов: ${settings.freeBays} из ${settings.totalBays}.`;
  }

  const featured = services
    .slice(0, 3)
    .map((s) => `${s.title} (${formatUzs(s.priceUzs)})`)
    .join(', ');

  return `По вашему запросу рекомендуем начать с профильной диагностики на подъемнике в ${settings.brandName} за 150 000 сум (35 минут). Основные расценки нашего цеха: ${featured}. Забронировать свободный пост в Ташкенте можно на сайте, в Mini App или по телефону ${settings.phone}.`;
}

export async function generateMechanicAiAnswer(
  question: string,
  preferredProvider: AiProvider,
  settings: SiteSettings,
  services: ServiceItem[],
): Promise<AiReplyResult> {
  const systemPrompt = buildSystemPrompt(settings, services);
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();

  if (preferredProvider === 'gemini' && geminiKey) {
    const geminiReply = await callGeminiFlashLite(
      question,
      systemPrompt,
      geminiKey,
    );
    if (geminiReply) {
      return { answer: geminiReply, providerUsed: 'gemini' };
    }
  }

  if (preferredProvider === 'groq' && groqKey) {
    const groqReply = await callGroq(question, systemPrompt, groqKey);
    if (groqReply) {
      return { answer: groqReply, providerUsed: 'groq' };
    }
  }

  // Резервная попытка второго провайдера, если первый ключ не задан
  if (geminiKey) {
    const geminiReply = await callGeminiFlashLite(
      question,
      systemPrompt,
      geminiKey,
    );
    if (geminiReply) {
      return { answer: geminiReply, providerUsed: 'gemini' };
    }
  }

  if (groqKey) {
    const groqReply = await callGroq(question, systemPrompt, groqKey);
    if (groqReply) {
      return { answer: groqReply, providerUsed: 'groq' };
    }
  }

  return {
    answer: buildSmartWorkshopFallback(question, settings, services),
    providerUsed: 'local_agent',
  };
}
