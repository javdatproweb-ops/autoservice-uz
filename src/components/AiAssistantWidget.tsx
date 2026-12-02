import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bot,
  Check,
  Database,
  MessageSquare,
  Pencil,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import type { ChatMessage } from '../types/domain';

const QUICK_QUESTIONS = [
  'Сколько стоит замена масла в АКПП на Кобальт?',
  'Где вы находитесь и какой график работы?',
  'Делаете ли диагностику гибридов BYD Song Plus и Chazor?',
  'Почему вибрирует руль при торможении на скорости 80 км/ч?',
];

export function AiAssistantWidget() {
  const {
    settings,
    chatMessages,
    askAssistant,
    editChatMessage,
    removeChatMessage,
  } = useAppData();

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [draft, setDraft] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState<string>('');

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop =
        scrollContainerRef.current.scrollHeight;
    }
  }, [chatMessages, isOpen]);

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
  }

  async function saveEdit(msg: ChatMessage) {
    const clean = editingText.trim();
    if (!clean) return;
    setEditingId(null);
    await editChatMessage(msg.id, clean, msg.role === 'user');
  }

  function renderSourceBadge(msg: ChatMessage) {
    if (msg.role === 'user') {
      return null;
    }
    if (msg.source === 'kb') {
      return (
        <span
          data-testid="msg-source-kb"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803d] bg-[#dcfce7] px-2 py-0.5 rounded"
        >
          <Database className="w-3 h-3" />
          База знаний админки
        </span>
      );
    }
    return (
      <span
        data-testid="msg-source-ai"
        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0842a0] bg-[#e8f0fe] px-2 py-0.5 rounded"
      >
        <Sparkles className="w-3 h-3" />
        ИИ ({msg.source === 'groq' ? 'Groq' : 'Gemini 3.1 Flash Lite'}) + записано в БД
      </span>
    );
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
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            aria-label="Онлайн-ассистент автосервиса"
            data-testid="ai-chat-panel"
            className="mb-3 w-[calc(100vw-2.5rem)] sm:w-[410px] h-[540px] max-h-[calc(100vh-6rem)] bg-white border border-[#cbd5e1] rounded-2xl shadow-xl flex flex-col overflow-hidden"
          >
            <div className="bg-[#141920] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#0b57d0] flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold font-sans tracking-normal leading-tight">
                    Ассистент USTA AUTO
                  </h3>
                  <span className="text-[11px] text-[#94a3b8] block">
                    БД СТО +{' '}
                    {settings.aiProvider === 'groq'
                      ? 'Groq Llama 3.3'
                      : 'Gemini 3.1 Flash Lite'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Свернуть окно ассистента"
                className="p-1.5 rounded-lg text-[#cbd5e1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              ref={scrollContainerRef}
              data-testid="ai-messages-list"
              className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#f2f4f7]"
            >
              <AnimatePresence initial={false}>
                {chatMessages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const isEditing = editingId === msg.id;

                  return (
                    <motion.div
                      layout
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ duration: 0.18 }}
                      data-testid={`chat-message-${msg.id}`}
                      className={`flex flex-col ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed border ${
                          isUser
                            ? 'bg-[#0b57d0] text-white border-[#0b57d0]'
                            : 'bg-white text-[#12161c] border-[#d5dce4]'
                        }`}
                      >
                        {!isUser ? (
                          <div className="mb-1.5">{renderSourceBadge(msg)}</div>
                        ) : null}

                        {isEditing ? (
                          <div className="space-y-2 min-w-[220px]">
                            <textarea
                              rows={2}
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              data-testid="chat-edit-textarea"
                              className="w-full rounded-lg p-2 text-xs text-[#12161c] bg-white border border-[#cbd5e1] focus:outline-none"
                            />
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="px-2 py-1 rounded text-xs bg-[#e2e8f0] text-[#12161c] cursor-pointer"
                              >
                                Отмена
                              </button>
                              <button
                                type="button"
                                data-testid="chat-edit-save-btn"
                                onClick={() => void saveEdit(msg)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-[#15803d] text-white font-semibold cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                Сохранить
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                        )}

                        <div
                          className={`mt-1.5 flex items-center justify-between gap-3 text-[11px] ${
                            isUser ? 'text-[#bfdbfe]' : 'text-[#64748b]'
                          }`}
                        >
                          <span>{msg.isEdited ? 'изменено' : ''}</span>
                          {!isEditing ? (
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEditing(msg)}
                                data-testid={`edit-msg-btn-${msg.id}`}
                                aria-label="Редактировать сообщение"
                                title="Редактировать сообщение"
                                className="p-0.5 hover:opacity-80 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void removeChatMessage(msg.id)}
                                data-testid={`delete-msg-btn-${msg.id}`}
                                aria-label="Удалить сообщение"
                                title="Удалить сообщение"
                                className="p-0.5 hover:opacity-80 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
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
                <div className="text-xs text-[#4e5968] px-2 py-1">
                  Проверяем базу знаний СТО и формируем ответ...
                </div>
              ) : null}
            </div>

            <div className="px-3 py-2 bg-white border-t border-[#e2e8f0] flex gap-1.5 overflow-x-auto shrink-0">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void handleSend(q)}
                  className="px-2.5 py-1 rounded-md bg-[#f2f4f7] hover:bg-[#e2e8f0] text-[#12161c] text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-3 bg-white border-t border-[#d5dce4] flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                data-testid="ai-chat-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Задайте вопрос по ремонту или ценам..."
                className="flex-1 px-3 py-2 rounded-lg border border-[#d5dce4] text-sm text-[#12161c] focus:outline-none focus:border-[#0b57d0]"
              />
              <button
                type="submit"
                data-testid="ai-chat-send-btn"
                disabled={isSending || !draft.trim()}
                aria-label="Отправить вопрос ассистенту"
                className="p-2.5 rounded-lg bg-[#0b57d0] hover:bg-[#0842a0] disabled:opacity-50 text-white transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>

      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={() => setIsOpen((v) => !v)}
        data-testid="ai-widget-toggle-btn"
        className="inline-flex items-center gap-2.5 px-4 py-3.5 rounded-full bg-[#0b57d0] hover:bg-[#0842a0] text-white font-semibold text-sm shadow-lg cursor-pointer"
      >
        <MessageSquare className="w-5 h-5" />
        <span>ИИ-автомеханик</span>
      </motion.button>
    </div>
  );
}
