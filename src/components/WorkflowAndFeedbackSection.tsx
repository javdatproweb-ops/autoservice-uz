import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, MapPin, Phone, Send } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import {
  formatUzPhoneInput,
  isValidUzPhone,
  toTelHref,
} from '../utils/formatters';

import type { WonDiscount } from './GiftMiniGameWidget';

interface WorkflowAndFeedbackSectionProps {
  prefillCarModel: string;
  prefillService: string;
  appliedDiscount?: WonDiscount | null;
}

const REPAIR_STEPS = [
  {
    step: 1,
    title: 'Приемка и осмотр на подъемнике за 15 минут',
    text: 'Вместе с мастером осматриваете днище, подвеску и течи технических жидкостей в светлом боксе.',
  },
  {
    step: 2,
    title: 'Компьютерная и инструментальная дефектовка',
    text: 'Подключаем профильный сканер, замеряем давление, зазоры и износ узлов с фотофиксацией.',
  },
  {
    step: 3,
    title: 'Твердая смета в сумах без скрытых доплат',
    text: 'Вы утверждаете перечень работ и запчастей в сумах. Без вашего согласия стоимость не меняется.',
  },
  {
    step: 4,
    title: 'Ремонт по техкарте и выдача с гарантией',
    text: 'Затягиваем крепеж динамометрическим ключом, отдаем старые детали и оформляем гарантийный талон.',
  },
];

export function WorkflowAndFeedbackSection({
  prefillCarModel,
  prefillService,
  appliedDiscount = null,
}: WorkflowAndFeedbackSectionProps) {
  const { settings, services, submitFeedback } = useAppData();

  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [carModel, setCarModel] = useState(
    prefillCarModel || 'Chevrolet Cobalt 1.5 AT',
  );
  const [serviceTitle, setServiceTitle] = useState(
    prefillService || services[0]?.title || 'Компьютерная диагностика',
  );
  const [preferredTime, setPreferredTime] = useState('Сегодня после 14:00');
  const [comment, setComment] = useState('');
  const [errorText, setErrorText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedState, setSubmittedState] = useState<{
    sent: boolean;
    telegramSent: boolean;
  } | null>(null);

  useEffect(() => {
    if (prefillCarModel) {
      setCarModel(prefillCarModel);
    }
  }, [prefillCarModel]);

  useEffect(() => {
    if (prefillService) {
      setServiceTitle(prefillService);
    }
  }, [prefillService]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorText('');

    if (clientName.trim().length < 2) {
      setErrorText('Укажите ваше имя (минимум 2 символа).');
      return;
    }
    if (!isValidUzPhone(phone)) {
      setErrorText(
        'Введите корректный узбекский номер в формате +998 (90) 123-45-67.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const discountNote = appliedDiscount
        ? `[Скидка мини-игры: -${appliedDiscount.percent}% | Промокод ${appliedDiscount.code} (${appliedDiscount.score} очков)] `
        : '';
      const result = await submitFeedback({
        clientName: clientName.trim(),
        phone,
        carModel: carModel.trim() || 'Не указана',
        serviceTitle: serviceTitle.trim() || 'Консультация мастера',
        preferredTime: preferredTime.trim() || 'По согласованию',
        comment: `${discountNote}${comment.trim()}`.trim(),
        origin: 'web',
      });

      setSubmittedState({
        sent: result.ok,
        telegramSent: result.telegramSent,
      });
      setClientName('');
      setPhone('+998 ');
      setComment('');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <section
        id="workflow"
        className="py-12 sm:py-16 border-b border-[#d5dce4] bg-[#f2f4f7]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#12161c]">
              Как проходит обслуживание автомобиля
            </h2>
            <p className="text-sm sm:text-base text-[#4e5968] mt-2">
              Прозрачный регламент на всех 6 постах нашего техцентра в Ташкенте.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {REPAIR_STEPS.map((item) => (
              <motion.div
                key={item.step}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.18 }}
                className="bg-white border border-[#d5dce4] rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="w-8 h-8 rounded-lg bg-[#141920] text-white text-sm font-bold flex items-center justify-center mb-4">
                    {item.step}
                  </div>
                  <h3 className="text-base font-semibold text-[#12161c] font-sans tracking-normal">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#4e5968] mt-2 leading-relaxed">
                    {item.text}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="booking" className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#12161c]">
                  Онлайн-запись в бокс и обратная связь
                </h2>
                <p className="text-sm sm:text-base text-[#4e5968] mt-2 leading-relaxed">
                  Оставьте заявку на ремонт или задайте вопрос мастеру приемщику. Заявка сразу поступает в панель управления СТО и в рабочий Telegram-бот автосервиса.
                </p>
              </div>

              <div className="bg-[#f2f4f7] border border-[#d5dce4] rounded-xl p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#0b57d0] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-semibold text-[#4e5968] block">
                      Адрес боксов в Ташкенте
                    </span>
                    <span className="text-sm font-semibold text-[#12161c] mt-0.5 block">
                      {settings.address}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-[#0b57d0] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-semibold text-[#4e5968] block">
                      Прямой телефон мастера приемщика
                    </span>
                    <a
                      href={toTelHref(settings.phone)}
                      className="text-base font-bold text-[#0b57d0] mt-0.5 block hover:underline"
                    >
                      {settings.phone}
                    </a>
                    <span className="text-xs text-[#4e5968] block mt-0.5">
                      {settings.workHours}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#f8fafc] border border-[#d5dce4] rounded-xl p-6 sm:p-8">
              {submittedState?.sent ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  data-testid="feedback-success-alert"
                  className="bg-white border border-[#86efac] rounded-xl p-6 space-y-3"
                >
                  <div className="flex items-center gap-2.5 text-[#15803d]">
                    <CheckCircle2 className="w-6 h-6" />
                    <h3 className="text-lg font-bold font-sans tracking-normal">
                      Заявка передана мастеру приемщику
                    </h3>
                  </div>
                  <p className="text-sm text-[#4e5968]">
                    Запись сохранена в админ-панели автосервиса
                    {submittedState.telegramSent
                      ? ' и мгновенно доставлена в Telegram-бот СТО.'
                      : ' и поставлена в очередь уведомлений Telegram-бота.'}{' '}
                    Мы перезвоним вам в течение 10 минут для подтверждения поста.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedState(null)}
                    className="px-4 py-2 rounded-lg bg-[#0b57d0] text-white text-sm font-semibold cursor-pointer"
                  >
                    Отправить еще одно обращение
                  </button>
                </motion.div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  data-testid="feedback-form"
                  className="space-y-4"
                  noValidate
                >
                  {appliedDiscount ? (
                    <div
                      data-testid="booking-applied-discount"
                      className="px-4 py-3 rounded-xl bg-[#dcfce7] border border-[#86efac] text-[#14532d] text-xs sm:text-sm font-semibold flex items-center justify-between gap-2"
                    >
                      <span>
                        Прикреплена выигранная скидка -{appliedDiscount.percent}% (промокод {appliedDiscount.code})
                      </span>
                      <span className="text-xs bg-white/80 px-2 py-0.5 rounded">
                        {appliedDiscount.score} очков
                      </span>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="client-name"
                        className="block text-xs font-semibold text-[#12161c] mb-1.5"
                      >
                        Ваше имя
                      </label>
                      <input
                        id="client-name"
                        data-testid="feedback-name-input"
                        type="text"
                        required
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Например, Рустам"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] bg-white text-sm text-[#12161c] focus:outline-none focus:border-[#0b57d0]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="client-phone"
                        className="block text-xs font-semibold text-[#12161c] mb-1.5"
                      >
                        Номер телефона в Узбекистане
                      </label>
                      <input
                        id="client-phone"
                        data-testid="feedback-phone-input"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) =>
                          setPhone(formatUzPhoneInput(e.target.value))
                        }
                        placeholder="+998 (90) 123-45-67"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] bg-white text-sm font-medium text-[#12161c] focus:outline-none focus:border-[#0b57d0]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="car-model"
                        className="block text-xs font-semibold text-[#12161c] mb-1.5"
                      >
                        Марка и модель автомобиля
                      </label>
                      <input
                        id="car-model"
                        data-testid="feedback-car-input"
                        type="text"
                        value={carModel}
                        onChange={(e) => setCarModel(e.target.value)}
                        placeholder="Chevrolet Cobalt / BYD Song Plus"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] bg-white text-sm text-[#12161c] focus:outline-none focus:border-[#0b57d0]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="preferred-time"
                        className="block text-xs font-semibold text-[#12161c] mb-1.5"
                      >
                        Удобное время визита
                      </label>
                      <input
                        id="preferred-time"
                        data-testid="feedback-time-input"
                        type="text"
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        placeholder="Завтра к 10:00"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] bg-white text-sm text-[#12161c] focus:outline-none focus:border-[#0b57d0]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="service-select"
                      className="block text-xs font-semibold text-[#12161c] mb-1.5"
                    >
                      Требуемая услуга или расчет
                    </label>
                    <input
                      id="service-select"
                      data-testid="feedback-service-input"
                      type="text"
                      value={serviceTitle}
                      onChange={(e) => setServiceTitle(e.target.value)}
                      list="services-datalist"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] bg-white text-sm text-[#12161c] focus:outline-none focus:border-[#0b57d0]"
                    />
                    <datalist id="services-datalist">
                      {services.map((s) => (
                        <option key={s.id} value={s.title} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label
                      htmlFor="client-comment"
                      className="block text-xs font-semibold text-[#12161c] mb-1.5"
                    >
                      Описание симптома или вопрос мастеру
                    </label>
                    <textarea
                      id="client-comment"
                      data-testid="feedback-comment-input"
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Опишите стук, код ошибки на приборной панели или нужные запчасти..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] bg-white text-sm text-[#12161c] focus:outline-none focus:border-[#0b57d0]"
                    />
                  </div>

                  {errorText ? (
                    <p
                      data-testid="feedback-error-text"
                      className="text-xs font-semibold text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-lg px-3.5 py-2.5"
                    >
                      {errorText}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    data-testid="feedback-submit-btn"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#0b57d0] hover:bg-[#0842a0] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {isSubmitting
                        ? 'Отправляем заявку...'
                        : 'Отправить заявку в СТО и Telegram'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
