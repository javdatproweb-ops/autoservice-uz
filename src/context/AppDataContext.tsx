import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_FEEDBACK_REQUESTS,
  INITIAL_KNOWLEDGE_BASE,
  INITIAL_SERVICES,
  INITIAL_SITE_SETTINGS,
} from '../data/initialData';
import type {
  ChatMessage,
  FeedbackOrigin,
  FeedbackRequest,
  FeedbackStatus,
  KnowledgeBaseItem,
  ServiceItem,
  SiteSettings,
} from '../types/domain';
import { formatUzs, normalizeQuestionText } from '../utils/formatters';

interface SubmitFeedbackInput {
  clientName: string;
  phone: string;
  carModel: string;
  serviceTitle: string;
  preferredTime: string;
  comment: string;
  origin: FeedbackOrigin;
}

interface AppDataContextValue {
  settings: SiteSettings;
  services: ServiceItem[];
  knowledgeBase: KnowledgeBaseItem[];
  chatMessages: ChatMessage[];
  allChatMessages: ChatMessage[];
  feedbackRequests: FeedbackRequest[];
  sessionId: string;
  isBackendConnected: boolean;
  selectedBookingService: string;
  setSelectedBookingService: (title: string) => void;
  refreshAll: () => Promise<void>;
  updateSettings: (patch: Partial<SiteSettings>) => Promise<void>;
  upsertService: (item: Omit<ServiceItem, 'id'> & { id?: number }) => Promise<void>;
  removeService: (id: number) => Promise<void>;
  upsertKbItem: (
    item: Pick<KnowledgeBaseItem, 'question' | 'answer'> & { id?: number },
  ) => Promise<void>;
  removeKbItem: (id: number) => Promise<void>;
  askAssistant: (question: string) => Promise<void>;
  editChatMessage: (
    id: number,
    newContent: string,
    regenerateReply?: boolean,
  ) => Promise<void>;
  removeChatMessage: (id: number) => Promise<void>;
  submitFeedback: (
    payload: SubmitFeedbackInput,
  ) => Promise<{ ok: boolean; telegramSent: boolean }>;
  updateFeedbackStatus: (id: number, status: FeedbackStatus) => Promise<void>;
  removeFeedback: (id: number) => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function getOrCreateSessionId(): string {
  const key = 'usta_auto_session_id';
  const existing = window.localStorage.getItem(key);
  if (existing) {
    return existing;
  }
  const created = `sess_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`;
  window.localStorage.setItem(key, created);
  return created;
}

function findMatchingKbLocal(
  question: string,
  kbList: KnowledgeBaseItem[],
): KnowledgeBaseItem | null {
  const normalized = normalizeQuestionText(question);
  if (!normalized) {
    return null;
  }
  const exact = kbList.find((item) => item.normalizedQuestion === normalized);
  if (exact) {
    return exact;
  }
  const queryWords = normalized.split(' ').filter((w) => w.length >= 3);
  if (queryWords.length === 0) {
    return null;
  }

  let bestItem: KnowledgeBaseItem | null = null;
  let bestScore = 0;

  for (const item of kbList) {
    const itemWords = item.normalizedQuestion.split(' ').filter((w) => w.length >= 3);
    if (itemWords.length === 0) continue;
    let matches = 0;
    for (const qWord of queryWords) {
      if (
        itemWords.some(
          (iw) => iw === qWord || (qWord.length >= 4 && (iw.startsWith(qWord.slice(0, 4)) || qWord.startsWith(iw.slice(0, 4)))),
        )
      ) {
        matches += 1;
      }
    }
    const score = matches / Math.max(queryWords.length, itemWords.length);
    if (score >= 0.5 && score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return bestItem;
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [settings, setSettings] = useState<SiteSettings>(INITIAL_SITE_SETTINGS);
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [knowledgeBase, setKnowledgeBase] =
    useState<KnowledgeBaseItem[]>(INITIAL_KNOWLEDGE_BASE);
  const [allChatMessages, setAllChatMessages] = useState<ChatMessage[]>(() => [
    {
      id: 1,
      sessionId,
      role: 'assistant',
      content:
        'Здравствуйте. Я дежурный ассистент автосервиса USTA AUTO в Ташкенте. Подскажу стоимость работ в сумах, регламент ТО для Chevrolet, BYD, Kia или Hyundai и свободное время на подъемнике.',
      source: 'kb',
      kbEntryId: null,
      isEdited: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ]);
  const [feedbackRequests, setFeedbackRequests] = useState<FeedbackRequest[]>(
    INITIAL_FEEDBACK_REQUESTS,
  );
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);
  const [selectedBookingService, setSelectedBookingService] = useState<string>(
    INITIAL_SERVICES[0].title,
  );

  const refreshAll = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/bootstrap?sessionId=${encodeURIComponent(sessionId)}`,
      );
      if (!res.ok) {
        return;
      }
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.services)) setServices(data.services);
      if (Array.isArray(data.knowledgeBase)) setKnowledgeBase(data.knowledgeBase);
      if (Array.isArray(data.allChatMessages)) {
        setAllChatMessages(data.allChatMessages);
      }
      if (Array.isArray(data.feedbackRequests)) {
        setFeedbackRequests(data.feedbackRequests);
      }
      setIsBackendConnected(Boolean(data.dbConnected));
    } catch {
      // Локальный автономный режим до подключения серверных маршрутов БД
    }
  }, [sessionId]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const chatMessages = useMemo(() => {
    const filtered = allChatMessages.filter((m) => m.sessionId === sessionId);
    return filtered.length > 0 ? filtered : allChatMessages.slice(0, 1);
  }, [allChatMessages, sessionId]);

  const updateSettings = useCallback(
    async (patch: Partial<SiteSettings>) => {
      try {
        const res = await fetch('/api/admin/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const updated = (await res.json()) as SiteSettings;
          setSettings(updated);
          return;
        }
      } catch {
        // fallback below
      }
      setSettings((prev) => ({
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      }));
    },
    [],
  );

  const upsertService = useCallback(
    async (item: Omit<ServiceItem, 'id'> & { id?: number }) => {
      try {
        const url = item.id ? `/api/admin/services/${item.id}` : '/api/admin/services';
        const method = item.id ? 'PUT' : 'POST';
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });
        if (res.ok) {
          await refreshAll();
          return;
        }
      } catch {
        // fallback below
      }
      setServices((prev) => {
        if (item.id) {
          return prev.map((s) => (s.id === item.id ? { ...item, id: item.id } : s));
        }
        const nextId = prev.reduce((max, s) => Math.max(max, s.id), 0) + 1;
        return [...prev, { ...item, id: nextId }];
      });
    },
    [refreshAll],
  );

  const removeService = useCallback(
    async (id: number) => {
      try {
        const res = await fetch(`/api/admin/services/${id}`, { method: 'DELETE' });
        if (res.ok) {
          await refreshAll();
          return;
        }
      } catch {
        // fallback below
      }
      setServices((prev) => prev.filter((s) => s.id !== id));
    },
    [refreshAll],
  );

  const upsertKbItem = useCallback(
    async (item: Pick<KnowledgeBaseItem, 'question' | 'answer'> & { id?: number }) => {
      try {
        const url = item.id ? `/api/admin/kb/${item.id}` : '/api/admin/kb';
        const method = item.id ? 'PUT' : 'POST';
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });
        if (res.ok) {
          await refreshAll();
          return;
        }
      } catch {
        // fallback below
      }
      const now = new Date().toISOString();
      setKnowledgeBase((prev) => {
        if (item.id) {
          return prev.map((kb) =>
            kb.id === item.id
              ? {
                  ...kb,
                  question: item.question,
                  normalizedQuestion: normalizeQuestionText(item.question),
                  answer: item.answer,
                  updatedAt: now,
                }
              : kb,
          );
        }
        const nextId = prev.reduce((max, kb) => Math.max(max, kb.id), 0) + 1;
        return [
          {
            id: nextId,
            question: item.question,
            normalizedQuestion: normalizeQuestionText(item.question),
            answer: item.answer,
            source: 'admin',
            hits: 0,
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ];
      });
    },
    [refreshAll],
  );

  const removeKbItem = useCallback(
    async (id: number) => {
      try {
        const res = await fetch(`/api/admin/kb/${id}`, { method: 'DELETE' });
        if (res.ok) {
          await refreshAll();
          return;
        }
      } catch {
        // fallback below
      }
      setKnowledgeBase((prev) => prev.filter((kb) => kb.id !== id));
    },
    [refreshAll],
  );

  const askAssistant = useCallback(
    async (question: string) => {
      const trimmed = question.trim();
      if (!trimmed) return;

      try {
        const res = await fetch('/api/chat/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, question: trimmed }),
        });
        if (res.ok) {
          await refreshAll();
          return;
        }
      } catch {
        // fallback below
      }

      const now = new Date().toISOString();
      const matched = findMatchingKbLocal(trimmed, knowledgeBase);

      let replyText = '';
      let replySource: ChatMessage['source'] = 'kb';
      let kbEntryId: number | null = null;

      if (matched) {
        replyText = matched.answer;
        replySource = 'kb';
        kbEntryId = matched.id;
        setKnowledgeBase((prev) =>
          prev.map((kb) =>
            kb.id === matched.id ? { ...kb, hits: kb.hits + 1 } : kb,
          ),
        );
      } else {
        const topServices = services
          .slice(0, 3)
          .map((s) => `${s.title} (${formatUzs(s.priceUzs)})`)
          .join(', ');
        replyText = `По вашему вопросу о работе автосервиса: диагностика на подъемнике стоит 150 000 сум, основные услуги включают ${topServices}. Записаться можно по номеру ${settings.phone}. Вопрос и ответ автоматически сохранены в базу знаний.`;
        replySource = settings.aiProvider;
        const newKbId =
          knowledgeBase.reduce((max, kb) => Math.max(max, kb.id), 0) + 1;
        kbEntryId = newKbId;
        setKnowledgeBase((prev) => [
          {
            id: newKbId,
            question: trimmed,
            normalizedQuestion: normalizeQuestionText(trimmed),
            answer: replyText,
            source: settings.aiProvider === 'groq' ? 'ai_groq' : 'ai_gemini',
            hits: 1,
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ]);
      }

      setAllChatMessages((prev) => {
        const baseId = prev.reduce((max, m) => Math.max(max, m.id), 0);
        const userMsg: ChatMessage = {
          id: baseId + 1,
          sessionId,
          role: 'user',
          content: trimmed,
          source: 'user',
          kbEntryId: null,
          isEdited: false,
          createdAt: now,
          updatedAt: now,
        };
        const botMsg: ChatMessage = {
          id: baseId + 2,
          sessionId,
          role: 'assistant',
          content: replyText,
          source: replySource,
          kbEntryId,
          isEdited: false,
          createdAt: now,
          updatedAt: now,
        };
        return [...prev, userMsg, botMsg];
      });
    },
    [knowledgeBase, refreshAll, services, sessionId, settings.aiProvider, settings.phone],
  );

  const editChatMessage = useCallback(
    async (id: number, newContent: string, regenerateReply = false) => {
      const trimmed = newContent.trim();
      if (!trimmed) return;

      try {
        const res = await fetch(`/api/chat/messages/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: trimmed, regenerateReply }),
        });
        if (res.ok) {
          await refreshAll();
          return;
        }
      } catch {
        // fallback below
      }

      const now = new Date().toISOString();
      setAllChatMessages((prev) =>
        prev.map((m) =>
          m.id === id
            ? { ...m, content: trimmed, isEdited: true, updatedAt: now }
            : m,
        ),
      );
    },
    [refreshAll],
  );

  const removeChatMessage = useCallback(
    async (id: number) => {
      try {
        const res = await fetch(`/api/chat/messages/${id}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          await refreshAll();
          return;
        }
      } catch {
        // fallback below
      }
      setAllChatMessages((prev) => prev.filter((m) => m.id !== id));
    },
    [refreshAll],
  );

  const submitFeedback = useCallback(
    async (payload: SubmitFeedbackInput) => {
      try {
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ok: boolean;
            telegramSent: boolean;
          };
          await refreshAll();
          return data;
        }
      } catch {
        // fallback below
      }

      setFeedbackRequests((prev) => {
        const nextId = prev.reduce((max, f) => Math.max(max, f.id), 0) + 1;
        const created: FeedbackRequest = {
          id: nextId,
          ...payload,
          status: 'new',
          telegramSent: false,
          createdAt: new Date().toISOString(),
        };
        return [created, ...prev];
      });
      return { ok: true, telegramSent: false };
    },
    [refreshAll],
  );

  const updateFeedbackStatus = useCallback(
    async (id: number, status: FeedbackStatus) => {
      try {
        const res = await fetch(`/api/admin/feedback/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        });
        if (res.ok) {
          await refreshAll();
          return;
        }
      } catch {
        // fallback below
      }
      setFeedbackRequests((prev) =>
        prev.map((f) => (f.id === id ? { ...f, status } : f)),
      );
    },
    [refreshAll],
  );

  const removeFeedback = useCallback(
    async (id: number) => {
      try {
        const res = await fetch(`/api/admin/feedback/${id}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          await refreshAll();
          return;
        }
      } catch {
        // fallback below
      }
      setFeedbackRequests((prev) => prev.filter((f) => f.id !== id));
    },
    [refreshAll],
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      settings,
      services,
      knowledgeBase,
      chatMessages,
      allChatMessages,
      feedbackRequests,
      sessionId,
      isBackendConnected,
      selectedBookingService,
      setSelectedBookingService,
      refreshAll,
      updateSettings,
      upsertService,
      removeService,
      upsertKbItem,
      removeKbItem,
      askAssistant,
      editChatMessage,
      removeChatMessage,
      submitFeedback,
      updateFeedbackStatus,
      removeFeedback,
    }),
    [
      settings,
      services,
      knowledgeBase,
      chatMessages,
      allChatMessages,
      feedbackRequests,
      sessionId,
      isBackendConnected,
      selectedBookingService,
      refreshAll,
      updateSettings,
      upsertService,
      removeService,
      upsertKbItem,
      removeKbItem,
      askAssistant,
      editChatMessage,
      removeChatMessage,
      submitFeedback,
      updateFeedbackStatus,
      removeFeedback,
    ],
  );

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
