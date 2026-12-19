# Kiến trúc

## Tổng quan triển khai

```mermaid
flowchart LR
    U[Trình duyệt] -->|HTTPS| P[Traefik / Coolify]
    P -->|"/"| FE[Next.js 16 standalone]
    P -->|"/api/v1/*"| BE[Spring Boot 4]
    U -. "WSS /api/v1/ws/chat" .-> P
    FE -->|"/api/session (cookie phiên)"| FE
    BE --> PG[(PostgreSQL 17)]
    BE --> RD[(Redis)]
    GH[GitHub webhook] -->|"HMAC SHA-256"| P
```

- Một domain duy nhất: `https://erp.hdung7903.id.vn/` là frontend, `/api/v1/...` là backend. Traefik định tuyến theo path và **không** cắt tiền tố (xem ADR-0004).
- `/api/session` thuộc về Next.js (route handler đặt cookie phiên cho middleware), không đi vào backend.
- Redis giữ refresh token (để thu hồi khi đăng xuất) và OTP quên mật khẩu.

## Backend: modular monolith

```
com.hdung7903.erp
├── modules
│   ├── auth        đăng nhập, refresh, OTP quên mật khẩu
│   ├── user, hrm   nhân sự, hợp đồng lao động, nghỉ phép, chấm công
│   ├── project     dự án, thành viên, sprint (vòng đời + báo cáo)
│   ├── issue       issue, bình luận, lịch sử trạng thái
│   ├── worklog     giờ làm, timesheet, chi phí nhân công
│   ├── resource    phân bổ nhân sự, heatmap utilization
│   ├── billing     khách hàng, hợp đồng, milestone, lợi nhuận
│   ├── release     phát hành, release notes
│   ├── integration GitHub webhook -> liên kết commit/PR vào issue
│   ├── report      cumulative flow, cycle time, throughput
│   ├── dashboard   số liệu tổng quan theo vai trò
│   ├── chat, notification, calendar, ticket, setting
└── shared          security (JWT, CORS), exception, audit, websocket, demo seeder
```

Mỗi module có `controller -> service -> repository -> entity` và DTO riêng. Module chỉ gọi nhau qua service/repository công khai (ví dụ `billing` đọc tổng giờ và chi phí từ `WorkLogRepository`).

### Bảo mật

- JWT HS256, hai loại token phân biệt bằng claim `typ` (`access` / `refresh`) và `jti`. Khoá lấy từ `APP_JWT_SECRET`.
- Quyền chi tiết bằng `@PreAuthorize("hasAuthority('...')")`; mã quyền nạp từ bảng `permissions`/`role_permissions` khi đăng nhập.
- Webhook GitHub là endpoint công khai duy nhất ngoài đăng nhập, được bảo vệ bằng chữ ký HMAC so sánh hằng thời gian.

### Observability

- `CorrelationIdFilter` nhận hoặc tạo `X-Request-Id` (chỉ chấp nhận `[A-Za-z0-9._-]{1,64}`), đưa vào MDC (`requestId`) và trả lại trong response; chạy trước Spring Security.
- Log JSON có cấu trúc dùng tính năng sẵn của Spring Boot: đặt `LOGGING_STRUCTURED_FORMAT_CONSOLE=ecs` (hoặc `logstash`). `docker-compose.yml` bật `ecs` mặc định; chạy local giữ log dạng chữ dễ đọc.
- Actuator: `health` và `info` công khai; mọi endpoint actuator khác yêu cầu vai trò ADMIN. `/api/v1/actuator/prometheus` mặc định không expose, bật bằng `MANAGEMENT_ENDPOINTS_WEB_EXPOSURE_INCLUDE=health,info,prometheus`. Giám sát tùy chọn (profile `monitoring`: Prometheus + Grafana) scrape qua cổng management nội bộ `MANAGEMENT_SERVER_PORT`, xem [docs/ops/monitoring.md](ops/monitoring.md).

### Realtime

```mermaid
sequenceDiagram
    participant A as Người dùng A (board)
    participant API as REST API
    participant WS as WebSocket
    participant B as Người dùng B (board)
    A->>API: PUT /issues/{id}/status
    API-->>A: 200 (đã commit)
    API->>WS: ISSUE_CHANGED {projectId, issueId}
    WS-->>B: ISSUE_CHANGED
    B->>API: GET /issues/project/{id} (có phân quyền)
    API-->>B: dữ liệu mới
```

Sự kiện chỉ mang id; dữ liệu luôn được tải lại qua REST nên không rò rỉ nội dung qua kênh push (ADR-0003). Trạng thái online (`PRESENCE`) suy ra từ số session WebSocket đang mở.

## Frontend

- Next.js App Router, React 19, Redux Toolkit (phiên đăng nhập), Tailwind 4 + shadcn/ui, Recharts cho biểu đồ.
- `lib/api-client.ts` (`apiFetch`): gắn token, tự refresh khi 401, hiển thị toast lỗi.
- `hooks/use-websocket.ts` giữ một kết nối cho cả trang và phát lại sự kiện qua `window`; các trang đăng ký bằng `useRealtimeEvent`.

## Dữ liệu

Flyway quản lý schema (V1–V20, không sửa migration đã chạy). Xoá mềm (`@SQLDelete` + `@SQLRestriction`) cho thực thể nghiệp vụ chính, kèm `AuditListener` ghi nhật ký thay đổi. Xem [ERD](erd.md).
