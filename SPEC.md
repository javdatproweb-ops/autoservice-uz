# Техническая спецификация (SPEC): Автосервис USTA AUTO

## 1. Технологический стек

- **Фронтенд**: React 19, TypeScript 5.8, Vite, React Router v7, Tailwind CSS v4.
- **Анимации**: `motion` (`motion/react`) для переходов вкладок (`layoutId`), раскрытия виджета ассистента, анимации редактирования и удаления сообщений и интерактивного калькулятора ТО.
- **Бэкенд / API**: Express 5 (единый сервер API в разработке и продакшне + совместимые серверные обработчики для деплоя), TypeScript (`tsx`).
- **База данных**: Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM (`drizzle-orm`, `drizzle-kit`), управление проектом и ветками через **Neon CLI (`npx neonctl`)**.
- **ИИ-провайдеры**:
  - Google Gemini API: модель `gemini-3.1-flash-lite` (с поддержкой алиаса `gemini-3.1-flash-lite-preview` через REST API `v1beta/models/...:generateContent`).
  - Groq Cloud API: модель `llama-3.3-70b-versatile` (OpenAI-совместимый эндпоинт `https://api.groq.com/openai/v1/chat/completions`).
- **Telegram интеграция**: Telegram Bot HTTP API (`sendMessage`, `setChatMenuButton`) + клиентский скрипт `Telegram.WebApp` для режима Mini App (`/tma`) и серверная проверка подписи `initData` по алгоритму HMAC-SHA256.
- **Тестирование и качество кода**: ESLint 9, TypeScript (`tsc --noEmit`), Playwright (`@playwright/test`).

## 2. Дизайн-система (по правилам `frontend-design-skill` и `unslop`)

- **Палитра (эстетика чистого диагностического цеха)**:
  - Основной фон (`--bg-ground`): `#F2F4F7` (светлый эпоксидный пол чистого бокса).
  - Поверхность листов и карточек (`--bg-surface`): `#FFFFFF`.
  - Контрастная техническая панель (`--bg-panel-dark`): `#141920`.
  - Основной текст (`--ink-primary`): `#12161C`.
  - Вторичный текст (`--ink-muted`): `#4E5968`.
  - Линии разметки (`--border-line`): `#D5DCE4`.
  - Главный акцент (`--accent-blue`): `#0B57D0` (диагностический синий).
  - Сигнальный статус занятости / внимания (`--signal-amber`): `#C25E00`.
  - Статус свободного подъемника (`--signal-green`): `#15803D`.
- **Типографика**:
  - Заголовки: `Unbounded` (геометрический технический гротеск с кириллицей, без выделения отдельных слов другим цветом или курсивом).
  - Основной интерфейс, таблицы цен и чат: `Onest` с включенным `font-variant-numeric: tabular-nums` для ровного отображения цен в сумах и номеров `+998`.

## 3. Схема базы данных Neon PostgreSQL (`src/db/schema.ts`)

1. **`site_settings`** — динамический контент сайта (CMS):
   - `id` (`serial`, PK)
   - `brand_name` (`text`, по умолчанию `'USTA AUTO'`)
   - `hero_title` (`text`)
   - `hero_subtitle` (`text`)
   - `phone` (`text`, формат `+998 (71) 200-45-45`)
   - `address` (`text`, адрес в Ташкенте)
   - `work_hours` (`text`)
   - `free_bays` (`integer`, количество свободных постов)
   - `total_bays` (`integer`, всего постов)
   - `promo_banner` (`text`)
   - `ai_provider` (`text`: `'gemini'` | `'groq'`)
   - `updated_at` (`timestamp`)

2. **`services`** — каталог услуг и операций автосервиса в сумах:
   - `id` (`serial`, PK)
   - `title` (`text`, название услуги)
   - `category` (`text`: `'maintenance'` | `'engine'` | `'suspension'` | `'brakes'` | `'diagnostics'` | `'tires'`)
   - `price_uzs` (`integer`, стоимость в узбекских сумах)
   - `duration_minutes` (`integer`, длительность в минутах)
   - `warranty_months` (`integer`, гарантия в месяцах)
   - `popular_models` (`text`, марки авто)
   - `description` (`text`)
   - `sort_order` (`integer`)

3. **`knowledge_base`** — база вопросов и ответов для ИИ-ассистента:
   - `id` (`serial`, PK)
   - `question` (`text`, оригинальный вопрос)
   - `normalized_question` (`text`, нормализованная строка для быстрого поиска)
   - `answer` (`text`, утвержденный или сохраненный ИИ ответ)
   - `source` (`text`: `'admin'` | `'ai_gemini'` | `'ai_groq'` | `'ai_fallback'`)
   - `hits` (`integer`, счетчик выдач клиентам)
   - `created_at` (`timestamp`)
   - `updated_at` (`timestamp`)

4. **`chat_messages`** — история сообщений ассистента с поддержкой редактирования и удаления:
   - `id` (`serial`, PK)
   - `session_id` (`text`, идентификатор клиентской сессии)
   - `role` (`text`: `'user'` | `'assistant'`)
   - `content` (`text`, текст сообщения)
   - `source` (`text`: `'user'` | `'kb'` | `'gemini'` | `'groq'` | `'local_agent'`)
   - `kb_entry_id` (`integer`, nullable, ссылка на запись `knowledge_base`)
   - `is_edited` (`boolean`, флаг редактирования)
   - `created_at` (`timestamp`)
   - `updated_at` (`timestamp`)

5. **`feedback_requests`** — заявки на ремонт и обратная связь с сайта и Telegram Mini App:
   - `id` (`serial`, PK)
   - `client_name` (`text`)
   - `phone` (`text`, формат `+998 (XX) XXX-XX-XX`)
   - `car_model` (`text`)
   - `service_title` (`text`)
   - `preferred_time` (`text`)
   - `comment` (`text`)
   - `origin` (`text`: `'web'` | `'telegram_mini_app'`)
   - `status` (`text`: `'new'` | `'in_progress'` | `'completed'`)
   - `telegram_sent` (`boolean`, отправлено ли уведомление в Telegram-бота)
   - `created_at` (`timestamp`)

## 4. Контракты REST API

- `GET /api/bootstrap` — загрузка настроек сайта и полного списка услуг в `UZS`.
- `PUT /api/admin/settings` — обновление контента сайта из админки.
- `POST /api/admin/services`, `PUT /api/admin/services/:id`, `DELETE /api/admin/services/:id` — CRUD услуг.
- `GET /api/admin/kb`, `POST /api/admin/kb`, `PUT /api/admin/kb/:id`, `DELETE /api/admin/kb/:id` — CRUD базы вопросов-ответов.
- `GET /api/chat/messages?sessionId=...` — получение истории диалога.
- `POST /api/chat/ask` — отправка вопроса ассистенту:
  1. Нормализация текста и поиск совпадения в `knowledge_base` (точное совпадение + совпадение по ключевым токенам с порогом релевантности).
  2. При попадании: возврат ответа из БД с пометкой `source: 'kb'`, инкремент `hits`, сохранение обоих сообщений в `chat_messages`.
  3. При отсутствии в БД: вызов `gemini-3.1-flash-lite` или `groq` с системным промптом автосервиса Ташкента и прайсом в `UZS`, запись вопроса и ответа в `knowledge_base` и `chat_messages`, возврат пользователю.
- `PATCH /api/chat/messages/:id` — редактирование текста сообщения (доступно пользователю для своих сообщений с опциональным пересчетом ответа и администратору для любых сообщений).
- `DELETE /api/chat/messages/:id` — удаление сообщения из БД Neon.
- `POST /api/feedback` — создание заявки с сайта или `/tma`, сохранение в `feedback_requests` и отправка сообщения в Telegram Bot API (`https://api.telegram.org/bot<TOKEN>/sendMessage`).
- `GET /api/admin/feedback`, `PATCH /api/admin/feedback/:id`, `DELETE /api/admin/feedback/:id` — управление заявками в админке.
- `POST /api/tma/verify` — проверка `initData` от Telegram Mini App.

---

## 5. Пошаговые инструкции по настройке внешних сервисов

Ниже приведены подробные инструкции для самостоятельного получения ключей и подключения внешних площадок с нуля.

### 5.1. Авторизация и создание базы данных в Neon через CLI
1. Откройте браузер и перейдите на сайт https://neon.tech.
2. В правом верхнем углу нажмите кнопку **Sign Up** (или **Log In**, если аккаунт уже есть) и войдите через GitHub или Google.
3. Откройте терминал в папке проекта `d:\Жавдат\autoservice-uz`.
4. Выполните команду входа CLI:
   ```powershell
   npx.cmd neonctl auth
   ```
5. В открывшемся окне браузера появится запрос на доступ от **Neon CLI**. Нажмите синюю кнопку **Approve** (или **Authorize**). После этого в терминале появится сообщение об успешном входе.
6. Если вы предпочитаете использовать API-ключ без браузерной сессии CLI:
   - В панели https://console.neon.tech нажмите на свой профиль в правом верхнем углу и выберите **Account settings**.
   - В левом меню откройте вкладку **API keys**.
   - Нажмите кнопку **Generate new API key**, введите имя `autoservice-uz-cli` и нажмите **Create**.
   - Скопируйте показанный ключ `napi_...` и добавьте его в файл `.env` в корне проекта строкой `NEON_API_KEY=napi_ваш_ключ`.
7. После авторизации создание проекта и получение строки подключения `DATABASE_URL` выполняется через CLI командой:
   ```powershell
   npx.cmd neonctl projects create --name autoservice-uz --region-id aws-eu-central-1
   npx.cmd neonctl connection-string --project-id <ID_ПРОЕКТА>
   ```

### 5.2. Получение ключа Google Gemini API (для модели Gemini 3.1 Flash Lite)
1. Перейдите на страницу Google AI Studio по адресу https://aistudio.google.com/.
2. Войдите в свой аккаунт Google. При первом входе примите условия использования и нажмите **Continue**.
3. В левом боковом меню в самом верху нажмите кнопку **Get API key**.
4. На открывшейся странице нажмите синюю кнопку **Create API key**.
5. Во всплывающем окне выберите **Create API key in new project** (или выберите существующий проект Google Cloud) и дождитесь генерации ключа.
6. Нажмите кнопку **Copy** рядом со строкой, начинающейся на `AIzaSy...`.
7. Откройте файл `.env` в папке `d:\Жавдат\autoservice-uz` и вставьте ключ:
   ```env
   GEMINI_API_KEY=AIzaSyВашСкопированныйКлюч
   AI_PROVIDER=gemini
   ```

### 5.3. Получение ключа Groq API (альтернативный быстрый провайдер ИИ)
1. Перейдите в консоль Groq по адресу https://console.groq.com/.
2. Нажмите **Login** и авторизуйтесь через аккаунт Google или GitHub.
3. В левом меню выберите раздел **API Keys** (https://console.groq.com/keys).
4. Нажмите кнопку **Create API Key**.
5. В поле **Display Name** введите `usta-auto-assistant` и нажмите **Submit**.
6. Сразу скопируйте сгенерированный ключ, начинающийся на `gsk_...`, и нажмите **Done**.
7. Добавьте ключ в файл `.env`:
   ```env
   GROQ_API_KEY=gsk_ВашСкопированныйКлюч
   ```

### 5.4. Создание Telegram-бота, получение Chat ID и подключение Telegram Mini App
1. Откройте приложение Telegram и введите в поиске `@BotFather` (проверьте наличие синей галочки верификации).
2. Нажмите **Запустить** (`/start`) и отправьте команду `/newbot`.
3. Введите отображаемое название бота, например: `USTA AUTO Ташкент`.
4. Введите уникальный username бота, оканчивающийся на `bot`, например: `usta_auto_tashkent_bot`.
5. `@BotFather` пришлет сообщение с токеном вида `7123456789:AAH...`. Скопируйте его и запишите в `.env`:
   ```env
   TELEGRAM_BOT_TOKEN=7123456789:AAHВашТокенБота
   ```
6. Чтобы бот мог присылать вам заявки с сайта:
   - Перейдите по ссылке на вашего нового бота в Telegram и обязательно нажмите кнопку **Запустить** (`/start`), затем напишите ему любое слово, например `Привет`.
   - Откройте в браузере адрес `https://api.telegram.org/bot<ВАШ_ТОКЕН_БОТА>/getUpdates` (подставив ваш токен вместо `<ВАШ_ТОКЕН_БОТА>`).
   - В открывшемся JSON найдите блок `"chat":{"id":123456789,...}` и скопируйте это число.
   - Вставьте число в `.env`:
     ```env
     TELEGRAM_CHAT_ID=123456789
     ```
7. Чтобы привязать Telegram Mini App к этому же боту (после публикации сайта на HTTPS-домен, например Netlify):
   - Вернитесь в диалог с `@BotFather` и отправьте команду `/mybots`.
   - Выберите вашего бота из списка и нажмите **Bot Settings** -> **Menu Button** -> **Configure menu button**.
   - Отправьте HTTPS-ссылку на маршрут Mini App вашего сайта, например: `https://usta-auto-uz.netlify.app/tma`.
   - Введите название кнопки меню, например: `Запись на СТО`. Теперь у каждого клиента внизу чата с этим ботом появится кнопка запуска вашего Mini App, а все заявки с сайта и из Mini App будут приходить в этот же бот и в админ-панель.
