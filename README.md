# hdung7903 Workspace

[![CI](https://github.com/hdung7903/erp-template/actions/workflows/ci.yml/badge.svg)](https://github.com/hdung7903/erp-template/actions/workflows/ci.yml)

Hệ thống quản lý dự án nội bộ cho **công ty phần mềm hdung7903**: Agile/Scrum (Sprint, Kanban, Burndown/Velocity), **timesheet & chi phí nhân công theo dự án**, quản lý nhân sự, lịch họp, chat thời gian thực và thông báo. Backend Spring Boot + frontend Next.js, chạy toàn bộ bằng Docker Compose.

> Dự án portfolio. Lộ trình phát triển và đánh giá kỹ thuật: [`docs/PLAN.md`](docs/PLAN.md).

## Tính năng chính

| Phân hệ | Nội dung |
| :--- | :--- |
| **Dự án & Scrum** | Tạo dự án (Scrum/Kanban), quản lý thành viên & vai trò (PO/SM/Dev/QA…), vòng đời Sprint *Planning → Active → Completed* (chuyển issue dở dang sang backlog/Sprint sau), issue key tự sinh `HDW-123`, Epic/Story/Task/Bug, Kanban kéo-thả, bình luận, Burndown & Velocity |
| **Timesheet & chi phí** | Ghi nhận giờ làm theo issue (≤ 24h/ngày), tiến độ so với ước lượng, timesheet tuần cá nhân, timesheet tháng theo dự án kèm **chi phí nhân công** tính theo đơn giá cấp bậc |
| **Nhân sự (HRM)** | Hồ sơ, kỹ năng, phòng ban, cấp bậc, hợp đồng (validation Luật Lao động VN), nghỉ phép duyệt 2 cấp PM → HR, chấm công IP/GPS |
| **Cộng tác** | Chat kênh dự án tự đồng bộ thành viên, DM, thông báo realtime (WebSocket), lịch họp, ticket hỗ trợ nội bộ |
| **Bảo mật** | JWT access/refresh tách loại + thu hồi khi logout, RBAC theo permission, OTP khôi phục mật khẩu (giới hạn lượt thử, chống dò email), audit log, soft delete |

## Kiến trúc

```
erp-template/
├── erp-be/erp/          # Backend  — Spring Boot 4 (Java 17), modular monolith
├── erp-fe/              # Frontend — Next.js 16 (React 19, TypeScript)
├── docs/PLAN.md         # Review & roadmap
├── docker-compose.yml   # PostgreSQL + Redis + Backend + Frontend
└── .github/             # CI (GitHub Actions) + Dependabot
```

- **Backend** — *modular monolith*, mỗi nghiệp vụ là một module trong `com.hdung7903.erp.modules` (auth, hrm, project, issue, worklog, ticket, calendar, chat, notification, dashboard, setting, user). Flyway quản lý schema, Hibernate ở chế độ `validate`.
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

Biến môi trường được liệt kê trong [`.env.example`](.env.example). Không commit `.env` hay bất kỳ secret nào.

## Testing

```bash
cd erp-be/erp && ./mvnw verify   # cần PostgreSQL + Redis cho test context
cd erp-fe && npm test && npm run lint && npm run build
```

CI chạy toàn bộ các bước trên cho mỗi push/PR vào `main`.

## License

Dự án mẫu phục vụ mục đích học tập và trình diễn.
