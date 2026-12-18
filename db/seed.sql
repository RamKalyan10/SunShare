-- SunShare Seed Data (Representative sample data for local development)
USE sunshare_db;

-- Default Emission Factor (CEA India Grid Average - documented example)
INSERT INTO emission_factors (region, factor_kg_per_kwh, source, effective_from, is_active)
VALUES ('India National Grid', 0.7160, 'Central Electricity Authority (CEA) CO2 Baseline Database v19', '2024-01-01', TRUE);

-- Note: Application DataInitializer also seeds the Platform Admin and sample community on startup if empty.
