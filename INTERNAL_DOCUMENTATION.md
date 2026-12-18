# SunShare — Internal Codebase Documentation

This document provides an internal reference for every file in the **SunShare** repository, organized by folder and architectural layer, along with its exact file name, path, and role in the codebase.

---

## 1. Repository Root & Folder Naming Convention

| Folder / File | Purpose |
|---|---|
| `README.md` | Top-level project overview, 3-folder structure guide, database/backend setup instructions, and local dev seed credentials. |
| `INTERNAL_DOCUMENTATION.md` | Complete internal file-by-file documentation (this file). |
| `db/` | Contains all MySQL database DDL and seed scripts. |
| `backend/` | Contains the Java 17 / Spring Boot 3.x REST API Maven project. |
| `frontend/` | Contains the React + Vite frontend application (`frontend/README.md` placeholder until frontend implementation). |

**File Naming Standards Used:**
- **Java classes:** `PascalCase` matching the exact class/interface/enum name (`<Entity>.java`, `<Entity>Repository.java`, `<Domain>Service.java`, `<Domain>Controller.java`, `<Domain>Dtos.java`).
- **Configuration & Build:** Standard Maven/Spring Boot names (`pom.xml`, `application.properties`, `application-test.properties`).
- **SQL Scripts:** Lowercase descriptive names (`schema.sql`, `seed.sql`).

---

## 2. Database Folder (`db/`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `schema.sql` | `db/schema.sql` | Creates `sunshare_db` and defines all 13 normalized MySQL tables (`communities`, `residences`, `users`, `installations`, `meters`, `energy_readings`, `reading_evidence`, `reading_reviews`, `anomalies`, `community_posts`, `notifications`, `audit_logs`, `emission_factors`) with PKs, FKs, unique constraints, and query indexes. |
| `seed.sql` | `db/seed.sql` | Inserts initial reference data into `sunshare_db` (default `India National Grid` emission factor with documented CEA source). |

---

## 3. Frontend Folder (`frontend/`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `README.md` | `frontend/README.md` | Placeholder documentation marking the `frontend/` workspace for the React + Vite application. |

---

## 4. Backend Build, Entry Point & Configuration (`backend/`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `pom.xml` | `backend/pom.xml` | Maven build descriptor for Spring Boot 3.3.5 (Java 17) with dependencies for Web, JPA, Security, Validation, Actuator, MySQL Driver, JJWT, Springdoc OpenAPI, OpenCSV, OpenPDF, Lombok, and H2/Spring Test. |
| `application.properties` | `backend/src/main/resources/application.properties` | Runtime configuration for server port, MySQL connection (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`), JPA/Hibernate, JWT secret/expiry, multipart upload limits, anomaly thresholds, and Swagger UI paths. |
| `SunShareApplication.java` | `backend/src/main/java/com/sunshare/SunShareApplication.java` | Main Spring Boot application entry point (`@SpringBootApplication`). |

### 4.1 Configuration Classes (`com.sunshare.config`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `SecurityConfig.java` | `backend/src/main/java/com/sunshare/config/SecurityConfig.java` | Configures stateless Spring Security filter chain, BCrypt password encoder, CORS policy, method-level `@PreAuthorize` security, public endpoints (`/api/auth/login`, `/api/public/**`, Swagger), and registers `JwtAuthenticationFilter`. |
| `OpenApiConfig.java` | `backend/src/main/java/com/sunshare/config/OpenApiConfig.java` | Configures OpenAPI 3 / Swagger UI metadata and JWT Bearer authentication scheme (`bearerAuth`). |
| `DataInitializer.java` | `backend/src/main/java/com/sunshare/config/DataInitializer.java` | `CommandLineRunner` (active when `!test` profile) that seeds the default `EmissionFactor`, Platform Admin (`admin`), sample community (`Green Heights`), manager (`manager`), and sample residence/member (`A-101`) if empty. |

---

## 5. Enums (`com.sunshare.enums`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `Role.java` | `backend/src/main/java/com/sunshare/enums/Role.java` | Top-level authentication roles: `PLATFORM_ADMIN`, `COMMUNITY_MANAGER`, `MEMBER`. |
| `MemberType.java` | `backend/src/main/java/com/sunshare/enums/MemberType.java` | Member sub-classification stored on `User`: `PROSUMER`, `CONSUMER`. |
| `AccountStatus.java` | `backend/src/main/java/com/sunshare/enums/AccountStatus.java` | User account lifecycle: `ACTIVE`, `INACTIVE`, `LOCKED`. |
| `CommunityStatus.java` | `backend/src/main/java/com/sunshare/enums/CommunityStatus.java` | Community approval lifecycle: `PENDING`, `ACTIVE`, `INACTIVE`, `REJECTED`. |
| `InstallationStatus.java` | `backend/src/main/java/com/sunshare/enums/InstallationStatus.java` | Solar installation approval workflow: `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `CORRECTION_REQUESTED`. |
| `InstallationType.java` | `backend/src/main/java/com/sunshare/enums/InstallationType.java` | Supported renewable installation categories: `ROOFTOP_SOLAR`, `SHARED_SOLAR`, `HYBRID`, `WIND`, `OTHER`. |
| `MeterType.java` | `backend/src/main/java/com/sunshare/enums/MeterType.java` | Distinguishes `CONSUMPTION` meters from `PRODUCTION` meters. |
| `SourceType.java` | `backend/src/main/java/com/sunshare/enums/SourceType.java` | Reading source hardware/app: `GRID_METER`, `SOLAR_INVERTER`, `SMART_APP`, `MANUAL`. |
| `ReadingType.java` | `backend/src/main/java/com/sunshare/enums/ReadingType.java` | Distinguishes `PRODUCTION` vs `CONSUMPTION` energy readings. |
| `ReadingMode.java` | `backend/src/main/java/com/sunshare/enums/ReadingMode.java` | Distinguishes `PERIOD_VALUE` (direct period total) vs `CUMULATIVE_VALUE` (running meter total). |
| `ReadingStatus.java` | `backend/src/main/java/com/sunshare/enums/ReadingStatus.java` | Reading verification lifecycle: `SUBMITTED`, `AUTOMATIC_VALIDATION`, `PENDING_REVIEW`, `APPROVED`, `REJECTED`, `CORRECTION_REQUESTED`. |
| `EvidenceType.java` | `backend/src/main/java/com/sunshare/enums/EvidenceType.java` | Supporting document types: `ELECTRICITY_BILL`, `METER_PHOTO`, `INVERTER_SCREENSHOT`, `CSV_EXPORT`, `OTHER`. |
| `AnomalyType.java` | `backend/src/main/java/com/sunshare/enums/AnomalyType.java` | Rule-based anomaly categories: `NEGATIVE_VALUE`, `DUPLICATE_PERIOD`, `MISSING_PERIOD`, `CAPACITY_EXCEEDED`, `HISTORICAL_SPIKE`, `CUMULATIVE_SEQUENCE_ERROR`, `MISSING_EVIDENCE`, `INVALID_PERIOD`. |
| `AnomalySeverity.java` | `backend/src/main/java/com/sunshare/enums/AnomalySeverity.java` | Severity levels for flagged anomalies: `LOW`, `MEDIUM`, `HIGH`. |
| `AnomalyStatus.java` | `backend/src/main/java/com/sunshare/enums/AnomalyStatus.java` | Manager resolution workflow for anomalies: `OPEN`, `ACKNOWLEDGED`, `RESOLVED`, `DISMISSED`. |
| `PostCategory.java` | `backend/src/main/java/com/sunshare/enums/PostCategory.java` | Opportunity Board categories: `SOLAR_INTEREST`, `GROUP_PURCHASE`, `AWARENESS`, `ENERGY_SAVING`, `SUSTAINABILITY`. |
| `PostStatus.java` | `backend/src/main/java/com/sunshare/enums/PostStatus.java` | Moderation states for community posts: `PENDING`, `APPROVED`, `REJECTED`, `ARCHIVED`. |
| `NotificationType.java` | `backend/src/main/java/com/sunshare/enums/NotificationType.java` | Event types for in-app notifications (installation/reading lifecycle, anomalies, announcements, password resets). |

---

## 6. JPA Entities (`com.sunshare.models`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `Community.java` | `backend/src/main/java/com/sunshare/models/Community.java` | Represents a residential community/housing society with address, contact info, block/residence counts, and `CommunityStatus`. |
| `Residence.java` | `backend/src/main/java/com/sunshare/models/Residence.java` | Represents a block/flat unit within a `Community`; enforces unique `(community_id, block_number, flat_number)`. |
| `User.java` | `backend/src/main/java/com/sunshare/models/User.java` | Represents Platform Admins, Community Managers, and shared Residence Member accounts (`community_id` + `username` unique). |
| `Installation.java` | `backend/src/main/java/com/sunshare/models/Installation.java` | Represents a renewable energy installation (capacity in kW, type, inverter info, commissioning date) linked to a `Residence` and owner `User`. |
| `Meter.java` | `backend/src/main/java/com/sunshare/models/Meter.java` | Represents a consumption grid meter or production solar inverter meter belonging to a `Residence` (and optionally an `Installation`). |
| `EnergyReading.java` | `backend/src/main/java/com/sunshare/models/EnergyReading.java` | Stores period-based or cumulative energy readings (`quantityKwh`, `calculatedKwh`), correction links, and `ReadingStatus`. |
| `ReadingEvidence.java` | `backend/src/main/java/com/sunshare/models/ReadingEvidence.java` | Stores metadata (`fileUrl`, `originalFilename`, `fileType`, `evidenceType`) for files attached to an `EnergyReading`. |
| `ReadingReview.java` | `backend/src/main/java/com/sunshare/models/ReadingReview.java` | Preserves audit history of manager review decisions and remarks on each `EnergyReading`. |
| `Anomaly.java` | `backend/src/main/java/com/sunshare/models/Anomaly.java` | Stores rule-based data quality alerts linked to an `EnergyReading` and `Community`. |
| `CommunityPost.java` | `backend/src/main/java/com/sunshare/models/CommunityPost.java` | Stores Community Opportunity Board posts (solar interest, group purchase, awareness) with moderation status. |
| `Notification.java` | `backend/src/main/java/com/sunshare/models/Notification.java` | Stores user-specific in-app notifications with read/unread tracking. |
| `AuditLog.java` | `backend/src/main/java/com/sunshare/models/AuditLog.java` | Stores immutable audit records of administrative actions, approvals, and resets. |
| `EmissionFactor.java` | `backend/src/main/java/com/sunshare/models/EmissionFactor.java` | Stores configurable grid CO2 emission factors (`factorKgPerKwh`), source citations, and effective dates. |

---

## 7. Repositories (`com.sunshare.repository`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `CommunityRepository.java` | `backend/src/main/java/com/sunshare/repository/CommunityRepository.java` | CRUD and status-filtered queries for `Community`. |
| `ResidenceRepository.java` | `backend/src/main/java/com/sunshare/repository/ResidenceRepository.java` | Community-scoped residence lookups and duplicate block/flat checks. |
| `UserRepository.java` | `backend/src/main/java/com/sunshare/repository/UserRepository.java` | Community-scoped username lookups, role/memberType counts, and paginated member lists. |
| `InstallationRepository.java` | `backend/src/main/java/com/sunshare/repository/InstallationRepository.java` | Owner, residence, and community-status queries for `Installation`. |
| `MeterRepository.java` | `backend/src/main/java/com/sunshare/repository/MeterRepository.java` | Residence and installation meter lookups. |
| `EnergyReadingRepository.java` | `backend/src/main/java/com/sunshare/repository/EnergyReadingRepository.java` | Overlapping period detection, latest approved reading lookup (for cumulative diffs), and `APPROVED`-only sum/trend aggregations. |
| `ReadingEvidenceRepository.java` | `backend/src/main/java/com/sunshare/repository/ReadingEvidenceRepository.java` | Fetches evidence attachments for a reading. |
| `ReadingReviewRepository.java` | `backend/src/main/java/com/sunshare/repository/ReadingReviewRepository.java` | Fetches review decision history for a reading. |
| `AnomalyRepository.java` | `backend/src/main/java/com/sunshare/repository/AnomalyRepository.java` | Community-scoped and reading-scoped anomaly queries. |
| `CommunityPostRepository.java` | `backend/src/main/java/com/sunshare/repository/CommunityPostRepository.java` | Paginated community post queries filtered by moderation status. |
| `NotificationRepository.java` | `backend/src/main/java/com/sunshare/repository/NotificationRepository.java` | Paginated user notifications and unread count queries. |
| `AuditLogRepository.java` | `backend/src/main/java/com/sunshare/repository/AuditLogRepository.java` | Persists and queries system audit logs. |
| `EmissionFactorRepository.java` | `backend/src/main/java/com/sunshare/repository/EmissionFactorRepository.java` | Resolves the active `EmissionFactor` for a given effective date. |

---

## 8. Security & Exception Handling (`com.sunshare.security`, `com.sunshare.exception`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `UserPrincipal.java` | `backend/src/main/java/com/sunshare/security/UserPrincipal.java` | `UserDetails` adapter carrying `id`, `communityId`, `residenceId`, `role`, `memberType`, and account status in the security context. |
| `JwtTokenProvider.java` | `backend/src/main/java/com/sunshare/security/JwtTokenProvider.java` | Signs and validates HMAC-SHA JWT tokens containing user identity, role, and community/residence claims. |
| `CustomUserDetailsService.java` | `backend/src/main/java/com/sunshare/security/CustomUserDetailsService.java` | Loads users by ID (for JWT filter) or by `(communityId, username)` (for login). |
| `JwtAuthenticationFilter.java` | `backend/src/main/java/com/sunshare/security/JwtAuthenticationFilter.java` | `OncePerRequestFilter` that extracts `Bearer` JWTs from `Authorization` headers and populates `SecurityContextHolder`. |
| `SecurityUtils.java` | `backend/src/main/java/com/sunshare/security/SecurityUtils.java` | Helper to retrieve the current `UserPrincipal` and enforce same-community data isolation (`assertSameCommunity`). |
| `BadRequestException.java` | `backend/src/main/java/com/sunshare/exception/BadRequestException.java` | Maps invalid input/upload errors to HTTP `400`. |
| `ForbiddenOperationException.java` | `backend/src/main/java/com/sunshare/exception/ForbiddenOperationException.java` | Maps cross-community or unauthorized resource access to HTTP `403`. |
| `ResourceNotFoundException.java` | `backend/src/main/java/com/sunshare/exception/ResourceNotFoundException.java` | Maps missing entity lookups to HTTP `404`. |
| `ConflictException.java` | `backend/src/main/java/com/sunshare/exception/ConflictException.java` | Maps duplicate usernames, residences, or overlapping readings to HTTP `409`. |
| `BusinessRuleException.java` | `backend/src/main/java/com/sunshare/exception/BusinessRuleException.java` | Maps semantic business rule violations (e.g., reading on unapproved installation, mixing reading modes) to HTTP `422`. |
| `GlobalExceptionHandler.java` | `backend/src/main/java/com/sunshare/exception/GlobalExceptionHandler.java` | `@RestControllerAdvice` converting validation, security, upload, and domain exceptions into structured JSON error responses. |

---

## 9. Data Transfer Objects (`com.sunshare.dto`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `AuthDtos.java` | `backend/src/main/java/com/sunshare/dto/AuthDtos.java` | Request/response DTOs for login, password change/reset, profile completion, and `/me`. |
| `CommunityDtos.java` | `backend/src/main/java/com/sunshare/dto/CommunityDtos.java` | DTOs for public stats, community registration/updates, manager creation, residences, members, and CSV import preview/results. |
| `InstallationDtos.java` | `backend/src/main/java/com/sunshare/dto/InstallationDtos.java` | DTOs for registering, reviewing, and returning solar installation details. |
| `ReadingDtos.java` | `backend/src/main/java/com/sunshare/dto/ReadingDtos.java` | DTOs for production/consumption reading submissions, reviews, evidence, and anomalies. |
| `InsightDtos.java` | `backend/src/main/java/com/sunshare/dto/InsightDtos.java` | DTOs for personal/community dashboards, monthly trends, installation comparisons, community posts, notifications, and emission reports. |

---

## 10. Services (`com.sunshare.service`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `AuditLogService.java` | `backend/src/main/java/com/sunshare/service/AuditLogService.java` | Records immutable audit log entries for administrative and review operations. |
| `NotificationService.java` | `backend/src/main/java/com/sunshare/service/NotificationService.java` | Creates notifications for users and manages inbox listing/read status. |
| `FileStorageService.java` | `backend/src/main/java/com/sunshare/service/FileStorageService.java` | Validates allowed file extensions (`jpg`, `jpeg`, `png`, `pdf`, `csv`) and stores evidence files safely on local disk. |
| `AuthService.java` | `backend/src/main/java/com/sunshare/service/AuthService.java` | Handles login, JWT issuance, password changes, forgot-password notifications, manager password resets, and profile completion. |
| `CommunityService.java` | `backend/src/main/java/com/sunshare/service/CommunityService.java` | Handles public stats, community onboarding/approval, manager creation, residences, member CRUD, and CSV bulk import (preview + commit). |
| `InstallationService.java` | `backend/src/main/java/com/sunshare/service/InstallationService.java` | Handles installation registration, Community Explorer visibility, and approval workflow (auto-upgrading `CONSUMER` to `PROSUMER` and creating a production `Meter`). |
| `AnomalyDetectionService.java` | `backend/src/main/java/com/sunshare/service/AnomalyDetectionService.java` | Runs rule-based checks on submitted readings (missing evidence, capacity plausibility, historical spikes, period gaps) and manages anomaly status. |
| `EnergyReadingService.java` | `backend/src/main/java/com/sunshare/service/EnergyReadingService.java` | Handles production/consumption submissions, cumulative diff calculation, mode-consistency & duplicate checks, evidence attachment, and manager review/history. |
| `InsightAndReportService.java` | `backend/src/main/java/com/sunshare/service/InsightAndReportService.java` | Computes `APPROVED`-only personal/community insights, monthly trends, installation comparisons, Opportunity Board posts, emission reports, and CSV/PDF exports. |

---

## 11. REST Controllers (`com.sunshare.controller`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `PublicController.java` | `backend/src/main/java/com/sunshare/controller/PublicController.java` | Exposes `/api/public/stats` and `/api/public/communities` for the landing page and login dropdown. |
| `AuthController.java` | `backend/src/main/java/com/sunshare/controller/AuthController.java` | Exposes `/api/auth/**` endpoints for login, password management, profile completion, and `/me`. |
| `PlatformController.java` | `backend/src/main/java/com/sunshare/controller/PlatformController.java` | Exposes `/api/platform/**` endpoints for community registration requests and Platform Admin approval/manager creation. |
| `CommunityController.java` | `backend/src/main/java/com/sunshare/controller/CommunityController.java` | Exposes `/api/community/**` endpoints for Community Managers (profile, residences, members, CSV import, password reset, status). |
| `InstallationController.java` | `backend/src/main/java/com/sunshare/controller/InstallationController.java` | Exposes `/api/installations/**` endpoints for registering, listing, viewing, and reviewing installations. |
| `ReadingController.java` | `backend/src/main/java/com/sunshare/controller/ReadingController.java` | Exposes `/api/readings/**` endpoints for multipart reading submission, review queue, review decisions/history, and anomaly management. |
| `InsightAndReportController.java` | `backend/src/main/java/com/sunshare/controller/InsightAndReportController.java` | Exposes `/api/insights/**`, `/api/community-posts/**`, `/api/reports/**` (JSON/CSV/PDF), and `/api/notifications/**`. |

---

## 12. Tests (`backend/src/test/`)

| File Name | Path | Purpose in Codebase |
|---|---|---|
| `application-test.properties` | `backend/src/test/resources/application-test.properties` | Configures H2 in-memory database (MySQL compatibility mode) and test upload directory for isolated integration tests. |
| `SunShareWorkflowIntegrationTest.java` | `backend/src/test/java/com/sunshare/SunShareWorkflowIntegrationTest.java` | End-to-end MockMvc integration tests covering login/401, installation registration & approval, unapproved production rejection (422), cross-community isolation (403), duplicate period rejection (409), anomaly flagging, approved-only dashboard totals, and CSV bulk import. |
