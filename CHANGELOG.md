# BISHNU STUDIO — PERMANENT EXECUTION & CHANGE LOG (`CHANGELOG.md`)

> **Permanent Rule:** Every single bug fix, feature addition, refactor, security hardening, config update, database migration, and major audit MUST be recorded in this file by default as soon as it is made. Never overwrite prior entries—append newest entries at the top under **Entries**.

---

## Entry Format (Use for Every Future Change)

```markdown
### [YYYY-MM-DD] — [ROADMAP Index / Milestone] — [Short Title]
- **Type:** `Fix` | `Feature` | `Security` | `UI/UX` | `Performance` | `Database` | `Config` | `Docs` | `Audit`
- **Status:** 🔴 Open | 🔵 In Progress | 🟢 Verified
- **Problem:** Plain-language description of what was wrong (with exact `file:line`).
- **What Changed / Fixed:** Concrete list of files modified/created and exact behavior changed.
- **New Features Added:** Any new capability added (or `None`).
- **Verification:** Exact commands/tests/browser checks run and real exit status / results.
- **Follow-Ups / Risks:** Anything deferred, blocked on external creds, or added to `ROADMAP.md`.
```

---

## Entries

### [2027-01-02] — [ROADMAP Index `69`] — Whole-Project `/unslop` Polish Sweep (62 TSX Files) + Global Search, Profile Hover Upload, Admin Avatar Fallback & Developer Settings
- **Type:** `UI/UX` | `Fix` | `Config`
- **Status:** 🟢 Verified
- **Problem:** Full-project `unslop` audit flagged loud heading weights (`font-black`/`font-extrabold`), wide-tracked uppercase labels, chrome hue gradients, non-live `animate-pulse` dots, a decorative `blur-3xl` blob on `/developer`, hype copy (`seamless`), and raw check/close glyphs across `src/app/**` and `src/components/**`. Also applied requested live UX updates: global Navbar search, clickable account dropdown header, hover camera upload on profile avatar, broken admin avatar `onError` fallback, and updated developer profile defaults.
- **What Changed / Fixed:**
  - **Whole-project `unslop` sweep (62 TSX files):** Normalized `148` `font-black`/`font-extrabold` → `font-semibold`; converted `112` wide-tracked uppercase labels → sentence case (`tracking-normal`); quieted `15` chrome `bg-gradient-to-*` hue gradients to solid neutral/accent surfaces (preserving `ServiceSpecPreview.tsx` physical preview Moment); removed decorative `blur-3xl` blob (`developer/page.tsx`), `seamless` (`register/page.tsx`), 6 non-live `animate-pulse` dots (keeping the 4 real loading skeletons), and raw `✕`/`✓` symbols.
  - **Live UX updates:** Added global expandable search bar and clickable mobile/desktop account headers in [`src/components/Navbar.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/Navbar.tsx); clickable hover-camera upload overlay on [`src/app/account/profile/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/profile/page.tsx); broken avatar `onError` fallback on [`src/app/admin/settings/security/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/settings/security/page.tsx); updated `Sayan Basani` + GitHub/LinkedIn defaults and removed authorship statement banner in [`src/lib/settings.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/settings.ts), [`src/app/admin/settings/developer/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/settings/developer/page.tsx), and [`src/app/developer/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/developer/page.tsx); updated [`.env.example`](file:///C:/dev/Antigravity/bishnu-studio/.env.example) for `STORAGE_PROVIDER=b2`.
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) adding **Index `69`** 🟢 **Green** (`3 🔴 Red · 3 🔵 Blue · 64 🟢 Green · 70 Total`).
- **Verification:**
  - Post-sweep scan: `font-black/extrabold = 0`, `uppercase+tracking = 0`, `blur-2xl/3xl = 0`, `animate-pulse = 4` (loading skeletons only).
  - `npx tsc --noEmit` → **`0` errors** (exit `0`).
  - `npm run lint` → **`0` errors** (exit `0`).
  - `npm run build` → **exit `0`**.
- **Follow-Ups:** Commit and push to `origin main` when ready so Render automatically redeploys all updates.

### [2027-01-02] — [ROADMAP Index `23`] — Cloudflare Workers Compatibility Audit & OpenNext Scaffold
- **Type:** `Config` | `Audit`
- **Status:** 🔵 In Progress *(Scaffold Ready — Pending `opennextjs-cloudflare` install & `wrangler dev` test)*
- **Problem:** Cloudflare Workers deployment lacked `wrangler.toml` / `open-next.config.ts` and an up-to-date Node-API blocker audit after the PostgreSQL-only unification.
- **What Changed / Fixed:**
  - Audited `src/`: confirmed **0 dynamic `require()` calls remain** in runtime code; only 4 runtime files import `fs` (`src/lib/db-provider.ts`, `src/lib/storage/local-adapter.ts`, `src/app/api/admin/dev-cleanup/route.ts`, `src/app/api/admin/dev-cleanup/preview/route.ts`).
  - Created [`wrangler.toml`](file:///C:/dev/Antigravity/bishnu-studio/wrangler.toml) (`nodejs_compat`, `DATABASE_OPERATING_MODE="neon_primary"`, `STORAGE_PROVIDER="b2"`, Backblaze B2 `BishnueStudio` vars, no secrets) and [`open-next.config.ts`](file:///C:/dev/Antigravity/bishnu-studio/open-next.config.ts).
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) **Index `23`** from 🔴 Red to 🔵 Blue (`3 🔴 Red · 3 🔵 Blue · 63 🟢 Green · 69 Total`).
- **New Features Added:** Cloudflare Workers OpenNext configuration scaffold.
- **Verification:** `src/` static scan confirmed `0` dynamic `require()` calls and `4` remaining `fs` imports.
- **Follow-Ups / Risks:** Install `@opennextjs/cloudflare` + `wrangler`, run `npx opennextjs-cloudflare build`, and smoke-test in `wrangler dev` when ready to deploy on Cloudflare Workers.

### [2027-01-02] — [ROADMAP Index `14`] — Backblaze B2 S3-Compatible Cloud Storage Wired & Live Verified
- **Type:** `Config` | `Feature` | `Database`
- **Status:** 🟢 Verified
- **Problem:** Production file storage required live verification against a real S3-compatible bucket (`Index 14`), and the owner chose free-tier **Backblaze B2** (`10 GB` free) over Cloudflare R2.
- **What Changed / Fixed:**
  - Added commented `B2_*` configuration block to [`.env.example`](file:///C:/dev/Antigravity/bishnu-studio/.env.example) and [`.env.local`](file:///C:/dev/Antigravity/bishnu-studio/.env.local) (`B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET_NAME`, `B2_REGION`, `B2_ENDPOINT`, `B2_PUBLIC_BASE_URL`).
  - Updated [`src/lib/storage/r2-adapter.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/storage/r2-adapter.ts) to support `B2_*` env vars cleanly alongside `R2_*` and automatically derive `region` from `B2_REGION` / `R2_REGION` / Backblaze S3 endpoint URL.
  - Updated [`src/lib/storage/index.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/storage/index.ts) to treat `STORAGE_PROVIDER=b2` as an alias for the S3-compatible cloud adapter (`r2` provider path & production guard).
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) Index `14` to 🟢 **Green** (`4 🔴 Red · 2 🔵 Blue · 63 🟢 Green · 69 Total`).
- **New Features Added:** Backblaze B2 S3-compatible storage support (`STORAGE_PROVIDER=b2` / `B2_*` env vars).
- **Verification:**
  - Live Backblaze B2 test against `BishnueStudio` (`us-east-005`, `https://s3.us-east-005.backblazeb2.com`): `PUT` → `GET` (26-byte exact match) → `DELETE` **PASSED**.
  - `npx tsc --noEmit` → **`0` errors** (exit `0`).
  - *(Note: `npm test -- tests/storage-cloud-and-local.test.ts` hit `ECONNREFUSED 127.0.0.1:5432` in `globalSetup` because local Docker PostgreSQL was stopped after restart.)*
- **Follow-Ups / Risks:** Set `STORAGE_PROVIDER=b2` and your `B2_*` variables on Vercel/Render when deploying (**Indexes `24` / `25`**).

### [2026-12-30] — [ROADMAP Indexes `17`, `44` (`CP-4 Final`) & `68`] — PostgreSQL Backup/Restore Verification, Full E2E Browser Checkpoint `CP-4 Final`, Post-Refund/Invoice Fixes & Pre-Push Secret Audit
- **Type:** `Audit` | `UI/UX` | `Fix` | `Database` | `Security`
- **Status:** 🟢 Verified
- **Problem:**
  - [`scripts/verify-backup-restore.ts`](file:///C:/dev/Antigravity/bishnu-studio/scripts/verify-backup-restore.ts) still used `@libsql/client` SQLite files and outdated Turso instructions (`Index 17`).
  - Final built-in browser end-to-end verification (`Index 44` `CP-4 Final`) was needed on Next.js `16.5.3` across all customer and admin journeys, plus re-running secret-leak checks (`Index 33`).
  - `CP-4 Final` discovered 3 post-refund & invoice UX bugs (`Index 68`): refunded orders (`paymentStatus === "refunded"`) re-showed `"Complete UPI Payment"` and `"Awaiting Payment"`, *Active Return & Refund Journey* showed `"being processed by finance"` after `refundStatus === "paid"`, and `/account/orders/[id]/invoice` displayed generic `"document print"` / `"product"` labels instead of full titles.
- **What Changed / Fixed:**
  - [`scripts/verify-backup-restore.ts`](file:///C:/dev/Antigravity/bishnu-studio/scripts/verify-backup-restore.ts): Rewrote to PostgreSQL-only (`pg` `Pool` against local `bishnu_test`, enforcing a safety refusal on non-localhost hosts, creating isolated source/target schemas with FK constraints, computing SHA-256 snapshot digest parity across atomic restore, and documenting Neon PITR / `pg_dump` / `pg_restore`).
  - [`src/lib/utils.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/utils.ts): Extracted shared `formatOrderItemTitle()` and added `a4`/`a3`/`legal`/`bw`/`color`/`single`/`double` entries to `SERVICE_OPTION_LABELS`.
  - [`src/app/account/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/orders/[id]/page.tsx): Added `isRefunded` / `isSettledPayment` guards so refunded orders display `"Payment Refunded"` / `"Partially Refunded"` without payment CTAs, prioritized `refundStatus` (`paid`, `payout_initiated`, `payout_failed`, `disputed`) inside *Current Stage & Next Action* when `inspection_passed`, swapped settled stage icon to emerald check, formatted badges via `formatPaymentStatusLabel()`, and reused `formatOrderItemTitle()`.
  - [`src/app/account/orders/[id]/invoice/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/orders/[id]/invoice/page.tsx): Wired `formatOrderItemTitle(item)` and SKU readout into receipt rows.
  - [`tests/shop-settings-ssr-and-utils.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/shop-settings-ssr-and-utils.test.ts): Added assertions covering `formatServiceOptionLabel("bw")`, `formatPaymentStatusLabel("refunded" / "partially_refunded")`, and `formatOrderItemTitle()`.
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) marking **Indexes `17`, `44`, and `68`** 🟢 **Green** (`4 🔴 Red · 3 🔵 Blue · 62 🟢 Green · 69 Total`).
- **New Features Added:** Shared `formatOrderItemTitle()` formatting and PostgreSQL schema backup/restore verifier.
- **Verification:** Re-verified after all final code edits:
  - **Built-in Browser (`CP-4 Final` on isolated `bishnu_test`, `1280x800` & `390x844`, Light & Dark):** `5/5` E2E flows passed (`/` & `/shop` debounced search/filters, `/shop/prod_07` zoom/ETA/mobile sticky bar, `/register`, `/services/document-printing` 2-page PDF auto-detect, `/cart`, `/checkout` address + Home Delivery UPI order, `/checkout/payment` UTR/proof upload, `/account/profile` instant avatar reload & landmark persistence, `/account/security` sessions, `/admin` mobile drawer/analytics/DB status, `/admin/payments` verify, `/admin/orders/[id]` WhatsApp/delivery progression, return request + `/admin/returns/[id]` explicit refund paid + proof upload, customer block -> `/blocked` appeal -> unblock + unified 16-event timeline), plus live re-verification of `Index 68` on `/account/orders/[id]` & `/invoice`. QA server stopped cleanly (`PORT_3000_CLOSED`).
  - `npx tsc --noEmit` → **`0` errors** (exit `0`).
  - `npm run lint` → **`0` errors** (`100` pre-existing non-blocking warnings, exit `0`).
  - `npx tsx scripts/verify-backup-restore.ts` → **PASSED** (`SHA-256` digest & relational rows match 100%).
  - `npm test` → **`46/46` test files, `457/457` tests passed** in `38.20s` against `bishnu_test`.
  - `npm run build` → **exit `0`** (all App Router routes + `ƒ Proxy (Middleware)`).
  - `npm audit --omit=dev` → **`found 0 vulnerabilities`** (exit `0`).
  - `npm run db:check` → **exit `0`** (`local-postgres`, 24ms ping, 28 tables).
  - Secret hygiene scan (`Index 33` re-check): `BAD_TRACKED=0`, `SECRET_HITS=0`.
- **Follow-Ups / Risks:** Only external-credential / live-cloud provisioning items remain in [ROADMAP.md](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md): `10` (Email OTP/SMTP or Resend), `11` (SMS OTP decision/creds), `12` (Online payment scope/Razorpay keys), `14` (Cloudflare R2 live verification), `24`/`25` (live Vercel/Render deploy), and `23` (optional Cloudflare Workers port).

### [2026-12-30] — [ROADMAP Index `62`] — Production Dependency Security Upgrades (`ws`, `drizzle-orm`, `zod`, `next` 16.5.3) & Compatibility Migration
- **Type:** `Security` | `Config` | `Fix`
- **Status:** 🟢 Verified
- **Problem:** `npm audit --omit=dev` flagged 5 production dependency advisories across `ws`, `drizzle-orm` (`<0.45.2`), `zod` (`<4.6.6`), `next` (`<=16.3.0-preview.10`), and bundled `postcss`.
- **What Changed / Fixed:**
  - Applied controlled `ws` patch, then upgraded [`package.json`](file:///C:/dev/Antigravity/bishnu-studio/package.json) / [`package-lock.json`](file:///C:/dev/Antigravity/bishnu-studio/package-lock.json) to `drizzle-orm@0.45.4`, `drizzle-kit@0.31.11`, `zod@4.6.7`, `next@16.5.3` (`postcss@8.5.31`), `eslint@9.39.5`, and `eslint-config-next@16.5.3`.
  - Migrated Zod v4 breaking call sites across `src/app/api/**` (`.error.issues`, two-argument `z.record(z.string(), z.any())`, `{ error / message }` options, explicit `.default(...)`, and `.superRefine(...)`).
  - Migrated Next 16 async request APIs: awaited `cookies()` in [`src/lib/auth.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/auth.ts) + async `setSessionCookie()` / `clearSessionCookie()` callers, and updated all 23 dynamic App Route handlers + [`tests/transactions-and-concurrency.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/transactions-and-concurrency.test.ts) to await `params`.
  - Replaced deprecated `.eslintrc.json` with ESLint 9 flat config [`eslint.config.mjs`](file:///C:/dev/Antigravity/bishnu-studio/eslint.config.mjs) (`"lint": "eslint src"`), fixed `react-hooks/refs` in [`src/components/NotificationBell.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/NotificationBell.tsx), updated [`tsconfig.json`](file:///C:/dev/Antigravity/bishnu-studio/tsconfig.json) via Next typegen, disabled automatic `AGENTS.md` injection (`agentRules: false` + `experimental.agentUpgrade: false`) in [`next.config.mjs`](file:///C:/dev/Antigravity/bishnu-studio/next.config.mjs), and cleaned Next-generated boilerplate from [`AGENTS.md`](file:///C:/dev/Antigravity/bishnu-studio/AGENTS.md).
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) Index `62` to 🟢 **Green** (`4 🔴 Red · 5 🔵 Blue · 59 🟢 Green · 68 Total`).
- **New Features Added:** None (controlled security dependency upgrades & Next 16 / Zod 4 / Drizzle 0.45 compatibility).
- **Verification:** Re-verified after all final code edits:
  - `npm audit --omit=dev` → **`found 0 vulnerabilities`** (exit `0`). *(Full dev+prod `npm audit` reports 9 dev/test-only vulnerabilities in dev tooling such as `tinypool`, excluded from production runtime bundles.)*
  - `npx tsc --noEmit` → **`0` errors** (exit `0`).
  - `npm run lint` → **`0` errors** (`100` pre-existing non-blocking warnings, exit `0`).
  - `npm test` → **`46/46` test files, `457/457` tests passed** in `42.18s` against isolated local PostgreSQL `bishnu_test`.
  - `npm run build` → **exit `0`** (`ƒ Proxy (Middleware)` + all App Router pages/routes built cleanly).
  - `npm run db:check` → **exit `0`** (`local-postgres`, 70ms ping, 28 tables).
  - Live `next dev` smoke check on port `3000`: `GET /` (`200`), `GET /shop` (`200`), `GET /api/health/db` (`200`), cross-origin `POST /api/auth/logout` (`403` CSRF block); dev listener terminated cleanly afterward (`PORT_3000_CLOSED`).
- **Follow-Ups / Risks:** Run final **Index `44` (`CP-4 Final`)** built-in browser pass across all flows on Next `16.5.3` + complete remaining **Index `17`** E2E sign-off once external service/hosting tasks (`10–12`, `14`, `24`, `25`, optional `23`) are addressed or scoped.

### [2026-12-30] — [ROADMAP Index `43` Verified & Index `44` (`CP-3`)] — Full E2E Suite (`457/457`), Production Build & Browser Checkpoint `CP-3`
- **Type:** `Audit` | `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(Index `43` verified 🟢 Green; `CP-3` passed across Desktop `1280x800`, Mobile `390x844`, Light & Dark modes)*
- **Problem:** Verify Index `43` (`tests/retention-cleanup.test.ts`), run full Vitest suite + production build against local Docker PostgreSQL, and re-test all `CP-2` fixes (`63–67`) plus Phase 9 upgrades (`41–43`) live in the built-in browser.
- **What Changed / Fixed:**
  - [`src/app/globals.css`](file:///C:/dev/Antigravity/bishnu-studio/src/app/globals.css) & [`src/app/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/page.tsx): Preserved explicit `::-webkit-scrollbar-thumb { transition: none; }` and `motion-reduce:transition-none` so prior reduced-motion regression tests pass alongside global reduced-motion rules.
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md): promoted **Index `43`** to **🟢 Green** and marked **`CP-3 ✅`** on **Index `44`**.
- **Verification Results:**
  - `npm run db:check`: Passed (`38ms`, `local-postgres`, `28` tables).
  - `npx tsc --noEmit`: **0 errors** (exit `0`).
  - `npm run lint`: **0 errors** (exit `0`).
  - `npm test`: **46 / 46** test files, **457 / 457** tests passed (including `tests/retention-cleanup.test.ts`), exit `0`.
  - `npm run build`: **Compiled successfully**, **60 / 60** static pages generated, exit `0`.
  - **Live Browser Checkpoint `CP-3` (`http://localhost:3000`, `0` console/page errors):**
    - `/` (`1280x800` Light/Dark & `390x844`): 2 hero CTAs, 8/8 product images rendered with SanDisk fallback to `/placeholder-product.svg`, zero overflow.
    - `/shop`: Case-insensitive debounced `"usb"` search & suggestion dropdown, `In Stock Only` + `Under ₹500` + `price_asc` filters verified (`USB_SEARCH=200 COUNT=2`).
    - `/shop/prod_07` & `/services/*`: Desktop hover zoom, ETA cards, live `ServiceSpecPreview` + ready-time ETAs, `FileUpload` retention badge, and fixed mobile sticky bars verified (`390x844`).
    - `/developer` & Signed-in Navbar (`1280x800` on `/account/profile`): PostgreSQL copy verified; `"Bishnu Studio"` untruncated and all 5 nav links on 1 row.
    - `/checkout`, `/account/orders/[id]/invoice`, & `/admin`: 3-step progress, mobile sticky CTA, UPI order (`BS-2612-UKGPU8GB`) receipt view, `390x844` Admin Menu drawer unclipped at `x=0`, single-line `"Mark all as read (5)"`, full `"Authoritative DB: Local PostgreSQL"`, readable `"Dry-Run Preview"`, `"Payment: Pending Verification"` + Title-Cased stock spec keys + `https://wa.me/91...` WhatsApp link all verified.
- **Follow-Ups / Risks:** Cleared stale unbacked QA avatar path (`fil_d4e964e9...`) on `customer@example.com` if absent from disk; stopped isolated dev server (`PORT_3000_CLOSED`). Remaining roadmap items (**5 Red, 4 + 1 = 5 Blue**): **Index `62`** (dependency security upgrades) or **Phase 3 (`10–12`, `14`)** / **Phase 6 (`23`)** depending on your provider credentials & hosting choice.

### [2026-12-30] — [ROADMAP Index `43`] — Checkout Polish, Print Retention Cleanup, Printable Receipt & WhatsApp Update Shortcut
- **Type:** `Feature` | `Security` | `UI/UX`
- **Status:** 🔵 In Progress *(`tsc`, `lint`, and `next build` passed; pending Docker PG test run of `tests/retention-cleanup.test.ts` + Browser QA)*
- **Problem:** Sensitive customer print uploads lacked an active server cleanup job for expired `retentionExpiresAt` records; `/checkout` lacked progress indicators and a mobile sticky submit bar; customers and admins had no dedicated printable order receipt view; admins had no one-click WhatsApp status update helper.
- **What Changed / Fixed:**
  - [`src/lib/retention.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/retention.ts) & [`src/app/api/admin/files/cleanup-expired/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/files/cleanup-expired/route.ts): Added `cleanupExpiredPrintDocuments()` + authorized `POST` endpoint (`admin` session or timing-safe `CRON_SECRET` Bearer) that shreds expired print files (`pvc_document`, `general_document`, `photo`) on completed/cancelled/unattached orders while strictly preserving active orders and all `payment_proof` files. Documented optional `# CRON_SECRET` in [`.env.example`](file:///C:/dev/Antigravity/bishnu-studio/.env.example).
  - [`src/components/FileUpload.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/FileUpload.tsx): Added visible 30-day retention auto-deletion privacy guarantee notice.
  - [`src/app/checkout/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/checkout/page.tsx): Added 3-step checkout progress indicator, estimated fulfillment line (`Same-day counter pickup` vs `1–3 business days`), tabular prices, and mobile sticky confirm bar.
  - [`src/app/account/orders/[id]/invoice/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/orders/[id]/invoice/page.tsx), [`src/app/account/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/orders/[id]/page.tsx), & [`src/app/admin/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/orders/[id]/page.tsx): Added printable order receipt page (`Print / Save Receipt PDF`), `"Print Receipt"` / `"View Receipt"` header buttons, and pre-filled `wa.me` WhatsApp status update shortcut on `/admin/orders/[id]`.
  - [`tests/retention-cleanup.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/retention-cleanup.test.ts): Added integration test covering dry-run/live shredding vs active-order and payment-proof preservation.
- **New Features Added:** Retention cleanup API + engine, printable invoice/receipt route, checkout 3-step/mobile bar, and WhatsApp order update link.
- **Verification:** `npx tsc --noEmit` (`0`), `npm run lint` (`0` errors, exit `0`), `npm run build` (`Compiled successfully`, generated `/account/orders/[id]/invoice` and `/api/admin/files/cleanup-expired`, exit `0`). *(Note: `PG_5432_DOWN` because Docker Desktop is stopped — DB test execution queued as soon as Docker starts.)*
- **Follow-Ups / Risks:** Start Docker Desktop so we can run `tests/retention-cleanup.test.ts` + full `npm test` + Browser Checkpoint **`CP-3` / `CP-4`**. Remaining open Red items (`10`, `11`, `12` external creds/decisions; `23` Cloudflare OpenNext port; `62` major package upgrades) also await your decision on hosting/providers/upgrades.

### [2026-12-30] — [ROADMAP Index `42`] — Case-Insensitive Search Suggestions, Shop Filters, Product Hover Zoom & Print Spec Previews
- **Type:** `Feature` | `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(`tsc`, `lint`, and `next build` exit `0`; live browser QA queued in `CP-3`/`CP-4`)*
- **Problem:** `GET /api/products` used PostgreSQL case-sensitive `like()` instead of `ilike()` and lacked stock/price ceiling filters; `/shop` required manual form submission without instant suggestions or availability filtering; `/shop/[id]` lacked desktop hover zoom and ready/delivery ETA info; print configurators lacked live visual spec previews and turnaround ETAs.
- **What Changed / Fixed:**
  - [`src/app/api/products/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/products/route.ts): Switched search predicates to case-insensitive `ilike()` and added `inStock`, `minPrice`, `maxPrice`, and bounded `limit` (`1..100`) params with conditional caching.
  - [`src/app/shop/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/page.tsx): Added `260ms` debounced auto-search (`AbortController` + `didMountSearchRef`), instant match listbox (`limit=5`), clear button, `"In Stock Only"` toggle, and price ceiling selector.
  - [`src/app/shop/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/[id]/page.tsx): Added pointer-tracking desktop hover zoom (`md:scale-[1.75]`, `motion-reduce` safe) and Counter Pickup / Doorstep ETA card.
  - [`src/components/ui/ServiceSpecPreview.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/ui/ServiceSpecPreview.tsx) & `src/app/services/{pvc-card,document-printing,photo-printing,lamination}/page.tsx`: Added live physical card/sheet/photo/pouch spec previews and counter turnaround ETAs.
- **New Features Added:** Live search suggestions, stock/price filters, hover zoom lens, product ETA card, and live physical print spec previews across all 4 service pages.
- **Verification:** `npx tsc --noEmit` (`0`), `npm run lint` (`0` errors, exit `0`), `npm run build` (`Compiled successfully`, `60/60` static pages, `ƒ Middleware 26.9 kB`, exit `0`).
- **Follow-Ups / Risks:** Recommended next task: **Index `43`** (Checkout UX polish, expired document auto-cleanup script/cron endpoint, printable invoice/receipt view, and WhatsApp order-update link).

### [2026-12-30] — [ROADMAP Index `41`] — Design System Tokens, Motion Keyframes, Zero-CLS Skeletons & Sticky Mobile Action Bars
- **Type:** `UI/UX` | `Feature`
- **Status:** 🟢 Verified *(`tsc`, `lint`, and `next build` exit `0`; live browser Light/Dark visual check queued in `CP-3`)*
- **Problem:** Modals/menus referenced `animate-in fade-in zoom-in-95` without `tailwindcss-animate` installed, storefront cards lacked consistent surface/tabular-price tokens, `/shop` loading skeletons mismatched real card dimensions (CLS), homepage cards omitted broken-image `onError` fallbacks and stacked 3 hero CTAs, and mobile product/service pages lacked sticky conversion bars.
- **What Changed / Fixed:**
  - [`src/app/globals.css`](file:///C:/dev/Antigravity/bishnu-studio/src/app/globals.css): Added `.surface-card`, `.surface-card-interactive`, `.btn-press`, `.price-tabular`, native GPU-friendly `@keyframes` (`bsFadeIn`, `bsZoomIn`, `bsSlideUpFade`), and full `@media (prefers-reduced-motion: reduce)` handling.
  - [`src/components/ui/ProductThumb.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/ui/ProductThumb.tsx): Created client thumbnail wrapper with automatic `/placeholder-product.svg` fallback for Server Components.
  - [`src/components/ui/MobileStickyOrderBar.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/ui/MobileStickyOrderBar.tsx): Created shared responsive sticky bottom CTA bar showing tabular live total, quote-update indicator, primary order action, and optional add-to-cart button.
  - [`src/app/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/page.tsx): Simplified hero CTA row to 1 primary + 1 secondary action, removed continuous `animate-pulse` dot, wired `<ProductThumb />` + `.surface-card-interactive` + `.price-tabular`.
  - [`src/app/shop/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/page.tsx): Upgraded loading skeletons to 1:1 card height (`zero CLS`) and unified card/price/button tokens.
  - [`src/app/shop/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/[id]/page.tsx) & `src/app/services/{pvc-card,document-printing,photo-printing,lamination}/page.tsx`: Wired `<MobileStickyOrderBar />` + bottom scroll clearance (`pb-24`).
- **New Features Added:** Sticky mobile conversion bar across `/shop/[id]` and all 4 custom printing service pages, reusable `<ProductThumb />`, native motion/token layer.
- **Verification:** `npx tsc --noEmit` (`0`), `npm run lint` (`0` errors, exit `0`), `npm run build` (`Compiled successfully`, `60/60` static pages, `ƒ Middleware 26.9 kB`, exit `0`).
- **Follow-Ups / Risks:** Recommended next task: **Index `42`** (Search suggestions, `/shop` stock/price filters, product gallery zoom & visual service spec previews).

### [2026-12-30] — [ROADMAP Index `24`] — Vercel Preview Migration Guard & Bounded Serverless Session Cache
- **Type:** `Fix` | `Security` | `Deployment`
- **Status:** 🔵 In Progress *(code & preview guard ready; pending live Vercel + Neon/R2 staging deploy)*
- **Problem:** Under `vercel.json`'s `npm run db:migrate && next build`, Vercel Preview builds (`VERCEL_ENV=preview`) could accidentally execute DDL migrations against a shared production Neon DB, and `sessionMemoryCache` in [`src/lib/auth.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/auth.ts) had no upper size bound on long-lived warm serverless instances.
- **What Changed / Fixed:**
  - [`src/db/migrate.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/migrate.ts#L17-L27): Added automatic preview-deploy safety guard skipping automatic DDL migrations when `VERCEL_ENV === "preview"` unless `VERCEL_RUN_PREVIEW_MIGRATIONS === "true"` (paired with an isolated Neon branch).
  - [`src/lib/auth.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/auth.ts#L16-L36): Added `setBoundedSessionCache()` (`MAX_SESSION_CACHE_ENTRIES = 1000`, pruning expired entries then oldest entries) so warm Vercel lambdas stay bounded under cookie/token floods.
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) Section 6 (**Vercel** row) and **Index `24`** after verifying prior Vercel blockers (`01`, `02`, `05`, `06`, `09`, `13`, `31`, `32`) are complete and only live Vercel env provisioning (`DATABASE_OPERATING_MODE=neon_primary`, `STORAGE_PROVIDER=r2`, `R2_*`, Neon URLs) + staging smoke test remain.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (`0` errors, exit `0`) and `VERCEL_ENV=preview npx tsx src/db/migrate.ts` cleanly logged skip notice and exited `0`.
- **Follow-Ups / Risks:** Set `DATABASE_OPERATING_MODE=neon_primary` and Cloudflare `R2_*` vars in Vercel Project Settings before first deploy. Next roadmap recommendation: **Phase 9 Index `41`** (Competitor-Inspired UI/UX Design System, Cards & Animations) — since **Index `23`** (Cloudflare Workers OpenNext rewrite) is major platform porting if Cloudflare isn't your primary host, and **Phase 3 (`10–12`, `14`)** awaits external credentials/decisions.

### [2026-12-30] — [ROADMAP Index `25`] — Render Web Service Blueprint (`render.yaml`)
- **Type:** `Config` | `Deployment`
- **Status:** 🔵 In Progress *(config & portable headers ready; pending live Render + R2 staging deploy)*
- **Problem:** No `render.yaml` Blueprint existed for deploying Bishnu Studio as a single Node.js Web Service on Render, and setting `NODE_ENV=production` during Render builds would skip `devDependencies` (`tsx`, TypeScript, Tailwind) and break `npm run db:migrate` / `next build`.
- **What Changed / Fixed:**
  - Created [`render.yaml`](file:///C:/dev/Antigravity/bishnu-studio/render.yaml) configured for Render Web Service (`runtime: node`, `NODE_VERSION: "22"` for native `globalThis.WebSocket` with `@neondatabase/serverless`, `buildCommand: npm ci --include=dev && npm run build`, `preDeployCommand: npm run db:migrate`, `startCommand: npm start`, `healthCheckPath: /api/health/db`, `DATABASE_OPERATING_MODE: neon_primary`, `STORAGE_PROVIDER: r2`, and `sync: false` for all secrets).
  - Verified [`next.config.mjs`](file:///C:/dev/Antigravity/bishnu-studio/next.config.mjs) already emits portable security headers (`CSP`, `HSTS`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`) on Render, Vercel, and local `next start`.
  - Verified [`src/app/api/health/db/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/health/db/route.ts) returns `200 healthy` / `503 unhealthy` with `dynamic = "force-dynamic"`.
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) Section 6 (**Render** row) and **Index `25`**.
- **New Features Added:** None.
- **Verification:** `render.yaml` key inspection + `npx tsc --noEmit` (`0` errors, exit `0`). *(Note: `vitest run` exited `1` with `ECONNREFUSED 127.0.0.1:5432` because Docker Desktop was stopped after the host restart; no TS/JS source files were modified.)*
- **Follow-Ups / Risks:** Start Docker Desktop before running `npm test` again. Supply real Neon, R2, and admin credentials in the Render Dashboard when running the first live Render staging deploy. Recommended next task: **Index `24`** (Vercel readiness & env/build command review) or **Phase 9 Index `41`** (UI/UX design system & animations).

### [2026-12-30] — [ROADMAP Index `16`] — Escape 9 JSX Entities & Complete ESLint Setup (`npm run lint` Exit `0`)
- **Type:** `Fix` | `Tooling`
- **Status:** 🟢 Verified
- **Problem:** After installing ESLint, `npm run lint` exited `1` due to 9 `react/no-unescaped-entities` errors across 4 TSX files.
- **What Changed / Fixed:**
  - Escaped apostrophes/quotes (`&apos;` / `&quot;`) in [`src/app/admin/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/orders/[id]/page.tsx), [`src/app/cart/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/cart/page.tsx), [`src/app/checkout/payment/[orderId]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/checkout/payment/[orderId]/page.tsx), and [`src/app/login/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/login/page.tsx).
- **New Features Added:** None.
- **Verification:** `npm run lint` exited **`0`** (`0` errors; non-blocking `@next/next/no-img-element` and `react-hooks/exhaustive-deps` warnings remain).
- **Follow-Ups / Risks:** Recommended next task: **Phase 9 Index `41`** (Competitor-inspired UI/UX Design System, Cards & Animations) or **Phase 6 Index `25`** (Render Web Service `render.yaml` / readiness) — note Phase 3 items **`10`, `11`, `12`, `14`** require owner provider credentials/decisions.

### [2026-12-29] — [ROADMAP Index `16`] — Install Next 14-Compatible ESLint Tooling (`npm run lint`)
- **Type:** `Config` | `Tooling`
- **Status:** 🔵 In Progress *(non-interactive `npm run lint` works; 9 `react/no-unescaped-entities` errors left to escape for exit `0`)*
- **Problem:** `npm run lint` previously prompted interactively because `eslint` and `eslint-config-next` were not installed and no `.eslintrc.json` existed (`.env.example` `ADMIN_EMAIL` typo was already fixed in **Index `13`**).
- **What Changed / Fixed:**
  - Installed `eslint@8.57.1` and `eslint-config-next@14.2.35` as `devDependencies`.
  - Created [`.eslintrc.json`](file:///C:/dev/Antigravity/bishnu-studio/.eslintrc.json) extending `next/core-web-vitals`.
- **New Features Added:** None.
- **Verification:** `npm run lint` runs non-interactively in `11s` (`LINT_EXIT=1` due to **9** existing `react/no-unescaped-entities` errors in `admin/orders/[id]/page.tsx`, `login/page.tsx`, and 2 other files).
- **Follow-Ups / Risks:** Escape those 9 JSX apostrophes/quotes to bring `npm run lint` to exit `0` and flip **Index `16`** to 🟢 Green.

### [2026-12-29] — [ROADMAP Index `13`] — Align Cloud Storage Env Variable Names (`STORAGE_PROVIDER` & `R2_*`)
- **Type:** `Config` | `Docs`
- **Status:** 🟢 Verified *(live R2 bucket credentials remain tracked under Index `14`)*
- **Problem:** `.env.example` and `.env.local` still used outdated `STORAGE_DRIVER` and `S3_*` variable names, while [`src/lib/storage/index.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/storage/index.ts) and [`src/lib/storage/r2-adapter.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/storage/r2-adapter.ts) read `STORAGE_PROVIDER`, `MAX_PROFILE_SIZE_MB`, and `R2_*`.
- **What Changed / Fixed:**
  - [`.env.example`](file:///C:/dev/Antigravity/bishnu-studio/.env.example): Replaced `STORAGE_DRIVER`/`S3_*` with exact `STORAGE_PROVIDER`, `LOCAL_UPLOAD_DIR`, `MAX_UPLOAD_SIZE_MB`, `MAX_PHOTO_SIZE_MB`, `MAX_PROFILE_SIZE_MB`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, and `R2_PUBLIC_BASE_URL` keys. Also fixed the `ADMIN_EMAIL` typo (`admin@gamil.com` → `admin@bishnustudio.com` from Index `16`).
  - `.env.local` (untracked, values never printed): Renamed `STORAGE_DRIVER=` → `STORAGE_PROVIDER=`.
  - Confirmed `README.md` already documents exact `STORAGE_PROVIDER` and `R2_*` names.
- **New Features Added:** None.
- **Verification:** `OLD_PLACEHOLDER_HITS=0`, `RENAMED_STORAGE_PROVIDER=True`, `npx vitest run tests/storage-cloud-and-local.test.ts tests/storage-pdf.test.ts` (**2/2** files, **20/20** tests passed, exit `0`).
- **Follow-Ups / Risks:** Live R2 bucket upload/download verification remains blocked on owner Cloudflare R2 credentials (**Index `14`**). Recommended next task: **Index `16`** (ESLint tooling setup so `npm run lint` exits `0` non-interactively) or **Phase 3 Index `10`/`11`/`12`** (requires external provider decisions/creds).

### [2026-12-29] — [ROADMAP Index `61`] — Harden `generateOrderReference()` Entropy Against Collisions
- **Type:** `Fix` | `Security`
- **Status:** 🟢 Verified
- **Problem:** `generateOrderReference()` in [`src/lib/utils.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/utils.ts#L28) generated only a 4-digit `Math.random()` suffix (`1000–9999`), causing `orders_order_reference_unique` collisions in [`tests/order-management-and-performance.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/order-management-and-performance.test.ts) and posing collision risk during busy months.
- **What Changed / Fixed:**
  - [`src/lib/utils.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/utils.ts#L28-L41): Switched to Web Crypto (`globalThis.crypto.getRandomValues`) with an 8-character unambiguous uppercase alphabet (`23456789ABCDEFGHJKLMNPQRSTUVWXYZ`), keeping the human-readable `BS-YYMM-XXXXXXXX` format (~1.1 trillion unique IDs/month) while staying compatible with browsers, Node.js, and Edge runtimes.
  - [`tests/orders.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/orders.test.ts#L24-L39): Updated regex validation and added a 10,000-reference zero-collision stress test.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors); `npx vitest run tests/orders.test.ts tests/order-management-and-performance.test.ts tests/cart-buynow-selection-services.test.ts tests/admin-and-addresses.test.ts` (**4/4** files, **36/36** tests passed, exit `0`).
- **Follow-Ups / Risks:** Recommended next task: **Index `13`** (Storage env alignment — `.env.example` / docs) or **Index `16`** (ESLint tooling & `.env.example` admin email typo).

### [2026-12-29] — [ROADMAP Index `67`] — Admin Dashboard, Notifications, DB Settings & `/developer` Polish
- **Type:** `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; live visual re-check queued in `CP-3`)*
- **Problem:** Minor layout/copy polish items logged in `CP-2`: tight `AMOUNT`/`STATUS` header gap, wrapped order refs, and clipped low-stock SKUs on `/admin`; multi-line `"Mark all as read (3)"` wrap on `/admin/notifications`; `"Authoritative DB: Local Po..."` truncation and low disabled `"Dry-Run Preview"` contrast on `/admin/settings/database`; stale SQLite/LibSQL stack copy on `/developer`.
- **What Changed / Fixed:**
  - [`src/app/admin/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/page.tsx#L148-L246): Added horizontal cell padding + `whitespace-nowrap` on *Recent Store Orders* headers/cells and `min-w-0 flex-1` + `truncate` on *Low Stock Warnings* text/SKU rows.
  - [`src/app/admin/notifications/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/notifications/page.tsx#L216-L224): Added `whitespace-nowrap shrink-0` to `"Mark all as read"`.
  - [`src/app/admin/settings/database/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/settings/database/page.tsx#L371-L378): Removed `truncate max-w-[130px]` on Authoritative DB label and improved disabled `"Dry-Run Preview"` contrast (`disabled:opacity-75`).
  - [`src/app/developer/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/developer/page.tsx#L255), [`src/lib/settings.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/settings.ts#L109), and local `bishnu_dev` `developer_profile` row `default`: Updated SQLite/LibSQL copy to **PostgreSQL & Drizzle ORM**.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); local DB update `UPDATED_DEV_PROFILE=default`.
- **Follow-Ups / Risks:** All 5 **`CP-2`** bugs (`63–67`) are now resolved! Recommended next task: **Index `61`** (`generateOrderReference()` entropy/collision fix, `Low`) or **Phase 3 Index `13`** (Storage env alignment).

### [2026-12-29] — [ROADMAP Index `66`] — Fix Signed-In Desktop Navbar Truncation & 2-Line Wrap (`1280x800`)
- **Type:** `Fix` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; live `1280x800` visual re-check queued in `CP-3`)*
- **Problem:** During `CP-2` Browser QA when signed in at `1280x800`, [`src/components/Navbar.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/Navbar.tsx) truncated `"Bishnu Studio"` to `"Bishnu Stu..."` and wrapped top desktop navigation links onto two lines.
- **What Changed / Fixed:**
  - [`src/components/Navbar.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/Navbar.tsx#L126-L173): Added `lg:gap-4`, `lg:flex-none lg:shrink-0`, `lg:max-w-[220px] xl:max-w-none`, and `lg:whitespace-nowrap` on the brand link; added `shrink-0` and `gap-0.5 xl:gap-1` on desktop `<nav>`; and added `whitespace-nowrap shrink-0` + responsive `px-2.5 xl:px-3.5` on every desktop nav link while preserving **Index `34`** mobile truncation guards below `lg`.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** Next roadmap task: **Index `67`**.

### [2026-12-29] — [ROADMAP Index `65`] — Format Payment Status Pills & Stock Spec Labels on `/admin/orders/[id]`
- **Type:** `Fix` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; live visual re-check queued in `CP-3`)*
- **Problem:** In `CP-2` Browser QA on `/admin/orders/[id]`, unverified orders displayed `"Payment: Pending_verification"` (raw underscore) and stock deduction metadata printed `"stock Deduction Status"`, `"stock Deducted At"`, and `"stock Deducted Quantity"`.
- **What Changed / Fixed:**
  - [`src/lib/utils.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/utils.ts#L201-L234): Added reusable `formatPaymentStatusLabel()` and `formatSpecKeyLabel()` helpers (camelCase + snake_case splitting with proper Title Case).
  - [`src/app/admin/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/orders/[id]/page.tsx): Replaced raw `order.paymentStatus` badges (lines 400, 609, 989) with `formatPaymentStatusLabel()` and replaced inline `key.replace(/([A-Z])/g, " $1")` (line 852) with `formatSpecKeyLabel(key)`.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** Next roadmap task: **Index `66`**.

### [2026-12-29] — [ROADMAP Index `64`] — Replace Broken Seeded Product Image (`404` / `ERR_BLOCKED_BY_ORB`)
- **Type:** `Fix` | `Database`
- **Status:** 🟢 Verified *(live network check queued in `CP-3`)*
- **Problem:** In `CP-2` Browser QA, `https://images.unsplash.com/photo-1624823183493-5f06121f1589?auto=format&fit=crop&w=600&q=80` (for `prod_07`, *SanDisk 64GB Ultra Dual USB 3.0 Flash Drive*) failed with HTTP `404` / `net::ERR_BLOCKED_BY_ORB` across `/`, `/shop`, and `/services/pvc-card`.
- **What Changed / Fixed:**
  - Verified HTTP `HEAD` status for all 7 unique seeded Unsplash URLs (`6` returned `200`, only `photo-1624823183493-5f06121f1589` returned `404`).
  - [`src/db/seed.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/seed.ts#L206-L210): Replaced the broken URL with local `/placeholder-product.svg`.
  - Updated `product_images` row `img_prod_07_0` in local `bishnu_dev` to `/placeholder-product.svg`.
- **New Features Added:** None.
- **Verification:** `STALE_URL_HITS=0`, DB update returned `[{"id":"img_prod_07_0","product_id":"prod_07","image_url":"/placeholder-product.svg"}]`, `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** If any production/staging Neon DB already ran the old seed, update `img_prod_07_0` there during deployment. Next roadmap task: **Index `65`**.

### [2026-12-29] — [ROADMAP Index `63`] — Fix Mobile Admin Navigation Drawer Left-Edge Clipping (`390x844`)
- **Type:** `Fix` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; live `390x844` visual re-check queued in `CP-3`)*
- **Problem:** During `CP-2` Browser QA on `390x844` mobile, opening `"Open Admin Menu"` in [`src/app/admin/layout.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/layout.tsx) showed the mobile drawer shifted past the left viewport edge (`"n Console"`, `"ATIONS"`), because the drawer stayed mounted at `-translate-x-full` with a `300ms` CSS transform transition (also leaving hidden nav links focusable in tab order).
- **What Changed / Fixed:**
  - [`src/app/admin/layout.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/layout.tsx): Conditionally mounted the mobile `<aside>` drawer when `{mobileOpen && ...}` directly at `fixed inset-y-0 left-0 w-72 max-w-[85vw]`, added `role="dialog"` and `aria-modal="true"`, and added `min-w-0 flex-1` + `truncate` on the drawer header brand block (`title={adminBrandName}`) and `shrink-0` on icon/close button.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** Re-verify visually in `CP-3` on `390x844` mobile. Next roadmap task: **Index `64`**.

### [2026-12-29] — [ROADMAP Index `44` (`CP-2`)] — Mandatory Mid-Roadmap Browser Checkpoint `CP-2` (Phases 2, 8 & 10)
- **Type:** `Audit` | `UI/UX` | `Security`
- **Status:** 🟢 Checkpoint Executed (`CP-2` recorded; 5 newly discovered UI/asset defects logged as `Indexes 63–67`)
- **Problem:** Verify all fixes from Phase 2 (`08–09`), Phase 8 (`34–40`), and Phase 10 (`45–59`) live in the built-in browser against `http://localhost:3000` (isolated local Docker PostgreSQL `bishnu_dev`), checking Desktop (`1280x800`), Mobile (`390x844`), Light/Dark modes, security headers/CSP/CSRF, console/network cleanliness, and end-to-end customer & admin flows. Also updated outdated assertion in [`tests/cart-gallery-tracking.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/cart-gallery-tracking.test.ts) line 303 to match Index `54`'s retail-aware timeline strings (`"Production Started"` / `"Order Preparation Started"`).
- **What Changed / Fixed:**
  - Updated [`tests/cart-gallery-tracking.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/cart-gallery-tracking.test.ts) so pre-check test suite reflects Index `54`.
  - Logged `CP-2` pass matrix & 5 newly found UI/asset issues as **Indexes `63–67`** in [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) and marked `CP-2 ✅` on Index `44`.
- **Verification Results:**
  - **Pre-Check Suite & Build:** `npm test` (`45/45` files, `456/456` tests passed, exit `0`) and `npm run build` (`Compiled successfully`, `60/60` static pages, `ƒ Middleware 26.9 kB`, exit `0`).
  - **Security & Health Smoke Check:** `/` (`200`), `/shop` (`200`), `/api/health/db` (`200`, `local-postgres`), CSRF cross-origin `POST /api/auth/logout` (`403`), SSR HTML has `"Bishnu Studio"` (`HAS_NEAR_NEAR=False`), and portable security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Content-Security-Policy`) verified on live responses.
  - **Built-in Browser QA (`CP-2`):**
    - *Verified Passing:* Mobile storefront navbar (`390x844`), `/shop` sort (`price_asc`) & `/shop/[id]/reviews` link, service option formatting & debounced quotes, `/forgot-password` `<h1>` & form `for`/`id`, `/developer` placeholder link cleanup, `/account/profile` Light/Dark contrast, landmark edit persistence, hard-reload persistent avatar upload (`qa_avatar.png`), `/account/security` Active Sessions (`Current Device`), `<ConfirmModal />` cancel order + retail timeline wording (`Order A`), UPI proof upload + timeline (`Order B`), `/admin` zero nested `<main>` & mobile bell badge unclipped, `/admin/analytics` `200`, `/admin/settings/database` (`Local PostgreSQL`), `/admin/settings/payments` + `/admin/payments/reconciliation` parity, `/admin/customers` role filtering, `/admin/orders/[id]` UPI proof verify (`qa_receipt.png` -> `paid`) & no duplicate recipient name, `/admin/pricing` base options & single-line `"ACTIVE IN CATALOG"`, `/admin/notifications` `/admin/payments` link & live bell badge decrement (`4` -> `3`), and `/admin/returns` empty state (`0` horizontal overflow). *(Note: `/admin/returns/[id]` settled dropdown state was not exercised live because `order_returns` had `0` rows in `bishnu_dev`; covered by unit tests.)*
    - *New Issues Logged (`Indexes 63–67`):* (63) Mobile admin navigation drawer left-edge clipping at `390x844`; (64) broken seeded external Unsplash product image (`404`/`ERR_BLOCKED_BY_ORB`); (65) raw `Pending_verification` & lowercase stock spec keys on `/admin/orders/[id]`; (66) signed-in `1280px` desktop navbar `"Bishnu Stu..."` truncation & 2-line wrap; (67) minor admin dashboard/notifications/DB-settings/developer polish items.
- **Follow-Ups / Risks:** Stop isolated dev server (`task-12717` killed cleanly). Recommend fixing quick `CP-2` UI/asset defects (`63–67` + `61`) cleanly next, OR proceeding to Phase 3 Cloud Integrations (`13` / `10–12`).

### [2026-12-29] — [ROADMAP Index `58`] — Mobile Admin Bell Badge Clipping & Returns Badge Polish
- **Type:** `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; `390x844` visual check queued in `CP-2`)*
- **Problem:** On `390x844` mobile admin views, the red unread bell badge risked clipping near the header edge; `/admin/returns` status badges could wrap onto two lines and printed raw enum strings.
- **What Changed / Fixed:**
  - [`src/app/admin/layout.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/layout.tsx): Added `min-w-0 flex-1` + `truncate` on the mobile brand block and `shrink-0 pr-0.5` + `overflow-visible` around `NotificationBell`.
  - [`src/components/NotificationBell.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/NotificationBell.tsx): Pulled the unread count badge slightly inward (`-top-0.5 -right-0.5 z-10 ring-2 pointer-events-none`) so it never clips or intercepts clicks.
  - [`src/app/admin/returns/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/returns/page.tsx): Added `whitespace-nowrap` to Physical & Refund status badges and mapped labels via `PHYSICAL_STATUS_LABELS` and `REFUND_STATUS_LABELS`.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** Phase 10 is now **15/15 Green**! Run **Browser Checkpoint `CP-2`** next to visually verify all Phase 2, 7, 8, and 10 fixes in the built-in browser.

### [2026-12-29] — [ROADMAP Index `57`] — Clarify `/admin/pricing` Selector Options & Single-Line Badge
- **Type:** `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; live check queued in `CP-2`)*
- **Problem:** Document Printing selector options (`A4`, `Legal`, `A3`, etc.) displayed `"Price record not initialized"` warnings in `/admin/pricing`, and the `"Active in Catalog"` badge wrapped onto 2 lines.
- **What Changed / Fixed:**
  - [`src/app/admin/pricing/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/pricing/page.tsx): Distinguished `document_print` selector options (`paper_size`, `size`, `print_mode`, `sides`) with an informational `"Base selector option — priced via combination rate rows"` badge (preserving warnings for genuinely missing rate rows) and added `whitespace-nowrap shrink-0` to `"Active in Catalog"`.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** Confirm clean `/admin/pricing` rendering in Browser Checkpoint `CP-2`. Checkout pricing formulas untouched.

### [2026-12-29] — [ROADMAP Index `56`] — Payment QR Mode Enum & Active Account Sync Fix
- **Type:** `Fix` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; live check queued in `CP-2`)*
- **Problem:** `/admin/settings/payments` used `"generated"` instead of the canonical `"generated_upi_id"` enum, causing the preview card to falsely show `"Mode: Uploaded Image"` while `/admin/payments/reconciliation` showed `"Dynamic Amount QR"`; saving settings without changing `upiId` also left the active `shopUpiAccounts` row stale.
- **What Changed / Fixed:**
  - [`src/app/admin/settings/payments/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/settings/payments/page.tsx): Replaced `"generated"` with canonical `"generated_upi_id"` and aligned preview labels (`"Dynamic Amount QR"` / `"Custom Standee QR"`).
  - [`src/app/api/admin/settings/payments/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/settings/payments/route.ts): Synchronized `merchantName`, `qrMode`, `uploadedQrImageUrl`, and `paymentInstructions` onto the active `shopUpiAccounts` row when `upiId` stays unchanged.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** Confirm `/admin/settings/payments`, `/admin/payments/reconciliation`, and `/checkout/payment/[orderId]` display matching QR modes in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `55`] — Reusable ConfirmModal, Profile Loading Gate & Contrast Polish
- **Type:** `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; live modal & Light/Dark contrast check queued in `CP-2`)*
- **Problem:** Cancel Order, Approve Refund, Record Payout Initiated, and Archive/Unarchive used native browser `confirm()` dialogs; `/account/profile` flashed `"Please log in..."` during session hydration; Full Name input and disabled sync button had weak Light Mode contrast; `/forgot-password` lacked an `<h1>`; DB Role subtitle truncated.
- **What Changed / Fixed:**
  - Created [`src/components/ui/ConfirmModal.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/ui/ConfirmModal.tsx) with accessible dialog attributes, loading spinner, and `danger`/`warning`/`primary` variants.
  - Replaced all native `confirm()` dialogs in [`src/app/account/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/orders/[id]/page.tsx) and [`src/app/admin/returns/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/returns/[id]/page.tsx) with `<ConfirmModal />`.
  - Gated `/account/profile` unauthenticated message behind `!authLoading` and sharpened Full Name input text contrast in [`src/app/account/profile/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/profile/page.tsx).
  - Promoted `/forgot-password` main heading from `<h2>` to `<h1>` in [`src/app/forgot-password/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/forgot-password/page.tsx).
  - Improved disabled button contrast (`disabled:bg-slate-200 disabled:text-slate-600`) and unwrapped the Role subtitle in [`src/app/admin/settings/database/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/settings/database/page.tsx).
- **New Features Added:** Reusable `<ConfirmModal />` component.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** Confirm zero native `confirm()` popups, zero auth flash, and sharp Light/Dark contrast in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `54`] — Operational Copy, Dynamic Counter/Payee Branding & Return Audit Type
- **Type:** `Fix` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `2/2` suites / `24/24` tests passed; live copy check queued in `CP-2`)*
- **Problem:** `/admin/returns/[id]` displayed raw `received_at_studio` and `refundStatus` enums; retail orders displayed `"Print Room Processing Started"` and `"In Print Room"`; paid UPI banner said `"Order processing is underway."` even after delivery/cancellation; `/account/orders/[id]` hardcoded Store Collection address/hours; `/checkout/payment/[orderId]` hardcoded `"Bishnu Studio"`; `/admin` showed raw `pending_verification`; and `return_status_updated` audited under `entityType: "order"`. (`"Near Near"` and `"1 page"` grammar were already resolved in Indexes `38` & `37`.)
- **What Changed / Fixed:**
  - [`src/app/admin/returns/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/returns/[id]/page.tsx): Mapped Physical & Refund header badges via `PHYSICAL_STATUS_LABELS` and `REFUND_STATUS_LABELS` (preserving underlying DB enums).
  - [`src/lib/audit.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/audit.ts) & [`src/app/api/returns/[id]/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/returns/[id]/route.ts): Added `"return"` to `LogAuditEventParams.entityType` and logged `return_status_updated` with `entityType: "return"` and `entityId: id`.
  - [`src/app/account/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/orders/[id]/page.tsx): Used retail-aware `"Order Preparation Started"` vs `"Production Started"` copy, updated paid UPI banner wording for `completed` and `cancelled` orders, and switched Store Collection Counter to live `useShopSettings()` + `formatLandmark()`.
  - [`src/app/account/orders/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/orders/page.tsx): Replaced `"In Print Room"` badge with `"Processing"`.
  - [`src/app/checkout/payment/[orderId]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/checkout/payment/[orderId]/page.tsx): Replaced hardcoded `"Bishnu Studio"` strings with `shop.shopName` / `config.merchantName`.
  - [`src/app/admin/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/page.tsx): Formatted `paymentStatus` by replacing underscores with spaces.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npx vitest run tests/unified-return-refund-timeline.test.ts tests/payment-and-timeline.test.ts` (`2/2 files, 24/24 tests passed`).
- **Follow-Ups / Risks:** Confirm clean copy on retail vs print orders, delivered paid banner, dynamic store counter/payee, and return audit entries in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `53`] — Activity Timeline Spacing & Customer Active Sessions Management
- **Type:** `UI/UX` | `Feature` | `Security`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `account-sessions-api.test.ts` 2/2 passed; live visual check queued in `CP-2`)*
- **Problem:** Circular timeline icons in `/account/orders/[id]` touched/overlapped event headings (`pl-6` matched `-left-6 w-6`); `/account/security` lacked an Active Sessions list & revoke UI and briefly flashed `"Authentication Required"` during session hydration.
- **What Changed / Fixed:**
  - [`src/app/account/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/orders/[id]/page.tsx): Updated Chronological Activity History spacing to `pl-10 before:left-[11px]` and icon marker positioning to `-left-10`, providing a clean `16px` gap with the vertical connector centered behind the `24px` circle.
  - [`src/app/api/account/sessions/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/account/sessions/route.ts): Added `GET` (returning only `{ id, userAgent, ipAddress, lastActiveAt, createdAt, isCurrent }` — never `sessionToken`) and `DELETE` (`mode=others` or `sessionId` scoped strictly to `auth.user.id`, blocking self-revoke `400` and cross-user revoke `404`, calling `clearSessionMemoryCache()`).
  - [`src/app/account/security/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/security/page.tsx): Added loading skeleton while `authLoading` is active and an **Active Sessions & Devices** card with `"Current Device"` badge, per-session `"Revoke"`, and `"Sign Out Other Devices"`.
  - Added [`tests/account-sessions-api.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/account-sessions-api.test.ts).
- **New Features Added:** Customer-facing Active Sessions list and remote device revocation (`/api/account/sessions` + `/account/security`).
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npx vitest run tests/account-sessions-api.test.ts` (2/2 passed).
- **Follow-Ups / Risks:** Confirm zero timeline overlap on Light/Dark/Mobile and test live multi-device revocation in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `52`] — Avatar Session Cache Eviction, Address Edit Fixes & Ownership Guard
- **Type:** `Fix` | `Security` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `profile-and-security.test.ts` 11/11 passed; live hard-reload check queued in `CP-2`)*
- **Problem:** Uploading or removing an avatar returned `200` while `/api/auth/me` served a stale cached user (`avatarUrl: null`) for up to 30s; address edit modal could reject formatted phone numbers without visible error feedback or success banner; and `PUT /api/auth/profile` updated `userAddresses` by `id` without verifying `userId` ownership.
- **What Changed / Fixed:**
  - [`src/app/api/account/avatar/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/account/avatar/route.ts), [`src/app/api/auth/profile/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/auth/profile/route.ts), [`src/app/api/auth/otp/verify/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/auth/otp/verify/route.ts): Called `clearSessionMemoryCache()` immediately after DB user updates (`avatarUrl`, `fullName`, `passwordHash`, `isEmailVerified`, `isPhoneVerified`).
  - [`src/app/api/auth/profile/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/auth/profile/route.ts) & [`src/app/api/account/addresses/[id]/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/account/addresses/[id]/route.ts): Added explicit `and(eq(userAddresses.id, ...), eq(userAddresses.userId, auth.user.id))` ownership guards on address `UPDATE`/`DELETE`/re-select queries (prevents IDOR in `/api/auth/profile`).
  - [`src/app/account/profile/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/profile/page.tsx): Normalized phone (`+91`/spaces) and PIN digits when opening/submitting the address modal, added `max-h-[90vh] overflow-y-auto` so modal validation errors and buttons stay reachable, added explicit success banner feedback after saving/editing addresses, and switched post-mutation refreshes to `refreshUser(true)`.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npx vitest run tests/profile-and-security.test.ts` (11/11 passed).
- **Follow-Ups / Risks:** Confirm avatar upload survives immediate hard reload and address landmark edit persists in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `51`] — Admin Shell Polish, Notification Routing & Live Bell Sync
- **Type:** `Fix` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `admin-notifications-and-payment-methods.test.ts` 25/25 passed; live browser check queued in `CP-2`)*
- **Problem:** Admin payment alerts routed to `/admin/payments/reconciliation` instead of `/admin/payments`; marking notifications read/deleted left stale badge counts on Navbar/Sidebar bells until reload; parent sidebar links double-highlighted on nested routes; admin layout nested a second `<main>` inside `RootLayout`; and the expanded sidebar header truncated `"Admin Console"` / brand text at `1280px`.
- **What Changed / Fixed:**
  - [`src/lib/notifications.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/notifications.ts): Routed admin `payment` notifications to `/admin/payments`.
  - [`src/components/NotificationBell.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/NotificationBell.tsx): Added `notifyNotificationsUpdated(scope)` and subscribed mounted bells to the `notifications:updated` window event for instant cache invalidation and badge refresh.
  - [`src/app/account/notifications/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/notifications/page.tsx) & [`src/app/admin/notifications/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/notifications/page.tsx): Triggered `notifyNotificationsUpdated()` after mark-read, mark-all-read, and delete actions.
  - [`src/app/admin/layout.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/layout.tsx): Used exact path matching for parent routes (`/admin`, `/admin/orders`, `/admin/payments`, `/admin/customers`, `/admin/settings`), replaced nested `<main>` with `<div>`, and moved sidebar action buttons onto a second row so `"Admin Console"` and brand text display cleanly without truncation.
- **New Features Added:** Real-time cross-component `notifications:updated` bell synchronization.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npx vitest run tests/admin-notifications-and-payment-methods.test.ts` (25/25 passed).
- **Follow-Ups / Risks:** Confirm instant bell count updates, single sidebar active state, payment alert routing, and sidebar header fit in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `50`] — Admin Table Width Optimization, Customer Role Filter & Server Pagination
- **Type:** `Fix` | `Performance` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `3/3` suites / `45/45` tests passed; `1280x800` visual fit check queued in `CP-2`)*
- **Problem:** At `1280px` desktop viewport, `/admin/orders`, `/admin/products`, `/admin/customers`, `/admin/reviews`, and `/admin/payments` overflowed horizontally; `/admin/customers` mixed `admin` accounts into Customer Directory and fetched unpaginated rows; `/admin/payments/reconciliation` rendered 200+ unpaginated receiving accounts and `<select>` options.
- **What Changed / Fixed:**
  - [`src/app/api/admin/customers/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/customers/route.ts): Enforced `eq(users.role, "customer")`, added server-side `page`, `limit` (default 20), `search` (`ilike`), and `status` filtering, scoped `orders` aggregate queries strictly to paged customer IDs, and returned `pendingAppealsCount` + `pagination`.
  - [`src/app/api/admin/payments/reconciliation/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/payments/reconciliation/route.ts): Added server-side pagination for receiving accounts (`accountPage`, `accountLimit=10`, `accountsPagination`) and capped `accountOptions` to 50 recent/active accounts.
  - [`src/app/admin/customers/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/customers/page.tsx) & [`src/app/admin/payments/reconciliation/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/payments/reconciliation/page.tsx): Wired pagination bars and debounced search; tightened table cell padding and email wrapping.
  - [`src/app/admin/orders/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/orders/page.tsx), [`src/app/admin/products/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/products/page.tsx), [`src/app/admin/payments/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/payments/page.tsx), [`src/app/admin/reviews/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/reviews/page.tsx): Reduced horizontal padding, stacked date/time onto 2 compact lines on Orders, converted filter tabs to `flex-wrap` on Payments, and constrained column max-widths so desktop tables fit inside `1280x800` cleanly.
  - Added [`tests/admin-customers-and-reconciliation-pagination.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/admin-customers-and-reconciliation-pagination.test.ts).
- **New Features Added:** Server-side pagination and search/status filtering on `/admin/customers` and paginated receiving accounts history on `/admin/payments/reconciliation`.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npx vitest run tests/admin-customers-and-reconciliation-pagination.test.ts tests/orders-fit-pagination-inventory-products.test.ts tests/upi-history-and-developer-credits.test.ts` (`3/3 files, 45/45 tests passed`).
- **Follow-Ups / Risks:** Confirm zero horizontal scrollbars across all admin tables at `1280x800` in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `49`] — Admin Order Detail Screenshot Mapping, Formatting & Safe Tracking Preview
- **Type:** `Fix` | `Security` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `payment-and-timeline.test.ts` 12/12 passed; live browser check queued in `CP-2`)*
- **Problem:** On `/admin/orders/[id]`, payment claim cards showed `"No screenshot attached"` because the API did not map `screenshotUrl`/`screenshotFileId` to `paymentProofUrl`; raw `stockDeductionStatus` and epoch `stockDeductedAt` appeared in specs; shipping address repeated the customer name; timeline/notifications printed raw `"ready for collection"` on Home Delivery orders; emails truncated; and the client `"Test Link"` preview rendered arbitrary `href` schemes (such as `javascript:`).
- **What Changed / Fixed:**
  - [`src/app/api/orders/[id]/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/orders/[id]/route.ts): Mapped `paymentProofUrl` (`screenshotUrl || /api/files/download/${screenshotFileId}`) and `amountClaimed` on returned `paymentSubmissions`, and switched timeline/notification status labels to `getCustomerFulfillmentLabel()`.
  - [`src/app/admin/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/orders/[id]/page.tsx): Resolved proof screenshot URLs from `paymentProofUrl`/`screenshotUrl`/`screenshotFileId`, formatted `stockDeductionStatus`, `stockDeductedAt`, and option keys cleanly, removed the duplicate recipient name line (and formatted landmarks via `formatLandmark()`), wrapped full email addresses with `break-all`, rendered fulfillment-aware timeline labels, and restricted the `"Test Link"` preview `<a>` tag to validated `http:`/`https:` URLs only.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npx vitest run tests/payment-and-timeline.test.ts` (12/12 passed).
- **Follow-Ups / Risks:** Verify screenshot preview, formatted dates, Home Delivery labels, and blocked `javascript:` preview in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `48`] — Exclude Cancelled Orders from Service Queues & Format Labels
- **Type:** `Fix` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; live browser check queued in `CP-2`)*
- **Problem:** Cancelled orders stayed in active service queues (`Pending Runs`) with active print status controls, and queues displayed raw lowercase config keys (`aadhaar`, etc.) and missed config key aliases (`printMode`/`sides`/`photoFinish`/`laminationSize`).
- **What Changed / Fixed:**
  - [`src/app/api/admin/queues/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/queues/route.ts): Allowlisted queue `type` values and excluded `orders.orderStatus = 'cancelled'` by default (opt-in `?includeCancelled=true`).
  - [`src/app/admin/orders/pvc/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/orders/pvc/page.tsx): Formatted `documentType` with `formatServiceOptionLabel()`, used `formatCountLabel()` for card counts, normalized filter aliases (`dl`/`voter`/`ration`), and excluded cancelled orders from header stats.
  - [`src/app/admin/orders/documents/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/orders/documents/page.tsx), [`src/app/admin/orders/photos/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/orders/photos/page.tsx), and [`src/app/admin/orders/lamination/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/orders/lamination/page.tsx): Formatted labels and singular/plural counts with the shared helpers and aligned config key aliases (`printMode`/`printColor`, `sides`/`printSide`, `photoFinish`/`paperFinish`, `laminationSize`/`sheetSize`).
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** Confirm cancelled orders no longer show in `Pending Runs` and labels render cleanly across all 4 queue views in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `47`] — Refund Settlement Dropdown Lock & Private Receipt Upload
- **Type:** `Fix` | `UI/UX` | `Security`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `unified-return-refund-timeline.test.ts` 12/12 passed; live browser check queued in `CP-2`)*
- **Problem:** On `/admin/returns/[id]`, once a refund was settled (`paid`), the settlement `<select>` stayed enabled and fell back to `"Disputed by Customer"` because `paid` was missing from the option list; `pending_payout` duplicated `"Awaiting Payout Execution"`; payout proof inputs only accepted `type="url"` strings with no file upload.
- **What Changed / Fixed:**
  - [`src/app/admin/returns/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/returns/[id]/page.tsx): Added `"Paid & Settled (Completed)"` option and locked/disabled the settlement `<select>` once `refundStatus === "paid"` (unless admin override is enabled); deduplicated legacy `pending_payout` and `failed` aliases (shown only when a record already holds them); changed proof inputs to `type="text"` and added private receipt upload (`<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf">` → `POST /api/files/upload` with `category: "payment_proof"`) inside both the inline form and `Confirm Refund Paid` modal.
  - [`src/app/api/returns/[id]/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/returns/[id]/route.ts): When `refundProofUrl` matches `/api/files/download/[fileId]`, linked `orderFiles.orderId = existingReturn.orderId` inside the transaction (only when currently unset or matching this order) so both admin/staff and the owning customer can view the private receipt while blocking other customers (`403`).
- **New Features Added:** Direct private refund payout receipt upload in `/admin/returns/[id]`.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npx vitest run tests/unified-return-refund-timeline.test.ts` (12/12 passed).
- **Follow-Ups / Risks:** Visually verify locked `Paid` dropdown and receipt upload flow in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `39`] — Auth Form Accessibility & `/developer` Placeholder Cleanup
- **Type:** `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors; live DOM/autofill check queued in `CP-2`)*
- **Problem:** Auth and appeal forms (`/login`, `/register`, `/forgot-password`, `/blocked`) lacked linked `htmlFor`/`id`/`name`/`autoComplete` attributes; `/developer` rendered placeholder URLs (`example.com`, bare `github.com`/`linkedin.com`) and stale default project dates.
- **What Changed / Fixed:**
  - Linked `htmlFor`, `id`, `name`, and `autoComplete` attributes across [`src/app/login/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/login/page.tsx), [`src/app/register/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/register/page.tsx) (plus `aria-label` on compact optional address fields), [`src/app/forgot-password/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/forgot-password/page.tsx), and [`src/app/blocked/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/blocked/page.tsx).
  - Added `getSafeExternalProfileUrl()` in [`src/app/developer/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/developer/page.tsx) to hide `example.com` and root-only `github.com`/`linkedin.com` links.
  - Cleared placeholder URLs and stale default dates in `DEFAULT_DEVELOPER_PROFILE` inside [`src/lib/settings.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/settings.ts).
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`).
- **Follow-Ups / Risks:** Verify label/autofill attributes and clean `/developer` links in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `38`] — SSR Shop Settings Provider, `Near Near` Fix & Dynamic Store Branding
- **Type:** `Fix` | `Performance` | `UI/UX`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `shop-settings-ssr-and-utils.test.ts` 4/4 passed, `npm run build` exited 0; live reload & network-tab check queued in `CP-2`)*
- **Problem:** Client components (`Navbar`, `Footer`, `/contact`, `/checkout`, `/admin/layout`) fetched `/api/settings/shop` after SSR, causing hydration flashes and `net::ERR_ABORTED` noise; StrictMode double-mounted `/shop` without request deduplication; landmark renderers prepended `Near ` unconditionally (`"Near Near Town Hall..."`); `/privacy`, `/terms`, `/developer`, `/login`, `/register`, `/blocked`, `/shop`, and `/cart` hardcoded `"Bishnu Studio"`.
- **What Changed / Fixed:**
  - Created [`src/context/ShopSettingsContext.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/context/ShopSettingsContext.tsx) (`ShopSettingsProvider`, `useShopSettings`) and expanded [`src/lib/public-settings.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/public-settings.ts) (`PublicShopSettings`, `normalizePublicShopSettings`, `fetchPublicShopSettings`).
  - Added `getShopSettingsWithMeta()` and `safeRevalidateShopRoutes()` in [`src/lib/settings.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/settings.ts) (so admin settings/UPI updates invalidate Next.js layout/page caches), and `getPublicShopSettingsSSR()` in [`src/lib/business.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/business.ts).
  - Updated [`src/app/layout.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/layout.tsx) to load SSR settings (`generateMetadata` + `<ShopSettingsProvider>`), eliminating client mount `/api/settings/shop` requests when DB-backed SSR loaded.
  - Added `formatLandmark()` in [`src/lib/utils.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/utils.ts) and applied it across [`src/app/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/page.tsx), [`src/components/Footer.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/Footer.tsx), [`src/app/contact/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/contact/page.tsx), [`src/app/privacy/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/privacy/page.tsx), [`src/app/checkout/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/checkout/page.tsx), [`src/app/account/orders/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/orders/[id]/page.tsx), [`src/app/account/profile/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/account/profile/page.tsx), and [`src/app/admin/customers/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/customers/[id]/page.tsx).
  - Replaced hardcoded `"Bishnu Studio"` brand copy with dynamic `shop.shopName` across `Navbar`, `Footer`, `/`, `/privacy` (plus dark-mode parity), `/terms` (plus dark-mode parity), `/developer`, `/contact`, `/login`, `/register`, `/blocked`, `/shop`, `/shop/[id]`, `/shop/[id]/reviews`, `/cart`, `/checkout`, and `/admin/layout`.
  - Deduplicated simultaneous `/api/products` fetches in [`src/app/shop/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/page.tsx) and shortened `/api/settings/shop` CDN `s-maxage` from 300s to 60s.
  - Added [`tests/shop-settings-ssr-and-utils.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/shop-settings-ssr-and-utils.test.ts).
- **New Features Added:** Root SSR `ShopSettingsProvider`, automatic layout cache revalidation on shop/UPI updates, and `formatLandmark()` deduplication helper.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npx vitest run tests/shop-settings-ssr-and-utils.test.ts` (4/4 passed); `npm run build` (`Compiled successfully`, `60/60` static pages, `ƒ Middleware 26.9 kB`, exit `0`).
- **Follow-Ups / Risks:** Verify zero hydration flash, zero redundant `/api/settings/shop` requests, clean landmark formatting, and dynamic brand labels in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `37`] — Service Calculator Labels, Grammar & Debounced Pricing
- **Type:** `UI/UX` | `Fix` | `Performance`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `npm run build` exited 0; live visual/network check queued in `CP-2`)*
- **Problem:** `/services/pvc-card` and `/services/photo-printing` displayed raw lowercase option keys (`aadhaar`, `4x6`, `glossy`) in Price Summary; `/services/lamination` always pluralized `"1 sheets"`; all 4 service calculators fired un-debounced `POST /api/pricing/calculate` calls on every change and flashed `"..."` during loading.
- **What Changed / Fixed:**
  - [`src/lib/utils.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/utils.ts): Added `formatServiceOptionLabel()` (covering PVC document types, photo sizes, photo finishes, and lamination sizes) and `formatCountLabel()` for singular/plural formatting.
  - [`src/app/services/pvc-card/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/services/pvc-card/page.tsx), [`src/app/services/photo-printing/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/services/photo-printing/page.tsx), [`src/app/services/lamination/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/services/lamination/page.tsx), [`src/app/services/document-printing/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/services/document-printing/page.tsx): Replaced raw keys and hardcoded plurals with the shared helpers (in both Price Summary and cart/direct-order descriptions); wrapped `POST /api/pricing/calculate` in a `220ms` debounce with `AbortController` (ignoring `AbortError`); replaced `"..."` flicker with dimmed previous total (`opacity-60`) and `"Updating quote..."` caption.
- **New Features Added:** Shared `formatServiceOptionLabel` and `formatCountLabel` utilities.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npm run build` (`Compiled successfully`, `60/60` static pages, `ƒ Middleware 26.9 kB`, exit `0`).
- **Follow-Ups / Risks:** Confirm human-readable labels, singular/plural grammar, and reduced pricing requests while typing in Browser Checkpoint `CP-2`. Server-side pricing remains authoritative at checkout.

### [2026-12-29] — [ROADMAP Index `36`] — Catalog Sorting, Reviews Link & Mobile Category Pill Cue
- **Type:** `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `npm run build` exited 0; live visual check queued in `CP-2`)*
- **Problem:** `/shop` lacked a sorting dropdown and mobile category pills clipped at the right edge with no scroll hint; `/shop/[id]` showed ratings summary without a direct link to `/shop/[id]/reviews`.
- **What Changed / Fixed:**
  - [`src/app/api/products/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/products/route.ts): Added server-side allowlisted `sort` query parameter (`featured`, `price_asc`, `price_desc`, `newest`, `name_asc`) using Drizzle `asc`/`desc` expressions and `sql\`coalesce(${products.discountedPrice}, ${products.price})\`` to prevent unsafe ordering inputs.
  - [`src/app/shop/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/page.tsx): Added `sortBy` state and `<select id="shop-sort-select">` wired to `/api/products?sort=...`; wrapped mobile category pills in a horizontal snap-scroll container with a right-edge gradient fade hint (`md:hidden`).
  - [`src/app/shop/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/[id]/page.tsx): Added `<Link href="/shop/${product.id}/reviews">View All Reviews</Link>` inside the header ratings summary below the product title.
- **New Features Added:** Server-allowlisted catalog sorting on `/shop` and direct `"View All Reviews"` navigation from `/shop/[id]`.
- **Verification:** `npx tsc --noEmit` (0 errors, exit `0`); `npm run build` (`Compiled successfully`, `60/60` static pages, `ƒ Middleware 26.9 kB`, exit `0`).
- **Follow-Ups / Risks:** Visually verify sort reordering, mobile pill scroll cue at `390px`, and `/shop/[id]/reviews` link in Browser Checkpoint `CP-2`.

### [2026-12-29] — [ROADMAP Index `35`] — Local Product Image Placeholder & Lightbox `z-index` Fix
- **Type:** `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `npm run build` exited 0; live visual check queued in `CP-2`)*
- **Problem:** Missing `/placeholder-product.png` returned `404`; `/shop/[id]`, `/shop/[id]/reviews`, and `/admin/products` fell back to external Unsplash URLs; the gallery fullscreen button rendered on placeholders and the lightbox modal used `z-50`.
- **What Changed / Fixed:**
  - Added local [`public/placeholder-product.svg`](file:///C:/dev/Antigravity/bishnu-studio/public/placeholder-product.svg) (zero external requests, clean dark card preview).
  - Updated [`src/app/api/products/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/products/route.ts), [`src/app/api/products/[id]/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/products/[id]/route.ts), [`src/app/shop/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/page.tsx), [`src/app/shop/[id]/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/[id]/page.tsx), [`src/app/shop/[id]/reviews/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/shop/[id]/reviews/page.tsx), and [`src/app/admin/products/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/products/page.tsx) to use `/placeholder-product.svg` with loop-safe `onError` handlers and zero external Unsplash fallback URLs.
  - On `/shop/[id]`, hid the fullscreen lightbox button when displaying the placeholder and raised the lightbox modal overlay to `z-[100]` (controls `z-[110]`).
- **New Features Added:** Local `public/placeholder-product.svg` fallback asset.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npm run build` — **PASS (`Compiled successfully`, `60/60` static pages, exit `0`)**.
- **Follow-Ups / Risks:** Next step is **Index `36`** (add server-allowlisted sorting on `/shop`, `"View All Reviews"` link on `/shop/[id]`, and cleaner mobile category pill scroll hint).

### [2026-12-29] — [ROADMAP Index `34`] — Fixed Mobile Navbar Horizontal Overflow & Long Brand Truncation
- **Type:** `UI/UX` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `npm run build` exited 0; live visual check with long store name queued in `CP-2`)*
- **Problem:** Long custom store names (e.g., `"Bishnu Studio & Cyber Hub"`) overflowed the mobile navbar at `360px`–`390px` width, clipping the Sign In icon and pushing the hamburger menu off-screen.
- **What Changed / Fixed:**
  - Updated [`src/components/Navbar.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/components/Navbar.tsx): replaced `shrink-0` with `min-w-0 flex-1 lg:flex-initial` on the brand `<Link>`, constrained brand text width (`max-w-[165px] sm:max-w-[260px] lg:max-w-none`), switched the inner brand `<span>` from `flex` to `block truncate` with `title={shopBrand.shopName}`, tightened mobile theme/cart button padding (`p-1.5 sm:p-2`), and added `min-w-0` + `truncate` inside the mobile drawer header.
- **New Features Added:** None.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npm run build` — **PASS (`Compiled successfully`, `60/60` static pages, exit `0`)**.
- **Follow-Ups / Risks:** Next step is **Index `35`** (Broken product placeholders `/placeholder-product.png`, hidden empty gallery image, fullscreen modal `z-index` below navbar, and external Unsplash fallback on `/shop/[id]/reviews`).

### [2026-12-29] — [ROADMAP Index `32`] — Portable Security Headers, CSRF Origin Middleware & Full Phase 7 Secure Rebuild
- **Type:** `Security` | `Config` | `Audit`
- **Status:** 🟢 Verified *(Secret scan clean, `tsc --noEmit` 0 errors, `42/42` test suites / `448/448` tests, and `npm run build` exited 0; `npm audit` findings logged as `Index 62`)*
- **Problem:** Security headers were defined only in `vercel.json` (absent on Render, Cloudflare, and local `next start`), lacked `Content-Security-Policy`, `Strict-Transport-Security`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy`, and no `src/middleware.ts` checked `Origin`/`Referer` on state-changing `/api/*` requests.
- **What Changed / Fixed:**
  - Updated [`next.config.mjs`](file:///C:/dev/Antigravity/bishnu-studio/next.config.mjs): added portable `async headers()` emitting `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control`, `Cross-Origin-Opener-Policy`, prod-only `Strict-Transport-Security`, and `Content-Security-Policy` (allowing Next hydration, inline styles, QR `data:` URIs, `blob:` previews, `images.unsplash.com`, configured `R2_PUBLIC_BASE_URL`, and `ALLOWED_IMAGE_HOSTS`, omitting `'unsafe-eval'` in prod).
  - Simplified [`vercel.json`](file:///C:/dev/Antigravity/bishnu-studio/vercel.json) to remove duplicate header block (single source of truth in `next.config.mjs`).
  - Created [`src/middleware.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/middleware.ts) (`matcher: ["/api/:path*"]`) rejecting cross-origin `POST`/`PUT`/`PATCH`/`DELETE` requests with HTTP `403` (allowing same-origin, safe `GET`/`HEAD`/`OPTIONS`, requests without `Origin`/`Referer`, and `/api/webhooks/` prefix).
  - Added [`tests/middleware-and-headers.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/middleware-and-headers.test.ts) (5 tests covering same-origin allow, cross-origin `403` across all mutating methods, cross-origin `Referer` `403`, webhook exemption, and `next.config.mjs` header assertions).
- **New Features Added:** Portable multi-platform HTTP security headers + API CSRF Origin middleware.
- **Verification:**
  - Tracked sensitive file check & regex secret scan across `src/` and `scripts/` — **0 hits**.
  - `npm audit --omit=dev` — triaged 5 advisories (`next`, `postcss`, `drizzle-orm`, `zod`, `ws`); avoided blind `--force` breaking upgrades and logged as **`ROADMAP` Index `62`**.
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npm test` — **42/42 test files, 448/448 tests PASSED (`38.02s`, exit `0`)** on `bishnu_test`.
  - `npm run build` — **PASS (`Compiled successfully`, `60/60` static pages, `ƒ Middleware 26.9 kB`, exit `0`)**.
- **Follow-Ups / Risks:** **Phase 7 (`26–33`) is now 8/8 Green!** Live CSP browser check (Light & Dark themes + checkout QR) is queued in **`CP-2`**. Next step is **Index `34`** (Mobile Navbar Overflow bug — starting **Phase 8 Browser QA Fixes**!).

### [2026-12-29] — [ROADMAP Index `31`] — Trusted `getClientIp()` & Edge-Safe Pluggable Rate Limiter
- **Type:** `Security` | `Performance` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `2/2` suites / `10/10` tests, and `npm run build` exited 0)*
- **Problem:** 16 API routes read raw `req.headers.get("x-forwarded-for")` (spoofable and unbounded), and `src/lib/rate-limit.ts` used a global `setInterval()` timer (unsafe on Cloudflare Workers) with no distributed store interface for multi-instance hosts.
- **What Changed / Fixed:**
  - Rewrote [`src/lib/rate-limit.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/rate-limit.ts): added `getClientIp(req)` prioritizing `cf-connecting-ip` → `x-vercel-forwarded-for` → `x-real-ip` → first valid `x-forwarded-for` token with strict IPv4/IPv6 validation, port/bracket stripping, and 45-char cap; replaced global `setInterval()` with lazy pruning + hard map size cap (`2000` keys); added `RateLimitStore` interface, `setRateLimitStore()`, and `checkRateLimitAsync()` for Upstash Redis / Cloudflare KV plug-in.
  - Replaced all 16 raw `x-forwarded-for` reads across `src/app/api/**` (`admin/auth/login`, `admin/auth/logout`, `admin/customers/[id]/block`, `sessions`, `unblock`, `admin/database/switch`, `sync`, `sync/conflicts`, `sync/retry`, `admin/dev-cleanup`, `appeals`, `auth/login`, `auth/logout`, `auth/otp/send`, `auth/register`, `files/upload`).
  - Added [`tests/rate-limit-and-ip.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/rate-limit-and-ip.test.ts) (4 tests verifying platform header priority, IP normalization/rejection, in-memory limiting, and distributed store delegation).
- **New Features Added:** `getClientIp()`, `RateLimitStore`, `setRateLimitStore()`, and `checkRateLimitAsync()`.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npx vitest run tests/rate-limit-and-ip.test.ts tests/upload-and-otp-security.test.ts` — **2/2 files, 10/10 tests PASSED (exit `0`)**.
  - `npm run build` — **PASS (`Compiled successfully`, `60/60` static pages, exit `0`)**.
- **Follow-Ups / Risks:** Only **1 item remains in Phase 7**: **Index `32`** (portable security headers in `next.config.mjs`, CSRF `Origin` check in `src/middleware.ts`, `npm audit --omit=dev` triage, and full secure rebuild).

### [2026-12-29] — [ROADMAP Index `29`] — Centralized `redactErrorForLog()` Server Log Sanitization
- **Type:** `Security` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `3/3` suites / `22/22` tests, and `npm run build` exited 0)*
- **Problem:** Raw error objects were passed directly to `console.error` / `console.warn` across `errors.ts`, `r2-adapter.ts`, `db-provider.ts`, `audit.ts`, and auth/payment API routes, risking leakage of DB URLs, R2 endpoints, auth headers, cookies, secrets, OTPs, or emails into server logs.
- **What Changed / Fixed:**
  - Created [`src/lib/log-sanitizer.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/log-sanitizer.ts) with `redactSensitiveText()` and `redactErrorForLog()` (retaining only `{ name, code, statusCode, message }` capped to 300 chars; scrubbing DB URLs, R2 endpoints, Bearer/Basic tokens, secret/cookie key-values, OTP codes, access keys, and email addresses).
  - Wired `redactErrorForLog()` into [`src/lib/errors.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/errors.ts), [`src/lib/storage/r2-adapter.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/storage/r2-adapter.ts), [`src/lib/db-provider.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/db-provider.ts), [`src/lib/audit.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/audit.ts), and 11 auth/payment routes (`auth/login`, `auth/profile`, `auth/register`, `admin/auth/login`, `admin/auth/change-password`, `orders/[id]/payment`, `admin/payments`, `admin/payments/reconciliation`, `admin/payments/reconciliation/export`, `admin/payments/[id]/reject`, `admin/payments/[id]/verify`).
  - Added [`tests/log-sanitizer.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/log-sanitizer.test.ts) (3 tests verifying secret scrubbing, safe field extraction without stacks/headers, and truncation).
- **New Features Added:** Reusable `redactSensitiveText()` and `redactErrorForLog()` utilities.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npx vitest run tests/log-sanitizer.test.ts tests/safe-api-errors.test.ts tests/storage-cloud-and-local.test.ts` — **3/3 files, 22/22 tests PASSED (exit `0`)**.
  - `npm run build` — **PASS (`Compiled successfully`, `60/60` static pages, exit `0`)**.
- **Follow-Ups / Risks:** Only **2 items remain in Phase 7** (**Index `31`** trusted client IP + distributed rate limit interface, and **Index `32`** portable security headers + CSRF Origin check + secure rebuild).

### [2026-12-29] — [ROADMAP Index `28`] — Centralized `safeApiError()` & Removed Raw `error.message` Leaks Across 24 API Routes
- **Type:** `Security` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `tests/safe-api-errors.test.ts` 4/4, `38/39` suites + retried `order-management-and-performance` 8/8, and `npm run build` exited 0)*
- **Problem:** 24 API route files returned raw `error.message` (or `CRITICAL_STORAGE_ERROR: ${err.message}`) directly in JSON responses, risking disclosure of SQL, driver details, filesystem paths, or storage SDK internals.
- **What Changed / Fixed:**
  - Created [`src/lib/errors.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/errors.ts) with `AppValidationError` and `safeApiError()` (returns explicit `4xx` domain/transaction/maintenance errors verbatim, masks `CRITICAL_STORAGE_ERROR` as HTTP `503` without SDK text, and maps unexpected failures to generic messages + `err_` correlation `requestId`).
  - Updated all 24 affected route files:
    - Public/Customer (7): `account/avatar`, `appeals`, `auth/otp/send`, `files/upload`, `orders`, `pricing/calculate`, `products/[id]/reviews`.
    - Admin DB (7): `admin/database/history`, `status`, `switch`, `sync`, `sync/conflicts`, `sync/preview`, `sync/retry`.
    - Admin Domain (10): `admin/appeals/[id]`, `admin/categories`, `admin/customers/[id]/block`, `admin/customers/[id]/unblock`, `admin/customers/[id]/sessions`, `admin/developer`, `admin/dev-cleanup`, `admin/orders/[id]/items/[itemId]/inventory`, `admin/orders/[id]/items/[itemId]/deduct-stock`, `admin/payments/reconciliation`.
  - Added [`tests/safe-api-errors.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/safe-api-errors.test.ts) (4 tests verifying zero SQL/path/endpoint leaks, `503` storage masking, domain error preservation, and `allowMessagePatterns`).
- **New Features Added:** Correlation `requestId` (`err_*`) on unexpected API error responses.
- **Verification:**
  - Recursive scan of `src/app/api/**` confirmed zero remaining raw `catch`-block `error.message` JSON responses.
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npm test` — `38/39` suites passed (`435/436`); `tests/order-management-and-performance.test.ts` hit a one-off `generateOrderReference()` unique collision on `bishnu_test` and passed **`8/8`** on immediate retry (**logged as `ROADMAP` Index `61`**).
  - `npm run build` — **PASS (`Compiled successfully`, `60/60` static pages, exit `0`)**.
- **Follow-Ups / Risks:** Next step is **Index `29`** (centralized `redactErrorForLog()` sanitizer for server logs in `safeApiError`, `r2-adapter.ts`, `db-provider.ts`, and auth/payment routes).

### [2026-12-29] — [ROADMAP Index `27`] — Fail-Closed `SESSION_SECRET` Validation in Production
- **Type:** `Security` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit` 0 errors, `tests/admin-credentials-and-session-invalidation.test.ts` 5/5 passed)*
- **Problem:** `getAdminCredentialFingerprint()` in `src/lib/auth.ts` silently fell back to `"bishnu-studio-default-salt"` even in production when `SESSION_SECRET` was unset or weak.
- **What Changed / Fixed:**
  - Updated [`src/lib/auth.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/auth.ts): throws `CRITICAL_AUTH_CONFIG` when `NODE_ENV === "production"` or `VERCEL === "1"` if `SESSION_SECRET` is missing or shorter than 32 characters; renamed non-prod fallback to `"bishnu-studio-dev-only-salt"`.
  - Added unit test in [`tests/admin-credentials-and-session-invalidation.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/admin-credentials-and-session-invalidation.test.ts) confirming production rejects missing/short secrets and accepts a 32+ char secret.
- **New Features Added:** None.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npx vitest run tests/admin-credentials-and-session-invalidation.test.ts` — **5/5 tests PASSED (exit `0`, `4.57s`)**.
- **Follow-Ups / Risks:** Production deployments must define `SESSION_SECRET` (>= 32 chars). Next step is **Index `28`** (replace raw `error.message` leaks across API routes with `safeApiError()` + correlation ID).

### [2026-12-29] — [ROADMAP Index `26` & `30`] — SHA-256 Session Token Hashing, 0ms Cache Eviction & Generic Admin Login Errors
- **Type:** `Security` | `Fix`
- **Status:** 🟢 Verified *(All 38 Vitest suites / 431 tests, `tsc --noEmit`, and `npm run build` exited 0)*
- **Problem:** (a) Raw plaintext session tokens were persisted in `sessions.sessionToken` and used as `sessionMemoryCache` keys (so any DB dump enabled immediate cookie replay); (b) both logout routes passed `auth.session.sessionToken` into `invalidateSession()`, which would double-hash once hashed tokens were stored; (c) password-change routes ran direct `db.delete(sessions)` without clearing `sessionMemoryCache` (30s stale revocation window); (d) `POST /api/admin/auth/login` exposed raw `authResult.error` details in 401 responses.
- **What Changed / Fixed:**
  - Updated [`src/lib/auth.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/auth.ts): `createSession()`, `validateSession()`, `invalidateSession()`, and `clearSessionMemoryCache()` now hash tokens with `hashToken()` (SHA-256 hex) for both DB storage/lookup and in-memory cache keys; added `invalidateOtherUserSessions(userId, keepRawToken)` (hashed comparison + immediate `clearSessionMemoryCache()`).
  - Updated [`src/app/api/auth/logout/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/auth/logout/route.ts) and [`src/app/api/admin/auth/logout/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/auth/logout/route.ts) to call `revokeSessionById(auth.session.id)` (avoids double-hashing).
  - Updated [`src/app/api/admin/auth/change-password/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/auth/change-password/route.ts) and [`src/app/api/account/change-password/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/account/change-password/route.ts) to use `invalidateOtherUserSessions()`.
  - Updated [`src/app/api/admin/auth/login/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/auth/login/route.ts) to always return generic `"Invalid administrator credentials."` on `401` (keeping detail server-side in `logAuthEvent`).
  - Updated [`tests/admin-credentials-and-session-invalidation.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/admin-credentials-and-session-invalidation.test.ts), [`tests/session-management-and-blocking.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/session-management-and-blocking.test.ts), and [`tests/profile-and-security.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/profile-and-security.test.ts) to assert SHA-256 hashed DB tokens (zero raw token rows) and immediate 0ms eviction of warmed cached sessions.
- **New Features Added:** Shared `invalidateOtherUserSessions()` helper.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npm test` — **38/38 test files, 431/431 tests PASSED (exit `0`, `67.01s`)** on `bishnu_test`.
  - `npm run build` — **PASS (`Compiled successfully`, `60/60` static pages, exit `0`)**.
- **Follow-Ups / Risks:** Release note: existing plaintext sessions in any environment will invalidate once on rollout (users sign in again). Next step is **Index `27`** (fail closed on missing/short `SESSION_SECRET` in production).

### [2026-12-29] — [ROADMAP Index `09`] — Restricted Image `remotePatterns` & Clarified Control-Plane Fencing Scope
- **Type:** `Security` | `Config`
- **Status:** 🟢 Verified *(`tsc --noEmit`, `2/2` DB/config suites / `19/19` tests, and `npm run build` exited 0)*
- **Problem:** `next.config.mjs` used wildcard `hostname: "**"` in `images.remotePatterns` (plus unused `@libsql/client` external package config), and `db-provider.ts` / `/admin/settings/database` did not disclose that `data/db-control-plane.json` and `fencingToken` are instance-local unless `DATABASE_OPERATING_MODE` is pinned on serverless/multi-instance hosts.
- **What Changed / Fixed:**
  - Updated [`next.config.mjs`](file:///C:/dev/Antigravity/bishnu-studio/next.config.mjs): replaced wildcard pattern with `buildRemotePatterns()` allowing only `images.unsplash.com`, parsed `R2_PUBLIC_BASE_URL` host (if configured), and non-wildcard `ALLOWED_IMAGE_HOSTS` entries; removed stale `@libsql/client` external package config.
  - Updated [`src/lib/db-provider.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/db-provider.ts): added `controlPlaneScope` (`"env_pinned" | "local_file"`) and `isControlPlaneSharedAcrossInstances` to `HostingSafetyAssessment`, plus an explicit warning when running in production/Vercel without `DATABASE_OPERATING_MODE`.
  - Updated [`src/app/admin/settings/database/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/settings/database/page.tsx): updated fencing explanation text in the Mode Switch modal to accurately reflect local JSON vs env-pinned multi-instance behavior.
  - Added regression test in [`tests/dual-database-provider-and-sync.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/dual-database-provider-and-sync.test.ts) confirming the serverless unpinned warning and absence of `hostname: "**"`.
- **New Features Added:** Dynamic `R2_PUBLIC_BASE_URL` / `ALLOWED_IMAGE_HOSTS` allowlist in `next.config.mjs`.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npx vitest run tests/dual-database-provider-and-sync.test.ts tests/admin-database-api.test.ts` — **2/2 files, 19/19 tests PASSED (exit `0`)**.
  - `npm run build` — **PASS (`Compiled successfully`, `60/60` static pages, exit `0`)**.
- **Follow-Ups / Risks:** **Phase 2 (`08–09`) is now 2/2 Green.** Next step is **Index `26`** (hash `sessions.sessionToken` with SHA-256 instead of storing plaintext session tokens in PostgreSQL).

### [2026-12-29] — [ROADMAP Index `08` & `59`] — Hardened Upload Category Authorization & OTP Security
- **Type:** `Security` | `Fix`
- **Status:** 🟢 Verified *(`tsc --noEmit`, `tests/upload-and-otp-security.test.ts` 6/6, prior 37/37 suites / 424/424 tests, and `npm run build` exited 0)*
- **Problem:** (a) `POST /api/files/upload` let any authenticated customer pass `category="product_image"` or `"profile_picture"` without Zod validation or role checks, exposing public unauthenticated file hosting via `/api/files/download/[fileId]`; (b) `POST /api/auth/otp/send` logged raw OTP codes unconditionally, returned `devCodeHint` whenever `NODE_ENV !== "production"`, and returned `404` on unknown emails during `password_reset` (email enumeration).
- **What Changed / Fixed:**
  - Updated [`src/app/api/files/upload/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/files/upload/route.ts): added strict Zod enum `fileCategorySchema`, returned `400` on invalid category, restricted `product_image` strictly to `admin`/`staff` (`403` for customers), and blocked `profile_picture` on the generic endpoint (`403`, directing callers to `/api/account/avatar`).
  - Updated [`src/app/api/auth/otp/send/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/auth/otp/send/route.ts): gated both OTP `console.log` and `devCodeHint` strictly behind `process.env.NODE_ENV === "development"`; returned an identical generic `200` message on `password_reset` for existing and non-existing accounts (skipping token creation for unknown emails).
  - Added [`tests/upload-and-otp-security.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/upload-and-otp-security.test.ts) (6 tests covering customer `403`, `profile_picture` `403`, invalid category `400`, admin `200`, generic non-enumerating `password_reset` `200`, and zero OTP log / `devCodeHint` in `production` & `test`).
- **New Features Added:** None.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - Full `npm test` run passed `37/37` existing suites (`424/424` tests); updated test file `tests/upload-and-otp-security.test.ts` passed **`6/6` tests** (`198ms`, exit `0`).
  - `npm run build` — **PASS (`Compiled successfully`, exit `0`)**.
- **Follow-Ups / Risks:** Next step is **Index `09`** (`next.config.mjs` `remotePatterns` restriction & distributed fencing/control-plane clarification). Note `otp/send/route.ts` raw `error.message` catch handling will be sanitized under **Index `28`**.

### [2026-12-29] — [ROADMAP Index `44` (`CP-1`)] — Browser QA Checkpoint 1 on Local PostgreSQL (`bishnu_dev`)
- **Type:** `Audit` | `UI/UX` | `Database`
- **Status:** 🔵 Verified (`CP-1` passed with zero new Phase 1 regressions; recurring gate `44` stays open for `CP-2`–`CP-4`)
- **Problem:** Verify Phase 1 PostgreSQL unification, ACID transactions, analytics fix (`45`), and database settings UI (`46`) in the built-in browser against local Docker PostgreSQL (`bishnu_dev`) with zero Neon writes.
- **What Changed / Fixed:** Read-only browser verification + dev server started with `DATABASE_OPERATING_MODE=local_development` and stopped cleanly afterward. No source code modified.
- **New Features Added:** None.
- **Verification:**
  - `GET /api/health/db` — **PASS (`200 OK`)**: `{"status":"healthy","provider":"local-postgres","latencyMs":91,...}`.
  - `/` (`1280x800` & `390x844`), `/shop`, `/services/document-printing` (`POST /api/pricing/calculate` `200 OK`: A4 B&W `₹3` → Color `₹10`), `/login`, `/admin/login` — **PASS (`200 OK`, `0` console errors)**.
  - Unauthenticated access checks: `/admin/analytics` and `/admin/settings/database` redirected cleanly to `/admin/login`; `GET /api/admin/analytics` returned **`401 Unauthorized`**.
  - `npm run db:check` — **PASS** (`local-postgres`, `58ms`, `28` tables in `public`).
  - *(Note: Authenticated `/admin/analytics` & `/admin/settings/database` visuals were not signed in during `CP-1` and remain queued for `CP-2`.)*
- **Follow-Ups / Risks:** Previously tracked non-blocking issues re-observed (no new regressions): broken Unsplash image (`404`/`ERR_BLOCKED_BY_ORB`, Index `35`), `"Near Near Town Hall"` copy (Index `38`/`54`), and dev-mode cancelled duplicate mount fetches (Index `38`). **Phase 1 & Database Transition (`DATABASE.md` Steps 1–7) are now complete!** Next recommended step is **Index `08`** (Upload category auth + OTP prod logging & email enumeration security fixes).

### [2026-12-29] — [ROADMAP Index `46`] — Replaced Stale SQLite/LibSQL Labels on `/admin/settings/database`
- **Type:** `UI/UX` | `Fix` | `Database`
- **Status:** 🟢 Verified *(Code, types, DB tests & production build passed; live visual re-check queued in `CP-1`)*
- **Problem:** `/admin/settings/database` falsely displayed `"Remote LibSQL (Persistent)"`, `"SQLite / LibSQL"`, `"./data/bishnu.db"`, and the retired `"Mode B: Emergency Fallback"` switch option even after unifying to PostgreSQL-only (`DATABASE.md`).
- **What Changed / Fixed:**
  - Updated [`src/app/admin/settings/database/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/settings/database/page.tsx):
    - Narrowed `mode` and `activeProvider` TS types to PostgreSQL-only values (`neon_primary | local_development | maintenance`, `neon-postgres | local-postgres`).
    - Replaced `getModeBadge()`, subtitle, authoritative DB label, and card 3 storage label to map directly from `hostingSafety.fallbackUrlType` (`remote_postgres` → `"Remote PostgreSQL (Configured)"`, `local_postgres` → `"Local PostgreSQL (Dev/Test Only)"` / `"Localhost Blocked in Production"`, `none` → `"Not Configured"`).
    - Defaulted the Switch Operating Mode modal target to `"maintenance"` when on `"neon_primary"`, removed retired `emergency_fallback` option, and updated Mode C description to `Local PostgreSQL (localhost:5432)`.
- **New Features Added:** None.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npx vitest run tests/admin-database-api.test.ts tests/dual-database-provider-and-sync.test.ts tests/neon-first-and-complete-parity.test.ts` — **3/3 files, 27/27 tests PASSED (exit `0`)**.
  - `npm run build` — **PASS (`Compiled successfully`, exit `0`)**.
- **Follow-Ups / Risks:** Next step is **Browser QA Checkpoint `CP-1`** (verify Phase 1 DB/transactions/analytics/database-settings pages in the built-in browser against local PostgreSQL `bishnu_dev`).

### [2026-12-29] — [ROADMAP Index `45`] — Fixed `/api/admin/analytics` HTTP 500 Crash & Cancelled/Refunded Revenue Filters
- **Type:** `Fix` | `Database`
- **Status:** 🟢 Verified *(All 37 Vitest suites / 424 tests, `tsc --noEmit`, and `npm run build` exited 0)*
- **Problem:** `GET /api/admin/analytics` failed with HTTP `500` due to `.orderBy(desc(sql\`revenue\`))` referencing an unaliased aggregate expression. In addition, `totalRevenue`, `serviceRevenue`, and `topProducts` did not exclude `cancelled` orders, and `pendingRevenue` counted `refunded` orders as pending collection.
- **What Changed / Fixed:**
  - Updated [`src/app/api/admin/analytics/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/analytics/route.ts): reused `topProductRevenueExpr = sql<number>\`coalesce(sum(${orderItems.totalPriceSnapshot}), 0)\`` in both select and `.orderBy(desc(topProductRevenueExpr))`; excluded `cancelled` orders from `totalRevenue`, `serviceRevenue`, and `topProducts` (with `isNotNull(orderItems.productId)`); excluded `refunded` orders from `pendingRevenue`.
  - Recursively audited `src/app/api` and `src/lib` for any other `orderBy(...sql...)` calls — confirmed none existed.
  - Added integration test [`tests/admin-analytics.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/admin-analytics.test.ts) verifying `401` for non-admin, `200` response, accurate `topProducts` ordering, and exclusion of cancelled/refunded orders.
- **New Features Added:** None.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npm test` — **37/37 test files, 424/424 tests PASSED (exit `0`)** on `bishnu_test`.
  - `npm run build` — **PASS (`Compiled successfully`, exit `0`)**.
- **Follow-Ups / Risks:** Next step is **Index `46`** (fix false `"Remote LibSQL (Persistent)"` label on `/admin/settings/database`), followed by **Browser Checkpoint `CP-1`**.

### [2026-12-29] — [ROADMAP Index `06`] — Hardened Mode-Switch API, Audit Ordering & Maintenance Write Locks
- **Type:** `Security` | `Database` | `Fix`
- **Status:** 🟢 Verified *(All 36 Vitest suites / 422 tests, `tsc --noEmit`, and `npm run build` exited 0)*
- **Problem:** (a) `POST /api/admin/database/switch` logged `result.state.mode` (the new mode) as `previousMode`; (b) switching into `maintenance` dropped its audit log due to `MaintenanceModeError`; (c) password check was skipped when `confirmation === "CONFIRM"` or when an env-only admin had no `users` row; (d) `dbProxy` blocked only `insert`/`update`/`delete`/`transaction`, leaving `execute`/`run`/`batch` unguarded during maintenance; (e) `switchOperatingMode({ force: true })` could bypass pinned `DATABASE_OPERATING_MODE` or primary health checks in production/Vercel; (f) env-only admin IDs violated `audit_logs.user_id` FK when writing mode-switch audits (caught during new test run).
- **What Changed / Fixed:**
  - Added pure read-only `verifyAdminEnvPassword()` (zero DB writes, safe in maintenance mode) to [`src/lib/auth.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/auth.ts).
  - Updated [`src/app/api/admin/database/switch/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/database/switch/route.ts): requires both `confirmation === "CONFIRM"` and verified `adminPassword` (DB hash or env admin fallback); captures accurate `previousMode`; rejects pinned env mode before recording any audit; writes the audit event *before* entering `maintenance` (and *after* exiting); records `userId: null` + `actorUserId`/`actorEmail` inside `details` for env-only admins so FK constraints never drop the audit row.
  - Updated [`src/db/index.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/index.ts) with `MAINTENANCE_BLOCKED_METHODS` blocking `insert`, `update`, `delete`, `transaction`, `execute`, `run`, and `batch` in maintenance mode.
  - Hardened [`src/lib/db-provider.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/db-provider.ts) so `force: true` cannot bypass pinned `DATABASE_OPERATING_MODE` or primary Neon health checks when `isProduction || isVercel`.
  - Added required Administrator Password input to the Mode Switch modal in [`src/app/admin/settings/database/page.tsx`](file:///C:/dev/Antigravity/bishnu-studio/src/app/admin/settings/database/page.tsx).
  - Expanded [`tests/admin-database-api.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/admin-database-api.test.ts) and [`tests/dual-database-provider-and-sync.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/dual-database-provider-and-sync.test.ts) with 4 new tests covering missing/wrong password rejection, env-only admin verification & audit persistence, maintenance entry/exit `previousMode`, `execute`/`run`/`batch` blocks, and production `force` bypass rejection.
- **New Features Added:** Required administrator password confirmation inside the `/admin/settings/database` mode-switch modal.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npm test` — **36/36 test files, 422/422 tests PASSED (exit `0`)** against `bishnu_test`.
  - `npm run build` — **PASS (`Compiled successfully`, exit `0`)**.
- **Follow-Ups / Risks:** Phase 1 (`01–07`, `60`) is now **100% Green (8/8)**. Next step is **Index `45`** (`/api/admin/analytics` HTTP `500` crash fix), followed by **Index `46`** (`/admin/settings/database` label cleanup) and **Browser Checkpoint `CP-1`**.

### [2026-12-29] — [ROADMAP Index `05`] — Real PostgreSQL ACID Transactions, Row Locks & Concurrency Guards
- **Type:** `Database` | `Fix` | `Security` | `Performance`
- **Status:** 🟢 Verified *(All 36 Vitest suites / 418 tests including 7 real `Promise.all` concurrency/rollback tests, `tsc --noEmit`, and `npm run build` exited 0)*
- **Problem:** Checkout, payment verification, order cancellation, return restock/refund payout, manual stock deduction, and inventory delta routes executed unguarded read-then-write queries outside transactions, risking negative inventory/overselling, partial checkout writes on mid-flight error, duplicate `payments` rows, double restocking, and lost stock updates under concurrent requests.
- **What Changed / Fixed:**
  - Created [`src/lib/tx.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/tx.ts) (`TransactionDomainError` and `mapTransactionErrorToResponse`) so domain/concurrency rejections cleanly abort and roll back PostgreSQL transactions while returning exact HTTP 4xx statuses (`400`/`403`/`404`).
  - Updated [`src/lib/pricing.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/pricing.ts) (`calculateProductItemPrice` accepts optional `dbClient`) and [`src/lib/order-timeline.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/order-timeline.ts) (`recordOrderEvent` accepts optional `dbClient` and rethrows inside explicit transactions so PG aborts cleanly instead of masking failures).
  - Wrapped [`src/app/api/orders/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/orders/route.ts) (`POST`): deterministic `productId`-sorted stock lock & atomic `stockQuantity >= qty` conditional decrement + order, item, file link, and timeline persistence inside `db.transaction()`, with audit logging and notifications moved post-commit.
  - Wrapped [`src/app/api/admin/payments/[id]/verify/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/payments/[id]/verify/route.ts) (`POST`): `FOR UPDATE` locks on `payment_submissions` & `orders`, conditional `notInArray(status, ["verified", "rejected"])` claim, order update, master `payments` insert, and timeline event inside `db.transaction()`.
  - Wrapped [`src/app/api/orders/[id]/cancel/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/orders/[id]/cancel/route.ts) (`POST`): `FOR UPDATE` order lock, conditional `orderStatus = 'pending'` claim, and `productId`-sorted relative SQL stock restoration inside `db.transaction()`.
  - Wrapped [`src/app/api/returns/[id]/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/returns/[id]/route.ts) (`PATCH`): `FOR UPDATE` lock on `order_returns`, transition/ceiling/unique-ref checks, `productId`-sorted idempotent restocking (`restocked = false`), conditional payout guard (`refundStatus != 'paid'`), parent order `paymentStatus = 'refunded'` sync, and timeline event inside `db.transaction()`.
  - Wrapped [`src/app/api/admin/orders/[id]/items/[itemId]/deduct-stock/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/orders/[id]/items/[itemId]/deduct-stock/route.ts) (`POST`) and [`src/app/api/admin/inventory/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/inventory/route.ts) (`PATCH`): `FOR UPDATE` locks + atomic conditional stock decrement / `GREATEST(0, ...)` SQL delta updates inside `db.transaction()`.
  - Updated checkout-deduction assertion in [`tests/orders-fit-pagination-inventory-products.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/orders-fit-pagination-inventory-products.test.ts) from the obsolete non-atomic formula check to verify `db.transaction` + conditional SQL decrement.
- **New Features Added:** Added [`tests/transactions-and-concurrency.test.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/transactions-and-concurrency.test.ts) with 7 live `Promise.all` PostgreSQL concurrency & rollback integration tests covering checkout overselling, multi-item rollback, payment verify races, double cancel restocking, concurrent refund payout/restock, concurrent manual stock deduction, and concurrent inventory deltas.
- **Verification:**
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npm test` — **36/36 test files, 418/418 tests PASSED (exit `0`)** against isolated `bishnu_test`.
  - `npm run build` — **PASS (`Compiled successfully`, exit `0`)**.
- **Follow-Ups / Risks:** Next step per `ROADMAP.md` is **Index `06`** (Mode-Switch API & `dbProxy` maintenance lock bugs in `switch/route.ts`, `src/db/index.ts`, `src/lib/db-provider.ts`). Keep audit logs and notifications strictly outside `db.transaction()` on future routes.

### [2026-12-29] — [ROADMAP Index `02` & `40`] — Unified Database Layer to 100% PostgreSQL & Isolated `bishnu_test` Runner
- **Type:** `Database` | `Fix` | `Performance`
- **Status:** 🟢 Verified *(All 35 Vitest suites / 411 tests, `tsc --noEmit`, `next build`, and local PG health/seed checks passed with exit code 0 — paused cleanly awaiting owner go-ahead for `Index 05`)*
- **Problem:** (a) Runtime had dual SQLite/PG proxies, static `isPostgres` vs `data/db-control-plane.json` split, SQLite-only `.run()` calls, `require()` dynamic imports, and 15+ routes calling deprecated `recordMutationIfInFallback()`; (b) Vitest tests polluted `data/bishnu.db` instead of using an isolated local PostgreSQL test DB.
- **What Changed / Fixed:**
  - Unified [`src/db/schema.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/schema.ts) directly to [`src/db/schema.pg.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/schema.pg.ts).
  - Rewrote [`src/lib/db-provider.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/db-provider.ts) & [`src/db/index.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/index.ts) to pure PostgreSQL (`pg` `Pool` for local PostgreSQL + `@neondatabase/serverless` WebSocket `Pool` for Neon, both supporting ACID `db.transaction()`, zero dynamic `require()`, BOM-safe JSON read, strict localhost block in production, retired `emergency_fallback` mode).
  - Added Neon protection guard to [`drizzle.config.ts`](file:///C:/dev/Antigravity/bishnu-studio/drizzle.config.ts) (`DRIZZLE_ALLOW_REMOTE=true` required for non-local DDL in non-prod) and PostgreSQL migrator in [`src/db/migrate.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/migrate.ts).
  - Updated [`src/db/ensure-indexes.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/ensure-indexes.ts), [`src/db/seed.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/db/seed.ts), [`src/scripts/benchmark.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/scripts/benchmark.ts), [`src/scripts/reset-test-db.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/scripts/reset-test-db.ts) (remote host safety refusal), [`scripts/check-db.ts`](file:///C:/dev/Antigravity/bishnu-studio/scripts/check-db.ts), and [`scripts/check-db-counts.ts`](file:///C:/dev/Antigravity/bishnu-studio/scripts/check-db-counts.ts).
  - Removed deprecated `recordMutationIfInFallback()` calls from all 14 API routes & [`src/lib/settings.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/settings.ts); updated [`src/lib/db-sync.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/lib/db-sync.ts) and [`src/app/api/admin/database/switch/route.ts`](file:///C:/dev/Antigravity/bishnu-studio/src/app/api/admin/database/switch/route.ts) to reject retired `emergency_fallback`.
  - Updated [`.env.example`](file:///C:/dev/Antigravity/bishnu-studio/.env.example) and pointed local `.env.local` `DATABASE_URL` + `data/db-control-plane.json` to local Docker PostgreSQL (`bishnu_dev`).
  - Added Vitest isolation via [`vitest.config.ts`](file:///C:/dev/Antigravity/bishnu-studio/vitest.config.ts), [`tests/global-setup.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/global-setup.ts), [`tests/setup.ts`](file:///C:/dev/Antigravity/bishnu-studio/tests/setup.ts), and aligned PG assertions across 5 test files (`dual-database-provider-and-sync`, `neon-first-and-complete-parity`, `neon-postgres-and-homepage`, `outbox-transaction-and-recovery`, `profile-and-security`).
- **New Features Added:** Full ACID transaction-capable PostgreSQL client pool (`pg` local + `@neondatabase/serverless` `Pool` prod) and isolated `bishnu_test` test runner.
- **Verification:**
  - `npm run db:migrate`, `npm run db:seed`, `npm run db:check` (Local PG ping `30ms`, `28` tables) — **PASS (exit `0`)**.
  - `npx tsc --noEmit` — **PASS (0 errors, exit `0`)**.
  - `npm test` — **35/35 files, 411/411 tests PASSED (exit `0`)** against `bishnu_test` (`bishnu_dev` untouched: `2` users, `0` UPI accounts, `8` products).
  - `npm run build` — **PASS (all routes compiled, exit `0`)**.
- **Follow-Ups / Risks:** Next step is **Index `05`** (atomic PostgreSQL transactions + conditional stock/payment/cancel/refund guards). Do not touch Neon directly until migrations/tests stabilize.

### [2026-12-29] — [ROADMAP Index `60`] — Fixed 15 Missing PostgreSQL Columns & 23 Missing Indexes (`0005`)
- **Type:** `Database` | `Fix` | `Performance`
- **Status:** 🟢 Verified *(100% PG schema/migration parity achieved on `bishnu_dev` & `bishnu_test` — paused cleanly awaiting owner go-ahead for `Index 02`)*
- **Problem:** Auditing migrated local PostgreSQL 16 (`bishnu_dev`) against `src/db/schema.pg.ts` revealed **15 missing columns** (`order_returns`: 13 refund/exchange/archive columns; `order_status_history`: `event_type`, `return_id`) AND **23 missing indexes** (across `audit_logs`, `notifications`, `order_files`, `order_items`, `order_status_history`, `orders`, `payment_submissions`, `product_images`, `product_reviews`, `sessions`, `user_addresses`). Any fresh Neon/PG database would crash on returns, refunds, exchanges, and timelines, and run unindexed queries.
- **What Changed / Fixed:**
  - Created idempotent migration [`src/db/migrations-pg/0005_return_exchange_refund_timeline_columns_and_indexes.sql`](file:///C:/dev/Antigravity/bishnu-studio/src/db/migrations-pg/0005_return_exchange_refund_timeline_columns_and_indexes.sql) with `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` (exact types & defaults matching `schema.pg.ts`) and `CREATE INDEX IF NOT EXISTS` for all 23 missing indexes.
  - Registered entry `idx: 5` in [`src/db/migrations-pg/meta/_journal.json`](file:///C:/dev/Antigravity/bishnu-studio/src/db/migrations-pg/meta/_journal.json).
  - Applied cleanly to both `bishnu_dev` and `bishnu_test`.
- **New Features Added:** None.
- **Verification:**
  - `npx drizzle-kit migrate` succeeded on both `bishnu_dev` and `bishnu_test`.
  - `check-pg-parity.js` reported **`TOTAL missing cols: 0 | TOTAL missing idxs: 0`** across all 28 tables.
  - Re-applying `0005` SQL directly against `bishnu_test` exited with code **`0`** (`already exists, skipping` — safe for existing Neon databases too).
- **Follow-Ups / Risks:** Neon production was **not** touched yet. When deploying later, `0005` will apply safely & idempotently to Neon. Ready for **Index `02`** (unify DB layer to PostgreSQL-only) upon owner approval.

### [2026-12-29] — [ROADMAP Index `01` + `.gitignore` Hardening] — Registered Migration Journals, Started Local PG16 & Caught Missing PG Columns (`Index 60`)
- **Type:** `Database` | `Security` | `Config`
- **Status:** 🟢 Verified *(Index `01` complete; newly discovered PG drift logged as **Index `60`** 🔴 — paused cleanly awaiting owner go-ahead)*
- **Problem:** (a) `0004_dual_database_and_sync_outbox.sql` and `0014_database_provider_and_sync_outbox.sql` were missing from Drizzle `_journal.json` files; (b) `.gitignore` failed to ignore `.env.production`, `data/backups/`, `.dev.vars`, `.wrangler/`, `.open-next/`, `.vercel/`, `*.log`, and `*.p12`/`*.pfx`/`*.jks`; (c) needed zero-cost local PostgreSQL 16 for dev & tests.
- **What Changed / Fixed:**
  - Updated [`src/db/migrations-pg/meta/_journal.json`](file:///C:/dev/Antigravity/bishnu-studio/src/db/migrations-pg/meta/_journal.json) (registered idx `4`: `0004_dual_database_and_sync_outbox`).
  - Updated [`src/db/migrations/meta/_journal.json`](file:///C:/dev/Antigravity/bishnu-studio/src/db/migrations/meta/_journal.json) (registered idx `14`: `0014_database_provider_and_sync_outbox`).
  - Hardened [`.gitignore`](file:///C:/dev/Antigravity/bishnu-studio/.gitignore) to cover `.env.*`, `.dev.vars*`, `.wrangler/`, `.open-next/`, `.vercel/`, `/data/backups/`, `wrangler.local.toml`, `*.log`, `*.p12`, `*.pfx`, `*.jks`.
  - Started isolated Docker PostgreSQL 16 container **`bishnu-pg-local`** bound to `127.0.0.1:5432` with `bishnu_dev` and `bishnu_test`.
  - Logged **newly discovered critical defect `Index 60`** in [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md): `order_returns` is missing **13** columns and `order_status_history` is missing **2** columns in `src/db/migrations-pg/*.sql` vs `src/db/schema.pg.ts`!
- **New Features Added:** None.
- **Verification:**
  - `git check-ignore -v` verified **14/14** sensitive paths ignored (`.env`, `.env.local`, `.env.production`, `data/bishnu.db`, `data/backups/test.db`, `data/db-control-plane.json`, `data/storage-migration-state.json`, `uploads/test.pdf`, `.dev.vars`, `.wrangler/tmp`, `.open-next/worker.js`, `.vercel/project.json`, `app.log`, `cert.p12`).
  - `drizzle-kit migrate` succeeded on both fresh `bishnu_dev` and `bishnu_test` (28/28 tables created).
  - Column parity check (`check-pg-parity.js`) caught **2 PG tables / 15 missing columns** → logged as **Index `60`** before moving on!
- **Follow-Ups / Risks:** **Paused cleanly** per owner rule. Next step should be **Index `60`** (add missing PG migration `0005` and verify 0 missing columns across all 28 tables) **before** Index `02`.

### [2026-12-29] — [ROADMAP Index `00` Decision] — Locked 100% PostgreSQL Architecture (`DATABASE.md`)
- **Type:** `Database` | `Docs`
- **Status:** 🟢 Verified *(Decision documented; code execution paused as requested)*
- **Problem:** Maintaining dual schemas (SQLite + PostgreSQL) and an outbox failover engine created high bug surface (`13/20` allowlist mismatches, config split, cloud hosting blockers), while running cloud Neon for all local dev/tests consumes internet bandwidth and Neon compute.
- **What Changed / Fixed:**
  - Created [`DATABASE.md`](file:///C:/dev/Antigravity/bishnu-studio/DATABASE.md) in the repository root documenting the locked architecture, strict rules, and step-by-step migration plan:
    - **Production:** Neon Serverless PostgreSQL.
    - **Local Development & Automated Tests:** Local PostgreSQL (`pg` driver, zero internet/Neon bandwidth cost, 100% dialect parity).
    - **SQLite + `db_sync_outbox`:** Retired.
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) Index `00` to 🟢 Green and marked SQLite-outbox items `03`, `04`, `07`, `15` as retired/superseded.
- **New Features Added:** None (documentation only; zero application code touched).
- **Verification:** File created and cross-linked cleanly in `ROADMAP.md` and `CHANGELOG.md`.
- **Follow-Ups / Risks:** Ready to execute Database Phase (`01`, `02`, `05`, `06`, `45`, `46`) followed by Hosting, Security, and UI fixes as soon as owner says to start.

### [2026-12-29] — [Audit / Rounds 2 & 3 Full Browser QA] — End-to-End Customer, Admin, Return & Refund Audit
- **Type:** `Audit` | `UI/UX` | `Security` | `Database`
- **Status:** 🟢 Verified *(Full 53-route browser QA completed on isolated `qa-bishnu.db`; 15 new actionable items logged as `ROADMAP.md` `45–59`; isolated QA server stopped; zero app source files modified yet)*
- **Problem:** Needed real-life recursive testing of every customer and admin flow (auth, avatar/PDF upload, cart, Buy Now, selective checkout, UPI proof, admin payment verify, Home Delivery dispatch/delivery, internal note privacy, return request, inspection, explicit refund payout, and all 28 admin pages) in the built-in browser.
- **What Changed / Fixed:**
  - Executed **Round 2 (Customer E2E)** and **Round 3 (Admin E2E)** on `http://localhost:3000` using an isolated copy of SQLite (`scratch/qa-bishnu.db`) so Neon and `data/bishnu.db` remained untouched.
  - Logged **15 new verified findings (`45–59`)** in [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) (total now **60 items**: **49 🔴 Red**, **5 🔵 Blue**, **6 🟢 Green**), including:
    - **Critical:** `GET /api/admin/analytics` HTTP `500` (`src/app/api/admin/analytics/route.ts:74` — `SQLITE_ERROR: no such column: revenue`); Edit Address modal on `/account/profile` failing to persist; cancelled order stuck in `/admin/orders/pvc` (`Pending Runs: 1`); Refund Settlement dropdown defaulting to `"Disputed by Customer"` after `paid` + lacking file upload for payout proof; `/admin/settings/database:444` falsely labeling local SQLite as `"Remote LibSQL (Persistent)"`.
    - **High:** `/admin/orders/[id]` showing `"No screenshot attached"` on verified payment + raw `Deducted_at_checkout`/epoch + `"ready for collection"` on Home Delivery; `/admin/orders`, `/admin/products`, `/admin/customers` horizontal overflows at `1280px`; `/admin/customers` mixing admins into 169 unpaginated rows & `/admin/payments/reconciliation` rendering 210 unpaginated UPI accounts; wrong `"Payment Proof Submitted"` link in `/admin/notifications` (`/reconciliation` instead of `/admin/payments`); stale bell counts on customer & admin; avatar upload state-sync glitch (30s `sessionMemoryCache` not cleared); missing active sessions list on `/account/security`; timeline icon overlap; hardcoded `"studio"`/`"Print Room"`/`"12/B Station Road"` wording; `"Near Near"` landmark prefix; native `window.confirm()`; QR mode mismatch; `/admin/pricing` uninitialized base rows; client `"Test Link"` rendering `javascript:alert(1)` before submit.
  - Confirmed **working well**: Selective checkout, Direct Buy Now cart isolation, PDF auto-detection (`1 Page`), photo-print PDF rejection (`400`), QR code + payment screenshot upload (`200`), admin UPI verification, server rejection of `javascript:alert(1)` tracking URL (`400`), internal staff note isolation (zero leak to customer), customer-to-admin redirect block, Return → Inspection → `Confirm Refund Paid` validation blocking missing UTR/proof, and responsive mobile order cards.
  - Stopped the isolated QA dev server cleanly after audit.
- **New Features Added:** None (audit & documentation only).
- **Verification:** Built-in browser Rounds 1, 2 & 3 completed across public, customer, and admin routes; live SQLite error stack confirmed directly in server log (`analytics/route.ts:74`).
- **Follow-Ups / Risks:** Ready to execute `ROADMAP.md` one item at a time once owner confirms **Index `00`** (dual-DB vs. Neon-only) and target host (Vercel / Render / Cloudflare).

### [2026-12-29] — [Audit / Round 1 Browser QA] — Permanent Changelog, Competitor UI Benchmarks & Round 1 Findings
- **Type:** `Audit` | `Docs` | `UI/UX`
- **Status:** 🔵 In Progress *(Documentation updated; Round 2 customer QA running in built-in browser; app code fixes not started yet)*
- **Problem:** Needed a single permanent changelog file updated on every change, periodic browser QA + competitor benchmark checkpoints embedded across the roadmap, competitor-inspired UI/UX/animation/search/checkout improvement items, and documentation of all real Round 1 browser QA bugs.
- **What Changed / Fixed:**
  - Created [`CHANGELOG.md`](file:///C:/dev/Antigravity/bishnu-studio/CHANGELOG.md) as the single permanent change ledger.
  - Updated [`AGENTS.md`](file:///C:/dev/Antigravity/bishnu-studio/AGENTS.md) with the mandatory rule requiring every future task/agent to update `CHANGELOG.md` and `ROADMAP.md` by default.
  - Updated [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) with:
    - Periodic **Browser QA & Competitor Benchmark Checkpoints** between execution phases.
    - All **Round 1 built-in browser QA findings** (Indexes `34–40`), including mobile `390x844` navbar overflow, `/placeholder-product.png` 404s, `/shop/prod_01` modal `z-index` bug, missing sort/reviews link, raw lowercase service summary keys & `"1 sheets"` grammar, un-debounced pricing calls, aborted duplicate fetches, hydration flash, `"Near Near Town Hall"` typo, auth input accessibility gaps, `/developer` placeholder links, and `data/bishnu.db` test pollution (`161` admin rows, `209` UPI accounts).
    - **Competitor-inspired UI/UX, search, inspection, checkout & privacy roadmap items** (Indexes `41–43`), benchmarked against Printo, Vistaprint India, Blinkit Print Store, Shopify, WooCommerce, Dukaan, Shoopy, Flipkart, Amazon, and Meesho.
- **New Features Added:** None (docs/audit only; no application code modified yet).
- **Verification:**
  - Built-in browser **Round 1** completed across all public pages (`http://localhost:3000` on isolated `qa-bishnu.db` scratch DB).
  - Built-in browser **Round 2** (Customer end-to-end QA) currently running.
- **Follow-Ups / Risks:** Round 2 & Round 3 findings will be appended here and to `ROADMAP.md` immediately upon completion.

### [2026-12-29] — [Audit / Security & Hosting Checkup] — Initial `ROADMAP.md`, Dual-DB Explanation, Hosting & Leak Audit
- **Type:** `Audit` | `Security` | `Database` | `Docs`
- **Status:** 🟢 Verified *(Audit completed; fixes tracked in `ROADMAP.md` `01–32`)*
- **Problem:** Prior milestone report `BS-FINAL-07` (`702e61e`) marked the app code-complete, but deep source inspection revealed critical defects in `db-sync.ts`, Drizzle `_journal.json`, `DATABASE_URL` vs. `data/db-control-plane.json` split, missing transactions/concurrency guards, missing Email/SMS/online payment providers, storage env-var mismatches, Cloudflare/Vercel/Render readiness gaps, plaintext DB session tokens, raw `error.message` responses, unredacted logs, stale session cache on password change, and missing portable security headers / CSRF Origin check.
- **What Changed / Fixed:**
  - Created [`ROADMAP.md`](file:///C:/dev/Antigravity/bishnu-studio/ROADMAP.md) with 3-color coding (🔴 Red / 🔵 Blue / 🟢 Green), sequential indexing (`00–33`), root causes, exact file/line references, solutions, affected files/risks, agent & effort recommendations (**Gemini Helium** / **Gemini Hydrogen** × `Low`/`Medium`/`High`/`Extra High`), and verification gates.
  - Verified Git tracking & full Git history contain **zero** `.env*`, `.db`, `uploads/`, keys, or backups, zero hardcoded real credentials, clean `NEXT_PUBLIC_` vars, and admin role guards across `/api/admin/*`.
- **New Features Added:** None (audit & roadmap only).
- **Verification:** Static source audit, `git ls-files`, `git log --all --name-only`, regex secret scan, and `.env.local` protocol-only inspection (zero secret values printed).
- **Follow-Ups / Risks:** App source fixes deliberately paused pending owner's **Index `00`** decision (dual-DB vs. Neon-only) and target hosting platform confirmation.

### [2026-10-31] — [Baseline `702e61e` / BS-FINAL-07] — Prior Stabilization Commit
- **Type:** `Fix` | `Security` | `Database` | `Docs`
- **Status:** 🟢 Verified *(Baseline only — superseded for production readiness by open items in `ROADMAP.md`)*
- **Problem:** Ephemeral serverless disk fallback risk, partial Mode B outbox wiring, pinned-env switching guard, and test TypeScript type errors.
- **What Changed / Fixed:** Added production `CRITICAL_STORAGE_ERROR` guard in `src/lib/storage/index.ts`, added outbox calls across several API routes, rejected pinned env switches in `src/lib/db-provider.ts`, fixed test TS errors, and generated `BS-FINAL-07-*.md` reports.
- **New Features Added:** None.
- **Verification:** `npx tsc --noEmit` (0 errors), `npm test` (35 suites, 411 tests passed), `npm run build` (60 routes compiled).
- **Follow-Ups / Risks:** See `ROADMAP.md` items `01–44` for real gaps missed by `BS-FINAL-07`.
