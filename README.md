# SunShare — Community Renewable Energy Intelligence & Exchange Platform

**Tagline:** Make local clean-energy generation and sharing more visible.

## Repository Structure

- `db/` — MySQL schema (`schema.sql`) and seed data (`seed.sql`)
- `backend/` — Java 17+ / Spring Boot 3.x REST API (`sunshare-backend`)
- `frontend/` — React + Vite application (upcoming)

## Backend & Database Setup

1. **Initialize MySQL Database**
   ```bash
   mysql -u root -p < db/schema.sql
   mysql -u root -p < db/seed.sql
   ```
   *(Spring Boot also auto-creates `sunshare_db` and seeds default development accounts via `DataInitializer` when running locally.)*

2. **Environment Variables (optional for local dev)**
   - `DB_URL` (default: `jdbc:mysql://localhost:3306/sunshare_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC`)
   - `DB_USERNAME` (default: `root`)
   - `DB_PASSWORD` (default: `root`)
   - `JWT_SECRET` (override in production)

3. **Run the Spring Boot Backend**
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   Swagger UI: `http://localhost:8080/swagger-ui.html`

4. **Default Seeded Accounts (Local Dev Only)**
   - **Platform Admin:** `username: admin`, `password: Admin@123` (no `communityId`)
   - **Community Manager (Green Heights, communityId=1):** `username: manager`, `password: Manager@123`
   - **Sample Member (Green Heights, communityId=1):** `username: A-101`, `password: Member@123`
