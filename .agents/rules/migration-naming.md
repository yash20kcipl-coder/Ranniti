# Per-Table SQL Naming & Manifest Convention Rule

When managing SQL schema files under `backend/src/database/tables/`:

## Mandatory Rules
1. **NO Numeric or Timestamp Prefixes**: Never add numeric, timestamp, or sequential prefixes (e.g. `170000000..._` or `001_`) to SQL filenames.
2. **One `snake_case` File Per Table**: Name each file directly after its table name (e.g. `voters.sql`, `booths.sql`, `tenants.sql`).
3. **No Standalone `add_*.sql` Files**: Add new columns/keys inside the existing representative `<table_name>.sql` file (both `CREATE TABLE IF NOT EXISTS` and idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`).
4. **Register Once in `manifest.ts`**: Every table file in `backend/src/database/tables/` must be registered exactly once in `backend/src/database/manifest.ts` with FK parent-first order and `target: 'master' | 'tenant' | 'both'`.
5. **Verify Automatically**: `npm run db:check:static` (also run on `prebuild`) enforces these naming and manifest rules.
