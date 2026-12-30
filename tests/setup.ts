// Enforce isolated local PostgreSQL test database BEFORE any test module imports @/db
const TEST_PG_URL =
  process.env.TEST_DATABASE_URL ||
  "postgresql://postgres:bishnu_local_dev_only@127.0.0.1:5432/bishnu_test";

if (!TEST_PG_URL.includes("127.0.0.1") && !TEST_PG_URL.includes("localhost")) {
  throw new Error(
    "SAFETY REFUSAL: Vitest setupFiles refused to run against a non-local database URL."
  );
}

process.env.DATABASE_URL = TEST_PG_URL;
process.env.DIRECT_URL = TEST_PG_URL;
process.env.LOCAL_DATABASE_URL = TEST_PG_URL;
process.env.STORAGE_PROVIDER = "local";
(process.env as any).NODE_ENV = "test";
