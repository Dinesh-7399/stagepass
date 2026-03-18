# StagePass

> Production-grade event ticketing & entertainment platform.

## Tech Stack

| Layer | Technology |
|---|---|
| Monorepo | Turborepo + pnpm workspaces |
| Language | TypeScript (strict mode) |
| API | Express.js 5, Prisma 7.5, PostgreSQL 16, Redis 7 |
| Web apps | Next.js 16 (App Router, Turbopack) |
| Mobile | React Native (Expo) |
| Auth | JWT (access + refresh) + bcrypt |
| Validation | Zod (shared schemas) |
| Queue | BullMQ (Redis-backed) |
| Email | Resend + React Email |

## Project Structure

```
stagepass/
├── apps/
│   ├── api/          Express backend
│   ├── web/          Consumer web (Next.js 16)
│   ├── admin/        Internal ops dashboard (Next.js 16)
│   ├── partner/      Theatre & event partner portal (Next.js 16)
│   └── mobile/       iOS + Android (React Native / Expo)
├── packages/
│   ├── db/           Prisma client + schema + migrations
│   ├── types/        Shared TypeScript interfaces
│   ├── validators/   Shared Zod schemas
│   ├── ui/           Shared UI components (shadcn/ui)
│   └── config/       tsconfig bases
├── docker-compose.yml
└── turbo.json
```

## Prerequisites

- **Node.js** ≥ 22 (see `.nvmrc`)
- **pnpm** ≥ 10
- **Docker** (for PostgreSQL + Redis)

## Getting Started

### 1. Clone & install

```bash
git clone <repo-url> stagepass
cd stagepass
pnpm install
```

### 2. Set up environment

```bash
cp .env.example .env
cp packages/db/.env.example packages/db/.env
# Edit both files with your actual values
```

### 3. Start databases

```bash
docker compose up -d
```

### 4. Run Prisma migrations

```bash
cd packages/db
pnpm db:generate
pnpm db:migrate
```

### 5. Start development

```bash
# From root — starts all apps via Turborepo
pnpm dev
```

| App | URL |
|---|---|
| API | http://localhost:4000 |
| Web | http://localhost:3000 |
| Admin | http://localhost:3001 |
| Partner | http://localhost:3002 |

### 6. Verify API

```bash
curl http://localhost:4000/health
# → { "success": true, "data": { "status": "ok", ... } }
```

## API Response Format

All endpoints return consistent JSON:

```jsonc
// Success
{ "success": true, "data": { ... }, "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 } }

// Error
{ "success": false, "error": { "code": "NOT_FOUND", "message": "Resource not found" } }
```

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start all apps in dev mode |
| `pnpm build` | Build all apps |
| `pnpm lint` | Lint all apps |
| `pnpm format` | Format with Prettier |

## License

Private — All rights reserved.
