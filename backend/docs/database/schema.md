# PostgreSQL Database Schema Directory

All database tables are documented individually in separate Markdown files under the [`tables/`](./tables/) directory.
For the complete multi-tenant database placement and deletion architecture, see [**Multi-Tenant DB Architecture (`db.md`)**](./db.md).

---

## 📚 Master & Entity Tables Index

| Table Name                         | File Link                                                                     | Description                                                                                |
| :-----------------------------------| :------------------------------------------------------------------------------| :-------------------------------------------------------------------------------------------|
| **`states`**                       | [`states.md`](./tables/states.md)                                             | State entities master                                                                      |
| **`districts`**                    | [`districts.md`](./tables/districts.md)                                       | Administrative districts master                                                            |
| **`talukas`**                      | [`talukas.md`](./tables/talukas.md)                                           | Administrative talukas (tehsils) master                                                    |
| **`villages`**                     | [`villages.md`](./tables/villages.md)                                         | Administrative villages master (independent voter residence data)                          |
| **`parliamentary_constituencies`** | [`parliamentary_constituencies.md`](./tables/parliamentary_constituencies.md) | Lok Sabha parliamentary constituencies master                                              |
| **`assembly_constituencies`**      | [`assembly_constituencies.md`](./tables/assembly_constituencies.md)           | Vidhan Sabha assembly constituencies master                                                |
| **`wards`**                        | [`wards.md`](./tables/wards.md)                                               | Electoral wards / prabhags under Assembly Constituencies                                   |
| **`booths`**                       | [`booths.md`](./tables/booths.md)                                             | Polling booth locations under Wards and ACs with pre-aggregated voter & gender counts      |
| **`parties`**                      | [`parties.md`](./tables/parties.md)                                           | Political parties and symbol logos master                                                  |
| **`religions`**                    | [`religions.md`](./tables/religions.md)                                       | Religions master entity reference                                                          |
| **`castes`**                       | [`castes.md`](./tables/castes.md)                                             | Castes & subcastes master hierarchy                                                        |
| **`profession_categories`**        | [`profession_categories.md`](./tables/profession_categories.md)               | Broad profession and occupational category master                                          |
| **`professions`**                  | [`professions.md`](./tables/professions.md)                                   | Specific professions and occupations classified under profession categories                 |
| **`voters`**                       | [`voters.md`](./tables/voters.md)                                             | Core voter records, polling booths, constituency data, family mapping & household network  |
| **`external_influencers`**         | [`external_influencers.md`](./tables/external_influencers.md)                 | Out-of-AC / non-voter social influencers created by name and mobile number                 |
| **`admin_users`**                  | [`admin_users.md`](./tables/admin_users.md)                                   | System user accounts, admin profiles, authorization roles, parent leader hierarchy         |
| **`tenant_users`**                 | [`tenant_users.md`](./tables/tenant_users.md)                                 | Campaign volunteer cadre, field leaders, credentials, and constituency assignments         |
| `user_booth_assignments`           | [`user_booth_assignments.md`](./tables/user_booth_assignments.md)             | Junction table mapping leaders, sub-leaders, and supporters to polling booths              |
| `user_synced_contacts`             | [`user_synced_contacts.md`](./tables/user_synced_contacts.md)                 | Junction table tracking mobile device contacts synced to matched voters                    |
| **`campaign_settings`**            | [`campaign_settings.md`](./tables/campaign_settings.md)                       | Campaign settings, FCM/APNs push credentials, candidate profile, field worker rules        |
| **`whatsapp_templates`**           | [`whatsapp_templates.md`](./tables/whatsapp_templates.md)                     | Multi-lingual WhatsApp templates, dynamic variables, and Meta status                       |
| **`tenants`**                      | [`tenants.md`](./tables/tenants.md)                                           | Dedicated standalone tenant organizations, admin credentials, assigned PC/AC geography & parties |
| **`tenant_roles`**                 | [`tenant_roles.md`](./tables/tenant_roles.md)                                 | Tier 1 Super Admin Tenant feature access packages & tab ceilings                           |
| **`tenant_user_roles`**            | [`tenant_user_roles.md`](./tables/tenant_user_roles.md)                       | Tier 2 Tenant User Roles (PC/AC Leaders, Sub-Leaders, Supporters) & voter edit permissions |
| **`tenant_sync_outbox`**           | [`tenant_sync_outbox.md`](./tables/tenant_sync_outbox.md)                     | Transactional outbox queue for resilient Tenant DB -> Master DB auto-updates               |
| **`master_voter_sync_queue`**     | [`master_voter_sync_queue.md`](./tables/master_voter_sync_queue.md)           | Asynchronous queue for Master DB -> Tenant DB voter replication with automated retries      |
| **`otp_verifications`**            | [`otp_verifications.md`](./tables/otp_verifications.md)                       | Mobile OTP authentication codes, rate limit tracking, attempts counter & expiration        |
| **`audit_logs`**                   | [`audit_logs.md`](./tables/audit_logs.md)                                     | Security audit trail, administrative action tracking, and event logging                   |
| **`bulk_upload_demos`**            | [`bulk_upload_demos.md`](./tables/bulk_upload_demos.md)                       | Dedicated sandbox and benchmark testing table for Super Admin bulk imports                 |
| **`app_versions`**                 | [`app_versions.md`](./tables/app_versions.md)                                 | Mobile app version thresholds, store URLs, force update rules, and maintenance status      |
| **`tenant_dashboard_stats`**       | [`tenant_dashboard_stats.md`](./tables/tenant_dashboard_stats.md)             | Pre-aggregated rollup cache for instant (<5ms) tenant campaign dashboard metric loading    |
| **`volunteer_activity_logs`**      | [`volunteer_activity_logs.md`](./tables/volunteer_activity_logs.md)           | Telemetry tracking volunteer outreach actions (calls, WhatsApp messages, SMS) for voters |
| **`volunteer_field_updates`**       | [`volunteer_field_updates.md`](./tables/volunteer_field_updates.md)           | Volunteer field-level survey updates, value audit diffs, and gamification points awarded |
| **`elections`**                    | [`elections.md`](./tables/elections.md)                                       | Election master entities, dates, targets, active/default campaign toggles                  |
| **`tenant_elections`**             | [`tenant_elections.md`](./tables/tenant_elections.md)                         | Super Admin assignments of master elections to tenant organizations with active defaults   |
| **`voter_election_statuses`**      | [`voter_election_statuses.md`](./tables/voter_election_statuses.md)           | Election-wise voter turnout, polling-day telemetry & historical records |
| **`election_booth_turnout`**       | [`election_booth_turnout.md`](./tables/election_booth_turnout.md)             | Real-time pre-aggregated counter cache per booth per election for instant (<5ms) turnout  |



---

## 🔑 Key & Index Architecture
* [**Unique Keys & Constraints Reference**](./unique_keys_reference.md): Full reference of primary keys, unique constraints, and composite unique keys across all tables.

## 🛠️ Per-Table Schema Management
* Source SQL files: `backend/src/database/tables/<table_name>.sql` (37 tables, 1-to-1 with `tables/*.md`)
* Manifest (single source of truth for order + target DB): `backend/src/database/manifest.ts`
* Checksum runner (`schema_migrations` table): `backend/src/database/runner.ts` (`npm run migrate` / `npm run migrate:dist`)
* Parity check (manifest + live Master-vs-Tenant columns/types): `backend/src/database/parityCheck.ts` (`npm run db:check` / `npm run db:check:static`)
* One-time data backfill (separate from DDL): `backend/src/scripts/backfillSchemaData.ts` (`npm run db:backfill`)

