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
**Frontend:** Next.js 14 (App Router) · Tailwind · TypeScript — світла/темна тема, мобільна навігація

## Можливості

- 🔐 Аутентифікація (JWT) + ролі (FREE / PRO / AGENCY / ADMIN), що мапляться на комерційні тарифи (Free / Standard / Premium) — див. `backend/src/config/plans.ts`
- 💳 Тарифні плани Free · Basic · Standard · Premium з лімітами, фіче-гейтингом і enforcement квоти магазинів; сторінка порівняння `/dashboard/billing`
- 🏪 CRUD магазинів з пошуком, фільтрами, пагінацією
- 🔍 Аудит сайту (sitemap або spider) → 19 перевірок із severity (title/meta/H1/alt/OG/schema, indexability, viewport, hreflang, thin content, redirect chains, gzip, повна валідація Schema.org Product, розмір зображень)
- 📡 Моніторинг (Basic+): uptime, термін SSL, термін домену (RDAP), валідність sitemap — фоновий планувальник з історією перевірок (`MONITORING_ENABLED=true`)
- 🔀 Детекція змін (Standard+): порівняння ціни / заголовка / мета / контенту між аудитами (per-page fingerprint diff)
- ⚡ PageSpeed / Core Web Vitals (Standard+): on-demand перевірка швидкості через Google PSI (продуктивність, LCP, CLS, FCP, TBT)
- 🔗 Інтеграції GA4 / Search Console (Standard+): Google OAuth 2.0 (refresh-токени шифруються AES-256-GCM), накладання трафіку / кліків / CTR / позицій на магазини
- 🔔 Сповіщення Slack / Discord (Basic+): алерти моніторингу (OK→Збій та відновлення) + доставка звітів аудитів через webhook (URL шифрується, обмежено хостами Slack/Discord)
- 🔑 REST API v1 (Premium): API-ключі (зберігається лише SHA-256 хеш, секрет показується один раз), `GET /api/v1/stores`, `POST /api/v1/stores/:id/audits` (вебхук на деплої для CI/CD), `GET /api/v1/audits/:id` — сторінка керування `/dashboard/api`
- 🛒 Shopify / WooCommerce (Premium): виявлення товарів через API платформи (глибше за sitemap, режим аудиту `PLATFORM`); креденшіали шифруються AES-256-GCM і не повертаються клієнту, fallback на sitemap при збої
- 🏷️ White-label (Premium): бренд-профіль (назва / лого / акцентний колір), публічні брендовані звіти за посиланням `/r/:token` (без входу, можна відкликати), бренд у заголовку Telegram-звітів
- 👥 Ролі команди (Premium): запрошення учасників по email (ролі «Редагування» / «Перегляд»), робочі простори через заголовок `X-Workspace` — учасник працює з магазинами власника, VIEWER лише читає
- ⚡ Швидка оцінка по URL без реєстрації (для лендінгу)
- 📊 Аналітика та інформаційні панелі
- 📄 Пагінація звітів і фільтрування проблем
- ✈️ Надсилання звіту в Telegram (@username або телефон)
- 🌗 Світла / темна тема (перемикач у шапці, токени на CSS-змінних)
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
