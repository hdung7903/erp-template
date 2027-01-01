# hdung7903 Workspace — Review & Roadmap

> Mục tiêu: biến ERP template thành **hệ thống quản lý dự án cho công ty phần mềm** chạy thật end-to-end, dùng làm demo portfolio fullstack (Spring Boot + Next.js).
>
> **Trạng thái dự án: đã chốt cho vai trò portfolio.** Site công khai chạy ở chế độ *demo lockdown* (xem 2c): chỉ đăng nhập nhanh bằng tài khoản demo, không tạo tài khoản, không gửi email, không realtime. Các mục còn mở bên dưới là thao tác vận hành ngoài repo hoặc nợ kỹ thuật đã chấp nhận.
>
> Cập nhật: 2026-12-19

## 1. Trạng thái tổng quan

| Phase | Nội dung | Trạng thái |
|---|---|---|
| 0 | Ổn định & bảo mật nền tảng, CI, Docker | ✅ Xong |
| 1 | Nối FE ↔ BE thật | ✅ Xong: mọi trang dùng TanStack Query và type sinh từ OpenAPI (#76, #79) |
| 2 | Lõi quản lý dự án (Sprint, Issue, thành viên) | ✅ |
| 3 | Nghiệp vụ công ty phần mềm | ✅ Xong (gồm đa tiền tệ + tỷ giá) |
| 4 | Realtime nâng cao | ✅ |
| 5 | Báo cáo & Dashboard theo vai trò | ✅ |
| 6 | Hoàn thiện portfolio (deploy, demo mode, ảnh) | ✅ Deploy, demo seeder, lockdown, `/status`, README landing có ảnh + GIF. SMTP không cần (demo không gửi email) |
| 7 | Cải thiện chất lượng demo (mục 3b) | ✅ Xong phần trong repo (i18n đầy đủ, backup có script, ảnh/GIF). Còn thao tác Coolify (xem 2c) |
| — | Review bảo mật & phân quyền (mục 2b, 2c) | ✅ 13 lỗi tìm được qua 2 đợt review đã sửa (#41–#49, #69–#72) |

## 2. Đã thực hiện

### Rebrand
- Package `com.hdung7903.erp`, groupId `com.hdung7903`, toàn bộ branding UI/email → **hdung7903 Workspace**.
- Tài khoản demo chuyển từ `@gmail.com` (địa chỉ của người khác — OTP có thể gửi nhầm) sang `@hdung7903.id.vn` (V12).

### Bảo mật (Phase 0)
- **Gỡ mật khẩu SMTP bị commit** trong `application.properties` và `docker-compose.yml` → đọc từ `.env`.
- JWT tách loại `access`/`refresh` (trước đây refresh token 7 ngày dùng được như access token), có `jti`, không còn secret mặc định hard-code.
- Logout thu hồi refresh token; reset mật khẩu thu hồi mọi phiên.
- OTP: `SecureRandom`, so sánh constant-time, tối đa 5 lần sai, cooldown 60s/email, không lộ email tồn tại.
- Chỉ các endpoint auth công khai được `permitAll`; Actuator chỉ public `health`/`info`.
- Chấm công không còn tin header `X-Forwarded-For` do client gửi (chống giả IP văn phòng).
- Chặn path traversal khi tải file đính kèm; CORS cấu hình qua env.
- **Dependabot: 100 alert npm đã đóng** (Next.js 16.2.6 → 16.5.3 vá nhiều lỗ hổng RCE/SSRF; `shadcn` CLI chuyển sang devDependencies). `dependabot.yml` cho npm/maven/docker/actions.

### Hạ tầng
- GitHub Actions: test backend với Postgres/Redis thật (kiểm chứng toàn bộ Flyway migration), FE typecheck/test/lint/build, `npm audit`.
- Dockerfile FE (Next standalone), BE chạy non-root, compose có frontend + volume upload.
- Swagger UI (springdoc).

### Nghiệp vụ (Phase 2–3)
- Sprint lifecycle: tạo → bắt đầu (1 sprint ACTIVE/dự án) → hoàn thành (chuyển issue dở dang sang backlog/sprint khác).
- Issue: sửa từng phần, soft delete, whitelist trạng thái, **sửa bug sinh key trùng** (`count+1` gặp soft-delete).
- Dự án: cập nhật, thêm/xóa thành viên đồng bộ kênh chat; lưu `methodology` thật (trước đây suy ra từ "có sprint hay không"), bỏ tên SM/PO giả.
- **Worklog/Timesheet**: log giờ theo issue, đồng bộ `actualHours`, timesheet tuần cá nhân, timesheet tháng theo dự án + chi phí theo đơn giá cấp bậc.
- Quyền mới `WORKLOG_LOG`, `TIMESHEET_VIEW_ALL`; PM được tạo dự án, Dev được tạo issue.

## 2b. Đợt 2026-12-19: hoàn thiện Phase 7 và review bảo mật

### Tính năng đã merge
| PR | Nội dung |
|---|---|
| #34 | Observability: `CorrelationIdFilter` (`X-Request-Id`, chỉ nhận `[A-Za-z0-9._-]{1,64}`, đưa vào MDC), JSON log ECS trong Docker (`LOGGING_STRUCTURED_FORMAT_CONSOLE`). Prometheus tắt mặc định; mọi endpoint Actuator ngoài `health`/`info` chỉ ADMIN |
| #36 | Trang `/status` công khai + footer sidebar: version, commit SHA, thời điểm build, tình trạng API (`build-info` trong `pom.xml`) |
| #37 | Postgres full-text search cho issue (V23, GIN index cấu hình `simple`, khớp tiền tố, an toàn với ký tự tsquery) |
| #35 | Responsive mobile: board cuộn ngang có snap dưới `md`, dashboard/header gọn hơn, E2E ở 390px |
| #38 | Demo "sống": `DemoActivityJob` điền giờ làm cho 3 ngày làm việc gần nhất (tối đa 10 bản ghi/lần, chạy lại không tạo trùng) |
| #39 | README dạng landing (hero, đăng nhập nhanh, sơ đồ Mermaid); JaCoCo fail build nếu line coverage BE < 45% |
| #40 | Đa tiền tệ: bảng `exchange_rates` (V24), API tỷ giá (`BILLING_VIEW`/`BILLING_MANAGE`), hợp đồng có `currency`, báo cáo lợi nhuận quy đổi VND, cảnh báo khi thiếu tỷ giá thay vì cộng lẫn đơn vị |

### Lỗi tìm được khi review và đã sửa
| Mức | Issue → PR | Lỗi |
|---|---|---|
| Cao | #41 → #51 | User thường tạo được tài khoản ADMIN hoặc khoá user khác qua ticket `ACCOUNT_REQUEST`. Nay cần `HRM_WRITE`/ADMIN, cấm role ADMIN khi tự cấp tài khoản |
| Cao | #42 → #53 | WebSocket `SEND_CHANNEL_MSG` không kiểm tra thành viên kênh |
| Trung bình | #43 → #51 | `convertToIssue` không kiểm tra quyền xem ticket; nay chỉ `CLIENT_REQUEST` cho PM/Admin |
| Trung bình | #44 → #52 | Burndown sprint không kiểm tra thành viên dự án |
| Trung bình | #45 → #52 | Tạo issue nhận sprint của dự án khác hoặc sprint đã hoàn thành |
| Trung bình | #46 → #52 | Quyền xem `TIMESHEET_VIEW_ALL` dùng được để xoá worklog người khác; tách quyền `WORKLOG_MANAGE_ALL` (V25) |
| Thấp | #47 → #50 | `/api/session` nhận mọi chuỗi làm cookie 7 ngày; middleware thiếu `/issues`, `/billing`, `/resources`, `/notifications`, `/timesheet`, `/audit-logs` |
| Thấp | #48 → #53 | `GET /issues/{id}/links` thiếu kiểm tra quyền; WebSocket log nguyên payload chat |
| Thấp | #49 → #50 | Thiếu test cho bộ dựng tsquery; README/PLAN ghi sai |

### Hạn chế còn lại
- **JDK 25**: backend đã nâng từ JDK 17 lên 25 (LTS) vì OpenPDF 4.0.1 biên dịch ở class file version 69; đã chuyển package `com.lowagie.text` → `org.openpdf.text`. Cần JDK 25 ở máy dev, Dockerfile và CI.
- **Rate limit** lấy phần tử cuối của `X-Forwarded-For`: đúng khi đứng sau Traefik; nếu chạy backend không qua proxy, client giả được IP.

## 2c. Chế độ demo lockdown và chốt dự án (2026-12-19)

Site công khai chỉ để người xem hồ sơ xem thử, không dùng cho mục đích thật. Cờ `APP_DEMO_LOCKDOWN` (mặc định `true` trong `docker-compose.yml`, `false` trong code; ADR-0009) giữ nguyên toàn bộ code, chỉ ẩn/chặn:

| Hạng mục | Khi lockdown bật |
|---|---|
| Đăng nhập | Chỉ 8 tài khoản demo được seed; login, refresh token đều kiểm tra. FE chỉ hiện nút đăng nhập nhanh theo vai trò |
| Tạo/đổi tài khoản | Chặn đăng ký, quên/đặt lại/đổi mật khẩu, OTP, `POST /hrm/employees`, ticket `ACCOUNT_REQUEST` |
| Bảo vệ tài khoản demo | Chặn đổi trạng thái nhân viên demo, sửa role/permission, ghi `system_config` (#67, #73) |
| Email/SMTP | `MailService` và `NotificationEmailService` không gửi gì; ẩn thẻ SMTP và công tắc email |
| Realtime | WebSocket bị từ chối (`/ws/**`); FE ẩn chat, không mở socket; board refetch mỗi 30s và khi focus |
| Upload ticket | Chặn `/tickets/upload`; file phục vụ dạng attachment + `nosniff` |

Bộ lọc khớp theo đường dẫn đã giải mã và chuẩn hoá, kèm guard ở tầng service, có test với `%2D`, `//`, chữ hoa, WebSocket mã hoá (#69).

Đã hoàn thành đợt này: i18n vi/en đầy đủ (#68), backup Postgres tự động (profile `backup`, `ops/backup/`, #64), ADR-0010 không dùng Spring Modulith (ArchUnit đã đủ), Testcontainers + JDK 25 + OpenPDF 4.0.1 (#55), ảnh chụp, GIF và script chụp lại (#74), audit xoá worklog, xếp hạng search, tỷ giá T&M theo ngày (#56).

### Việc chủ dự án cần làm ngoài repo
- [ ] Trên Coolify đặt `APP_DEMO_ENABLED=true`, `APP_DEMO_LOCKDOWN=true`, `APP_DEMO_RESET_DATA=true`, `APP_JWT_SECRET` cố định (checklist đầy đủ ở `docs/ops/coolify.md`).
- [ ] Bật backup Postgres theo hướng dẫn trong `docs/ops/coolify.md` (scheduled backup hoặc profile `backup`).
- [ ] **Đổi mật khẩu hộp thư `no-reply@hdung7903.id.vn`** — mật khẩu SMTP cũ vẫn nằm trong lịch sử git của repo public.
- [ ] Kiểm tra bản build đầu tiên trên Coolify sau khi backend lên JDK 25 và sau khi `forward-headers-strategy=none` (cookie Secure, redirect, Swagger UI).

### Nợ kỹ thuật đã xử lý (đợt cuối)
- **Trang cũ → TanStack Query + type sinh tự động**: nhóm dự án/board/issue/ticket (#76, `lib/query-keys.ts`) và nhóm nhân sự/billing/timesheet/settings (#79). Board giữ optimistic move, refetch 30s và khi focus. Còn vài chỗ cố ý để nguyên: tìm người theo kỹ năng (tìm khi bấm), tab role (dữ liệu nằm trong auth context), một số request type viết tay do OpenAPI trùng tên DTO. Hai helper `Require` và `Ensure` đã gộp thành `Require` trong `types/api.ts`.
- **Coverage**: FE 47,9% lines trên phạm vi `lib/hooks/services/store/components/features` (343 test, ngưỡng sàn ép trong CI, #78); BE 62,9% lines, sàn JaCoCo 62% (#77).
- **Rate limit / IP client**: `ClientIpResolver` là nơi duy nhất tin `X-Forwarded-For`, cấu hình `APP_RATE_LIMIT_TRUSTED_PROXY_HOPS` (mặc định code 0 = bỏ qua header; compose prod đặt 1 = sau Traefik). `server.forward-headers-strategy` đổi từ `native` sang `none` (#77): Spring không còn đọc `X-Forwarded-Proto/Host`; cờ cookie Secure đi theo `APP_AUTH_COOKIE_SECURE`, nên cần xem lại nếu có redirect/URL tuyệt đối trên bản deploy (Swagger UI có thể hiện host nội bộ).
- **Giám sát**: profile compose `monitoring` (Prometheus + Grafana, dashboard dựng sẵn, `ops/monitoring/`, `docs/ops/monitoring.md`, #80). Mặc định tắt. Cổng quản trị (8081) không xác thực và mọi container cùng network compose đều gọi được; bảo vệ thật sự là không publish/không route cổng này ra ngoài. Khi bật cổng quản trị riêng (`MANAGEMENT_SERVER_PORT`) thì `/actuator/health` rời cổng chính, health check của Coolify phải trỏ sang cổng đó hoặc để monitoring tắt.

### Nợ kỹ thuật còn lại (chấp nhận)
- Spring Modulith không dùng (ADR-0010).
- Chưa có badge coverage trên README (cần dịch vụ ngoài).
- Dialog và tab trong `features/` cùng các component layout chưa có unit test (nằm ngoài 48% FE coverage).

## 3. Việc tiếp theo (ưu tiên giảm dần)

> Mục 3 và 3b bên dưới là danh sách lịch sử của các đợt làm trước; trạng thái hiện tại xem bảng ở mục 1 và mục 2c.

### Phase 1 — nợ kỹ thuật FE
- [x] **TanStack Query** (`QueryProvider`, `useLoader`) cho các trang mới/đơn giản (issues, releases, backlog, heatmap, worklog). Các trang cũ có state sửa tại chỗ (board kéo thả, chat, form) dùng `useAsyncEffect`. Rule `set-state-in-effect` và `no-explicit-any` đã nâng lên **error**, lint 0 cảnh báo. Chưa migrate hết các trang cũ sang `useQuery`.
- [x] 53 chỗ `any` đã thay bằng type thật; `npm run gen:api` sinh `types/api.generated.ts` từ OpenAPI (alias `Schemas` trong `types/api.ts`) cho service mới. Service cũ vẫn dùng type viết tay.
- [x] Tách page lớn: `tickets` đã tách thành `features/tickets/` (types, meta, mapper, dialog tạo, dialog chi tiết; page còn ~345 dòng, có E2E). `settings` đã tách thành 3 tab trong `features/settings/` (page còn 82 dòng, có E2E). `employees` đã tách thành 3 dialog trong `features/employees/` (page còn ~290 dòng, có E2E). `board` đã tách thành `features/board/` (KanbanColumn, dialog tạo issue, Burndown, chi tiết issue; page còn ~250 dòng, có E2E). Các page lớn đã tách xong.
- [x] Refresh token qua cookie HttpOnly (ADR-0008); sửa lỗi đường dẫn refresh cũ `/api/auth/...` đã hỏng sau khi đổi `/api/v1`. Access token (ngắn hạn) vẫn ở `localStorage` vì WebSocket/Bearer cần đọc từ JS; chuyển sang bộ nhớ đã cân nhắc và bỏ qua (xem ADR-0008).

### Phase 2 — UI lõi dự án
- [x] Màn **Backlog & Sprint planning** (`/projects/{key}/backlog`): chuyển issue giữa Backlog/Sprint, tạo nhanh vào backlog, sửa/xóa issue.
- [x] Quản lý thành viên dự án trên UI (`/projects/{key}/members`, thêm/đổi vai trò/gỡ).
- [x] Sắp xếp thứ tự backlog (`PUT /issues/{id}/rank`, nút ↑↓), sub-task một cấp (`parentId`, `GET /issues/{id}/subtasks`), liên kết BLOCKS/RELATES (`/issues/{id}/relations`).
- [x] Tìm kiếm/lọc issue (JPA Specification, `GET /api/v1/issues/search`, trang `/issues`). Ô tìm kiếm tự do dùng Postgres full-text (V23).
- [x] Quyền theo **thành viên dự án** (`ProjectAccessService`): chỉ thành viên xem/sửa issue, sprint, chi tiết dự án; người có `PROJECT_EDIT` (Admin, PM) thấy mọi dự án. Đã áp dụng cho releases, reports và worklog (xem log, ghi giờ) theo dự án.

### Phase 3 — đặc thù công ty phần mềm
- [x] **Resource planning**: phân bổ % nhân sự theo dự án, heatmap utilization theo tuần, tự trừ ngày nghỉ phép đã duyệt (trang `/resources`). Tìm người theo kỹ năng + năng lực còn trống (`/resources/people`).
- [x] **Clients & Billing**: khách hàng, hợp đồng Fixed-price / T&M, milestone (PLANNED→INVOICED→PAID), báo cáo doanh thu – chi phí – lợi nhuận gộp theo dự án (trang `/billing`). Hoá đơn PDF theo milestone (`GET /billing/milestones/{id}/invoice.pdf`, font DejaVu nhúng để có tiếng Việt) đã xong. Đa tiền tệ: hợp đồng có tiền tệ riêng, bảng tỷ giá `exchange_rates` (V24, CRUD tại `/billing/exchange-rates`, tab Tỷ giá), báo cáo lợi nhuận quy đổi về VND và cờ `rateMissing` khi thiếu tỷ giá (xem ADR-0007).
- [x] Duyệt timesheet theo tuần: nộp (SUBMITTED) → PM duyệt/từ chối kèm lý do; tuần đã nộp hoặc duyệt bị khoá, bị từ chối thì sửa và nộp lại; không tự duyệt của chính mình.
- [x] **Releases**: version, gán issue, phát hành, release notes Markdown tự sinh (trang `/projects/{key}/releases`).
- [x] **Epics** (V33): bảng `epics` riêng (key `PROJ-E1`, tên, màu, trạng thái) + `issues.epic_id`; CRUD và gán/gỡ issue theo dự án (quyền `EPIC_MANAGE`, thành viên dự án), tiến độ issue/story point trong API, panel lọc backlog, chip màu, chọn epic ở tạo/sửa/chi tiết issue và trang `/projects/{key}/epics`.
- [x] **GitHub webhook**: `POST /api/v1/integrations/github/webhook` (HMAC SHA-256), liên kết commit/PR có chứa `HDW-123` vào issue; hiển thị trong chi tiết issue.
- [x] **Service desk**: ticket loại `CLIENT_REQUEST` (PM thấy), chuyển thành issue backlog (`POST /tickets/{id}/convert-to-issue`), liên kết hai chiều.

### Phase 4–5
- [x] Board cập nhật realtime qua WebSocket (`ISSUE_CHANGED`/`SPRINT_CHANGED`) và presence online thật trong chat (`PRESENCE`). Payload chỉ chứa id, client tải lại qua REST có phân quyền.
- [x] Dashboard theo vai trò: "Việc của tôi" (mọi người), "Sức khoẻ giao hàng" (PM/Admin: sprint chậm tiến độ, quá tải, công nợ); Cumulative Flow + cycle/lead time + throughput tại `/projects/{key}/reports` (từ bảng `issue_status_history`).

### Phase 6 — portfolio
- [x] Deploy Coolify: https://erp.hdung7903.id.vn (FE) + https://erp-api.hdung7903.id.vn (API). SMTP không cần khi chạy lockdown.
- [x] Demo mode: seeder idempotent bật bằng `APP_DEMO_ENABLED` (dự án, sprint, issue, giờ làm, phân bổ, hợp đồng, release, lịch sử trạng thái), nút đăng nhập nhanh theo vai trò, job `DemoResetJob` đặt lại mật khẩu/trạng thái các tài khoản demo mỗi đêm, `DemoActivityJob` sinh hoạt động hằng ngày, và chế độ lockdown (mục 2c).
- [x] Sơ đồ kiến trúc, ERD và 10 ADR trong `docs/`; ảnh chụp và GIF trong `docs/screenshots/` (chụp lại bằng `erp-fe/scripts/capture-screenshots.ts`).
- [x] ArchUnit kiểm soát phân tầng (`ArchitectureTest`), Testcontainers (đã xong); Spring Modulith không dùng (ADR-0010).

## 3b. Đề xuất cải thiện (Phase 7)

### Ấn tượng cho người xem demo (ưu tiên cao)
- [x] README dạng landing: hero, GIF demo, link demo, bảng tài khoản đăng nhập nhanh, sơ đồ kiến trúc (Mermaid), badge CI, thư viện ảnh chụp. Chưa có badge coverage.
- [x] Banner "Demo mode" + tour gợi ý theo vai trò (`components/layout/demo-banner.tsx`).
- [x] Trang `/status` (công khai) + footer sidebar hiển thị version/commit SHA đang chạy (actuator `/info`, `APP_COMMIT`, build-info).
- [x] Dữ liệu demo "sống": job sinh hoạt động nhẹ mỗi ngày (issue chuyển trạng thái, log giờ) để dashboard không đứng yên.
- [x] Reset dữ liệu nghiệp vụ hằng đêm: bật `APP_DEMO_RESET_DATA=true` (xoá dự án/ticket/billing rồi seed lại). **Chưa bật trên Coolify.**

### Chất lượng & kiểm thử
- [x] E2E Playwright (`erp-fe/e2e`, job `e2e` trong CI): đăng nhập, sai mật khẩu, banner demo, chặn quyền HR, tạo/xoá issue backlog, kéo thả thẻ giữa các cột board (`board-dnd.spec.ts`, HTML5 DnD thật, tự tạo + xoá issue, kiểm tra trạng thái sau reload), trang `/status` (`status.spec.ts`). Đã có: board (chuyển cột bằng nút), log giờ → nộp → duyệt → xuất Excel (`timesheet.spec.ts`, chạy tuần tự, cần DB seed mới vì tuần đã duyệt bị khoá).
- [~] Báo cáo coverage JaCoCo + Vitest chạy trong CI. BE: line coverage đo được ≈ 48%, `mvnw verify` fail nếu < 45% (JaCoCo `check` trong `pom.xml`, nâng dần). FE (≈ 0,4%): cố ý chưa đặt ngưỡng vì quá thấp, đặt bây giờ sẽ vô nghĩa hoặc làm CI đỏ; đặt sau khi có thêm test.
- [x] Testcontainers cho integration test chạy được ở máy local (`TestcontainersInitializer`; CI cũng dùng).
- [x] Job `api-contract` trong CI fail nếu `types/api.generated.ts` lệch OpenAPI (đã chạy xanh trên GitHub Actions từ PR #34).

### Bảo mật & vận hành
- [x] Rate limit endpoint auth/OTP theo IP (`AuthRateLimitFilter`, in-memory, 10 req/60s; cấu hình `app.rate-limit.auth.*`).
- [x] Audit log (ai sửa gì, khi nào) cho issue/hợp đồng/timesheet, màn xem Admin `/audit-logs` (#23). Thao tác xoá worklog cũng được audit (#56).
- [x] Observability: JSON log (ECS) + correlation id `X-Request-Id` (#34). Prometheus bật bằng `MANAGEMENT_ENDPOINTS_WEB_EXPOSURE_INCLUDE`, chỉ ADMIN đọc được. Grafana có qua profile `monitoring` (#80).
- [x] Backup Postgres tự động: service `db-backup` (profile `backup`, pg_dump hằng ngày, giữ 7 bản), script restore và test trong `ops/backup/`; hướng dẫn Coolify ở `docs/ops/coolify.md`. Việc bật trên Coolify là thao tác của chủ dự án (mục 2c).
- [x] Security headers (CSP, HSTS, X-Frame-Options…) trong `next.config.ts`.

### Tính năng nghiệp vụ đáng thêm
- [x] Thông báo in-app (được giao issue, timesheet chờ duyệt/bị từ chối, milestone tới hạn, trang trung tâm thông báo, #31) + gửi email tuỳ chọn: opt-in theo người dùng (`users.notification_email_enabled`, V27, `GET/PUT /notifications/preferences`, công tắc ở Cài đặt cá nhân), gửi bất đồng bộ sau khi commit, lỗi chỉ ghi log, chỉ hoạt động khi `APP_MAIL_ENABLED=true` và đã cấu hình SMTP.
- [x] Comment trong issue, @mention (gõ `@handle` = phần trước `@` của email; chỉ thành viên dự án, thông báo cho người được nhắc) và đính kèm file vào issue (tối đa 10MB, danh sách đuôi file cho phép, lưu `uploads/issues/`, kiểm tra thành viên dự án; migration V26).
- [x] Hoá đơn PDF và xuất Excel timesheet (`GET /timesheets/me/export.xlsx`, `GET /projects/{id}/timesheet/export.xlsx`; 3 sheet: tổng hợp, chi tiết, theo ngày; cột chi phí chỉ có khi người xem được phép).
- [x] Postgres full-text search cho issue (V23, GIN index `simple`, prefix match).
- [x] i18n Việt/Anh: provider nhẹ `erp-fe/lib/i18n` (từ điển vi/en có kiểu, tách theo module trong `lib/i18n/modules/`, lưu localStorage + cookie `erp_locale`, mặc định vi, cập nhật `<html lang>`), nút chuyển ngôn ngữ ở header, trang đăng nhập và `/status`. Đã dịch toàn bộ màn hình FE (#57, #68). Giữ tiếng Việt có chủ đích: dữ liệu lưu (nội dung ticket sinh tự động, role/permission seed), `<title>` tĩnh, thông báo do backend trả về; định dạng ngày vẫn `vi-VN`.
- [x] Responsive mobile cho board/dashboard (dark mode đã có).

## 4. Lưu ý vận hành
- **Mật khẩu SMTP cũ vẫn nằm trong lịch sử git của repo public** — phải đổi mật khẩu hộp thư `no-reply@hdung7903.id.vn`. Viết lại lịch sử (`git filter-repo` + force push) là tùy chọn, không thay thế việc đổi mật khẩu.
- Đặt `APP_JWT_SECRET` cố định khi deploy (nếu không, mọi phiên đăng nhập mất khi restart).
- Không sửa các migration Flyway đã chạy (hiện tới V25); luôn thêm version mới.

## Routing (production)
- Frontend: `https://erp.hdung7903.id.vn/`
- Backend: `https://erp.hdung7903.id.vn/api/v1/...` (cùng domain, Traefik định tuyến theo path; `/api/session` vẫn thuộc Next.js)
- Swagger: `/api/v1/swagger-ui.html`, health: `/api/v1/actuator/health`, WebSocket: `/api/v1/ws/chat`
- Email nội bộ dùng domain `@hdung7903.id.vn`.
