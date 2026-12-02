# Снимок контекста проекта (CONTEXT_SNAPSHOT.md)

Файл ведется для сохранения ключевого состояния проекта и безопасного выполнения команды `/compact` при приближении объема контекста к 200 000 токенов.

## Папка и репозиторий
- Рабочая директория: `d:\Жавдат\autoservice-uz`
- GitHub репозиторий: `https://github.com/javdatproweb-ops/autoservice-uz`
- Telegram-бот проекта: `@usta_auto_javdat_bot` (токен сохранен в локальном `.env`, исключенном из Git)

## Выполненные модули
- **Этап 1 и Этап 2**: документация (`PRD.md`, `SPEC.md`, `TASKS.md`), локальные скиллы (`unslop`, `frontend-design-skill`), анимированный сайт автосервиса на `motion`, цены в `UZS`, маска `+998 (XX) XXX-XX-XX`, кастомный дизайн `USTA OBD-BOT` и интерфейса `/tma`.
- **Серверный API и интерактивный Telegram-бот (`@usta_auto_javdat_bot`)**:
  - `server/botInteractive.ts`: автоматическая установка описания и команд бота, живой пульт `/start` в Telegram с кнопками прайса в сумах, табло 6 подъемников, расчета ТО по авто, консультации ИИ-механика и быстрой записи, автопривязка `TELEGRAM_CHAT_ID` при первом сообщении клиента.
  - `server/repository.ts` + `server/aiAgent.ts` + `server/app.ts`: маршруты CMS, CRUD прайса и БД вопросов, логика ИИ (`gemini-3.1-flash-lite` / `groq` с автозаписью новых вопросов-ответов в БД), редактирование и удаление сообщений, сквозная отправка обратной связи в админ-панель и в `@usta_auto_javdat_bot`.

## Что осталось для полного закрытия всех этапов
- **Этап 3 (Neon CLI)**: авторизовать `neonctl` (`npx.cmd neonctl auth` или `NEON_API_KEY`), создать облачную БД Neon через CLI, применить `npm run db:push` и `npm run db:seed`.
- **Этап 4 (Ключ ИИ)**: добавить `GEMINI_API_KEY` или `GROQ_API_KEY` в `.env` (реалтайм маршрутизация уже готова в `server/aiAgent.ts`).
- **Этап 6 (E2E Playwright)**: прогнать полный набор сквозных E2E-тестов Playwright, финальный `lint`, `typecheck`, `build` и пуш в GitHub.
