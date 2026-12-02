# Снимок контекста проекта (CONTEXT_SNAPSHOT.md)

Файл ведется для сохранения ключевого состояния проекта и безопасного выполнения команды `/compact` при приближении объема контекста к 200 000 токенов.

## Папка и репозиторий
- Рабочая директория: `d:\Жавдат\autoservice-uz`
- GitHub репозиторий: `https://github.com/javdatproweb-ops/autoservice-uz`
- Локальные скиллы проекта:
  - `.agents/skills/unslop`
  - `.agents/skills/frontend-design-skill`
- Документация: `PRD.md`, `SPEC.md`, `TASKS.md`

## Выполненные этапы
- **Этап 1 (выполнен и отправлен в GitHub)**: создан каркас Vite + React 19 + TypeScript + Tailwind CSS v4 + `motion` + Express + Drizzle + `@neondatabase/serverless`, подключены локальные скиллы, написаны `PRD.md`, `SPEC.md`, `TASKS.md`.
- **Этап 2 (выполнен и отправлен в GitHub)**: реализована живая визуальная часть сайта автосервиса USTA AUTO в Ташкенте с анимациями `motion`, калькулятором ТО и прайсом строго в узбекских сумах (`UZS`), маской и валидацией номеров `+998 (XX) XXX-XX-XX`, фиксированным снизу справа ИИ-ассистентом (с редактированием и удалением сообщений), админ-панелью (`/admin`) и базовым экраном `/tma`. Актуализирован `TASKS.md`.

## Следующий этап
- **Этап 3**: работа с облачной БД Neon через CLI (`npx neonctl`), создание таблиц `site_settings`, `services`, `knowledge_base`, `chat_messages`, `feedback_requests` и сидирование данных.
- Статус Neon CLI: сохраненная OAuth-сессия `neonctl` истекла (`invalid_grant`), требуется повторный вход (`npx.cmd neonctl auth`) или `NEON_API_KEY`, а также ключи для Gemini 3.1 Flash Lite / Groq и Telegram-бота.
