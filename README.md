# ERP Template

Hệ thống ERP nội bộ doanh nghiệp tích hợp **HRM**, **Quản lý dự án Agile/Scrum**, **Calendar**, **Chat nội bộ thời gian thực** và **Thông báo tức thời**. Dự án gồm hai tầng tách biệt: backend Spring Boot và frontend Next.js, đóng gói chạy bằng Docker Compose.

## Tổng quan

ERP Template là bộ khung (template) cho một hệ thống quản trị doanh nghiệp hiện đại, với trọng tâm là quản trị nhân sự (HRM) đầy đủ nghiệp vụ và nền tảng cộng tác nội bộ. Hệ thống áp dụng phân quyền theo vai trò (RBAC), xác thực JWT, OTP qua email và kiến trúc module hóa rõ ràng để dễ mở rộng.

## Kiến trúc

```
erp-template/
├── erp-be/erp/        # Backend  — Spring Boot 4 (Java 17), modular monolith
├── erp-fe/            # Frontend — Next.js 16 (React 19, TypeScript)
└── docker-compose.yml # PostgreSQL + Redis + Backend
```

- **Backend** là một *modular monolith*: mỗi nghiệp vụ là một module độc lập trong `com.hdung7903.erp.modules` (auth, hrm, project, issue, ticket, calendar, chat, notification, dashboard, setting, user).
- **Frontend** dùng App Router của Next.js, tổ chức theo nhóm route `(dashboard)` cho khu vực sau đăng nhập và `auth` cho luồng xác thực.
- **Hạ tầng** gồm PostgreSQL (lưu trữ chính), Redis (cache/session), và service backend được build từ `Dockerfile`.

## Tech stack

### Backend (`erp-be/erp`)
- Spring Boot 4.0.x, Java 17
- Spring Web MVC, Spring Data JPA, Spring Security
- PostgreSQL + Flyway (database migrations)
- Redis (Spring Data Redis)
- WebSocket (chat & notification real-time)
- JWT (jjwt) cho xác thực, RBAC cho phân quyền
- Spring Mail + Thymeleaf (email OTP, email chào mừng nhân viên)
- Spring Boot Actuator + Micrometer/Prometheus (metrics)
- JUnit 5, Mockito, Spring Security Test

### Frontend (`erp-fe`)
- Next.js 16 (App Router), React 19, TypeScript
- Redux Toolkit + React Redux (quản lý state)
- Tailwind CSS v4, shadcn/ui, Radix UI
- Recharts (biểu đồ dashboard), Zod (validation), next-themes (dark mode)
- Vitest + Testing Library (unit test)

## Phân hệ & trạng thái

| Phân hệ | Mô tả | Trạng thái |
| :--- | :--- | :--- |
| Auth & Bảo mật | Đăng nhập email, OTP, refresh token, đổi mật khẩu bắt buộc lần đầu, khóa tài khoản | ✅ Hoàn chỉnh (FE + BE + DB) |
| Phân quyền (RBAC) | Ma trận vai trò/quyền, CRUD vai trò và quyền | ✅ Hoàn chỉnh |
| HRM — Hồ sơ nhân viên | Hồ sơ, kỹ năng, phòng ban, cấp bậc, onboarding tự động | ✅ Hoàn chỉnh |
| HRM — Hợp đồng lao động | Tạo/sửa hợp đồng, validation theo Luật Lao động VN | ✅ Hoàn chỉnh |
| HRM — Nghỉ phép | Quỹ phép, đơn phép, phê duyệt 2 cấp (PM + HR) | ✅ Hoàn chỉnh |
| HRM — Chấm công | Check-in/out kèm IP & GPS, báo cáo theo tháng | ✅ Hoàn chỉnh |
| Quản lý dự án & Sprint | Khởi tạo dự án, thành viên, chu kỳ Sprint (Agile/Scrum) | 🟡 DB + UI (mock), chưa nối API |
| Kanban / Backlog / Issue | Epic, User Story, Task, Bug, Story Points, bảng Kanban | 🟡 DB + UI (mock) |
| Calendar & Đặt phòng họp | Sự kiện, người tham gia | 🟡 DB + UI (mock) |
| Chat nội bộ | Kênh & tin nhắn trực tiếp, real-time qua WebSocket | 🟡 DB + UI (mock) |
| Thông báo | Notification trung tâm | 🟡 Giao diện |
| IT Support Tickets | Hệ thống ticket hỗ trợ kỹ thuật | 🟡 UI (mock) |

> Trạng thái phản ánh mức độ hoàn thiện hiện tại của template. Các phân hệ HRM và bảo mật đã chạy với dữ liệu thật; phần Agile/Calendar/Chat đã có schema database và giao diện, sẵn sàng nối API.

## Bắt đầu nhanh (Docker Compose)

Yêu cầu: Docker & Docker Compose.

```bash
docker compose up --build
```

Lệnh trên khởi chạy:
- PostgreSQL tại cổng `5433` (host) → `5432` (container)
- Redis tại cổng `6379`
- Backend tại cổng `8080`

Flyway tự động chạy migration khi backend khởi động.

## Chạy thủ công (development)

### Backend
```bash
cd erp-be/erp
./mvnw spring-boot:run
```
Backend chạy tại http://localhost:8080. Cần PostgreSQL và Redis sẵn sàng (có thể dùng `docker compose up db redis`).

### Frontend
```bash
cd erp-fe
npm install
npm run dev
```
Frontend chạy tại http://localhost:3000.

## Cấu hình môi trường

- **Backend**: cấu hình qua `erp-be/erp/src/main/resources/application.properties` hoặc biến môi trường (xem ví dụ trong `docker-compose.yml`): `SPRING_DATASOURCE_*`, `SPRING_REDIS_*`, `SPRING_MAIL_*`.
- **Frontend**: sao chép `erp-fe/.env.example` thành `.env.local` và điền các giá trị cần thiết.

> ⚠️ Không commit thông tin nhạy cảm (mật khẩu SMTP, secret JWT...) vào repository. Các giá trị mẫu trong `docker-compose.yml` chỉ dùng cho môi trường phát triển cục bộ và cần được thay thế trước khi triển khai.

## Testing

```bash
# Backend
cd erp-be/erp && ./mvnw test

# Frontend
cd erp-fe && npm run test
```

## Cấu trúc thư mục backend

```
erp-be/erp/src/main/java/com/example/erp/
├── ErpApplication.java
├── modules/        # auth, hrm, project, issue, ticket, calendar,
│                   # chat, notification, dashboard, setting, user
└── shared/         # audit, entity, exception, repository,
                    # security, util, websocket
```

Database migrations nằm trong `erp-be/erp/src/main/resources/db/migration` (Flyway, `V1`...`V11`).

## License

Dự án mẫu phục vụ mục đích học tập và trình diễn.
