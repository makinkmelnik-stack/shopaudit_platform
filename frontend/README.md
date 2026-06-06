# ShopAudit — Frontend

Next.js 14 (App Router) + Tailwind + TypeScript. Спілкується з бекендом через `/api/*` (проксі в `next.config.mjs`).

## Запуск

```bash
cd frontend
npm install
cp .env.example .env.local      # за потреби змініть BACKEND_URL
npm run dev                     # http://localhost:3000
```

> Бекенд має працювати на `http://localhost:4000` (див. `../backend/README.md`).

## Сторінки

| Шлях                        | Опис                                            |
|-----------------------------|-------------------------------------------------|
| `/`                         | Лендінг: тікер доменів + швидкий аудит по URL   |
| `/login`, `/register`       | Аутентифікація                                  |
| `/dashboard`                | Огляд + аналітика (картки, проблеми, остання активність) |
| `/dashboard/stores`         | CRUD магазинів (пошук, пагінація, запуск аудиту) |
| `/dashboard/audits`         | Список аудитів (фільтр статусу, пошук, пагінація) |
| `/dashboard/audits/[id]`    | Звіт: метрики, проблеми (фільтр/пагінація), Telegram |
| `/dashboard/settings`       | Профіль, Telegram username, зміна пароля         |

## Структура

```
src/
├── app/                  # App Router сторінки
├── components/
│   ├── ui/               # Button, Input, Badge, Modal, Pagination, Select…
│   ├── landing/          # DomainTicker, QuickAuditWidget
│   └── dashboard/        # Sidebar, StatCard
├── lib/                  # api (fetch), auth (context), utils
└── types/api.ts          # типи відповідей API
```

## Дизайн

Токени в `tailwind.config.ts` повторюють макет: бренд `#2563eb`, шрифт Manrope, м'які тіні/радіуси, анімації `fadeUp` / `blink`.
