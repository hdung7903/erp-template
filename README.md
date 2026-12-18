# hdung7903 Workspace

[![CI](https://github.com/hdung7903/erp-template/actions/workflows/ci.yml/badge.svg)](https://github.com/hdung7903/erp-template/actions/workflows/ci.yml)

Hệ thống quản lý dự án cho **công ty phần mềm**: Agile/Scrum (Sprint, Kanban realtime, Burndown/Velocity/CFD), **timesheet và chi phí nhân công**, **kế hoạch nguồn lực**, **khách hàng, hợp đồng và lợi nhuận dự án**, release notes tự sinh, liên kết commit/PR GitHub, nhân sự, chat thời gian thực. Backend Spring Boot + frontend Next.js, chạy toàn bộ bằng Docker Compose.

> Dự án portfolio. **Demo trực tuyến: https://erp.hdung7903.id.vn** (tài khoản demo bên dưới). Lộ trình và đánh giá kỹ thuật: [`docs/PLAN.md`](docs/PLAN.md) · Kiến trúc: [`docs/architecture.md`](docs/architecture.md) · ERD: [`docs/erd.md`](docs/erd.md) · Quyết định kiến trúc: [`docs/adr`](docs/adr).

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

**Backend:** Spring Boot 4 · Spring Security (JWT) · Spring Data JPA · PostgreSQL 17 · Flyway · Redis · WebSocket · Spring Mail + Thymeleaf · Actuator/Prometheus · springdoc-openapi · JUnit 5 + Mockito

**Frontend:** Next.js 16 · React 19 · TypeScript · Redux Toolkit · Tailwind CSS v4 · shadcn/ui · Recharts · Zod · Vitest

**DevOps:** Docker (multi-stage, non-root) · GitHub Actions (test với Postgres/Redis service, lint, build, `npm audit`) · Dependabot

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

### Tài khoản demo

Mật khẩu chung: `123456789`

| Vai trò | Email |
| :--- | :--- |
| Admin | `admin@hdung7903.id.vn` |
| HR Manager | `hr@hdung7903.id.vn` |
| Project Manager | `pm@hdung7903.id.vn` |
| Developer | `dev@hdung7903.id.vn` |

## Chạy thủ công (development)

```bash
# Hạ tầng
docker compose up -d db redis

# Backend (APP_JWT_SECRET để trống sẽ dùng key tạm thời — chỉ cho dev)
# Postgres của compose publish ở cổng 5433
cd erp-be/erp
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/erp SPRING_DATASOURCE_PASSWORD=<POSTGRES_PASSWORD> ./mvnw spring-boot:run

# Frontend
cd erp-fe && npm install && npm run dev
```

Đặt `APP_DEMO_ENABLED=true` để tự nạp dữ liệu demo (2 dự án, sprint, issue, giờ làm, phân bổ, hợp đồng, release); seeder idempotent. Webhook GitHub cần `GITHUB_WEBHOOK_SECRET`. Biến môi trường được liệt kê trong [`.env.example`](.env.example). Không commit `.env` hay bất kỳ secret nào.

## Testing

```bash
cd erp-be/erp && ./mvnw verify   # cần PostgreSQL + Redis cho test context
cd erp-fe && npm test && npm run lint && npm run build
```

CI chạy toàn bộ các bước trên cho mỗi push/PR vào `main`.

## License

Dự án mẫu phục vụ mục đích học tập và trình diễn.
