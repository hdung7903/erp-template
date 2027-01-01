<div align="center">

# hdung7903 Workspace

**Nền tảng quản lý dự án cho công ty phần mềm: Scrum, timesheet, nguồn lực và lợi nhuận dự án trong một hệ thống.**

[![CI](https://github.com/hdung7903/erp-template/actions/workflows/ci.yml/badge.svg)](https://github.com/hdung7903/erp-template/actions/workflows/ci.yml)

**[Dùng thử trực tuyến: erp.hdung7903.id.vn](https://erp.hdung7903.id.vn)** · [Lộ trình (PLAN)](docs/PLAN.md) · [Kiến trúc](docs/architecture.md) · [ERD](docs/erd.md) · [ADR](docs/adr)

![Tour: đăng nhập, dashboard, kéo thẻ trên board, báo cáo luồng, lợi nhuận dự án](docs/screenshots/demo.gif)

</div>

Hệ thống quản lý dự án cho **công ty phần mềm**: Agile/Scrum (Sprint, Kanban realtime, Burndown/Velocity/CFD), **timesheet và chi phí nhân công**, **kế hoạch nguồn lực**, **khách hàng, hợp đồng và lợi nhuận dự án**, release notes tự sinh, liên kết commit/PR GitHub, nhân sự, chat thời gian thực. Backend Spring Boot + frontend Next.js, chạy toàn bộ bằng Docker Compose.

> Dự án portfolio, dữ liệu trên bản demo là dữ liệu mẫu (có thể được đặt lại định kỳ).
> Các tài khoản bên dưới chỉ tồn tại ở chế độ demo (`APP_DEMO_ENABLED=true`). Khi triển khai thật, migration V29 vô hiệu hóa chúng; tạo tài khoản quản trị riêng với mật khẩu mạnh.

## Dùng thử nhanh

Mở **https://erp.hdung7903.id.vn**, bấm nút đăng nhập nhanh theo vai trò ở trang login, hoặc nhập tay (mật khẩu chung `123456789`):

| Vai trò | Email | Nên thử |
| :--- | :--- | :--- |
| Project Manager | `pm@hdung7903.id.vn` | Board, sprint, báo cáo luồng, nguồn lực, hợp đồng và lợi nhuận |
| Developer | `dev@hdung7903.id.vn` | Việc của tôi, log giờ, nộp timesheet tuần |
| HR Manager | `hr@hdung7903.id.vn` | Hồ sơ nhân sự, duyệt nghỉ phép |
| Admin | `admin@hdung7903.id.vn` | Toàn quyền, audit log, cấu hình hệ thống |

## Ảnh chụp màn hình

Ảnh chụp trên dữ liệu mẫu (chế độ demo), tài khoản Project Manager. Cách chụp lại: [`docs/screenshots/README.md`](docs/screenshots/README.md).

| | |
| :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard.png)<br>Dashboard: việc của tôi, sức khoẻ giao hàng | ![Kanban board](docs/screenshots/board.png)<br>Kanban sprint |
| ![Backlog](docs/screenshots/backlog.png)<br>Backlog và lập kế hoạch sprint | ![Báo cáo luồng](docs/screenshots/reports.png)<br>Cumulative Flow, cycle time |
| ![Timesheet](docs/screenshots/timesheet.png)<br>Timesheet tuần | ![Nguồn lực](docs/screenshots/resources.png)<br>Heatmap nguồn lực, cảnh báo quá tải |
| ![Lợi nhuận](docs/screenshots/billing.png)<br>Lợi nhuận theo dự án | ![Release notes](docs/screenshots/releases.png)<br>Release notes tự sinh |
| ![Chi tiết issue](docs/screenshots/issue-detail.png)<br>Chi tiết issue | ![Trang trạng thái](docs/screenshots/status.png)<br>Trang `/status` công khai |
| ![Đăng nhập](docs/screenshots/login.png)<br>Đăng nhập nhanh theo vai trò | ![Board trên mobile](docs/screenshots/board-mobile.png)<br>Board trên mobile (390px) |

## Sơ đồ kiến trúc

```mermaid
flowchart LR
    Browser["Trình duyệt"] -->|HTTPS| FE["Next.js 16 (App Router)"]
    FE -->|REST /api/v1| BE["Spring Boot 4 (modular monolith)"]
    Browser <-->|WebSocket: chỉ đẩy id| BE
    GH["GitHub webhook (HMAC)"] --> BE
    BE --> PG[("PostgreSQL 17 + Flyway")]
    BE --> RD[("Redis")]
```

Chi tiết từng module và luồng dữ liệu: [`docs/architecture.md`](docs/architecture.md), [`docs/erd.md`](docs/erd.md), [`docs/adr`](docs/adr).

## Tính năng chính

| Phân hệ | Nội dung |
| :--- | :--- |
| **Dự án & Scrum** | Tạo dự án (Scrum/Kanban), quản lý thành viên & vai trò (PO/SM/Dev/QA…), vòng đời Sprint *Planning → Active → Completed* (chuyển issue dở dang sang backlog/Sprint sau), issue key tự sinh `HDW-123`, Epic/Story/Task/Bug, Kanban kéo-thả, bình luận, Burndown & Velocity |
| **Timesheet & chi phí** | Ghi nhận giờ làm theo issue (≤ 24h/ngày), tiến độ so với ước lượng, timesheet tuần cá nhân, timesheet tháng theo dự án kèm **chi phí nhân công** tính theo đơn giá cấp bậc |
| **Nguồn lực** | Phân bổ % nhân sự vào dự án theo khoảng ngày, heatmap utilization theo tuần, tự trừ ngày nghỉ phép đã duyệt, cảnh báo quá tải |
| **Khách hàng & doanh thu** | Khách hàng, hợp đồng trọn gói / T&M, milestone *Dự kiến → Đã xuất hoá đơn → Đã thanh toán*, doanh thu − chi phí − biên lợi nhuận theo dự án (quy tắc ở [ADR-0007](docs/adr/0007-revenue-recognition.md)) |
| **Phát hành** | Release theo phiên bản, gán issue, phát hành, release notes Markdown tự sinh (tính năng / sửa lỗi / cải tiến) |
| **Tích hợp GitHub** | Webhook ký HMAC: commit/PR chứa `HDW-123` tự liên kết vào issue, hiển thị trạng thái PR |
| **Báo cáo luồng & dashboard** | Cumulative Flow, cycle/lead time, throughput; dashboard theo vai trò (việc của tôi, sức khoẻ sprint, quá tải, công nợ) |
| **Realtime** | Board tự cập nhật khi người khác đổi issue, trạng thái online thật qua WebSocket (chỉ đẩy id, xem [ADR-0003](docs/adr/0003-realtime-ids-only.md)) |
| **Nhân sự (HRM)** | Hồ sơ, kỹ năng, phòng ban, cấp bậc, hợp đồng (validation Luật Lao động VN), nghỉ phép duyệt 2 cấp PM → HR, chấm công IP/GPS |
| **Cộng tác** | Chat kênh dự án tự đồng bộ thành viên, DM, thông báo realtime (WebSocket), lịch họp, ticket hỗ trợ nội bộ |
| **Bảo mật** | JWT access/refresh tách loại + thu hồi khi logout, RBAC theo permission, OTP khôi phục mật khẩu (giới hạn lượt thử, chống dò email), audit log, soft delete |

## Kiến trúc

```
erp-template/
├── erp-be/erp/          # Backend  — Spring Boot 4 (Java 17), modular monolith
├── erp-fe/              # Frontend — Next.js 16 (React 19, TypeScript)
├── docs/                # PLAN, architecture, ERD, ADR, screenshots
├── docker-compose.yml   # PostgreSQL + Redis + Backend + Frontend
└── .github/             # CI (GitHub Actions) + Dependabot
```

- **Backend** — *modular monolith*, mỗi nghiệp vụ là một module trong `com.hdung7903.erp.modules` (auth, user, hrm, project, issue, worklog, resource, billing, release, integration, report, dashboard, ticket, calendar, chat, notification, setting). Flyway quản lý schema, Hibernate ở chế độ `validate`.
- **Frontend** — App Router; logic nghiệp vụ tách dần vào `erp-fe/features/<module>`, gọi API qua `erp-fe/services`.
- **API docs** — Swagger UI tại `http://localhost:8080/api/v1/swagger-ui.html`.

## Tech stack

**Backend:** Spring Boot 4 · Spring Security (JWT) · Spring Data JPA · PostgreSQL 17 · Flyway · Redis · WebSocket · Spring Mail + Thymeleaf · Actuator (health/info public; other endpoints admin-only; Prometheus off by default) · springdoc-openapi · JUnit 5 + Mockito

**Email thông báo (tuỳ chọn):** đặt `SPRING_MAIL_*` (SMTP) và `APP_MAIL_ENABLED=true` (xem `.env.example`); mỗi người dùng tự bật ở Cài đặt cá nhân. Mặc định tắt; gửi bất đồng bộ, lỗi chỉ ghi log.

**Frontend:** Next.js 16 · React 19 · TypeScript · Redux Toolkit · Tailwind CSS v4 · shadcn/ui · Recharts · Zod · Vitest

**DevOps:** Docker (multi-stage, non-root) · GitHub Actions (test với Testcontainers Postgres/Redis, lint, build, `pnpm audit`) · Dependabot

## Bắt đầu nhanh (Docker Compose)

```bash
cp .env.example .env
# Sửa .env: đặt POSTGRES_PASSWORD và APP_JWT_SECRET (openssl rand -base64 32)
docker compose up --build
```

| Dịch vụ | Địa chỉ |
| :--- | :--- |
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8080/api/v1 |
| Swagger UI | http://localhost:8080/api/v1/swagger-ui.html |
| PostgreSQL | localhost:5433 |

Tài khoản demo: xem bảng [Dùng thử nhanh](#dùng-thử-nhanh) ở trên (với `APP_DEMO_ENABLED=true` các tài khoản này được tạo sẵn).

## Chạy thủ công (development)

```bash
# Hạ tầng
docker compose up -d db redis

# Backend (APP_JWT_SECRET để trống sẽ dùng key tạm thời — chỉ cho dev)
# Postgres của compose publish ở cổng 5433
cd erp-be/erp
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/erp SPRING_DATASOURCE_PASSWORD=<POSTGRES_PASSWORD> ./mvnw spring-boot:run

# Frontend
cd erp-fe && pnpm install && pnpm run dev
```

Đặt `APP_DEMO_ENABLED=true` để tự nạp dữ liệu demo (2 dự án, sprint, issue, giờ làm, phân bổ, hợp đồng, release); seeder idempotent. Webhook GitHub cần `GITHUB_WEBHOOK_SECRET`. Biến môi trường được liệt kê trong [`.env.example`](.env.example). Không commit `.env` hay bất kỳ secret nào.

**Chế độ khóa demo (`APP_DEMO_LOCKDOWN`)**: khi `true` (mặc định trong `docker-compose.yml`, mặc định `false` trong code), chỉ các tài khoản demo được seed mới đăng nhập được; mọi đường tạo tài khoản/khôi phục mật khẩu/đổi mật khẩu, onboarding nhân sự, ticket ACCOUNT_REQUEST, gửi email và WebSocket (`/api/v1/ws/**`) đều bị chặn (403). Cờ `app.demoLockdown` hiển thị ở `/api/v1/actuator/info`. Xem [ADR-0009](docs/adr/0009-demo-lockdown.md). Đặt `APP_DEMO_LOCKDOWN=false` cho môi trường thật.

## Vận hành: IP client sau reverse proxy

Rate limit đăng nhập và kiểm tra IP chấm công dùng chung `ClientIpResolver`. Biến `APP_RATE_LIMIT_TRUSTED_PROXY_HOPS`
(mặc định trong code `0`; `docker-compose.yml` prod đặt `1` = chỉ Traefik) là số proxy tin cậy phía trước backend: `0` bỏ qua `X-Forwarded-For` (khi backend bị truy
cập trực tiếp), `N` lấy phần tử thứ N tính từ bên phải. Chi tiết: [docs/ops/coolify.md](docs/ops/coolify.md).

## Vận hành: sao lưu PostgreSQL

```bash
docker compose --profile backup up -d db-backup   # pg_dump mỗi ngày, giữ 7 bản mới nhất (volume db_backups)
./ops/backup/test-backup.sh                       # kiểm thử dump + retention + restore trên container tạm
```

Hướng dẫn restore và cấu hình tương đương trên Coolify: [docs/ops/coolify.md](docs/ops/coolify.md).

## Vận hành: giám sát (tùy chọn)

```bash
# .env: MANAGEMENT_SERVER_PORT=8081 và MANAGEMENT_ENDPOINTS_WEB_EXPOSURE_INCLUDE=health,info,prometheus
docker compose --profile monitoring up -d --build backend prometheus grafana
# Grafana: http://localhost:3001 (dashboard "ERP Backend"), Prometheus: http://localhost:9090 (chỉ bind 127.0.0.1)
```

Mặc định không bật gì. Prometheus scrape qua cổng management (không xác thực, mọi container cùng network compose gọi được; bảo vệ là không publish cổng ra host), cổng chính vẫn yêu cầu ADMIN. Chi tiết: [docs/ops/monitoring.md](docs/ops/monitoring.md).

## Testing

```bash
cd erp-be/erp && ./mvnw verify   # cần JDK 25 + Docker (Testcontainers tự dựng PostgreSQL + Redis)
cd erp-fe && pnpm run test:coverage && pnpm run lint && pnpm run build   # `pnpm test` chạy nhanh, không đo coverage
```

CI chạy toàn bộ các bước trên cho mỗi push/PR vào `main`.

**Integration test:** `TestcontainersInitializer` (đăng ký trong `src/test/resources/META-INF/spring.factories`) khởi động một PostgreSQL 17 và một Redis 7 dùng chung cho cả lần chạy test, nên không cần chạy DB thủ công; CI cũng dùng cách này. Muốn dùng DB/Redis có sẵn thì đặt `SPRING_DATASOURCE_URL` (và `SPRING_REDIS_HOST`), khi đó container bị bỏ qua. Backend yêu cầu JDK 25 (LTS) vì OpenPDF 4.x.

**Coverage:** backend dùng JaCoCo, `mvnw verify` fail nếu line coverage tổng thể dưới ngưỡng tối thiểu trong `erp-be/erp/pom.xml` (đặt sát dưới mức hiện tại để chặn tụt lùi, nâng dần theo thời gian). Frontend dùng Vitest + Testing Library (provider v8, đo `lib`, `hooks`, `services`, `store`, `components`, `features`; bỏ qua `app/`, `components/ui` và type sinh tự động). `pnpm run test:coverage` fail nếu dưới ngưỡng trong `erp-fe/vitest.config.ts` (hiện: lines/statements 42%, functions 45%, branches 30%, đặt sát dưới mức đo được ~48% lines; nâng dần). Test nằm trong `erp-fe/__tests__/` (api-client + luồng refresh token, session, i18n runtime, store/auth-slice, hooks, services với `apiFetch` được mock, và các component có logic như kanban, mention-input, permission gate, data-table). Báo cáo HTML được upload ở artifact `backend-coverage` của mỗi lần chạy CI.

## License

Dự án mẫu phục vụ mục đích học tập và trình diễn.
