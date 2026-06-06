# Розгортання ShopAudit Platform

## Локальна розробка

```bash
# 1. PostgreSQL (порт 5433)
docker compose up -d

# 2. Backend
cd backend
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed          # демо-дані
npm run dev                  # :4000

# 3. Frontend (інший термінал)
cd frontend
npm install
cp .env.example .env.local
npm run dev                  # :3000
```

## Продакшн (Docker)

Увесь стек (PostgreSQL + backend + frontend) одним файлом:

```bash
cp .env.prod.example .env.prod
#   заповни POSTGRES_PASSWORD, JWT_SECRET (openssl rand -hex 32), CORS_ORIGIN

docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

Що відбувається при старті:
1. **postgres** піднімається, healthcheck чекає готовності.
2. **backend** збирається (multi-stage), виконує `prisma migrate deploy`, стартує на `:4000`.
3. **frontend** збирається у Next.js standalone, стартує на `:3000`, проксі `/api → backend:4000`.

Перший seed у проді (за потреби):
```bash
docker compose -f docker-compose.prod.yml exec backend npx prisma db seed
```

### Образи окремо

```bash
docker build -t shopaudit-backend ./backend
docker build -t shopaudit-frontend ./frontend
```

## Змінні середовища

### Backend (`.env`)
| Змінна | Опис |
|--------|------|
| `DATABASE_URL` | Рядок підключення PostgreSQL |
| `JWT_SECRET` | Секрет для підпису токенів (≥16 символів) |
| `JWT_EXPIRES_IN` | Термін дії токена (`7d`) |
| `CORS_ORIGIN` | Дозволені джерела (через кому) |
| `TELEGRAM_BOT_TOKEN` | Токен бота для надсилання звітів (опц.) |
| `AUDIT_MAX_PAGES` / `AUDIT_CONCURRENCY` / `AUDIT_REQUEST_TIMEOUT_MS` | Ліміти рушія |

### Frontend (`.env.local`)
| Змінна | Опис |
|--------|------|
| `BACKEND_URL` | Адреса бекенду для server-side проксі |

## Перевірка після деплою

```bash
curl http://localhost:4000/api/health      # {"status":"ok"}
curl http://localhost:3000                  # HTML лендінгу
```

## Зворотний проксі (приклад nginx)

```nginx
server {
  listen 80;
  server_name your-domain.com;

  location /api/ { proxy_pass http://localhost:4000; }
  location /    { proxy_pass http://localhost:3000; }
}
```

## Чек-лист продакшну

- [ ] Згенеровано сильний `JWT_SECRET`
- [ ] Змінено пароль PostgreSQL
- [ ] `CORS_ORIGIN` = реальний домен (не localhost)
- [ ] HTTPS-термінація (nginx/Caddy/Cloudflare)
- [ ] Бекап volume `pgdata`
- [ ] `TELEGRAM_BOT_TOKEN` (якщо потрібна доставка звітів)
