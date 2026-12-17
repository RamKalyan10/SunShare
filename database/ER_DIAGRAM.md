# SunShare Database ER Diagram

Entity-Relationship diagram generated from [`schema.sql`](./schema.sql) for the `sunshare_db` MySQL schema (13 tables).

```mermaid
erDiagram
    communities {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR name "VARCHAR(150), NOT NULL"
        VARCHAR address "VARCHAR(255), NOT NULL"
        VARCHAR city "VARCHAR(100), NOT NULL"
        VARCHAR state "VARCHAR(100), NOT NULL"
        VARCHAR contact_number "VARCHAR(30), NOT NULL"
        VARCHAR contact_email "VARCHAR(150), NULL"
        TEXT description "NULL"
        INT approx_residences "NULL"
        INT num_blocks "NULL"
        VARCHAR status "VARCHAR(30), NOT NULL, default PENDING"
        DATETIME created_at "NOT NULL"
        DATETIME updated_at "NOT NULL"
    }

    residences {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT community_id FK "NOT NULL"
        VARCHAR block_number UK "VARCHAR(30), NOT NULL"
        VARCHAR flat_number UK "VARCHAR(30), NOT NULL"
        VARCHAR street "VARCHAR(100), NULL"
        VARCHAR status "VARCHAR(30), NOT NULL, default ACTIVE"
        DATETIME created_at "NOT NULL"
        DATETIME updated_at "NOT NULL"
    }

    users {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT community_id FK "NULL"
        BIGINT residence_id FK "NULL"
        VARCHAR name "VARCHAR(120), NOT NULL"
        VARCHAR username UK "VARCHAR(80), NOT NULL"
        VARCHAR email "VARCHAR(150), NULL"
        VARCHAR phone "VARCHAR(30), NULL"
        VARCHAR password_hash "VARCHAR(255), NOT NULL"
        VARCHAR role "VARCHAR(30), NOT NULL"
        VARCHAR member_type "VARCHAR(20), NULL"
        VARCHAR account_status "VARCHAR(30), NOT NULL, default ACTIVE"
        BOOLEAN must_change_password "NOT NULL, default FALSE"
        BOOLEAN profile_completed "NOT NULL, default FALSE"
        DATETIME created_at "NOT NULL"
        DATETIME updated_at "NOT NULL"
    }

    installations {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT community_id FK "NOT NULL"
        BIGINT residence_id FK "NOT NULL"
        BIGINT owner_id FK "NOT NULL"
        VARCHAR installation_name "VARCHAR(150), NOT NULL"
        VARCHAR installation_type "VARCHAR(40), NOT NULL"
        DECIMAL capacity_kw "DECIMAL(10,2), NOT NULL"
        VARCHAR location "VARCHAR(200), NULL"
        DATE commissioned_on "NULL"
        VARCHAR inverter_brand "VARCHAR(100), NULL"
        VARCHAR inverter_model "VARCHAR(100), NULL"
        VARCHAR supporting_doc_url "VARCHAR(500), NULL"
        VARCHAR status "VARCHAR(30), NOT NULL, default SUBMITTED"
        TEXT review_remarks "NULL"
        DATETIME created_at "NOT NULL"
        DATETIME updated_at "NOT NULL"
    }

    meters {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT residence_id FK "NOT NULL"
        BIGINT installation_id FK "NULL"
        VARCHAR meter_identifier UK "VARCHAR(80), NOT NULL"
        VARCHAR meter_type "VARCHAR(30), NOT NULL"
        VARCHAR source_type "VARCHAR(40), NOT NULL"
        VARCHAR unit "VARCHAR(10), NOT NULL, default kWh"
        VARCHAR status "VARCHAR(30), NOT NULL, default ACTIVE"
        DATETIME created_at "NOT NULL"
    }

    energy_readings {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT community_id FK "NOT NULL"
        BIGINT residence_id FK "NOT NULL"
        BIGINT meter_id FK "NOT NULL"
        BIGINT installation_id FK "NULL"
        BIGINT submitted_by FK "NOT NULL"
        VARCHAR reading_type "VARCHAR(20), NOT NULL"
        VARCHAR reading_mode "VARCHAR(30), NOT NULL"
        DATE period_start "NOT NULL"
        DATE period_end "NOT NULL"
        DECIMAL quantity_kwh "DECIMAL(12,3), NOT NULL"
        DECIMAL calculated_kwh "DECIMAL(12,3), NULL"
        BOOLEAN is_correction "NOT NULL, default FALSE"
        BIGINT parent_reading_id FK "NULL, self-reference"
        VARCHAR status "VARCHAR(30), NOT NULL, default SUBMITTED"
        DATETIME created_at "NOT NULL"
        DATETIME updated_at "NOT NULL"
    }

    reading_evidence {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT reading_id FK "NOT NULL"
        VARCHAR file_url "VARCHAR(500), NOT NULL"
        VARCHAR original_filename "VARCHAR(255), NOT NULL"
        VARCHAR file_type "VARCHAR(50), NOT NULL"
        VARCHAR evidence_type "VARCHAR(40), NOT NULL"
        DATETIME uploaded_at "NOT NULL"
    }

    reading_reviews {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT reading_id FK "NOT NULL"
        BIGINT reviewer_id FK "NOT NULL"
        VARCHAR decision "VARCHAR(30), NOT NULL"
        TEXT remarks "NULL"
        DATETIME reviewed_at "NOT NULL"
    }

    anomalies {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT reading_id FK "NOT NULL"
        BIGINT community_id FK "NOT NULL"
        VARCHAR anomaly_type "VARCHAR(50), NOT NULL"
        VARCHAR severity "VARCHAR(20), NOT NULL"
        TEXT description "NOT NULL"
        VARCHAR status "VARCHAR(30), NOT NULL, default OPEN"
        DATETIME detected_at "NOT NULL"
        DATETIME resolved_at "NULL"
    }

    community_posts {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT community_id FK "NOT NULL"
        BIGINT author_id FK "NOT NULL"
        VARCHAR title "VARCHAR(200), NOT NULL"
        TEXT description "NOT NULL"
        VARCHAR category "VARCHAR(40), NOT NULL"
        VARCHAR status "VARCHAR(30), NOT NULL, default PENDING"
        DATETIME created_at "NOT NULL"
        DATETIME updated_at "NOT NULL"
    }

    notifications {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT user_id FK "NOT NULL"
        VARCHAR message "VARCHAR(500), NOT NULL"
        VARCHAR notification_type "VARCHAR(50), NOT NULL"
        BOOLEAN is_read "NOT NULL, default FALSE"
        DATETIME created_at "NOT NULL"
    }

    audit_logs {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT actor_id "NULL, logical ref to users.id"
        VARCHAR action "VARCHAR(100), NOT NULL"
        VARCHAR entity_type "VARCHAR(80), NOT NULL"
        BIGINT entity_id "NULL, polymorphic target"
        TEXT details "NULL"
        DATETIME timestamp "NOT NULL"
    }

    emission_factors {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR region "VARCHAR(100), NOT NULL"
        DECIMAL factor_kg_per_kwh "DECIMAL(8,4), NOT NULL"
        VARCHAR source "VARCHAR(255), NOT NULL"
        DATE effective_from "NOT NULL"
        DATE effective_to "NULL"
        BOOLEAN is_active "NOT NULL, default TRUE"
    }

    communities ||--o{ residences : "has"
    communities |o--o{ users : "contains"
    residences |o--o{ users : "houses"
    communities ||--o{ installations : "registers"
    residences ||--o{ installations : "hosts"
    users ||--o{ installations : "owns"
    residences ||--o{ meters : "has"
    installations |o--o{ meters : "monitored by"
    communities ||--o{ energy_readings : "tracks"
    residences ||--o{ energy_readings : "records"
    meters ||--o{ energy_readings : "produces"
    installations |o--o{ energy_readings : "generates"
    users ||--o{ energy_readings : "submits"
    energy_readings |o--o{ energy_readings : "corrects (parent_reading_id)"
    energy_readings ||--o{ reading_evidence : "has"
    energy_readings ||--o{ reading_reviews : "reviewed in"
    users ||--o{ reading_reviews : "reviews"
    energy_readings ||--o{ anomalies : "triggers"
    communities ||--o{ anomalies : "flags"
    communities ||--o{ community_posts : "hosts"
    users ||--o{ community_posts : "authors"
    users ||--o{ notifications : "receives"
    users |o..o{ audit_logs : "performs (no FK constraint)"
```

## Notes

- **Composite Unique Keys**:
  - `residences`: `(community_id, block_number, flat_number)` (`uk_residence_community_block_flat`)
  - `users`: `(community_id, username)` (`uk_users_community_username`)
  - `meters`: `(residence_id, meter_identifier)` (`uk_meters_residence_identifier`)
- **Unconstrained / Standalone Tables**:
  - `audit_logs.actor_id` is indexed and logically references `users.id` without a foreign key constraint, while `entity_type` + `entity_id` represent a polymorphic entity reference.
  - `emission_factors` is a standalone reference table keyed by `region` and active date range.
