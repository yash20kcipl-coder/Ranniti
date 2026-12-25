# Per-Table Database Schema & Documentation Sync Rule

Whenever any table schema, column/key, data type, constraint, trigger, or index is added, altered, or removed in `backend/src/database/tables/<table_name>.sql`:

## Mandatory Rules
1. **Single File Per Table (`backend/src/database/tables/<table_name>.sql`)**:
   - Add new columns/keys directly inside the representative `<table_name>.sql` file in **both** `CREATE TABLE IF NOT EXISTS` (new DBs) and an idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` block (existing DBs).
   - Do **not** create standalone `add_*.sql` files or add inline `CREATE TABLE` / `ALTER TABLE` DDL inside runtime services, controllers, or seeders.
2. **Non-Destructive Live-Data Safety**:
   - Never put `DROP TABLE`, `DROP COLUMN`, `DROP INDEX`, `DROP TRIGGER`, `TRUNCATE`, `DELETE FROM`, or heavy `UPDATE` backfills inside `tables/*.sql`.
   - Put one-time or on-demand data backfills in `backend/src/scripts/backfillSchemaData.ts` (`npm run db:backfill`), and guard triggers with `IF NOT EXISTS (SELECT 1 FROM pg_trigger ...)`.
   - Keep heavy GIN trigram search indexes deferred to `VoterProvisionService.buildSearchIndexes`.
3. **Keep Provision Services & Manifest Synced**:
   - Register every table exactly once in `backend/src/database/manifest.ts` (FK parent-first order, `target: 'master' | 'tenant' | 'both'`).
   - Update the matching lookup provision service `COLUMNS` array and `SELECT` query under `backend/src/provisioning/services/*.provision.service.ts`.
4. **Keep Documentation Per Table Synced**:
   - Update `backend/docs/database/tables/<table_name>.md` and `backend/docs/database/schema.md` immediately to stay 100% in sync with `<table_name>.sql`.
5. **Verify Safely Without Affecting Live Data or Server**:
   - Run `npm run db:check:static` (auto-enforced on `prebuild`) — validates manifest sync, naming, no destructive DDL, no inline runtime DDL, doc file existence, and provision service `COLUMNS`.
   - Run read-only `npm run migrate:dry-run` before touching live DBs, apply additive updates via `npm run migrate` (or `npm run migrate:dist`), and confirm Master–Tenant parity with read-only `npm run db:check`.
   - Never run destructive `master.seeder.ts` / `npm run seed` resets against live databases (`ALLOW_DB_RESET` must remain unset in production).
