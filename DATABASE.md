# BISHNU STUDIO — DATABASE ARCHITECTURE & STRICT RULES (`DATABASE.md`)

**Repository:** `C:\dev\Antigravity\bishnu-studio`  
**Decision Date:** December 29, 2026  
**Status:** **LOCKED DECISION (Pending Code Execution)** — *Do not modify code until owner instructs to start.*

> **Read This First Before Any Database Work:**  
> This document is the single source of truth for how Bishnu Studio stores, migrates, and tests data. Any agent or developer must check these rules before touching `src/db/`, migrations, `.env*`, or database API routes.

---

## 1. Locked Architecture Decision: 100% PostgreSQL (Neon Production + Local PostgreSQL Dev/Test)

We are **retiring the dual-database (Neon PostgreSQL + SQLite/LibSQL + `db_sync_outbox`) architecture** and moving to a **single, unified PostgreSQL architecture**:

| Environment | Database Engine | Connection Driver | Purpose & Cost |
|---|---|---|---|
| **Production (Live Site)** | **Neon Serverless PostgreSQL** | `@neondatabase/serverless` | Authoritative production data (orders, users, payments, inventory, returns, files metadata). |
| **Local Development** | **Local PostgreSQL** (e.g. local PostgreSQL 16 service or Docker container on `localhost:5432`) | `pg` (`node-postgres`, already in `package.json`) | 100% PostgreSQL-compatible offline development with **zero internet usage, zero Neon bandwidth/compute cost, and zero risk to live data**. |
| **Automated Tests (`npm test`)** | **Isolated Local PostgreSQL Test DB** (e.g. `bishnu_studio_test`) | `pg` (`node-postgres`) | Fast, isolated integration tests that never touch production Neon or pollute dev data. |

> **Why Local PostgreSQL instead of SQLite for Dev/Test?**  
> Running local PostgreSQL gives us **exact parity** with Neon (same SQL dialect, `bigint`, `boolean`, `doublePrecision`, constraints, transactions, and `migrations-pg/`). We eliminate 100% of dual-schema drift and outbox sync bugs while still avoiding Neon internet/bandwidth costs during development and testing.

---

## 2. Why We Are Moving Away from the Old Dual-DB (SQLite + Outbox) Setup

Our December 29, 2026 deep audit revealed structural defects in the dual-DB layer (`ROADMAP.md` Indexes `01–07`, `46`):
1. **Broken Outbox Allowlist:** `12` of `20` tables in `src/lib/db-sync.ts` had non-existent or mismatched column names vs. `schema.pg.ts`, causing silent data loss or SQL errors on replay.
2. **Wrong Source DB on Sync:** `runSynchronizationToPrimary()` and `getSyncStatusSummary()` read from the active `db` proxy instead of SQLite once switched back to Neon.
3. **Missing Migration Journal Entries:** `0004_dual_database_and_sync_outbox.sql` and `0014_database_provider_and_sync_outbox.sql` were missing from `_journal.json`.
4. **Config Split:** `.env.local` had `DATABASE_URL` pointing to local SQLite (`file:./data/bishnu.db`) while `data/db-control-plane.json` set `neon_primary`, causing `migrate.ts` and `ensure-indexes.ts` to detect the wrong engine.
5. **Cloud Hosting Incompatibility:** Local SQLite files (`data/bishnu.db`) and `data/db-control-plane.json` are ephemeral/unshared on Vercel, Render (without Persistent Disk), and incompatible with Cloudflare Workers.
6. **Test Pollution:** Previous SQLite tests left `161` extra admin rows and `209` extra UPI accounts inside `data/bishnu.db`.

Moving to **PostgreSQL-only** removes this entire fragile sync layer permanently.

---

## 3. Strict Permanent Rules (Non-Negotiable)

1. **One Schema & One Migration Tree Only:**
   - All tables live in [`src/db/schema.pg.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/schema.pg.ts) and [`src/db/migrations-pg/`](file:///C:/dev/Antigravity/bishnu-studio/src/db/migrations-pg).
   - Never add or re-introduce a second SQL dialect (`schema.sqlite.ts` will be archived/removed during execution).
2. **Production Never Touches Local DB; Dev/Test Never Touches Production Neon:**
   - Production uses Neon (`DATABASE_URL` = pooled Neon URL, `DIRECT_URL` = direct Neon URL).
   - Local `.env.local` for development points `DATABASE_URL` to local PostgreSQL (`postgresql://postgres:...@localhost:5432/bishnu_dev`).
   - `npm test` must use an isolated test DB (`bishnu_test`) and must **refuse to run** if `DATABASE_URL` points to a production Neon host or `NODE_ENV === "production"`.
3. **Real Database Transactions for Money & Stock:**
   - Order placement (`POST /api/orders`), payment verification (`POST /api/admin/payments/[id]/verify`), order cancellation (`POST /api/orders/[id]/cancel`), and refund payout completion (`PATCH /api/returns/[id]`) must use **real PostgreSQL transactions** (`db.transaction(...)` via `pg` locally and `@neondatabase/serverless` WebSocket `Pool` or transactional batch on Neon) plus conditional `WHERE` guards so stock can never go negative and payments/refunds can never double-verify.
4. **Control Plane & Maintenance Mode:**
   - Keep **Maintenance / Read-Only mode** (`maintenance`) as a safe operational switch, coordinated via env/DB-safe config (not a local-only JSON file on serverless).
   - Simplify `/admin/settings/database` to show: **Active PostgreSQL Engine (Neon vs Local PG)**, **Health & Latency**, **Schema/Migration Status**, **Maintenance Read-Only Toggle**, and **JSON/SQL Export**, without misleading `"Remote LibSQL"` or broken outbox sync panels.
5. **Preserve Existing Data Safely:**
   - Do **not** delete `data/bishnu.db` or wipe Neon data without confirming whether any local SQLite rows still need to be migrated via `scripts/migrate-sqlite-to-neon.ts` first.
6. **Zero Secret Exposure:**
   - Never print, log, or commit `DATABASE_URL`, `DIRECT_URL`, `NEON_DATABASE_URL`, passwords, or `.env.local`.
7. **Sync Docs on Every Change:**
   - Whenever any DB schema, driver, or migration rule changes, update `DATABASE.md`, `ROADMAP.md`, and `CHANGELOG.md` in the same task.

---

## 4. Planned Execution Checklist (For Later Execution)

When you give the go-ahead to start executing the roadmap, the database transition will follow these exact steps:

1. **Verify Local PostgreSQL & Backup Current Data (`DONE — Dec 29, 2026`):**
   - [x] Docker PostgreSQL 16 (`bishnu-pg-local` on `127.0.0.1:5432`) running with `bishnu_dev` and `bishnu_test`.
   - [x] `data/bishnu.db` preserved untouched as local backup.
2. **Fix Migration Journal & Parity (`DONE — Dec 29, 2026`, Indexes `01` & `60`):**
   - [x] Added `0005_return_exchange_refund_timeline_columns_and_indexes.sql` and registered `_journal.json` (`TOTAL missing cols: 0 | TOTAL missing idxs: 0`).
3. **Unify `src/db/index.ts` & `src/db/schema.ts` to PostgreSQL-Only (`DONE — Dec 29, 2026`, Index `02`):**
   - [x] `pg` (`drizzle-orm/node-postgres` Pool) locally and `@neondatabase/serverless` (`Pool` supporting `db.transaction`) for Neon URLs.
   - [x] `src/db/schema.ts` re-exports `src/db/schema.pg.ts` directly.
4. **Update Scripts & Test Isolation (`DONE — Dec 29, 2026`, Indexes `02` & `40`):**
   - [x] `migrate.ts`, `ensure-indexes.ts`, `benchmark.ts`, `reset-test-db.ts`, `seed.ts`, and `vitest` (`bishnu_test` isolation) all run cleanly against PostgreSQL (`35/35 suites, 411/411 tests PASS`, `tsc 0 errors`, `next build PASS`).
5. **Implement Real PostgreSQL Transactions (`DONE — Dec 29, 2026`, Index `05`):**
   - [x] Wrapped checkout (`POST /api/orders`), payment verify (`POST /api/admin/payments/[id]/verify`), order cancel (`POST /api/orders/[id]/cancel`), return settlement/restock (`PATCH /api/returns/[id]`), manual stock deduction, and inventory delta adjustments in real `db.transaction()` + `FOR UPDATE` / atomic conditional `WHERE` guards + verified with 7 `Promise.all` concurrency/rollback tests (`36/36 files, 418/418 tests PASS`, `tsc 0`, `next build PASS`).
6. **Clean Up Legacy Dual-DB Code & Admin UI (`DONE — Dec 29, 2026`, Indexes `06`, `45`, `46`):**
   - [x] **Index `06` (Dec 29, 2026):** Fixed mode-switch audit `previousMode` & pre-maintenance persistence, required `adminPassword` (DB or read-only env check), blocked `execute`/`run`/`batch` in maintenance mode, blocked prod `force` bypass, and fixed env-only admin FK audit logging (`36/36 files, 422/422 tests PASS`, `tsc 0`, `next build PASS`).
   - [x] **Index `45` (Dec 29, 2026):** Fixed `/api/admin/analytics` HTTP `500` crash (`revenue` alias in `ORDER BY`) and excluded cancelled/refunded orders from settled/pending/top-product aggregates (`37/37 files, 424/424 tests PASS`, `tsc 0`, `next build PASS`).
   - [x] **Index `46` (Dec 29, 2026):** Replaced stale `"Remote LibSQL (Persistent)"` / SQLite / retired Mode B labels on `/admin/settings/database` with accurate PostgreSQL-only labels (`3/3 DB test files, 27/27 tests PASS`, `tsc 0`, `next build PASS`).
7. **Full Verification (`DONE — Dec 29, 2026`, `CP-1`):**
   - [x] Built-in browser Checkpoint `CP-1` verified on local PostgreSQL `bishnu_dev` (`/api/health/db` `healthy`/`local-postgres`, `/`, `/shop`, `/services/document-printing`, `/login`, `/admin/login`, unauth `/admin/*` redirects + `/api/admin/analytics` `401`, `0` console errors, `0` new regressions); dev server stopped cleanly and `npm run db:check` confirmed `28` tables at `58ms`. *(Signed-in admin visual checks queued for `CP-2`.)*
