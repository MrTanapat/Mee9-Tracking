# Mee9 (มีไหน)

Zero-friction, single-input parcel tracking web application tailored for Thai couriers.

## Monorepo Structure

```text
├── apps/
│   ├── web/        # Next.js (App Router) + Tailwind CSS + TanStack Query
│   └── api/        # Hono (Node.js) + Prisma ORM + Supabase PostgreSQL + Zod
└── packages/
    └── shared/     # Shared Enums & Zod DTO schemas
```

## Quick Start

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy environment templates:
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```
3. Generate Prisma client:
   ```bash
   pnpm db:generate
   ```
4. Run development servers:
   ```bash
   pnpm dev
   ```

See [mee9-project-specification.md](./mee9-project-specification.md) for the full architecture and implementation guide.
