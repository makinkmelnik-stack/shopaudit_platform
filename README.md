# ShopAudit Platform

Full-stack веб-платформа для SEO/технічного аудиту сайтів. Веб-версія Telegram-бота ShopAuditBot.

```
shopaudit-platform/
├── backend/     # Express + TypeScript + Prisma + PostgreSQL  ✅
├── frontend/    # Next.js + Tailwind + TypeScript             ✅
├── docker-compose.yml        # PostgreSQL для розробки (порт 5433)
├── docker-compose.prod.yml   # повний прод-стек (db + backend + frontend)
└── DEPLOYMENT.md             # інструкції розгортання
```

## Стек

**Backend:** Node.js · Express · TypeScript · Prisma · PostgreSQL · Zod · JWT · axios + cheerio
**Frontend:** Next.js (App Router) · Tailwind · TypeScript *(планується)*

## Можливості

- 🔐 Аутентифікація (JWT) + система ролей (FREE / PRO / AGENCY / ADMIN)
- 🏪 CRUD магазинів з пошуком, фільтрами, пагінацією
- 🔍 Аудит сайту (sitemap або spider) → проблеми з severity
- ⚡ Швидка оцінка по URL без реєстрації (для лендінгу)
- 📊 Аналітика та інформаційні панелі
- 📄 Пагінація звітів і фільтрування проблем
- ✈️ Надсилання звіту в Telegram (@username або телефон)
- ⚙️ Налаштування профілю

## Запуск

Повна інструкція — [`DEPLOYMENT.md`](./DEPLOYMENT.md). Коротко:

```bash
docker compose up -d                       # PostgreSQL :5433
cd backend && npm install && cp .env.example .env
npm run prisma:migrate && npm run prisma:seed && npm run dev   # :4000
# інший термінал:
cd frontend && npm install && cp .env.example .env.local && npm run dev   # :3000
```

**Демо-вхід:** `demo@shopaudit.local` / `demo12345` · `admin@shopaudit.local` / `admin12345`

Документація: [backend API](./backend/README.md) · [frontend](./frontend/README.md) · [розгортання](./DEPLOYMENT.md)

## Статус

| Етап | Стан |
|------|------|
| 1. Архітектура            | ✅ |
| 2. Структура папок        | ✅ |
| 3. Схема БД (Prisma)      | ✅ |
| 4. Бекенд (ядро + модулі) | ✅ |
| 5. Фронтенд (Next.js)     | ✅ |
| 6. Тестування (22 тести)  | ✅ |
| 7. Оптимізація            | ✅ gzip + індекси |
| 8. Розгортання (Docker)   | ✅ |
| 9. Документація           | ✅ |
