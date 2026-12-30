import path from "path";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const TEST_PG_URL =
  process.env.TEST_DATABASE_URL ||
  "postgresql://postgres:bishnu_local_dev_only@127.0.0.1:5432/bishnu_test";

export async function setup() {
  if (!TEST_PG_URL.includes("127.0.0.1") && !TEST_PG_URL.includes("localhost")) {
    throw new Error("SAFETY REFUSAL: Global test setup requires local PostgreSQL.");
  }

  process.env.DATABASE_URL = TEST_PG_URL;
  process.env.DIRECT_URL = TEST_PG_URL;
  process.env.LOCAL_DATABASE_URL = TEST_PG_URL;
  (process.env as any).NODE_ENV = "test";

  const migrationsFolder = path.resolve(process.cwd(), "src/db/migrations-pg");
  const pool = new Pool({ connectionString: TEST_PG_URL });
  try {
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder });
  } finally {
    await pool.end();
  }
}
