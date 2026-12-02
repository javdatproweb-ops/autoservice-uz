import type {
  CarPreset,
  FeedbackRequest,
  KnowledgeBaseItem,
  ServiceCategory,
  ServiceItem,
  SiteSettings,
} from '../types/domain';

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategory | 'all', string> = {
  all: 'Все работы',
  maintenance: 'Плановое ТО',
  diagnostics: 'Диагностика и электрика',
  suspension: 'Ходовая и развал',
  engine: 'Двигатель и ГБО',
  brakes: 'Тормозная система',
  tires: 'Шиномонтаж',
};

export const INITIAL_SITE_SETTINGS: SiteSettings = {
  id: 1,
  brandName: 'USTA AUTO',
  heroTitle: 'Точная диагностика и слесарный ремонт автомобилей в Ташкенте',
  heroSubtitle:
    'Обслуживаем Chevrolet, BYD, Kia и Hyundai по заводским техкартам. Фиксируем смету в сумах до начала работ и даем письменную гарантию до 12 месяцев.',
  phone: '+998 (71) 205-44-88',
  address: 'г. Ташкент, Чиланзарский район, проспект Бунёдкор, 42А (ориентир метро Новза)',
  workHours: 'Ежедневно с 08:30 до 20:30',
  freeBays: 3,
  totalBays: 6,
  promoBanner:
    'При записи через сайт или Telegram компьютерная проверка подвески на подъемнике проводится за 90 000 сум вместо 150 000 сум.',
  aiProvider: 'gemini',
  telegramBotUsername: 'usta_auto_tashkent_bot',
  updatedAt: new Date().toISOString(),
};

export const INITIAL_SERVICES: ServiceItem[] = [
  {
    id: 1,
    title: 'Компьютерная диагностика всех блоков и гибридных систем',
    category: 'diagnostics',
    priceUzs: 150000,
    durationMinutes: 35,
    warrantyMonths: 6,
    popularModels: 'Chevrolet Tracker, Onix, BYD Song Plus, Kia K5',
    description:
      'Чтение параметров дилерским сканером, проверка пропусков зажигания, топливных коррекций, состояния высоковольтной батареи и датчиков ABS/ESP.',
    sortOrder: 1,
  },
  {
    id: 2,
    title: 'Плановое ТО: замена моторного масла и 3 фильтров',
    category: 'maintenance',
    priceUzs: 220000,
    durationMinutes: 45,
    warrantyMonths: 6,
    popularModels: 'Cobalt, Gentra, Tracker 2, Hyundai Tucson',
    description:
      'Слив отработанного масла, замена масляного, воздушного и салонного фильтров, смазка петель и контроль уровней всех технических жидкостей.',
    sortOrder: 2,
  },
  {
    id: 3,
    title: 'Полная аппаратная замена масла в АКПП',
    category: 'maintenance',
    priceUzs: 480000,
    durationMinutes: 80,
    warrantyMonths: 12,
    popularModels: 'Cobalt 6T30, Malibu 6T40, Kia K5, Gentra',
    description:
      'Вытеснение старой трансмиссионной жидкости через установку, промывка контура охлаждения, выставление уровня по температуре и сброс адаптаций.',
    sortOrder: 3,
  },
  {
    id: 4,
    title: '3D развал-схождение двух осей на стенде Hunter',
    category: 'suspension',
    priceUzs: 240000,
    durationMinutes: 40,
    warrantyMonths: 3,
    popularModels: 'Все легковые авто и кроссоверы до R22',
    description:
      'Проверка давления в шинах, регулировка схождения и развала передней и задней оси с выдачей распечатки углов до и после настройки.',
    sortOrder: 4,
  },
  {
    id: 5,
    title: 'Ремонт передней подвески и замена сайлентблоков',
    category: 'suspension',
    priceUzs: 290000,
    durationMinutes: 90,
    warrantyMonths: 12,
    popularModels: 'Cobalt, Gentra, Lacetti, Malibu 2, Tracker',
    description:
      'Дефектовка рычагов, шаровых опор, рулевых наконечников и стоек стабилизатора с протяжкой резьбовых соединений под нагрузкой.',
    sortOrder: 5,
  },
  {
    id: 6,
    title: 'Замена тормозных колодок с обслуживанием суппортов',
    category: 'brakes',
    priceUzs: 160000,
    durationMinutes: 40,
    warrantyMonths: 12,
    popularModels: 'Cobalt, Onix, BYD Chazor, Kia Sportage',
    description:
      'Очистка скоб от окалины, закладка высокотемпературной смазки в направляющие пальцы, замер остаточной толщины тормозных дисков.',
    sortOrder: 6,
  },
  {
    id: 7,
    title: 'Регулировка тепловых зазоров клапанов (двигатели с ГБО)',
    category: 'engine',
    priceUzs: 650000,
    durationMinutes: 180,
    warrantyMonths: 12,
    popularModels: 'Chevrolet Cobalt, Gentra (B15D2 метан / пропан)',
    description:
      'Точный промер зазоров впускных и выпускных клапанов на остывшем моторе, подбор толкателей и установка новой прокладки клапанной крышки.',
    sortOrder: 7,
  },
  {
    id: 8,
    title: 'Стендовая чистка форсунок и дроссельного узла',
    category: 'engine',
    priceUzs: 320000,
    durationMinutes: 60,
    warrantyMonths: 6,
    popularModels: 'Gentra, Cobalt, Nexia 3, Kia K5 MPI',
    description:
      'Проверка факела распыла и баланса производительности форсунок на колбах, чистка дроссельной заслонки и электронная адаптация холостого хода.',
    sortOrder: 8,
  },
  {
    id: 9,
    title: 'Заправка автокондиционера с проверкой герметичности',
    category: 'diagnostics',
    priceUzs: 390000,
    durationMinutes: 50,
    warrantyMonths: 6,
    popularModels: 'Все марки с хладагентом R134a и R1234yf',
    description:
      'Вакуумирование трассы, добавление компрессорного масла PAG с ультрафиолетовым индикатором и заправка фреона по заводской норме в граммах.',
    sortOrder: 9,
  },
  {
    id: 10,
    title: 'Шиномонтаж, балансировка 4 колес и проверка TPMS',
    category: 'tires',
    priceUzs: 190000,
    durationMinutes: 45,
    warrantyMonths: 3,
    popularModels: 'Штампованные и литые диски R14-R21',
    description:
      'Бережный демонтаж низкопрофильных шин без повреждения кромки диска, лазерная балансировка грузиками и диагностика батарей датчиков давления.',
    sortOrder: 10,
  },
];

export const CAR_PRESETS: CarPreset[] = [
  {
    id: 'cobalt',
    model: 'Chevrolet Cobalt 1.5 AT',
    engine: '1.5 B15D2, автомат 6T30',
    recommendedIntervalKm: 8000,
    oilVolumeLiters: '3.75 л (5W-30 Dexos 1 Gen 3)',
    basePartsUzs: 640000,
    recommendedServiceIds: [2, 6, 4],
  },
  {
    id: 'gentra',
    model: 'Chevrolet Gentra / Lacetti',
    engine: '1.5 B15D2 (бензин / ГБО метан)',
    recommendedIntervalKm: 7500,
    oilVolumeLiters: '3.75 л (5W-30)',
    basePartsUzs: 610000,
    recommendedServiceIds: [2, 7, 5],
  },
  {
    id: 'tracker',
    model: 'Chevrolet Tracker 2 Turbo',
    engine: '1.2 CSS Prime Turbo',
    recommendedIntervalKm: 7000,
    oilVolumeLiters: '4.0 л (0W-20 Dexos 1 Gen 3)',
    basePartsUzs: 790000,
    recommendedServiceIds: [2, 1, 6],
  },
  {
    id: 'byd-song',
    model: 'BYD Song Plus DM-i',
    engine: '1.5 Xiaoyun Plug-in Hybrid',
    recommendedIntervalKm: 10000,
    oilVolumeLiters: '3.8 л (0W-20 SP)',
    basePartsUzs: 860000,
    recommendedServiceIds: [1, 2, 4],
  },
  {
    id: 'kia-k5',
    model: 'Kia K5 2.5 GDI',
    engine: '2.5 Smartstream, 8AT',
    recommendedIntervalKm: 8000,
    oilVolumeLiters: '5.8 л (0W-20 / 5W-30)',
    basePartsUzs: 940000,
    recommendedServiceIds: [2, 3, 6],
  },
];

export const INITIAL_KNOWLEDGE_BASE: KnowledgeBaseItem[] = [
  {
    id: 1,
    question: 'Сколько стоит замена масла в АКПП на Кобальт?',
    normalizedQuestion: 'сколько стоит замена масла в акпп на кобальт',
    answer:
      'Полная аппаратная замена масла в АКПП 6T30 на Chevrolet Cobalt стоит 480 000 сум за работу. Процедура занимает около 80 минут, включает выставление уровня по температуре и сброс адаптаций. Расход жидкости Dexron VI составляет 8 литров.',
    source: 'admin',
    hits: 14,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    question: 'Где вы находитесь и какой график работы?',
    normalizedQuestion: 'где вы находитесь и какой график работы',
    answer:
      'Наш автосервис USTA AUTO расположен в Ташкенте: Чиланзарский район, проспект Бунёдкор, 42А (ориентир станция метро Новза). Мы работаем ежедневно с 08:30 до 20:30 без выходных. Телефон для записи: +998 (71) 205-44-88.',
    source: 'admin',
    hits: 23,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 3,
    question: 'Регулируете ли вы клапана после установки метана на Джентру?',
    normalizedQuestion: 'регулируете ли вы клапана после установки метана на джентру',
    answer:
      'Да, мы выполняем точную регулировку тепловых зазоров клапанов на двигателях B15D2 (Gentra, Cobalt) с газовым оборудованием метан или пропан. Стоимость работы составляет 650 000 сум, гарантия 12 месяцев. Автомобиль желательно оставить минимум на 3 часа для полного остывания ГБЦ.',
    source: 'admin',
    hits: 9,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 4,
    question: 'Делаете ли диагностику гибридов BYD Song Plus и Chazor?',
    normalizedQuestion: 'делаете ли диагностику гибридов byd song plus и chazor',
    answer:
      'Да, мы проводим полную компьютерную диагностику гибридов BYD Song Plus DM-i, Chazor и электромобилей Yuan Up профильным сканером. Стоимость проверки всех блоков и состояния ячеек батареи составляет 150 000 сум, по времени 35 минут.',
    source: 'admin',
    hits: 11,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const INITIAL_FEEDBACK_REQUESTS: FeedbackRequest[] = [
  {
    id: 1,
    clientName: 'Азизбек Каримов',
    phone: '+998 (90) 945-12-30',
    carModel: 'Chevrolet Cobalt 1.5 AT',
    serviceTitle: 'Полная аппаратная замена масла в АКПП',
    preferredTime: 'Сегодня, 15:00',
    comment: 'При переключении со 2 на 3 передачу чувствуется легкий толчок на холодную.',
    origin: 'web',
    status: 'in_progress',
    telegramSent: true,
    createdAt: new Date().toISOString(),
  },
];
