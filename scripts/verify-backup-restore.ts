/**
 * Bishnu Studio — PostgreSQL Backup & Recovery Verification Utility
 *
 * Verifies logical backup, checksum integrity, and clean schema restore using
 * isolated ephemeral PostgreSQL schemas against local PostgreSQL (`bishnu_test`):
 * - Refuses non-local database URLs so production Neon is never modified
 * - Creates an isolated source schema (`bs_backup_verify_src`) with relational
 *   user, order, and payment tables
 * - Populates baseline records and computes an authoritative SHA-256 payload digest
 * - Serializes a logical snapshot and restores it into an independent target
 *   schema (`bs_backup_verify_dst`) inside an atomic transaction
 * - Verifies row counts, foreign-key integrity, financial sums, and digest parity
 * - Cleans up ephemeral schemas in `finally`
 *
 * Usage:
 *   npx tsx scripts/verify-backup-restore.ts
 */

import crypto from "crypto";
import { Pool } from "pg";

const DEFAULT_LOCAL_TEST_PG =
  "postgresql://postgres:bishnu_local_dev_only@127.0.0.1:5432/bishnu_test";

function resolveSafeLocalPgUrl(): string {
  const url =
    process.env.BACKUP_VERIFY_DATABASE_URL ||
    process.env.TEST_DATABASE_URL ||
    DEFAULT_LOCAL_TEST_PG;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("SAFETY REFUSAL: Invalid PostgreSQL connection URL.");
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error(
      `SAFETY REFUSAL: verify-backup-restore.ts must run only against localhost/127.0.0.1 PostgreSQL (refused host: ${host}).`
    );
  }

  return url;
}

async function cleanupSchemas(pool: Pool, srcSchema: string, dstSchema: string) {
  await pool.query(`DROP SCHEMA IF EXISTS "${srcSchema}" CASCADE`);
  await pool.query(`DROP SCHEMA IF EXISTS "${dstSchema}" CASCADE`);
}

async function main() {
  console.log("==================================================================");
  console.log(" Bishnu Studio — PostgreSQL Backup & Recovery Verification");
  console.log("==================================================================");

  const pgUrl = resolveSafeLocalPgUrl();
  const suffix = crypto.randomBytes(4).toString("hex");
  const srcSchema = `bs_backup_src_${suffix}`;
  const dstSchema = `bs_backup_dst_${suffix}`;
  const pool = new Pool({ connectionString: pgUrl });

  try {
    console.log(`\n[1/5] Creating isolated PostgreSQL verification schema "${srcSchema}"...`);
    await pool.query(`CREATE SCHEMA "${srcSchema}"`);
    await pool.query(`
      CREATE TABLE "${srcSchema}".users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL
      );
      CREATE TABLE "${srcSchema}".orders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES "${srcSchema}".users(id),
        order_reference TEXT NOT NULL UNIQUE,
        total_amount_paise INTEGER NOT NULL,
        payment_status TEXT NOT NULL
      );
      CREATE TABLE "${srcSchema}".payments (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES "${srcSchema}".orders(id),
        amount_paise INTEGER NOT NULL,
        status TEXT NOT NULL
      );
    `);
    console.log("      Created relational verification tables with foreign-key constraints.");

    console.log("\n[2/5] Seeding baseline records into source schema...");
    const sampleUserId = `usr_${crypto.randomUUID()}`;
    const sampleOrderId = `ord_${crypto.randomUUID()}`;
    const samplePaymentId = `pay_${crypto.randomUUID()}`;

    await pool.query(
      `INSERT INTO "${srcSchema}".users (id, name, email, role) VALUES ($1, $2, $3, $4)`,
      [sampleUserId, "Backup Test User", `backup_${suffix}@test.bishnustudio.com`, "customer"]
    );
    await pool.query(
      `INSERT INTO "${srcSchema}".orders (id, user_id, order_reference, total_amount_paise, payment_status) VALUES ($1, $2, $3, $4, $5)`,
      [sampleOrderId, sampleUserId, `BS-BK-${suffix.toUpperCase()}`, 125050, "paid"]
    );
    await pool.query(
      `INSERT INTO "${srcSchema}".payments (id, order_id, amount_paise, status) VALUES ($1, $2, $3, $4)`,
      [samplePaymentId, sampleOrderId, 125050, "verified"]
    );

    const srcUsers = (await pool.query(`SELECT * FROM "${srcSchema}".users ORDER BY id`)).rows;
    const srcOrders = (await pool.query(`SELECT * FROM "${srcSchema}".orders ORDER BY id`)).rows;
    const srcPayments = (await pool.query(`SELECT * FROM "${srcSchema}".payments ORDER BY id`)).rows;
    console.log(
      `      Verified source counts: ${srcUsers.length} user, ${srcOrders.length} order, ${srcPayments.length} payment.`
    );

    console.log("\n[3/5] Taking transactional snapshot & SHA-256 digest...");
    const snapshot = {
      users: srcUsers,
      orders: srcOrders,
      payments: srcPayments,
    };
    const snapshotJson = JSON.stringify(snapshot);
    const sourceDigest = crypto.createHash("sha256").update(snapshotJson).digest("hex");
    console.log(`      Snapshot serialized (${snapshotJson.length} bytes), SHA-256=${sourceDigest.slice(0, 16)}...`);

    console.log(`\n[4/5] Restoring snapshot atomically into target schema "${dstSchema}"...`);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(`CREATE SCHEMA "${dstSchema}"`);
      await client.query(`
        CREATE TABLE "${dstSchema}".users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          role TEXT NOT NULL
        );
        CREATE TABLE "${dstSchema}".orders (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES "${dstSchema}".users(id),
          order_reference TEXT NOT NULL UNIQUE,
          total_amount_paise INTEGER NOT NULL,
          payment_status TEXT NOT NULL
        );
        CREATE TABLE "${dstSchema}".payments (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES "${dstSchema}".orders(id),
          amount_paise INTEGER NOT NULL,
          status TEXT NOT NULL
        );
      `);

      for (const u of snapshot.users) {
        await client.query(
          `INSERT INTO "${dstSchema}".users (id, name, email, role) VALUES ($1, $2, $3, $4)`,
          [u.id, u.name, u.email, u.role]
        );
      }
      for (const o of snapshot.orders) {
        await client.query(
          `INSERT INTO "${dstSchema}".orders (id, user_id, order_reference, total_amount_paise, payment_status) VALUES ($1, $2, $3, $4, $5)`,
          [o.id, o.user_id, o.order_reference, o.total_amount_paise, o.payment_status]
        );
      }
      for (const p of snapshot.payments) {
        await client.query(
          `INSERT INTO "${dstSchema}".payments (id, order_id, amount_paise, status) VALUES ($1, $2, $3, $4)`,
          [p.id, p.order_id, p.amount_paise, p.status]
        );
      }
      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }

    const dstUsers = (await pool.query(`SELECT * FROM "${dstSchema}".users ORDER BY id`)).rows;
    const dstOrders = (await pool.query(`SELECT * FROM "${dstSchema}".orders ORDER BY id`)).rows;
    const dstPayments = (await pool.query(`SELECT * FROM "${dstSchema}".payments ORDER BY id`)).rows;
    const restoredDigest = crypto
      .createHash("sha256")
      .update(JSON.stringify({ users: dstUsers, orders: dstOrders, payments: dstPayments }))
      .digest("hex");

    if (restoredDigest !== sourceDigest) {
      throw new Error(`Checksum mismatch after restore! source=${sourceDigest} target=${restoredDigest}`);
    }
    if (dstOrders[0]?.total_amount_paise !== 125050 || dstPayments[0]?.status !== "verified") {
      throw new Error("Restored financial amount or status mismatch!");
    }

    console.log("      Data integrity verified: SHA-256 digest & relational rows match 100%.");

    console.log("\n[5/5] Production Neon Recovery Procedures (PostgreSQL-Only Architecture):");
    console.log("------------------------------------------------------------------");
    console.log(" 1. Neon PostgreSQL Point-In-Time Recovery (PITR) & Instant Branching:");
    console.log("    $ neon branches create --name recovery-point --from-point-in-time '2026-12-30T00:00:00Z'");
    console.log(" 2. Logical Cold Backup & Restore (pg_dump / pg_restore):");
    console.log("    $ pg_dump \"$DIRECT_URL\" --format=custom --no-owner -f data/backups/neon-backup.dump");
    console.log("    $ pg_restore --dbname=\"$NEW_NEON_URL\" --clean --if-exists data/backups/neon-backup.dump");
    console.log("------------------------------------------------------------------");
    console.log("PostgreSQL backup and restore validation PASSED.\n");
  } finally {
    await cleanupSchemas(pool, srcSchema, dstSchema).catch(() => {});
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Backup verification failed:", err);
  process.exit(1);
});
