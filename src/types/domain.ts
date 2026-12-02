export type ServiceCategory =
  | 'maintenance'
  | 'diagnostics'
  | 'suspension'
  | 'engine'
  | 'brakes'
  | 'tires';

export type AiProvider = 'gemini' | 'groq';

export interface SiteSettings {
  id: number;
  brandName: string;
  heroTitle: string;
  heroSubtitle: string;
  phone: string;
  address: string;
  workHours: string;
  freeBays: number;
  totalBays: number;
  promoBanner: string;
  aiProvider: AiProvider;
  telegramBotUsername: string;
  updatedAt: string;
}

export interface ServiceItem {
  id: number;
  title: string;
  category: ServiceCategory;
  priceUzs: number;
  durationMinutes: number;
  warrantyMonths: number;
  popularModels: string;
  description: string;
  sortOrder: number;
}

export type KbSource = 'admin' | 'ai_gemini' | 'ai_groq' | 'ai_fallback';

export interface KnowledgeBaseItem {
  id: number;
  question: string;
  normalizedQuestion: string;
  answer: string;
  source: KbSource;
  hits: number;
  createdAt: string;
  updatedAt: string;
}

export type MessageSource = 'user' | 'kb' | 'gemini' | 'groq' | 'local_agent';

export interface ChatMessage {
  id: number;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  source: MessageSource;
  kbEntryId: number | null;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
}

export type FeedbackOrigin = 'web' | 'telegram_mini_app';
export type FeedbackStatus = 'new' | 'in_progress' | 'completed';

export interface FeedbackRequest {
  id: number;
  clientName: string;
  phone: string;
  carModel: string;
  serviceTitle: string;
  preferredTime: string;
  comment: string;
  origin: FeedbackOrigin;
  status: FeedbackStatus;
  telegramSent: boolean;
  createdAt: string;
}

export interface CarPreset {
  id: string;
  model: string;
  engine: string;
  recommendedIntervalKm: number;
  oilVolumeLiters: string;
  basePartsUzs: number;
  recommendedServiceIds: number[];
}
