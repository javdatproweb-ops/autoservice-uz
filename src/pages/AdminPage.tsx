import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Database,
  FileText,
  Inbox,
  MessageSquare,
  Pencil,
  Plus,
  Save,
  Trash2,
  Wrench,
} from 'lucide-react';
import { Header } from '../components/Header';
import { useAppData } from '../context/AppDataContext';
import { SERVICE_CATEGORY_LABELS } from '../data/initialData';
import type {
  AiProvider,
  FeedbackStatus,
  KnowledgeBaseItem,
  ServiceCategory,
  ServiceItem,
} from '../types/domain';
import {
  formatUzPhoneInput,
  formatUzs,
  parseUzsInput,
} from '../utils/formatters';

type AdminTab = 'cms' | 'services' | 'kb' | 'messages' | 'feedback';

export function AdminPage() {
  const {
    settings,
    services,
    knowledgeBase,
    allChatMessages,
    feedbackRequests,
    isBackendConnected,
    updateSettings,
    upsertService,
    removeService,
    upsertKbItem,
    removeKbItem,
    editChatMessage,
    removeChatMessage,
    updateFeedbackStatus,
    removeFeedback,
  } = useAppData();

  const [activeTab, setActiveTab] = useState<AdminTab>('cms');
  const [toastMessage, setToastMessage] = useState<string>('');

  // CMS state
  const [brandName, setBrandName] = useState(settings.brandName);
  const [heroTitle, setHeroTitle] = useState(settings.heroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(settings.heroSubtitle);
  const [phone, setPhone] = useState(settings.phone);
  const [address, setAddress] = useState(settings.address);
  const [workHours, setWorkHours] = useState(settings.workHours);
  const [freeBays, setFreeBays] = useState(String(settings.freeBays));
  const [totalBays, setTotalBays] = useState(String(settings.totalBays));
  const [promoBanner, setPromoBanner] = useState(settings.promoBanner);
  const [aiProvider, setAiProvider] = useState<AiProvider>(settings.aiProvider);
  const [telegramBotUsername, setTelegramBotUsername] = useState(
    settings.telegramBotUsername,
  );

  // Service form state
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [srvTitle, setSrvTitle] = useState('');
  const [srvCategory, setSrvCategory] =
    useState<ServiceCategory>('maintenance');
  const [srvPriceRaw, setSrvPriceRaw] = useState('200000');
  const [srvDuration, setSrvDuration] = useState('45');
  const [srvWarranty, setSrvWarranty] = useState('6');
  const [srvModels, setSrvModels] = useState('Chevrolet Cobalt, Gentra');
  const [srvDescription, setSrvDescription] = useState('');

  // Knowledge Base form state
  const [editingKbId, setEditingKbId] = useState<number | null>(null);
  const [kbQuestion, setKbQuestion] = useState('');
  const [kbAnswer, setKbAnswer] = useState('');

  // Chat messages inline edit state
  const [editingMsgId, setEditingMsgId] = useState<number | null>(null);
  const [editingMsgContent, setEditingMsgContent] = useState('');

  function showToast(msg: string) {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(''), 3000);
  }

  async function handleSaveCms(e: FormEvent) {
    e.preventDefault();
    await updateSettings({
      brandName: brandName.trim() || 'USTA AUTO',
      heroTitle: heroTitle.trim(),
      heroSubtitle: heroSubtitle.trim(),
      phone: formatUzPhoneInput(phone),
      address: address.trim(),
      workHours: workHours.trim(),
      freeBays: Math.max(0, Number.parseInt(freeBays, 10) || 0),
      totalBays: Math.max(1, Number.parseInt(totalBays, 10) || 6),
      promoBanner: promoBanner.trim(),
      aiProvider,
      telegramBotUsername: telegramBotUsername.replace(/^@/, '').trim(),
    });
    showToast('Настройки контента сайта сохранены.');
  }

  function startEditService(srv: ServiceItem) {
    setEditingServiceId(srv.id);
    setSrvTitle(srv.title);
    setSrvCategory(srv.category);
    setSrvPriceRaw(String(srv.priceUzs));
    setSrvDuration(String(srv.durationMinutes));
    setSrvWarranty(String(srv.warrantyMonths));
    setSrvModels(srv.popularModels);
    setSrvDescription(srv.description);
  }

  function resetServiceForm() {
    setEditingServiceId(null);
    setSrvTitle('');
    setSrvCategory('maintenance');
    setSrvPriceRaw('200000');
    setSrvDuration('45');
    setSrvWarranty('6');
    setSrvModels('Chevrolet Cobalt, Gentra');
    setSrvDescription('');
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    if (!srvTitle.trim()) return;
    await upsertService({
      id: editingServiceId ?? undefined,
      title: srvTitle.trim(),
      category: srvCategory,
      priceUzs: parseUzsInput(srvPriceRaw),
      durationMinutes: Number.parseInt(srvDuration, 10) || 40,
      warrantyMonths: Number.parseInt(srvWarranty, 10) || 6,
      popularModels: srvModels.trim(),
      description: srvDescription.trim(),
      sortOrder: services.length + 1,
    });
    resetServiceForm();
    showToast('Прайс-лист автосервиса обновлен.');
  }

  function startEditKb(item: KnowledgeBaseItem) {
    setEditingKbId(item.id);
    setKbQuestion(item.question);
    setKbAnswer(item.answer);
  }

  async function handleSaveKb(e: FormEvent) {
    e.preventDefault();
    if (!kbQuestion.trim() || !kbAnswer.trim()) return;
    await upsertKbItem({
      id: editingKbId ?? undefined,
      question: kbQuestion.trim(),
      answer: kbAnswer.trim(),
    });
    setEditingKbId(null);
    setKbQuestion('');
    setKbAnswer('');
    showToast('Запись в базе вопросов и ответов сохранена.');
  }

  const tabs: Array<{ id: AdminTab; label: string; count?: number; icon: typeof FileText }> = [
    { id: 'cms', label: 'Контент сайта', icon: FileText },
    { id: 'services', label: 'Услуги в UZS', count: services.length, icon: Wrench },
    { id: 'kb', label: 'БД вопросов ИИ', count: knowledgeBase.length, icon: Database },
    { id: 'messages', label: 'Сообщения чата', count: allChatMessages.length, icon: MessageSquare },
    { id: 'feedback', label: 'Заявки с сайта и TMA', count: feedbackRequests.length, icon: Inbox },
  ];

  return (
    <div className="min-h-screen bg-[#f2f4f7] flex flex-col">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#12161c]">
              Панель управления автосервисом
            </h1>
            <p className="text-sm text-[#4e5968] mt-1">
              Редактирование контента сайта, прайса в сумах, базы вопросов ИИ-ассистента и входящих обращений.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-[#d5dce4]">
            <span
              className={`w-2 h-2 rounded-full ${
                isBackendConnected ? 'bg-[#15803d]' : 'bg-[#c25e00]'
              }`}
            />
            <span>
              {isBackendConnected
                ? 'Подключено к облачной БД Neon'
                : 'Локальный контур данных'}
            </span>
          </div>
        </div>

        {toastMessage ? (
          <div
            data-testid="admin-toast"
            className="px-4 py-3 rounded-lg bg-[#dcfce7] border border-[#86efac] text-[#15803d] text-sm font-semibold"
          >
            {toastMessage}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-1.5 border-b border-[#d5dce4] pb-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`admin-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
                  active ? 'text-white' : 'bg-white text-[#12161c] border border-[#d5dce4]'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="admin-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#0b57d0]"
                  />
                ) : null}
                <Icon className="w-4 h-4 relative z-10" />
                <span className="relative z-10">{tab.label}</span>
                {typeof tab.count === 'number' ? (
                  <span
                    className={`relative z-10 px-1.5 py-0.5 rounded text-[11px] ${
                      active ? 'bg-white/20 text-white' : 'bg-[#f2f4f7] text-[#4e5968]'
                    }`}
                  >
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {activeTab === 'cms' ? (
          <form
            onSubmit={handleSaveCms}
            data-testid="admin-cms-form"
            className="bg-white border border-[#d5dce4] rounded-xl p-6 space-y-5"
          >
            <h2 className="text-lg font-bold text-[#12161c] font-sans tracking-normal">
              Тексты главного экрана, контакты и провайдер ИИ
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                  Название автосервиса
                </label>
                <input
                  type="text"
                  data-testid="cms-brand-input"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                  Телефон СТО (формат Узбекистана +998)
                </label>
                <input
                  type="tel"
                  data-testid="cms-phone-input"
                  value={phone}
                  onChange={(e) => setPhone(formatUzPhoneInput(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                Главный заголовок на первом экране
              </label>
              <input
                type="text"
                data-testid="cms-hero-title-input"
                value={heroTitle}
                onChange={(e) => setHeroTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                Подзаголовок главного экрана
              </label>
              <textarea
                rows={2}
                data-testid="cms-hero-subtitle-input"
                value={heroSubtitle}
                onChange={(e) => setHeroSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                  Адрес техцентра в Ташкенте
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                  График работы
                </label>
                <input
                  type="text"
                  value={workHours}
                  onChange={(e) => setWorkHours(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                  Свободных постов
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={freeBays}
                  onChange={(e) => setFreeBays(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                  Всего постов
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={totalBays}
                  onChange={(e) => setTotalBays(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                  Модель ИИ-ассистента
                </label>
                <select
                  data-testid="cms-ai-provider-select"
                  value={aiProvider}
                  onChange={(e) => setAiProvider(e.target.value as AiProvider)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] bg-white text-sm"
                >
                  <option value="gemini">Gemini 3.1 Flash Lite</option>
                  <option value="groq">Groq (Llama 3.3 70B)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                  Username Telegram-бота
                </label>
                <input
                  type="text"
                  value={telegramBotUsername}
                  onChange={(e) => setTelegramBotUsername(e.target.value)}
                  placeholder="usta_auto_tashkent_bot"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12161c] mb-1.5">
                Информационная плашка спецпредложения в сумах
              </label>
              <input
                type="text"
                value={promoBanner}
                onChange={(e) => setPromoBanner(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#d5dce4] text-sm"
              />
            </div>

            <button
              type="submit"
              data-testid="cms-save-btn"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0b57d0] hover:bg-[#0842a0] text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Сохранить контент сайта
            </button>
          </form>
        ) : null}

        {activeTab === 'services' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveService}
              className="lg:col-span-5 bg-white border border-[#d5dce4] rounded-xl p-5 space-y-4"
            >
              <h2 className="text-base font-bold text-[#12161c] font-sans tracking-normal">
                {editingServiceId
                  ? 'Редактирование услуги'
                  : 'Добавить услугу в прайс-лист'}
              </h2>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1">
                  Название работы
                </label>
                <input
                  type="text"
                  required
                  data-testid="admin-service-title-input"
                  value={srvTitle}
                  onChange={(e) => setSrvTitle(e.target.value)}
                  placeholder="Например, Замена ремня ГРМ"
                  className="w-full px-3 py-2 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#12161c] mb-1">
                    Категория
                  </label>
                  <select
                    value={srvCategory}
                    onChange={(e) =>
                      setSrvCategory(e.target.value as ServiceCategory)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#d5dce4] bg-white text-sm"
                  >
                    {(
                      Object.keys(SERVICE_CATEGORY_LABELS).filter(
                        (k) => k !== 'all',
                      ) as ServiceCategory[]
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {SERVICE_CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#12161c] mb-1">
                    Цена в сумах (UZS)
                  </label>
                  <input
                    type="number"
                    min={10000}
                    step={5000}
                    required
                    data-testid="admin-service-price-input"
                    value={srvPriceRaw}
                    onChange={(e) => setSrvPriceRaw(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#d5dce4] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#12161c] mb-1">
                    Время (мин)
                  </label>
                  <input
                    type="number"
                    value={srvDuration}
                    onChange={(e) => setSrvDuration(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#d5dce4] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#12161c] mb-1">
                    Гарантия (мес.)
                  </label>
                  <input
                    type="number"
                    value={srvWarranty}
                    onChange={(e) => setSrvWarranty(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#d5dce4] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1">
                  Модели автомобилей
                </label>
                <input
                  type="text"
                  value={srvModels}
                  onChange={(e) => setSrvModels(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1">
                  Состав работы
                </label>
                <textarea
                  rows={3}
                  value={srvDescription}
                  onChange={(e) => setSrvDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  data-testid="admin-service-save-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0b57d0] text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {editingServiceId ? 'Обновить услугу' : 'Добавить в прайс'}
                </button>
                {editingServiceId ? (
                  <button
                    type="button"
                    onClick={resetServiceForm}
                    className="px-3 py-2.5 rounded-lg bg-[#f2f4f7] text-sm font-medium cursor-pointer"
                  >
                    Отмена
                  </button>
                ) : null}
              </div>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="bg-white border border-[#d5dce4] rounded-xl p-4 flex items-start justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-semibold text-[#4e5968]">
                      {SERVICE_CATEGORY_LABELS[srv.category]}
                    </span>
                    <h3 className="text-sm sm:text-base font-semibold text-[#12161c] font-sans tracking-normal">
                      {srv.title}
                    </h3>
                    <p className="text-sm font-bold text-[#0b57d0] mt-1">
                      {formatUzs(srv.priceUzs)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditService(srv)}
                      aria-label="Редактировать услугу"
                      className="p-2 rounded-lg border border-[#d5dce4] hover:bg-[#f2f4f7] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4 text-[#12161c]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeService(srv.id)}
                      aria-label="Удалить услугу"
                      className="p-2 rounded-lg border border-[#fecaca] text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {activeTab === 'kb' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveKb}
              data-testid="admin-kb-form"
              className="lg:col-span-5 bg-white border border-[#d5dce4] rounded-xl p-5 space-y-4"
            >
              <h2 className="text-base font-bold text-[#12161c] font-sans tracking-normal">
                {editingKbId
                  ? 'Редактировать ответ базы знаний'
                  : 'Добавить эталонный ответ для ассистента'}
              </h2>
              <p className="text-xs text-[#4e5968]">
                Если клиент задаст этот вопрос, ассистент выдаст ваш ответ напрямую без обращения к внешнему ИИ. Новые вопросы клиентов, на которые ответил ИИ, также автоматически попадают в этот список.
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1">
                  Вопрос клиента
                </label>
                <input
                  type="text"
                  required
                  data-testid="admin-kb-question-input"
                  value={kbQuestion}
                  onChange={(e) => setKbQuestion(e.target.value)}
                  placeholder="Например, Сколько стоит замена ремня ГРМ на Lacetti?"
                  className="w-full px-3 py-2 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#12161c] mb-1">
                  Утвержденный ответ (с ценами в сумах)
                </label>
                <textarea
                  rows={4}
                  required
                  data-testid="admin-kb-answer-input"
                  value={kbAnswer}
                  onChange={(e) => setKbAnswer(e.target.value)}
                  placeholder="Замена комплекта ремня ГРМ с роликами на Lacetti 1.5 стоит 380 000 сум..."
                  className="w-full px-3 py-2 rounded-lg border border-[#d5dce4] text-sm"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  data-testid="admin-kb-save-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0b57d0] text-white text-sm font-semibold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {editingKbId ? 'Сохранить ответ' : 'Добавить в БД вопросов'}
                </button>
                {editingKbId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingKbId(null);
                      setKbQuestion('');
                      setKbAnswer('');
                    }}
                    className="px-3 py-2.5 rounded-lg bg-[#f2f4f7] text-sm cursor-pointer"
                  >
                    Отмена
                  </button>
                ) : null}
              </div>
            </form>

            <div className="lg:col-span-7 space-y-3" data-testid="admin-kb-list">
              {knowledgeBase.map((kb) => (
                <div
                  key={kb.id}
                  data-testid={`admin-kb-item-${kb.id}`}
                  className="bg-white border border-[#d5dce4] rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                            kb.source === 'admin'
                              ? 'bg-[#dcfce7] text-[#15803d]'
                              : 'bg-[#e8f0fe] text-[#0842a0]'
                          }`}
                        >
                          {kb.source === 'admin'
                            ? 'Добавлено через админку'
                            : `Записано ИИ (${kb.source})`}
                        </span>
                        <span className="text-xs text-[#4e5968]">
                          Выдано раз: {kb.hits}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-semibold text-[#12161c] font-sans tracking-normal">
                        {kb.question}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-testid={`admin-kb-edit-${kb.id}`}
                        onClick={() => startEditKb(kb)}
                        aria-label="Редактировать вопрос"
                        className="p-2 rounded-lg border border-[#d5dce4] hover:bg-[#f2f4f7] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4 text-[#12161c]" />
                      </button>
                      <button
                        type="button"
                        data-testid={`admin-kb-delete-${kb.id}`}
                        onClick={() => void removeKbItem(kb.id)}
                        aria-label="Удалить вопрос"
                        className="p-2 rounded-lg border border-[#fecaca] text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-[#4e5968] leading-relaxed">
                    {kb.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {activeTab === 'messages' ? (
          <div
            data-testid="admin-messages-list"
            className="bg-white border border-[#d5dce4] rounded-xl p-5 space-y-3"
          >
            <h2 className="text-base font-bold text-[#12161c] font-sans tracking-normal">
              Журнал сообщений чата (редактирование и удаление)
            </h2>

            {allChatMessages.map((msg) => {
              const isEditing = editingMsgId === msg.id;
              return (
                <div
                  key={msg.id}
                  data-testid={`admin-msg-row-${msg.id}`}
                  className="border border-[#e2e8f0] rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          msg.role === 'user'
                            ? 'bg-[#f2f4f7] text-[#12161c]'
                            : 'bg-[#e8f0fe] text-[#0842a0]'
                        }`}
                      >
                        {msg.role === 'user' ? 'Клиент' : `Ассистент (${msg.source})`}
                      </span>
                      <span className="text-[#4e5968]">Сессия: {msg.sessionId}</span>
                      {msg.isEdited ? (
                        <span className="text-[#c25e00] font-medium">изменено</span>
                      ) : null}
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={editingMsgContent}
                          onChange={(e) => setEditingMsgContent(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#0b57d0] text-sm"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await editChatMessage(msg.id, editingMsgContent, false);
                              setEditingMsgId(null);
                              showToast('Сообщение обновлено.');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803d] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Сохранить
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMsgId(null)}
                            className="px-3 py-1.5 rounded-lg bg-[#f2f4f7] text-xs cursor-pointer"
                          >
                            Отмена
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-[#12161c]">{msg.content}</p>
                    )}
                  </div>

                  {!isEditing ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(msg.id);
                          setEditingMsgContent(msg.content);
                        }}
                        aria-label="Редактировать сообщение чата"
                        className="p-2 rounded-lg border border-[#d5dce4] hover:bg-[#f2f4f7] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4 text-[#12161c]" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await removeChatMessage(msg.id);
                          showToast('Сообщение удалено.');
                        }}
                        aria-label="Удалить сообщение чата"
                        className="p-2 rounded-lg border border-[#fecaca] text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {activeTab === 'feedback' ? (
          <div
            data-testid="admin-feedback-list"
            className="space-y-3"
          >
            {feedbackRequests.length === 0 ? (
              <div className="bg-white border border-[#d5dce4] rounded-xl p-8 text-center text-sm text-[#4e5968]">
                Заявок пока нет. Новые обращения с сайта и из Telegram Mini App появятся здесь автоматически.
              </div>
            ) : (
              feedbackRequests.map((req) => (
                <div
                  key={req.id}
                  data-testid={`admin-feedback-item-${req.id}`}
                  className="bg-white border border-[#d5dce4] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded bg-[#f2f4f7] font-semibold text-[#12161c]">
                        {req.origin === 'telegram_mini_app'
                          ? 'Telegram Mini App'
                          : 'Основной сайт'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          req.telegramSent
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : 'bg-[#fef3c7] text-[#92400e]'
                        }`}
                      >
                        {req.telegramSent
                          ? 'Доставлено в Telegram-бота'
                          : 'Сохранено в панели СТО'}
                      </span>
                      <span className="text-[#4e5968]">{req.preferredTime}</span>
                    </div>

                    <h3 className="text-base font-bold text-[#12161c] font-sans tracking-normal">
                      {req.clientName} ({req.phone})
                    </h3>
                    <p className="text-sm font-medium text-[#0b57d0]">
                      {req.carModel}: {req.serviceTitle}
                    </p>
                    {req.comment ? (
                      <p className="text-sm text-[#4e5968]">{req.comment}</p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={req.status}
                      onChange={(e) =>
                        void updateFeedbackStatus(
                          req.id,
                          e.target.value as FeedbackStatus,
                        )
                      }
                      className="px-3 py-2 rounded-lg border border-[#d5dce4] bg-white text-xs font-semibold"
                    >
                      <option value="new">Новая заявка</option>
                      <option value="in_progress">Принята в работу</option>
                      <option value="completed">Выполнена</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => void removeFeedback(req.id)}
                      aria-label="Удалить заявку"
                      className="p-2 rounded-lg border border-[#fecaca] text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}
      </main>
    </div>
  );
}
