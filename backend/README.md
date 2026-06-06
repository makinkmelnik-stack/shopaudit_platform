# ShopAudit — Backend API

REST API на **Express + TypeScript + Prisma + PostgreSQL**. Спрощений рушій аудиту на `axios + cheerio`.

## Швидкий старт

```bash
# 1. Інфраструктура (PostgreSQL на порту 5433)
cd shopaudit-platform
docker compose up -d

# 2. Залежності
cd backend
npm install

# 3. Конфіг
cp .env.example .env
#   за потреби впишіть TELEGRAM_BOT_TOKEN

# 4. База даних
npm run prisma:generate
npm run prisma:migrate    # створить таблиці
npm run prisma:seed       # демо-дані

# 5. Запуск
npm run dev               # http://localhost:4000
```

Перевірка: `GET http://localhost:4000/api/health` → `{ "status": "ok" }`

## Демо-облікові записи (після seed)

| Роль  | Email                    | Пароль      |
|-------|--------------------------|-------------|
| ADMIN | admin@shopaudit.local    | admin12345  |
| PRO   | demo@shopaudit.local     | demo12345   |

## Структура

```
src/
├── config/env.ts            # валідація ENV (zod)
├── lib/                     # prisma, logger
├── middleware/              # auth, validate, errorHandler
├── utils/                   # jwt, password, pagination, AppError, asyncHandler
├── audit-engine/            # crawler → checks → scorer → runner
├── modules/
│   ├── auth/                # register / login / me
│   ├── stores/              # CRUD + пошук + пагінація
│   ├── audits/              # запуск, список, issues, quick-audit
│   ├── analytics/           # дашборд-метрики
│   ├── telegram/            # надсилання звіту в Telegram
│   ├── settings/            # профіль, пароль
│   └── admin/               # ролі (тільки ADMIN)
├── app.ts                   # збірка Express
└── server.ts                # запуск + graceful shutdown
```

## API

Усі захищені маршрути потребують заголовок `Authorization: Bearer <token>`.

### Auth
| Метод | Шлях                | Опис                    |
|-------|---------------------|-------------------------|
| POST  | `/api/auth/register`| Реєстрація → `{token,user}` |
| POST  | `/api/auth/login`   | Вхід → `{token,user}`   |
| GET   | `/api/auth/me`      | Поточний користувач     |

### Stores (CRUD)
| Метод  | Шлях               | Опис                                   |
|--------|--------------------|----------------------------------------|
| GET    | `/api/stores`      | Список (`?page&pageSize&search&sortBy&sortDir`) |
| POST   | `/api/stores`      | Створити                               |
| GET    | `/api/stores/:id`  | Деталі + останній аудит                |
| PATCH  | `/api/stores/:id`  | Оновити                                |
| DELETE | `/api/stores/:id`  | Видалити                               |

### Audits
| Метод | Шлях                       | Опис                                          |
|-------|----------------------------|-----------------------------------------------|
| POST  | `/api/audits/quick`        | **Публічний** — швидка оцінка по URL (лендінг) |
| GET   | `/api/audits`              | Список (`?status&storeId&page&search`)        |
| POST  | `/api/audits`              | Запустити аудит (`{storeId}`) → 202           |
| GET   | `/api/audits/:id`          | Деталі аудиту                                 |
| GET   | `/api/audits/:id/issues`   | Проблеми (`?severity&type&status&page`)       |
| PATCH | `/api/audits/issues/:id`   | Змінити статус проблеми                        |

### Analytics
| Метод | Шлях                          | Опис                       |
|-------|-------------------------------|----------------------------|
| GET   | `/api/analytics/overview`     | Картки + остання активність |
| GET   | `/api/analytics/score-trend`  | Тренд оцінок                |
| GET   | `/api/analytics/issues-by-type`| Розподіл проблем за типом   |

### Telegram / Settings / Admin
| Метод | Шлях                          | Опис                                  |
|-------|-------------------------------|---------------------------------------|
| POST  | `/api/telegram/send`          | Надіслати звіт (`{auditId,contact}`)  |
| PATCH | `/api/settings/profile`       | Оновити ім'я / Telegram username      |
| PATCH | `/api/settings/password`      | Змінити пароль                        |
| GET   | `/api/admin/users`            | Список користувачів (ADMIN)           |
| PATCH | `/api/admin/users/:id/role`   | Змінити роль (ADMIN)                   |

## Аудит-рушій (демо)

`runner.ts` → `discoverUrls` (sitemap.xml або spider по головній) → паралельний `fetchPage` (обмежена конкурентність) → `runChecks` (title, meta, H1, alt, canonical, OG, Schema.org, broken links, HTTPS, швидкість) → `scoreAudit` (0–100 + оцінка). Запуск аудиту — фонова обробка (демо-черга в процесі); у проді замінюється на BullMQ.

## Скрипти

| Команда                  | Дія                          |
|--------------------------|------------------------------|
| `npm run dev`            | Dev-сервер (tsx watch)       |
| `npm run build`          | Компіляція в `dist/`         |
| `npm run typecheck`      | Перевірка типів              |
| `npm run prisma:studio`  | GUI бази даних               |
| `npm test`               | Тести (vitest)               |
