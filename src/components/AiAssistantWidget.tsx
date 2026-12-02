import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Database,
  Minimize2,
  Pencil,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import type { ChatMessage, ServiceItem } from '../types/domain';
import { formatUzs } from '../utils/formatters';
import { BotEmblem } from './BotEmblem';

interface PromptGroup {
  id: string;
  label: string;
  prompts: string[];
}

const PROMPT_GROUPS: PromptGroup[] = [
  {
    id: 'akpp',
    label: 'АКПП и ТО',
    prompts: [
      'Сколько стоит замена масла в АКПП на Кобальт?',
      'Регулируете ли вы клапана после установки метана на Джентру?',
    ],
  },
  {
    id: 'byd',
    label: 'Гибриды BYD',
    prompts: [
      'Делаете ли диагностику гибридов BYD Song Plus и Chazor?',
      'Какое масло заливаете в BYD Song Plus DM-i и сколько стоит ТО?',
    ],
  },
  {
    id: 'chassis',
    label: 'Подвеска и тормоза',
    prompts: [
      'Почему бьет руль при торможении со скорости 90 км/ч?',
      'Сколько стоит 3D развал-схождение в вашем автосервисе?',
    ],
  },
  {
    id: 'info',
    label: 'Цех и запись',
    prompts: [
      'Где вы находитесь и какой график работы?',
      'Можно ли присутствовать в ремзоне рядом с подъемником?',
    ],
  },
];

function matchServiceCard(
  text: string,
  services: ServiceItem[],
): ServiceItem | null {
  const lower = text.toLowerCase();
  if (lower.includes('акпп') || lower.includes('6t30')) {
    return services.find((s) => s.title.toLowerCase().includes('акпп')) ?? null;
  }
  if (lower.includes('клапан') || lower.includes('метан')) {
    return (
      services.find((s) => s.title.toLowerCase().includes('клапан')) ?? null
    );
  }
  if (lower.includes('развал')) {
    return (
      services.find((s) => s.title.toLowerCase().includes('развал')) ?? null
    );
  }
  if (lower.includes('гибрид') || lower.includes('диагностик')) {
    return (
      services.find((s) => s.title.toLowerCase().includes('диагностика')) ??
      null
    );
  }
  if (lower.includes('колодк') || lower.includes('тормоз')) {
    return (
      services.find((s) => s.title.toLowerCase().includes('колодок')) ?? null
    );
  }
  return null;
}

interface AiAssistantWidgetProps {
  embedded?: boolean;
  onBookService?: (serviceTitle: string) => void;
}

export function AiAssistantWidget({
  embedded = false,
  onBookService,
}: AiAssistantWidgetProps) {
  const {
    settings,
    services,
    chatMessages,
    askAssistant,
    editChatMessage,
    removeChatMessage,
    setSelectedBookingService,
  } = useAppData();

  const [isOpen, setIsOpen] = useState<boolean>(embedded);
  const [activeGroupId, setActiveGroupId] = useState<string>(
    PROMPT_GROUPS[0].id,
  );
  const [draft, setDraft] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [reaskOnSave, setReaskOnSave] = useState<boolean>(true);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const activeGroup = useMemo(
    () =>
      PROMPT_GROUPS.find((g) => g.id === activeGroupId) ?? PROMPT_GROUPS[0],
    [activeGroupId],
  );

  useEffect(() => {
    if ((isOpen || embedded) && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop =
        scrollContainerRef.current.scrollHeight;
    }
  }, [chatMessages, isOpen, embedded, isSending]);

  async function handleSend(questionText: string) {
    const clean = questionText.trim();
    if (!clean || isSending) return;
    setIsSending(true);
    setDraft('');
    try {
      await askAssistant(clean);
    } finally {
      setIsSending(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void handleSend(draft);
  }

  function startEditing(msg: ChatMessage) {
    setEditingId(msg.id);
    setEditingText(msg.content);
    setReaskOnSave(msg.role === 'user');
  }

  async function saveEdit(msg: ChatMessage) {
    const clean = editingText.trim();
    if (!clean) return;
    setEditingId(null);
    setIsSending(msg.role === 'user' && reaskOnSave);
    try {
      await editChatMessage(msg.id, clean, msg.role === 'user' && reaskOnSave);
    } finally {
      setIsSending(false);
    }
  }

  function handleSelectServiceFromBot(serviceTitle: string) {
    setSelectedBookingService(serviceTitle);
    if (onBookService) {
      onBookService(serviceTitle);
      return;
    }
    if (!embedded) {
      setIsOpen(false);
      window.setTimeout(() => {
        document
          .getElementById('booking')
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  }

  function renderSourceBadge(msg: ChatMessage) {
    if (msg.role === 'user') {
      return null;
    }
    if (msg.source === 'kb') {
      return (
        <span
          data-testid="msg-source-kb"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#14532d] bg-[#dcfce7] border border-[#bbf7d0] px-2 py-0.5 rounded-md"
        >
          <Database className="w-3 h-3 text-[#15803d]" />
          Проверенный ответ из БД СТО
        </span>
      );
    }
    return (
      <span
        data-testid="msg-source-ai"
        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0842a0] bg-[#e8f0fe] border border-[#bfdbfe] px-2 py-0.5 rounded-md"
      >
        <Sparkles className="w-3 h-3 text-[#0b57d0]" />
        {msg.source === 'groq' ? 'Groq Llama 3.3' : 'Gemini 3.1 Flash Lite'} (записано в БД)
      </span>
    );
  }

  const chatWindowContent = (
    <div
      data-testid="ai-chat-panel"
      className={
        embedded
          ? 'w-full h-[560px] bg-[#f4f6f9] border border-[#cbd5e1] rounded-2xl flex flex-col overflow-hidden'
          : 'mb-3 w-[calc(100vw-2rem)] sm:w-[436px] h-[600px] max-h-[calc(100vh-6.5rem)] bg-[#f4f6f9] border border-[#1e293b]/25 rounded-2xl shadow-[0_24px_60px_-15px_rgba(15,23,42,0.38)] flex flex-col overflow-hidden'
      }
    >
      {/* Приборная шапка кастомного бота с технической сеткой */}
      <div
        className="relative bg-[#10151c] text-white px-4 pt-3.5 pb-3 shrink-0 border-b border-[#1e293b]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.12) 1px, transparent 0)',
          backgroundSize: '16px 16px',
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BotEmblem isScanning={isSending} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xs sm:text-sm font-bold tracking-tight text-white truncate">
                  USTA OBD-BOT
                </h3>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#172554] text-[#93c5fd] border border-[#1d4ed8]/50">
                  {settings.aiProvider === 'groq' ? 'GROQ' : 'GEMINI 3.1'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#94a3b8] mt-0.5">
                <span className="inline-flex items-center gap-1 text-[#86efac]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
                  Свободно {settings.freeBays} из {settings.totalBays} постов
                </span>
                <span>|</span>
                <span className="truncate">Расчет в UZS</span>
              </div>
            </div>
          </div>

          {!embedded ? (
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Свернуть окно ассистента"
              className="p-2 rounded-xl bg-[#1a2330] border border-[#2a384b] text-[#cbd5e1] hover:text-white hover:border-[#475569] transition-colors cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        {/* Переключатель диагностических рубрик */}
        <div className="flex items-center gap-1 mt-3 overflow-x-auto no-scrollbar pb-0.5">
          {PROMPT_GROUPS.map((group) => {
            const active = group.id === activeGroup.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setActiveGroupId(group.id)}
                className={`relative px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-[#94a3b8] hover:text-white'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId={
                      embedded
                        ? 'bot-group-pill-embedded'
                        : 'bot-group-pill-floating'
                    }
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#0b57d0]"
                  />
                ) : null}
                <span className="relative z-10">{group.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Лента диалога */}
      <div
        ref={scrollContainerRef}
        data-testid="ai-messages-list"
        className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5"
      >
        <AnimatePresence initial={false}>
          {chatMessages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isEditing = editingId === msg.id;
            const relatedService =
              !isUser && idx > 0
                ? matchServiceCard(msg.content, services)
                : null;

            return (
              <motion.div
                layout
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.2 }}
                data-testid={`chat-message-${msg.id}`}
                className={`flex flex-col ${
                  isUser ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] px-3.5 py-3 text-sm leading-relaxed border ${
                    isUser
                      ? 'bg-[#10151c] text-white border-[#1e293b] rounded-2xl rounded-br-sm'
                      : 'bg-white text-[#12161c] border-[#d0d8e2] rounded-2xl rounded-tl-sm shadow-[0_2px_8px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  {!isUser ? (
                    <div className="mb-2 flex items-center justify-between gap-2">
                      {renderSourceBadge(msg)}
                    </div>
                  ) : null}

                  {isEditing ? (
                    <div className="space-y-2.5 min-w-[240px]">
                      <textarea
                        rows={3}
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        data-testid="chat-edit-textarea"
                        className="w-full rounded-xl p-2.5 text-xs text-[#12161c] bg-[#f8fafc] border border-[#94a3b8] focus:outline-none focus:border-[#0b57d0]"
                      />
                      {isUser ? (
                        <label className="flex items-center gap-1.5 text-[11px] text-[#cbd5e1] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={reaskOnSave}
                            onChange={(e) => setReaskOnSave(e.target.checked)}
                            className="accent-[#3b82f6]"
                          />
                          <RotateCcw className="w-3 h-3" />
                          Обновить ответ ассистента по новому тексту
                        </label>
                      ) : null}
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1 rounded-lg text-xs bg-[#e2e8f0] text-[#12161c] font-medium cursor-pointer"
                        >
                          Отмена
                        </button>
                        <button
                          type="button"
                          data-testid="chat-edit-save-btn"
                          onClick={() => void saveEdit(msg)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-[#15803d] text-white font-semibold cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Сохранить
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-[13.5px]">
                      {msg.content}
                    </p>
                  )}

                  {/* Встроенная карточка наряд-заказа при совпадении услуги */}
                  {relatedService && !isEditing ? (
                    <div className="mt-3 p-2.5 rounded-xl bg-[#f4f6f9] border border-[#d5dce4] flex items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#4e5968]">
                          <Wrench className="w-3 h-3 text-[#0b57d0] shrink-0" />
                          <span className="truncate">
                            {relatedService.durationMinutes} мин, гарантия{' '}
                            {relatedService.warrantyMonths} мес.
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[#12161c] truncate mt-0.5">
                          {formatUzs(relatedService.priceUzs)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectServiceFromBot(relatedService.title)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0b57d0] hover:bg-[#0842a0] text-white text-[11px] font-semibold shrink-0 transition-colors cursor-pointer"
                      >
                        <span>На пост</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  ) : null}

                  <div
                    className={`mt-2 pt-1.5 border-t flex items-center justify-between gap-3 text-[11px] ${
                      isUser
                        ? 'border-white/10 text-[#94a3b8]'
                        : 'border-[#eef2f6] text-[#64748b]'
                    }`}
                  >
                    <span>
                      {msg.isEdited
                        ? 'сообщение отредактировано'
                        : isUser
                          ? 'Ваш запрос'
                          : 'Дежурный мастер'}
                    </span>
                    {!isEditing ? (
                      <span className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditing(msg)}
                          data-testid={`edit-msg-btn-${msg.id}`}
                          aria-label="Редактировать сообщение"
                          title="Редактировать сообщение"
                          className="inline-flex items-center gap-0.5 hover:text-[#3b82f6] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Изм.</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeChatMessage(msg.id)}
                          data-testid={`delete-msg-btn-${msg.id}`}
                          aria-label="Удалить сообщение"
                          title="Удалить сообщение"
                          className="inline-flex items-center gap-0.5 hover:text-[#ef4444] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Удал.</span>
                        </button>
                      </span>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {isSending ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-[#d0d8e2] rounded-xl p-3 flex items-center gap-3 text-xs text-[#12161c]"
          >
            <BotEmblem isScanning size="sm" />
            <div>
              <p className="font-semibold text-[#12161c]">
                Сверяем вопрос с базой знаний СТО...
              </p>
              <p className="text-[11px] text-[#4e5968]">
                Если готового ответа нет, подключится{' '}
                {settings.aiProvider === 'groq'
                  ? 'Groq Llama 3.3'
                  : 'Gemini 3.1 Flash Lite'}{' '}
                и сохранит решение в БД
              </p>
            </div>
          </motion.div>
        ) : null}
      </div>

      {/* Быстрые диагностические вопросы по выбранной рубрике */}
      <div className="px-3 py-2 bg-white border-t border-[#e2e8f0] flex gap-1.5 overflow-x-auto shrink-0">
        {activeGroup.prompts.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void handleSend(q)}
            className="px-2.5 py-1.5 rounded-lg bg-[#f2f4f7] hover:bg-[#e2e8f0] border border-[#d5dce4] text-[#12161c] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Нижняя командная панель ввода */}
      <form
        onSubmit={handleFormSubmit}
        className="p-3 bg-[#10151c] border-t border-[#1e293b] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          data-testid="ai-chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Опишите симптом, модель или спросите цену..."
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#1a222d] border border-[#2b394a] text-sm text-white placeholder:text-[#94a3b8] focus:outline-none focus:border-[#3b82f6]"
        />
        <button
          type="submit"
          data-testid="ai-chat-send-btn"
          disabled={isSending || !draft.trim()}
          aria-label="Отправить вопрос ассистенту"
          className="p-2.5 rounded-xl bg-[#0b57d0] hover:bg-[#2563eb] disabled:opacity-40 text-white transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );

  if (embedded) {
    return chatWindowContent;
  }

  return (
    <div
      data-testid="ai-widget-root"
      className="fixed bottom-5 right-5 z-50 flex flex-col items-end"
    >
      <AnimatePresence>
        {isOpen ? (
          <motion.section
            key="assistant-panel"
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 390, damping: 30 }}
            aria-label="Диагностический бот автосервиса"
          >
            {chatWindowContent}
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* Кастомная приборная капсула запуска бота */}
      <motion.button
        type="button"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => setIsOpen((v) => !v)}
        data-testid="ai-widget-toggle-btn"
        className="group flex items-center gap-3 pl-2.5 pr-4 py-2 rounded-2xl bg-[#10151c] hover:bg-[#17202b] text-white border border-[#2a394c] shadow-[0_14px_34px_rgba(15,23,42,0.35)] cursor-pointer transition-colors"
      >
        <BotEmblem isScanning={isSending} size="sm" />
        <div className="text-left">
          <span className="font-display text-xs font-bold tracking-tight block leading-tight">
            {isOpen ? 'Свернуть пульт' : 'ИИ-механик СТО'}
          </span>
          <span className="text-[11px] text-[#86efac] flex items-center gap-1 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
            Смета в сумах за 3 сек
          </span>
        </div>
      </motion.button>
    </div>
  );
}
