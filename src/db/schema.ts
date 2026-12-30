/**
 * Bishnu Studio - Unified PostgreSQL Database Schema
 *
 * Single authoritative schema targeting PostgreSQL across all environments:
 * - Production: Neon Serverless PostgreSQL
 * - Local Dev & Tests: Local PostgreSQL (Docker / localhost:5432)
 */

export * from "./schema.pg";
export * as pg from "./schema.pg";
