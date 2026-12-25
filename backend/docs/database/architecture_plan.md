# PostgreSQL Database Creation & Scale Architecture Plan

This document outlines the master creation plan, indexing strategy, data partitioning strategy, and migration management for the Ranniti Voter Analytics backend.

---

## 🎯 Architectural Goals

1. **High Throughput Data Ingestion**: Support streaming batch imports of **100,000+ (1 Lakh+) voter records** in under 1 second.
2. **Sub-50ms Multi-Filter Queries**: Return filtered voter datasets instantly across millions of rows using composite and GIN trigram indexes.
3. **Strict Schema Versioning**: Zero manual SQL execution in production; all schema changes versioned via `node-pg-migrate`.

---

## 🏗️ Table Creation & Indexing Blueprint

### Step 1: PostgreSQL Extensions
- Enable `pg_trgm` extension for trigram-based fuzzy string search (`ILIKE` replacements).

### Step 2: Core Table Schemas
- `voters`: Core entity table with UUID primary keys and JSONB documents storage.

### Step 3: Performance Indexing Strategy
- **Composite B-Tree Indexes**: Created on high-cardinality filtering combinations (`assembly_constituency`, `booth_number`, `gender`).
- **GIN Trigram Indexes**: Created on `name` and `epic_number` using `gin_trgm_ops`.
- **Partial Indexes**: Created for high-frequency queries like unvoted voters (`WHERE is_voted = false`).

---

## 🔄 Per-Table Schema & Documentation Sync Rules

1. Every table schema lives in a single file under `src/database/tables/<table_name>.sql` (with `CREATE TABLE IF NOT EXISTS` plus idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` for existing databases). Heavy one-time data backfills live in `src/scripts/backfillSchemaData.ts` (`npm run db:backfill`), and heavy GIN trigram indexes stay deferred to `VoterProvisionService.buildSearchIndexes`.
2. Every table file must be registered once in `src/database/manifest.ts` with dependency order and `target: 'master' | 'tenant' | 'both'`. The runner (`src/database/runner.ts`) tracks SHA-256 checksums in `schema_migrations` so unchanged files are skipped and edited files re-apply transactionally.
3. Run `npm run db:check` (or `npm run db:check:static` in CI) to verify manifest sync and Master–Tenant column/type parity before provisioning.
4. Any table or column addition, alteration, or index modification **MUST** be reflected in `backend/docs/database/tables/<table_name>.md` and `backend/docs/database/schema.md`.
