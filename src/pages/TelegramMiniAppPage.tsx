import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Send,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { BotEmblem } from '../components/BotEmblem';
import { AiAssistantWidget } from '../components/AiAssistantWidget';
import {
  GiftMiniGameWidget,
  type WonDiscount,
} from '../components/GiftMiniGameWidget';
import { useAppData } from '../context/AppDataContext';
import { CAR_PRESETS, SERVICE_CATEGORY_LABELS } from '../data/initialData';
import {
  formatUzPhoneInput,
  formatUzs,
  isValidUzPhone,
} from '../utils/formatters';

interface TelegramWebAppInstance {
  initData?: string;
  initDataUnsafe?: {
    user?: {
      first_name?: string;
      last_name?: string;
      username?: string;
    };
  };
  ready?: () => void;
  expand?: () => void;
  HapticFeedback?: {
    impactOccurred?: (style: 'light' | 'medium' | 'heavy') => void;
    notificationOccurred?: (type: 'error' | 'success' | 'warning') => void;
  };
  MainButton?: {
    text: string;
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

type TmaTab = 'services' | 'bot' | 'booking' | 'bot_card';

const TIME_SLOTS = [
  'Сегодня, 14:30',
  'Сегодня, 17:00',
  'Завтра, 09:00',
  'Завтра, 12:30',
];

export function TelegramMiniAppPage() {
  const { settings, services, feedbackRequests, submitFeedback } = useAppData();

  const [activeTab, setActiveTab] = useState<TmaTab>('services');
  const [selectedCarId, setSelectedCarId] = useState<string>(CAR_PRESETS[0].id);

  // Booking state inside Mini App
  const [clientName, setClientName] = useState<string>('');
  const [phone, setPhone] = useState<string>('+998 ');
  const [selectedService, setSelectedService] = useState<string>(
    services[0]?.title ?? 'Компьютерная диагностика',
  );
  const [selectedSlot, setSelectedSlot] = useState<string>(TIME_SLOTS[0]);
  const [comment, setComment] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [bookingSent, setBookingSent] = useState<boolean>(false);
  const [tmaDiscount, setTmaDiscount] = useState<WonDiscount | null>(null);

  const tgWebApp = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;
  const isInsideTelegram = Boolean(tgWebApp?.initData);

  const activeCar = useMemo(
    () => CAR_PRESETS.find((c) => c.id === selectedCarId) ?? CAR_PRESETS[0],
    [selectedCarId],
  );

  useEffect(() => {
    if (!tgWebApp) return;
    tgWebApp.ready?.();
    tgWebApp.expand?.();
    const tgUser = tgWebApp.initDataUnsafe?.user;
    if (tgUser?.first_name) {
      setClientName(
        [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' '),
      );
    }
  }, [tgWebApp]);

  function triggerHaptic() {
    tgWebApp?.HapticFeedback?.impactOccurred?.('light');
  }

  const performBookingSubmit = useCallback(async () => {
    setErrorMsg('');
    if (clientName.trim().length < 2) {
      setErrorMsg('Введите имя (не менее 2 букв).');
      tgWebApp?.HapticFeedback?.notificationOccurred?.('error');
      return;
    }
    if (!isValidUzPhone(phone)) {
      setErrorMsg('Введите номер Узбекистана в формате +998 (90) 123-45-67.');
      tgWebApp?.HapticFeedback?.notificationOccurred?.('error');
      return;
    }

    const discountTag = tmaDiscount
      ? `[Скидка игры: -${tmaDiscount.percent}% (${tmaDiscount.code})] `
      : '';

    await submitFeedback({
      clientName: clientName.trim(),
      phone,
      carModel: activeCar.model,
      serviceTitle: selectedService,
      preferredTime: selectedSlot,
      comment: `${discountTag}${comment.trim()}`.trim(),
      origin: 'telegram_mini_app',
    });

    tgWebApp?.HapticFeedback?.notificationOccurred?.('success');
    setBookingSent(true);
    setComment('');
  }, [
    activeCar.model,
    clientName,
    comment,
    phone,
    selectedService,
    selectedSlot,
    submitFeedback,
    tgWebApp,
    tmaDiscount,
  ]);

  useEffect(() => {
    const mainBtn = tgWebApp?.MainButton;
    if (!mainBtn || !isInsideTelegram) return;

    if (activeTab === 'booking' && !bookingSent) {
      mainBtn.text = 'ПОДТВЕРДИТЬ ЗАПИСЬ В БОКС';
      mainBtn.show();
      mainBtn.onClick(performBookingSubmit);
      return () => {
        mainBtn.offClick(performBookingSubmit);
      };
    } else {
      mainBtn.hide();
    }
  }, [activeTab, bookingSent, isInsideTelegram, performBookingSubmit, tgWebApp]);

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void performBookingSubmit();
  }

  function handleQuickPickService(serviceTitle: string) {
    triggerHaptic();
    setSelectedService(serviceTitle);
    setBookingSent(false);
    setActiveTab('booking');
  }

  const baysArray = useMemo(() => {
    const total = Math.max(1, Math.min(8, settings.totalBays));
    const free = Math.max(0, Math.min(total, settings.freeBays));
    return Array.from({ length: total }, (_, idx) => ({
      bayNumber: idx + 1,
      isFree: idx < free,
    }));
  }, [settings.freeBays, settings.totalBays]);

  const latestOrder = feedbackRequests[0];

  return (
    <div
      data-testid="tma-root"
      className="min-h-screen bg-[#0b0f15] flex justify-center sm:py-6 sm:px-4"
    >
      {/* Корпус мобильного приложения */}
      <div className="w-full max-w-[440px] min-h-screen sm:min-h-[760px] bg-[#f4f6f9] sm:rounded-[28px] sm:border sm:border-[#243244] shadow-2xl flex flex-col overflow-hidden">
        {/* Приборная шапка Mini App с матрицей постов */}
        <header
          className="bg-[#10151c] text-white px-4 pt-4 pb-3.5 border-b border-[#1e293b]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.12) 1px, transparent 0)',
            backgroundSize: '16px 16px',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <BotEmblem size="sm" />
              <div>
                <span className="font-display text-xs font-bold tracking-tight block">
                  {settings.brandName} MINI APP
                </span>
                <span className="text-[11px] text-[#94a3b8] block">
                  @{settings.telegramBotUsername}
                </span>
              </div>
            </div>

            {!isInsideTelegram ? (
              <Link
                to="/"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1a2330] border border-[#2b394a] text-xs text-[#cbd5e1] hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Сайт СТО</span>
              </Link>
            ) : null}
          </div>

          {/* Живое табло подъемников */}
          <div className="mt-3.5 p-2.5 rounded-xl bg-[#161e29] border border-[#253346]">
            <div className="flex items-center justify-between text-[11px] mb-2">
              <span className="text-[#cbd5e1] font-medium">
                Телеметрия постов ремзоны
              </span>
              <span className="text-[#86efac] font-semibold">
                Свободно: {settings.freeBays} из {settings.totalBays}
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {baysArray.map((bay) => (
                <div
                  key={bay.bayNumber}
                  className={`py-1.5 rounded-lg text-center border text-[10px] font-semibold ${
                    bay.isFree
                      ? 'bg-[#052e16]/70 border-[#16a34a]/60 text-[#86efac]'
                      : 'bg-[#1e293b] border-[#334155] text-[#94a3b8]'
                  }`}
                >
                  П-{bay.bayNumber}
                </div>
              ))}
            </div>
          </div>
        </header>

        {/* Основной контент выбранной вкладки */}
        <main className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
          <AnimatePresence mode="wait">
            {activeTab === 'services' ? (
              <motion.div
                key="tab-services"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-3.5"
              >
                {/* Селектор авто */}
                <div className="bg-white border border-[#d0d8e2] rounded-2xl p-3.5 space-y-2.5">
                  <span className="text-xs font-semibold text-[#4e5968] block">
                    Ваш автомобиль для расчета в сумах
                  </span>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {CAR_PRESETS.map((car) => {
                      const active = car.id === activeCar.id;
                      return (
                        <button
                          key={car.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic();
                            setSelectedCarId(car.id);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#0b57d0] text-white'
                              : 'bg-[#f2f4f7] text-[#12161c]'
                          }`}
                        >
                          {car.model}
                        </button>
                      );
                    })}
                  </div>
                  <div className="pt-2 border-t border-[#eef2f6] flex items-center justify-between text-xs">
                    <span className="text-[#4e5968]">{activeCar.oilVolumeLiters}</span>
                    <span className="font-bold text-[#12161c]">
                      Расходники: {formatUzs(activeCar.basePartsUzs)}
                    </span>
                  </div>
                </div>

                {/* Карточки услуг */}
                <div className="space-y-2.5">
                  {services.map((srv) => (
                    <div
                      key={srv.id}
                      data-testid={`tma-service-${srv.id}`}
                      className="bg-white border border-[#d0d8e2] rounded-2xl p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#eef2f6] text-[11px] font-semibold text-[#4e5968]">
                          {SERVICE_CATEGORY_LABELS[srv.category]}
                        </span>
                        <span className="text-sm font-bold text-[#0b57d0] shrink-0">
                          {formatUzs(srv.priceUzs)}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#12161c] font-sans tracking-normal">
                        {srv.title}
                      </h3>
                      <div className="pt-1 flex items-center justify-between text-xs text-[#4e5968]">
                        <span>
                          {srv.durationMinutes} мин, гарантия {srv.warrantyMonths} мес.
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickPickService(srv.title)}
                          className="px-3 py-1.5 rounded-xl bg-[#10151c] text-white font-semibold text-xs cursor-pointer"
                        >
                          Записаться
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : null}

            {activeTab === 'bot' ? (
              <motion.div
                key="tab-bot"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <AiAssistantWidget
                  embedded
                  onBookService={(srvTitle) => handleQuickPickService(srvTitle)}
                />
              </motion.div>
            ) : null}

            {activeTab === 'booking' ? (
              <motion.div
                key="tab-booking"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {bookingSent ? (
                  <div
                    data-testid="tma-booking-success"
                    className="bg-white border border-[#86efac] rounded-2xl p-5 space-y-3 text-center"
                  >
                    <CheckCircle2 className="w-10 h-10 text-[#15803d] mx-auto" />
                    <h2 className="text-base font-bold text-[#12161c] font-sans tracking-normal">
                      Наряд-заявка принята в работу
                    </h2>
                    <p className="text-xs text-[#4e5968] leading-relaxed">
                      Ваша запись передана в админ-панель СТО и отправлена карточкой в Telegram-бот @{settings.telegramBotUsername}.
                    </p>
                    <button
                      type="button"
                      onClick={() => setBookingSent(false)}
                      className="w-full py-2.5 rounded-xl bg-[#0b57d0] text-white text-xs font-semibold cursor-pointer"
                    >
                      Оформить еще одну запись
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleFormSubmit}
                    data-testid="tma-booking-form"
                    className="bg-white border border-[#d0d8e2] rounded-2xl p-4 space-y-3.5"
                    noValidate
                  >
                    <h2 className="text-base font-bold text-[#12161c] font-sans tracking-normal">
                      Быстрая запись на подъемник
                    </h2>
                    {tmaDiscount ? (
                      <div className="px-3 py-2 rounded-xl bg-[#dcfce7] border border-[#86efac] text-[#14532d] text-xs font-semibold">
                        Активна скидка -{tmaDiscount.percent}% (промокод {tmaDiscount.code})
                      </div>
                    ) : null}

                    <div>
                      <label className="block text-xs font-semibold text-[#12161c] mb-1">
                        Имя владельца
                      </label>
                      <input
                        type="text"
                        data-testid="tma-name-input"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Например, Тимур"
                        className="w-full px-3 py-2.5 rounded-xl border border-[#d0d8e2] text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#12161c] mb-1">
                        Телефон (+998)
                      </label>
                      <input
                        type="tel"
                        data-testid="tma-phone-input"
                        value={phone}
                        onChange={(e) =>
                          setPhone(formatUzPhoneInput(e.target.value))
                        }
                        placeholder="+998 (90) 123-45-67"
                        className="w-full px-3 py-2.5 rounded-xl border border-[#d0d8e2] text-sm font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#12161c] mb-1">
                        Выбранная услуга
                      </label>
                      <select
                        value={selectedService}
                        onChange={(e) => setSelectedService(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-[#d0d8e2] bg-white text-xs font-medium"
                      >
                        {services.map((s) => (
                          <option key={s.id} value={s.title}>
                            {s.title} ({formatUzs(s.priceUzs)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                        Время заезда
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {TIME_SLOTS.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`py-2 px-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                              selectedSlot === slot
                                ? 'bg-[#0b57d0] border-[#0b57d0] text-white'
                                : 'bg-[#f8fafc] border-[#d0d8e2] text-[#12161c]'
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#12161c] mb-1">
                        Комментарий мастеру
                      </label>
                      <textarea
                        rows={2}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Госномер или симптом..."
                        className="w-full px-3 py-2 rounded-xl border border-[#d0d8e2] text-xs"
                      />
                    </div>

                    {errorMsg ? (
                      <p className="text-xs font-semibold text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-xl p-2.5">
                        {errorMsg}
                      </p>
                    ) : null}

                    <button
                      type="submit"
                      data-testid="tma-submit-btn"
                      className="w-full py-3 rounded-xl bg-[#0b57d0] hover:bg-[#0842a0] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Отправить в СТО и Telegram-бот</span>
                    </button>
                  </form>
                )}
              </motion.div>
            ) : null}

            {activeTab === 'bot_card' ? (
              <motion.div
                key="tab-bot-card"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-3"
              >
                {/* Интерактивный макет фирменного Telegram-бота */}
                <div className="rounded-2xl overflow-hidden border border-[#243244] bg-[#0e1621] text-white p-3.5 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-2.5">
                      <BotEmblem size="sm" />
                      <div>
                        <p className="text-xs font-bold">
                          {settings.brandName} Ташкент
                        </p>
                        <p className="text-[11px] text-[#60a5fa]">бот автосервиса</p>
                      </div>
                    </div>
                    <a
                      href={`https://t.me/${settings.telegramBotUsername}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2b5278] text-[11px] font-semibold"
                    >
                      <span>Открыть</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {/* Приветственная карточка /start */}
                  <div className="bg-[#182533] rounded-2xl rounded-tl-sm p-3 text-xs space-y-2 border border-white/5">
                    <p className="font-bold text-[#93c5fd]">
                      Сервисный пульт {settings.brandName}
                    </p>
                    <p className="text-[#e2e8f0] leading-relaxed">
                      Добро пожаловать в цифровой бокс СТО в Ташкенте. Свободно подъемников: {settings.freeBays} из {settings.totalBays}. Все расчеты ведутся в узбекских сумах.
                    </p>
                    <div className="pt-1 grid grid-cols-1 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveTab('services')}
                        className="w-full py-2 rounded-lg bg-[#2b5278] hover:bg-[#35638f] text-white font-semibold text-xs cursor-pointer"
                      >
                        Открыть Mini App (Прайс в UZS)
                      </button>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab('bot')}
                          className="py-1.5 rounded-lg bg-[#243447] text-[#cbd5e1] font-medium text-[11px] cursor-pointer"
                        >
                          Спросить ИИ-мастера
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('booking')}
                          className="py-1.5 rounded-lg bg-[#243447] text-[#cbd5e1] font-medium text-[11px] cursor-pointer"
                        >
                          Запись в бокс
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Пример карточки входящей заявки, приходящей в этот же бот */}
                  {latestOrder ? (
                    <div className="bg-[#182533] rounded-2xl rounded-tl-sm p-3 text-xs space-y-1.5 border border-[#22c55e]/30">
                      <p className="font-bold text-[#86efac]">
                        НОВАЯ ЗАЯВКА #{latestOrder.id} ({latestOrder.origin === 'telegram_mini_app' ? 'Mini App' : 'Сайт СТО'})
                      </p>
                      <p>Клиент: {latestOrder.clientName}</p>
                      <p>Телефон: {latestOrder.phone}</p>
                      <p>Автомобиль: {latestOrder.carModel}</p>
                      <p>Работа: {latestOrder.serviceTitle}</p>
                      <p className="text-[#94a3b8]">Время: {latestOrder.preferredTime}</p>
                    </div>
                  ) : null}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </main>

        <GiftMiniGameWidget
          compactInTma
          onApplyDiscount={(disc) => {
            setTmaDiscount(disc);
            setBookingSent(false);
            setActiveTab('booking');
          }}
        />

        {/* Нижний док навигации с анимацией layoutId */}
        <nav className="bg-[#10151c] border-t border-[#1e293b] px-2 py-2 grid grid-cols-4 gap-1 shrink-0">
          {[
            { id: 'services' as const, label: 'Прайс ТО', icon: Wrench },
            { id: 'bot' as const, label: 'ИИ-бот', icon: Sparkles },
            { id: 'booking' as const, label: 'Запись', icon: CalendarClock },
            { id: 'bot_card' as const, label: 'Вид бота', icon: MessageSquare },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`tma-tab-${item.id}`}
                onClick={() => {
                  triggerHaptic();
                  setActiveTab(item.id);
                }}
                className={`relative py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
                  active ? 'text-white' : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="tma-bottom-dock-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#0b57d0]"
                  />
                ) : null}
                <Icon className="w-4 h-4 relative z-10" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
