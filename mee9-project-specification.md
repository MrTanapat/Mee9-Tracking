# Mee9 — Project Specification & Agent Implementation Guide

## 1. Project Overview

**Mee9** (pronounced *Mee-Nai*, Northern Thai for *"Where is it?"*) is a zero-friction, single-input parcel tracking web application tailored for Thai couriers. Users paste a tracking number without selecting a carrier; the backend automatically detects the carrier using pattern matching, checksum validation, and parallel probing, normalizes the response into a unified timeline, and caches results to minimize external API usage.

### Core Principles

* **Zero-Friction UX:** No login required for core tracking. Single input field with automatic carrier detection and manual override fallback.
* **Strict FE/BE Separation:** Frontend (`apps/web`) acts as a thin client and NEVER connects directly to the database or stores courier API keys. Backend (`apps/api`) owns all business logic, Prisma ORM, caching, and external integrations.
* **Type-Safe Shared Contracts:** Request/Response DTOs, enums, and Zod validation schemas live in `packages/shared` and are consumed by both `apps/web` and `apps/api`.

---

## 2. Tech Stack & Monorepo Structure

### Package Manager & Monorepo

* **Workspace:** `pnpm` workspaces (optional: Turborepo)
* **Language:** TypeScript (strict mode across all packages)

### Frontend (`apps/web`)

* **Framework:** Next.js (App Router)
* **Styling & UI:** Tailwind CSS + `shadcn/ui`
* **Data Fetching:** TanStack Query (Client-side lookup) + Next.js Server Components (SSR for shareable links)

### Backend (`apps/api`)

* **Framework:** Hono (Node.js runtime) — *lightweight, Web Standard, easy to add rate-limiting & OpenAPI*
* **ORM & Database:** Prisma ORM + Supabase (PostgreSQL)
* **Validation:** Zod

### Directory Structure

```text
mee9/
├── package.json                          # Root workspace scripts
├── pnpm-workspace.yaml
├── apps/
│   ├── web/                              # [Frontend] Next.js App Router
│   │   └── src/
│   │       ├── app/
│   │       │   ├── page.tsx              # Main tracking page (Single Input + Local History)
│   │       │   └── t/[trackingNumber]/
│   │       │       └── page.tsx          # Shareable SSR tracking page with OG metadata
│   │       ├── features/
│   │       │   └── tracking/
│   │       │       ├── api.ts            # Typed fetchers calling apps/api
│   │       │       ├── hooks.ts          # TanStack Query hooks + localStorage history hook
│   │       │       └── components/       # TrackingInput, StatusTimeline, CarrierFallbackSelector
│   │       ├── components/ui/            # shadcn/ui primitives
│   │       └── lib/
│   │           └── api-client.ts         # Base HTTP client pointing to NEXT_PUBLIC_API_URL
│   │
│   └── api/                              # [Backend] Hono + Prisma
│       ├── prisma/
│       │   └── schema.prisma             # Single source of truth for DB schema
│       └── src/
│           ├── index.ts                  # Server entry point
│           ├── app.ts                    # Hono app setup (CORS, Rate Limit, Error Handler, Routes)
│           ├── config/
│           │   └── env.ts                # Zod-validated environment variables
│           ├── common/
│           │   ├── errors.ts             # Custom AppError classes
│           │   └── prisma.ts             # PrismaClient singleton
│           └── modules/
│               ├── tracking/
│               │   ├── tracking.route.ts       # HTTP layer: validate input, call service, return JSON
│               │   ├── tracking.service.ts     # Core orchestration: Cache -> Detect -> Probe -> Upsert
│               │   └── tracking.repository.ts  # Prisma DB queries only
│               └── carriers/
│                   ├── detector.ts             # Regex + UPU S10 Checksum carrier scoring
│                   ├── normalizer.ts           # Maps raw carrier statuses to unified ParcelStatus
│                   └── providers/
│                       ├── provider.interface.ts
│                       ├── mock.provider.ts           # Mock provider for local dev & testing
│                       ├── thailand-post.provider.ts  # Thailand Post Official API adapter
│                       └── aggregator.provider.ts     # Aggregator API adapter (e.g., TrackingMore/17TRACK)
│
└── packages/
    └── shared/                           # [Shared Contract]
        └── src/
            ├── index.ts
            ├── enums.ts                  # ParcelStatus, CarrierCode
            └── schemas/
                └── tracking.schema.ts    # Zod DTOs for lookup request & response
```

---

## 3. Database Schema (`apps/api/prisma/schema.prisma`)

Use Supabase PostgreSQL with connection pooling (`DATABASE_URL` via Transaction Pooler port 6543 with `?pgbouncer=true`, and `DIRECT_URL` via port 5432 for migrations).

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum ParcelStatus {
  INFO_RECEIVED
  IN_TRANSIT
  OUT_FOR_DELIVERY
  DELIVERED
  EXCEPTION
  UNKNOWN
}

model Parcel {
  id             String          @id @default(cuid())
  trackingNumber String          @unique
  carrierCode    String          // e.g., "THAILAND_POST", "FLASH", "SPX", "JNT", "KEX"
  currentStatus  ParcelStatus    @default(UNKNOWN)
  isDelivered    Boolean         @default(false)
  lastSyncedAt   DateTime        @default(now())
  rawPayload     Json?           // Store raw provider response for debugging
  events         TrackingEvent[]
  createdAt      DateTime        @default(now())
  updatedAt      DateTime        @updatedAt

  @@index([trackingNumber])
}

model TrackingEvent {
  id          String       @id @default(cuid())
  parcelId    String
  parcel      Parcel       @relation(fields: [parcelId], references: [id], onDelete: Cascade)
  status      ParcelStatus
  description String
  location    String?
  occurredAt  DateTime

  @@index([parcelId, occurredAt(sort: Desc)])
}
```

---

## 4. Shared Contracts (`packages/shared`)

### Enums (`enums.ts`)

* `CarrierCode`: `"THAILAND_POST" | "FLASH" | "SPX" | "JNT" | "KEX" | "UNKNOWN"`
* `ParcelStatus`: `"INFO_RECEIVED" | "IN_TRANSIT" | "OUT_FOR_DELIVERY" | "DELIVERED" | "EXCEPTION" | "UNKNOWN"`

### Zod Schemas (`schemas/tracking.schema.ts`)

* **`TrackLookupRequestSchema`**:
  * `trackingNumber`: `z.string().trim().min(5).max(40)` (sanitize by stripping spaces/special chars and uppercasing)
  * `carrierOverride`: `CarrierCodeSchema.optional()` (used when user manually selects a carrier)
  * `forceRefresh`: `z.boolean().optional().default(false)` (subject to cooldown)
* **`TrackingEventDtoSchema`**:
  * `id`: `string`
  * `status`: `ParcelStatusSchema`
  * `description`: `string`
  * `location`: `string | null`
  * `occurredAt`: `string` (ISO 8601)
* **`ParcelResponseDtoSchema`**:
  * `trackingNumber`: `string`
  * `carrierCode`: `CarrierCodeSchema`
  * `currentStatus`: `ParcelStatusSchema`
  * `isDelivered`: `boolean`
  * `lastSyncedAt`: `string` (ISO 8601)
  * `fromCache`: `boolean`
  * `events`: `TrackingEventDtoSchema[]`

---

## 5. Backend Architecture & Core Logic (`apps/api`)

### 5.1 API Endpoints

1. `GET /health` — Health check endpoint.
2. `POST /api/v1/tracking/lookup` — Primary single-input lookup endpoint.
   * Body: `TrackLookupRequestSchema`
   * Response: `200 OK` with `ParcelResponseDtoSchema`, or `404` with `{ code: "NOT_FOUND", candidates: CarrierCode[] }` so the FE can prompt manual carrier selection.
3. `GET /api/v1/tracking/:trackingNumber` — Read-only lookup for shareable links (`/t/:trackingNumber`). Uses cached data if available, otherwise triggers lookup.

### 5.2 Smart Caching Rules (`tracking.service.ts`)

* **TTL:** 15 minutes (`CACHE_TTL_MINUTES = 15`).
* **Delivered Lock:** If `parcel.isDelivered === true`, ALWAYS return cached data from DB (never call external provider again).
* **Fresh Cache:** If `now - parcel.lastSyncedAt < 15 minutes` (and `forceRefresh` is false or within 5-minute cooldown), return cached data with `fromCache: true`.
* **Stale/Miss:** Proceed to Detection & Probing, then upsert `Parcel` and replace/upsert `TrackingEvent` records in a Prisma transaction.

### 5.3 Carrier Detection Engine (`carriers/detector.ts`)

Implement a deterministic scoring function `detectCarriers(trackingNumber: string): CarrierCode[]` that returns top 1–3 candidate carriers sorted by confidence:

1. **Thailand Post (`THAILAND_POST`)**:
   * Pattern: `^[A-Z]{2}\d{9}TH$` (13 chars, UPU S10 standard).
   * Checksum: Validate check digit (9th digit) using UPU S10 Modulo 11 weights `[8, 6, 4, 2, 3, 5, 9, 7]`. If checksum passes, return `["THAILAND_POST"]` with highest confidence.
2. **KEX (`KEX`)**:
   * Pattern: Starts with `KEX`, `SDOF`, `SHP`, `CON`, or `KERDO` (alphanumeric 10–18 chars).
3. **Flash Express (`FLASH`) & SPX (`SPX`)**:
   * Collision zone: `^TH[A-Z0-9]{10,16}$` or `^SPXTH[A-Z0-9]+$`.
   * If starts with `SPXTH`, prioritize `["SPX"]`.
   * If starts with `TH`, return both `["FLASH", "SPX"]` for parallel probing.
4. **J&T Express (`JNT`)**:
   * Pattern: `^(82|83|61|62)\d{10}$` (12-digit numeric).

### 5.4 Parallel Probing & Provider Interface (`carriers/providers/`)

Define `CarrierProvider` interface:

```ts
export interface ProviderTrackingResult {
  found: boolean;
  carrierCode: CarrierCode;
  currentStatus: ParcelStatus;
  isDelivered: boolean;
  events: Array<{
    status: ParcelStatus;
    description: string;
    location?: string | null;
    occurredAt: Date;
  }>;
  rawPayload?: unknown;
}

export interface CarrierProvider {
  readonly name: string;
  supports(carrier: CarrierCode): boolean;
  fetchTracking(trackingNumber: string, carrier: CarrierCode): Promise<ProviderTrackingResult | null>;
}
```

* **Probing Logic:** When multiple candidate carriers are returned (e.g., `["FLASH", "SPX"]`), execute `Promise.allSettled` across the candidates with a strict per-request timeout (e.g., 5 seconds). Pick the first fulfilled result where `found === true`.
* **Mock Provider (`mock.provider.ts`):** Must be implemented first so the entire system can be tested end-to-end without external API keys. Triggered when `USE_MOCK_PROVIDERS=true`.

### 5.5 Security & Middleware

* **CORS:** Allow only `FRONTEND_URL` (e.g., `http://localhost:3000` in dev).
* **Rate Limiting:** Basic in-memory or IP-based rate limiter on `/api/v1/tracking/*` (e.g., 30 requests / minute per IP).
* **Strict Layering:** Routes must never import Prisma directly; Services must call Repositories.

---

## 6. Frontend Functional Requirements (`apps/web`)

*(Note: Keep UI components clean and unopinionated using `shadcn/ui` primitives so styling/UX can be customized later.)*

1. **Main Page (`/`):**
   * Single tracking number input with submit button and clear button.
   * Displays detected carrier badge, unified status progress indicator, and chronological `TrackingEvent` timeline.
   * **Manual Fallback:** If API returns `404` or ambiguous result, display a carrier selector to retry with `carrierOverride`.
   * **Recent History:** Store the last 10 searched tracking numbers (with carrier & last status) in `localStorage` for quick re-checking.
2. **Shareable Link (`/t/[trackingNumber]`):**
   * Server Component that fetches `GET /api/v1/tracking/:trackingNumber`.
   * Generates dynamic `generateMetadata` (Open Graph title/description showing current parcel status).

---

## 7. Implementation Plan for AI Agent

Execute in the following order, verifying each step before moving to the next:

* \[ \] **Step 1: Monorepo Bootstrap**
  * Initialize `pnpm-workspace.yaml` and root `package.json` with `dev`, `build`, and `typecheck` scripts.
  * Scaffold `packages/shared`, `apps/api` (Hono + TypeScript + tsx), and `apps/web` (Next.js App Router + Tailwind + shadcn/ui).
* \[ \] **Step 2: Shared Contracts (`packages/shared`)**
  * Implement `CarrierCode`, `ParcelStatus`, and Zod DTO schemas. Export cleanly for both apps.
* \[ \] **Step 3: Database & Prisma (`apps/api`)**
  * Configure `prisma/schema.prisma`, `.env.example`, and `src/common/prisma.ts`.
  * Generate Prisma Client.
* \[ \] **Step 4: Carrier Engine & Mock Provider (`apps/api`)**
  * Implement `detector.ts` (including UPU S10 Modulo 11 checksum) with unit tests.
  * Implement `normalizer.ts` and `mock.provider.ts` (returning realistic sample timelines for `THAILAND_POST`, `FLASH`, `SPX`, `JNT`, `KEX`).
  * Scaffold `thailand-post.provider.ts` and `aggregator.provider.ts` interfaces ready for API keys.
* \[ \] **Step 5: Tracking Module & API Server (`apps/api`)**
  * Implement `tracking.repository.ts`, `tracking.service.ts` (with 15-min TTL cache + delivered lock + parallel probing), and `tracking.route.ts`.
  * Wire up CORS, Zod validation, Rate Limiter, and Global Error Handler in `app.ts`.
* \[ \] **Step 6: Frontend Integration (`apps/web`)**
  * Set up `TanStack Query` provider and `lib/api-client.ts`.
  * Build functional tracking page (`/`), localStorage history hook, manual carrier fallback, and shareable SSR page (`/t/[trackingNumber]`).
* \[ \] **Step 7: Verification**
  * Run `pnpm typecheck` across the monorepo.
  * Test end-to-end flow with `USE_MOCK_PROVIDERS=true` using sample tracking numbers (e.g., `EF123456789TH`, `TH01234567890A`, `829104551234`).