# Table: `external_influencers`

Stores out-of-AC or non-voter social influencers created by Name and Mobile Number, linked to a target polling booth (or AC-wide scope).

## Columns

| Column Name               | Data Type      | Nullable | Default             | Description |
| :------------------------ | :------------- | :------- | :------------------ | :---------- |
| `id`                      | `UUID`         | No       | `gen_random_uuid()` | Primary Key |
| `name`                    | `TEXT`         | No       | —                   | Full name of the external influencer |
| `mobile_no`               | `VARCHAR(20)`  | No       | —                   | Contact mobile number |
| `booth_id`                | `UUID`         | Yes      | `NULL`              | Foreign Key -> `booths(id)` (`ON DELETE SET NULL`) |
| `social_influencer_scope` | `VARCHAR(10)`  | No       | `'booth'`           | Scope (`'booth'` or `'ac'`) |
| `profession`              | `VARCHAR(150)` | Yes      | `NULL`              | Optional profession / designation |
| `notes`                   | `TEXT`         | Yes      | `NULL`              | Optional notes |
| `created_by`              | `UUID`         | Yes      | `NULL`              | User ID who created the record |
| `created_at`              | `TIMESTAMPTZ`  | No       | `NOW()`             | Creation timestamp |
| `updated_at`              | `TIMESTAMPTZ`  | No       | `NOW()`             | Last update timestamp |

## Indexes

| Index Name                         | Type   | Columns     | Purpose |
| :--------------------------------- | :----- | :---------- | :------ |
| `idx_external_influencers_booth_id`  | B-Tree | `booth_id`  | Fast lookup by target booth |
| `idx_external_influencers_mobile_no` | B-Tree | `mobile_no` | Fast search by mobile number |
| `idx_external_influencers_name`      | B-Tree | `name`      | Fast search by name |
