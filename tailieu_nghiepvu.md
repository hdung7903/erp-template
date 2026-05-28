# TÀI LIỆU PHÂN TÍCH NGHIỆP VỤ & THIẾT KẾ HỆ THỐNG ERP

Tài liệu này trình bày chi tiết về luồng nghiệp vụ, phân quyền và thiết kế cơ sở dữ liệu cho dự án ERP tích hợp Quản lý nhân sự, Quy trình phát triển Agile/Scrum, Lịch biểu, Chat nội bộ và Thông báo tức thời.

---

## I. VAI TRÒ & PHÂN QUYỀN (ROLES & PERMISSIONS)

Hệ thống được thiết kế với 4 vai trò chính, mỗi vai trò có các quyền hạn tương ứng:

1. **Admin (Ban Giám Đốc / Quản trị hệ thống):**
   - Quản trị toàn bộ hệ thống, cấu hình tham số chung (phòng ban, vị trí công việc, chế độ phúc lợi).
   - Quản lý tài khoản: Phê duyệt đăng ký, kích hoạt hoặc khóa tài khoản nhân viên.
   - Xem dashboard thống kê tổng quan (số lượng nhân sự, trạng thái các dự án, tỷ lệ hoàn thành công việc, chi phí lương).

2. **HR Manager (Quản lý Nhân sự):**
   - Quản lý hồ sơ nhân sự (thông tin cá nhân, kỹ năng, phòng ban, người quản lý).
   - Quản lý hợp đồng lao động, bảo hiểm và lương cơ bản.
   - Quản lý chấm công và tổng hợp bảng công cuối tháng.
   - Phê duyệt các đơn xin nghỉ phép (quy trình phê duyệt cuối cùng).
   - Quản lý và tạo các sự kiện chung của công ty (Team building, nghỉ lễ, workshop).

3. **PM / Scrum Master (Quản lý Dự án):**
   - Khởi tạo dự án mới, phân bổ thành viên và thiết lập vai trò trong dự án (Product Owner, Scrum Master, Developer, Tester).
   - Quản lý Product Backlog của dự án (thêm Epic, User Story, Task, Bug).
   - Lập kế hoạch Sprint, kích hoạt Sprint và đóng Sprint khi hoàn thành.
   - Theo dõi tiến độ dự án qua bảng Kanban và biểu đồ Burndown Chart.
   - Phê duyệt sơ bộ đơn xin nghỉ phép của thành viên trong dự án để đảm bảo tiến độ công việc.

4. **Team Member (Developer / Tester / Designer / BA):**
   - Thực hiện chấm công hàng ngày (Check-in / Check-out).
   - Quản lý thông tin cá nhân và xem lịch sử hợp đồng cá nhân.
   - Làm đơn xin nghỉ phép gửi cấp trên phê duyệt.
   - Cập nhật trạng thái các Task được giao trên Kanban Board.
   - Tham gia vào các kênh chat của dự án và chat riêng tư (DM) với đồng nghiệp.
   - Nhận thông báo về lịch họp, cập nhật công việc và sự kiện.

---

## II. CHI TIẾT NGHIỆP VỤ CÁC PHÂN HỆ (CORE MODULES)

### 1. Phân hệ Quản lý Nhân sự & Chấm công (HRM & Timekeeping)

#### a. Quản lý Hồ sơ nhân sự:
- **Hồ sơ điện tử:** Lưu trữ họ tên, ngày sinh, giới tính, avatar, email cá nhân, email công ty, số điện thoại, địa chỉ, số CCCD, tài khoản ngân hàng.
- **Thông tin công việc:** Phòng ban (Development, QA/QC, HR, BA...), chức vụ (Developer, Tester, Leader...), cấp bậc (Intern, Junior, Middle, Senior, Lead).
- **Quản lý kỹ năng:** Lưu trữ danh sách kỹ năng chuyên môn (Java, Spring Boot, React, SQL...) để hỗ trợ PM tìm kiếm nhân sự phù hợp cho dự án.

#### b. Quản lý Hợp đồng lao động:
- Ghi nhận thông tin hợp đồng: Số hợp đồng, loại hợp đồng (thử việc, 1 năm, không xác định thời hạn), ngày bắt đầu, ngày kết thúc.
- Mức lương cơ bản, các khoản phụ cấp và thông tin đóng bảo hiểm.
- Tự động gửi cảnh báo cho HR khi hợp đồng của nhân viên sắp hết hạn (trước 30 ngày).

#### c. Nghiệp vụ Chấm công (Timekeeping):
- **Check-in / Check-out:** Nhân viên thực hiện nhấn nút Check-in khi bắt đầu làm việc và Check-out khi kết thúc trên giao diện Web.
- **Ràng buộc chấm công:** Hỗ trợ cấu hình giới hạn IP mạng văn phòng (chỉ cho phép chấm công khi kết nối Wi-Fi công ty) hoặc định vị GPS (đối với nhân viên đi gặp khách hàng).
- **Bảng chấm công hàng tháng:** Tự động tổng hợp số ngày công làm việc thực tế, số ngày đi muộn/về sớm, số ngày nghỉ có phép và không phép của từng nhân viên.

#### d. Nghiệp vụ Quản lý Nghỉ phép (Leave Management):
- **Quỹ phép năm:** Mỗi nhân viên chính thức có số ngày phép năm định kỳ (ví dụ: 12 ngày/năm, cộng dồn theo thâm niên).
- **Luồng phê duyệt đơn xin nghỉ phép:**
  1. Nhân viên tạo đơn phép: Chọn loại nghỉ (Nghỉ phép năm, nghỉ ốm, nghỉ không lương, nghỉ chế độ), thời gian nghỉ (từ ngày... đến ngày...), lý do nghỉ và người bàn giao công việc.
  2. PM/Scrum Master duyệt sơ bộ: Đánh giá xem việc nghỉ phép có ảnh hưởng tới tiến độ Sprint/Dự án hay không.
  3. HR duyệt cuối cùng: Kiểm tra quỹ phép năm còn lại và xác nhận đơn phép hợp lệ.
  4. Hệ thống cập nhật: Trừ số ngày nghỉ vào quỹ phép của nhân viên và tự động đồng bộ lên lịch cá nhân/lịch dự án.

---

### 2. Phân hệ Quản lý Công việc Scrum/Agile (Task Management)

Phân hệ này mô phỏng các tính năng chính của Jira/Trello giúp quản lý quy trình phát triển phần mềm theo mô hình Scrum.

#### a. Quản lý Dự án & Thành viên:
- Khởi tạo dự án: Tên dự án, Mô tả, Mã dự án (Key - ví dụ: `ERP`, `JIRA`), Ngày bắt đầu, Ngày kết thúc dự án.
- Phân quyền nội bộ dự án: Gán vai trò cụ thể cho các thành viên tham gia (`Product Owner`, `Scrum Master`, `Developer`, `Tester`).

#### b. Quản lý Yêu cầu & Công việc (Product Backlog):
- Danh sách công việc tồn đọng (Product Backlog) chứa toàn bộ các yêu cầu của dự án.
- Hỗ trợ tạo mới các loại Issue:
  - **Epic:** Tính năng lớn chứa nhiều Story.
  - **User Story:** Yêu cầu nghiệp vụ từ góc nhìn người dùng.
  - **Task:** Nhiệm vụ kỹ thuật cần thực hiện.
  - **Bug:** Lỗi phần mềm cần sửa.
- Thuộc tính của Issue: Tiêu đề, Mô tả (hỗ trợ Markdown/soạn thảo văn bản), Điểm Story Point (độ khó), Người tạo (Reporter), Người thực hiện (Assignee), Độ ưu tiên (High, Medium, Low, Critical), Hạn hoàn thành (Due Date).

#### c. Quản lý Sprint (Chu kỳ làm việc):
- Tạo Sprint mới (ví dụ: Sprint 1, Sprint 2) với thời gian cụ thể (thường từ 2-4 tuần) và Mục tiêu Sprint (Sprint Goal).
- Tổ chức Sprint Planning: Kéo thả các User Story/Task từ Product Backlog vào Sprint Backlog và ước lượng điểm.
- Khởi chạy Sprint (Start Sprint) để kích hoạt bảng công việc.

#### d. Bảng Sprint (Kanban Board):
- Trực quan hóa công việc trong Sprint hiện tại dưới dạng các cột trạng thái:
  - **To Do:** Công việc chưa bắt đầu.
  - **In Progress:** Công việc đang thực hiện.
  - **In Review:** Công việc đang Code Review hoặc trong quá trình Test (QA/QC).
  - **Done:** Công việc đã hoàn thành và nghiệm thu.
- Hỗ trợ kéo thả kéo thả (Drag & Drop) để chuyển đổi trạng thái nhanh chóng.

#### e. Báo cáo Scrum (Scrum Reports):
- **Burndown Chart (Biểu đồ tiến độ):** Hiển thị lượng Story Point còn lại của Sprint theo thời gian thực tế so với tiến trình lý tưởng, giúp đánh giá khả năng hoàn thành mục tiêu Sprint.
- **Velocity Chart (Hiệu suất):** Thống kê tổng số Story Point thực tế đã hoàn thành qua các Sprint trước đó để cải thiện năng lực lập kế hoạch cho các Sprint tiếp theo.

---

### 3. Phân hệ Quản lý Lịch biểu & Sự kiện (Calendar & Activities)

#### a. Lịch chung công ty (Company Calendar):
- Hiển thị các sự kiện lớn như nghỉ lễ, Tết, sinh nhật nhân viên, Team building, các buổi đào tạo nội bộ (Workshop/Seminar).
- HR hoặc Admin là người duy nhất có quyền tạo các sự kiện này.

#### b. Lịch dự án (Project Calendar):
- Tự động hiển thị các buổi họp Scrum định kỳ của dự án (Daily Standup, Sprint Planning, Sprint Demo, Retrospective) và hạn hoàn thành Sprint (Sprint Release).
- Tự động hiển thị lịch nghỉ phép của các thành viên trong dự án để PM nắm thông tin nguồn lực.

#### c. Quản lý cuộc họp & Đặt phòng họp:
- Người dùng tạo lịch họp: Điền Tiêu đề, nội dung, thời gian bắt đầu, kết thúc, chọn phòng họp vật lý hoặc liên kết Google Meet/Zoom, và mời danh sách người tham gia.
- **Kiểm tra trùng lịch (Conflict Resolution):** Hệ thống tự động kiểm tra xem phòng họp hoặc các thành viên được mời có bị trùng lịch họp khác trong cùng thời gian đó không và đưa ra cảnh báo.
- **Phản hồi lời mời:** Thành viên nhận lời mời có thể chọn: Tham gia (Accept), Từ chối (Decline), Cân nhắc (Tentative).

---

### 4. Phân hệ Chat nội bộ (Real-time Chat & Collaboration)

Giúp các thành viên trao đổi công việc nhanh chóng ngay trên hệ thống.

#### a. Phòng chat (Channels):
- **Kênh chung (#general):** Tự động thêm toàn bộ nhân viên công ty để ban giám đốc/HR đăng thông báo chung.
- **Kênh dự án (#proj-[key]):** Tự động tạo khi khởi tạo dự án. Hệ thống tự động thêm/bớt thành viên dựa trên danh sách nhân sự của dự án đó.
- **Kênh nhóm tùy chỉnh:** Người dùng tự tạo kênh chat nhóm (công khai hoặc riêng tư) và mời các thành viên khác tham gia.

#### b. Chat cá nhân (Direct Message - DM):
- Hỗ trợ chat riêng tư 1-1 giữa hai nhân viên bất kỳ trong công ty.

#### c. Các tính năng nâng cao trong chat:
- Gửi tin nhắn chứa emoji, định dạng Markdown (đặc biệt hữu ích khi Developer gửi snippet code).
- Gửi tệp đính kèm (ảnh, tài liệu PDF, file zip...).
- Gắn thẻ thành viên (`@username`) để gửi thông báo ưu tiên.
- Trạng thái hoạt động (Presence): Online, Offline, Busy (Bận), Away (Tạm vắng).

---

### 5. Hệ thống Thông báo tức thời (Real-time Notifications)

#### a. Sự kiện gửi thông báo (Triggers):
- **Về công việc:** Có Task mới được giao; Có bình luận mới trong Task đang tham gia/theo dõi; Trạng thái Task thay đổi.
- **Về nhân sự:** Đơn xin nghỉ phép được duyệt hoặc bị từ chối; Có thông báo lương mới; Sắp hết hạn hợp đồng lao động.
- **Về lịch biểu:** Nhắc nhở trước cuộc họp 15-30 phút (gửi chuông báo trên trình duyệt hoặc email).
- **Về chat:** Có tin nhắn DM mới; Được tag (`@`) trong kênh chat nhóm.

#### b. Kênh nhận thông báo:
- **In-app Notification:** Hiển thị biểu tượng quả chuông màu đỏ kèm danh sách thông báo chưa đọc trên giao diện Web.
- **Push Notification:** Sử dụng Web Push API để đẩy thông báo lên màn hình Desktop kể cả khi người dùng đang thu nhỏ tab ERP.
- **Email Notification:** Gửi email thông báo cho các sự kiện quan trọng (như lịch phỏng vấn, quyết định bổ nhiệm, phê duyệt đơn phép).

---

## III. THIẾT KẾ CƠ SỞ DỮ LIỆU CHI TIẾT (DATABASE SCHEMA)

Dưới đây là mô tả cấu trúc các bảng dữ liệu trong PostgreSQL:

### 1. Bảng `roles` (Vai trò hệ thống)
- `id` (UUID, PRIMARY KEY): Định danh duy nhất cho vai trò.
- `name` (VARCHAR(50), UNIQUE, NOT NULL): Tên vai trò (ví dụ: `ADMIN`, `HR_MANAGER`, `PROJECT_MANAGER`, `DEVELOPER`).
- `description` (VARCHAR(255)): Mô tả chi tiết vai trò.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 2. Bảng `permissions` (Danh sách các quyền)
- `id` (UUID, PRIMARY KEY): Định danh duy nhất cho quyền.
- `name` (VARCHAR(100), NOT NULL): Tên hiển thị của quyền (ví dụ: `Xem hồ sơ nhân viên`, `Duyệt đơn phép`).
- `code` (VARCHAR(50), UNIQUE, NOT NULL): Mã code của quyền dùng để phân quyền ở BE/FE (ví dụ: `HRM_VIEW`, `LEAVE_APPROVE`, `PROJECT_CREATE`, `CHAT_WRITE`).
- `description` (VARCHAR(255)): Mô tả chi tiết quyền hạn.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 3. Bảng `role_permissions` (Mối liên kết vai trò và quyền)
- `id` (UUID, PRIMARY KEY).
- `role_id` (UUID, FOREIGN KEY -> `roles(id)`): ID vai trò.
- `permission_id` (UUID, FOREIGN KEY -> `permissions(id)`): ID quyền được gán cho vai trò này.

### 4. Bảng `departments` (Phòng ban công ty)
- `id` (UUID, PRIMARY KEY): Định danh phòng ban.
- `name` (VARCHAR(100), NOT NULL): Tên phòng ban (ví dụ: `Phòng Phát triển Phần mềm 1`, `Phòng QA`).
- `code` (VARCHAR(20), UNIQUE, NOT NULL): Mã phòng ban (ví dụ: `DEV1`, `QA_DEPT`, `HR_DEPT`).
- `description` (VARCHAR(255)): Mô tả chức năng nhiệm vụ.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 5. Bảng `job_levels` (Cấp bậc chuyên môn)
- `id` (UUID, PRIMARY KEY): Định danh cấp bậc.
- `name` (VARCHAR(50), NOT NULL): Tên hiển thị cấp bậc (ví dụ: `Junior Software Engineer`, `Senior Tester`).
- `code` (VARCHAR(20), UNIQUE, NOT NULL): Mã cấp bậc (ví dụ: `JUN_DEV`, `SEN_TEST`, `MID_BA`).
- `description` (VARCHAR(255)): Mô tả yêu cầu năng lực.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 6. Bảng `users` (Thông tin nhân viên)
- `id` (UUID, PRIMARY KEY): Định danh duy nhất.
- `email` (VARCHAR(100), UNIQUE, NOT NULL): Email đăng nhập.
- `password_hash` (VARCHAR(255), NOT NULL): Mật khẩu đã mã hóa.
- `full_name` (VARCHAR(100), NOT NULL): Họ tên.
- `avatar_url` (VARCHAR(255)): Ảnh đại diện.
- `phone_number` (VARCHAR(20)): Số điện thoại.
- `role_id` (UUID, FOREIGN KEY -> `roles(id)`): Vai trò hệ thống của nhân viên.
- `department_id` (UUID, FOREIGN KEY -> `departments(id)`): Thuộc phòng ban nào.
- `level_id` (UUID, FOREIGN KEY -> `job_levels(id)`): Cấp bậc hiện tại.
- `status` (VARCHAR(20), NOT NULL): Trạng thái tài khoản (`ACTIVE`, `INACTIVE`).
- `join_date` (DATE, NOT NULL): Ngày vào công ty.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 7. Bảng `contracts` (Hợp đồng lao động)
- `id` (UUID, PRIMARY KEY).
- `user_id` (UUID, FOREIGN KEY -> `users(id)`).
- `contract_code` (VARCHAR(50), UNIQUE, NOT NULL).
- `contract_type` (VARCHAR(30), NOT NULL): `PROBATION` (thử việc), `FIXED_TERM`, `PERMANENT`.
- `start_date` (DATE, NOT NULL).
- `end_date` (DATE): Ngày hết hạn (để trống nếu vô thời hạn).
- `basic_salary` (DECIMAL(15,2), NOT NULL): Lương cơ bản.
- `salary_effective_date` (DATE, NOT NULL): Ngày mức lương này chính thức có hiệu lực.
- `status` (VARCHAR(20), NOT NULL): `ACTIVE`, `EXPIRED`, `TERMINATED`.

### 8. Bảng `leave_balances` (Quỹ phép năm - Theo dõi số ngày phép còn lại)
- `id` (UUID, PRIMARY KEY).
- `user_id` (UUID, FOREIGN KEY -> `users(id)`): Nhân viên sở hữu quỹ phép.
- `year` (INT, NOT NULL): Năm tính phép (ví dụ: `2026`).
- `total_allowed` (DECIMAL(3,1), NOT NULL): Tổng số ngày phép được nghỉ trong năm (mặc định 12 ngày + thâm niên).
- `used` (DECIMAL(3,1), DEFAULT 0.0): Số ngày phép đã sử dụng trong năm.
- `remaining` (DECIMAL(3,1), NOT NULL): Số ngày phép còn lại khả dụng (`total_allowed - used`).
- `created_at` (TIMESTAMP, DEFAULT NOW()).
- `updated_at` (TIMESTAMP, DEFAULT NOW()).

### 9. Bảng `leave_requests` (Đơn xin nghỉ phép)
- `id` (UUID, PRIMARY KEY).
- `user_id` (UUID, FOREIGN KEY -> `users(id)`): Người xin nghỉ.
- `leave_type` (VARCHAR(30), NOT NULL): `ANNUAL` (phép năm), `SICK`, `UNPAID` (không lương), `MATERNITY` (thai sản).
- `start_date` (TIMESTAMP, NOT NULL): Bắt đầu nghỉ.
- `end_date` (TIMESTAMP, NOT NULL): Kết thúc nghỉ.
- `total_days` (DECIMAL(3,1), NOT NULL): Số ngày nghỉ thực tế (ví dụ: 0.5, 1.0, 2.0 ngày).
- `reason` (TEXT, NOT NULL): Lý do nghỉ.
- `status` (VARCHAR(20), NOT NULL): `PENDING` (chờ duyệt), `APPROVED_BY_PM` (PM duyệt), `APPROVED` (HR duyệt xong), `REJECTED` (từ chối).
- `approved_by` (UUID, FOREIGN KEY -> `users(id)`): HR phê duyệt cuối.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 10. Bảng `timekeeping` (Dữ liệu chấm công)
- `id` (UUID, PRIMARY KEY).
- `user_id` (UUID, FOREIGN KEY -> `users(id)`).
- `work_date` (DATE, NOT NULL): Ngày chấm công.
- `check_in` (TIMESTAMP): Giờ vào làm.
- `check_out` (TIMESTAMP): Giờ ra về.
- `ip_address` (VARCHAR(45)): Địa chỉ IP thực hiện chấm công.
- `gps_coordinates` (VARCHAR(100)): Tọa độ GPS (nếu có).
- `status` (VARCHAR(20), NOT NULL): `NORMAL` (đúng giờ), `LATE` (muộn), `EARLY` (về sớm), `ABSENT` (vắng mặt).

### 11. Bảng `projects` (Dự án)
- `id` (UUID, PRIMARY KEY).
- `name` (VARCHAR(150), NOT NULL): Tên dự án.
- `project_key` (VARCHAR(10), UNIQUE, NOT NULL): Mã dự án (Key).
- `description` (TEXT).
- `start_date` (DATE).
- `end_date` (DATE).
- `status` (VARCHAR(20), NOT NULL): `PLANNING`, `ACTIVE`, `ON_HOLD`, `COMPLETED`.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 12. Bảng `project_members` (Thành viên dự án)
- `id` (UUID, PRIMARY KEY).
- `project_id` (UUID, FOREIGN KEY -> `projects(id)`).
- `user_id` (UUID, FOREIGN KEY -> `users(id)`).
- `project_role` (VARCHAR(20), NOT NULL): `PO`, `SM`, `DEV`, `QA`.
- `joined_at` (TIMESTAMP, DEFAULT NOW()).

### 13. Bảng `sprints` (Chu kỳ Sprint)
- `id` (UUID, PRIMARY KEY).
- `project_id` (UUID, FOREIGN KEY -> `projects(id)`).
- `name` (VARCHAR(100), NOT NULL): Tên Sprint.
- `goal` (TEXT): Mục tiêu.
- `start_date` (TIMESTAMP).
- `end_date` (TIMESTAMP).
- `status` (VARCHAR(20), NOT NULL): `PLANNING`, `ACTIVE`, `COMPLETED`.

### 14. Bảng `issues` (Công việc / Thẻ công việc)
- `id` (UUID, PRIMARY KEY).
- `project_id` (UUID, FOREIGN KEY -> `projects(id)`).
- `sprint_id` (UUID, FOREIGN KEY -> `sprints(id)`): (Cho phép NULL nếu công việc nằm ở Product Backlog).
- `issue_key` (VARCHAR(20), UNIQUE, NOT NULL): Ví dụ `ERP-101`.
- `title` (VARCHAR(255), NOT NULL).
- `description` (TEXT).
- `issue_type` (VARCHAR(20), NOT NULL): `EPIC`, `STORY`, `TASK`, `BUG`.
- `priority` (VARCHAR(20), NOT NULL): `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`.
- `status` (VARCHAR(20), NOT NULL): `BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`.
- `story_points` (INT): Điểm ước lượng.
- `due_date` (DATE): Hạn chót hoàn thành công việc.
- `estimated_hours` (DECIMAL(5,2)): Thời gian ước lượng thực hiện (giờ).
- `actual_hours` (DECIMAL(5,2)): Thời gian thực tế đã bỏ ra (giờ).
- `reporter_id` (UUID, FOREIGN KEY -> `users(id)`): Người tạo.
- `assignee_id` (UUID, FOREIGN KEY -> `users(id)`): Người thực hiện.
- `parent_id` (UUID, FOREIGN KEY -> `issues(id)`): Trỏ tới Epic hoặc Story cha (chỉ hỗ trợ 1 cấp cha trực tiếp, logic phân cấp Epic -> Story -> Task sẽ validate ở tầng application).
- `created_at` (TIMESTAMP, DEFAULT NOW()).
- `updated_at` (TIMESTAMP, DEFAULT NOW()).

### 15. Bảng `issue_comments` (Thảo luận trên Task)
- `id` (UUID, PRIMARY KEY).
- `issue_id` (UUID, FOREIGN KEY -> `issues(id)`): Bình luận trên Task nào.
- `author_id` (UUID, FOREIGN KEY -> `users(id)`): Người bình luận.
- `content` (TEXT, NOT NULL): Nội dung thảo luận.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 16. Bảng `chat_channels` (Kênh chat nhóm)
- `id` (UUID, PRIMARY KEY).
- `name` (VARCHAR(100), NOT NULL).
- `project_id` (UUID, FOREIGN KEY -> `projects(id)`): (NULL nếu là kênh chat phòng ban hoặc nhóm riêng tư).
- `is_private` (BOOLEAN, DEFAULT FALSE).
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 17. Bảng `chat_channel_members` (Thành viên kênh chat)
- `id` (UUID, PRIMARY KEY).
- `channel_id` (UUID, FOREIGN KEY -> `chat_channels(id)`).
- `user_id` (UUID, FOREIGN KEY -> `users(id)`).
- `joined_at` (TIMESTAMP, DEFAULT NOW()).

### 18. Bảng `chat_messages` (Tin nhắn trong kênh chat nhóm)
- `id` (UUID, PRIMARY KEY).
- `channel_id` (UUID, FOREIGN KEY -> `chat_channels(id)`): Kênh chat nhóm gửi đến (Không được phép NULL).
- `sender_id` (UUID, FOREIGN KEY -> `users(id)`): Người gửi.
- `content` (TEXT, NOT NULL): Nội dung.
- `message_type` (VARCHAR(20), NOT NULL): `TEXT`, `FILE`, `IMAGE`.
- `file_url` (VARCHAR(255)): URL của file đính kèm nếu có.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 19. Bảng `direct_messages` (Tin nhắn trực tiếp 1-1 - Tách riêng biệt với Chat Kênh nhóm)
- `id` (UUID, PRIMARY KEY).
- `sender_id` (UUID, FOREIGN KEY -> `users(id)`): Người gửi.
- `recipient_id` (UUID, FOREIGN KEY -> `users(id)`): Người nhận trực tiếp.
- `content` (TEXT, NOT NULL): Nội dung.
- `message_type` (VARCHAR(20), NOT NULL): `TEXT`, `FILE`, `IMAGE`.
- `file_url` (VARCHAR(255)): URL của file đính kèm nếu có.
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 20. Bảng `events` (Sự kiện / Lịch biểu)
- `id` (UUID, PRIMARY KEY).
- `title` (VARCHAR(150), NOT NULL).
- `description` (TEXT).
- `location` (VARCHAR(255)): Địa điểm họp hoặc link Google Meet/Zoom.
- `event_type` (VARCHAR(30), NOT NULL): `COMPANY_EVENT`, `PROJECT_MEETING`, `PERSONAL`.
- `start_time` (TIMESTAMP, NOT NULL).
- `end_time` (TIMESTAMP, NOT NULL).
- `project_id` (UUID, FOREIGN KEY -> `projects(id)`): (NULL nếu là sự kiện chung công ty).
- `created_by` (UUID, FOREIGN KEY -> `users(id)`).
- `created_at` (TIMESTAMP, DEFAULT NOW()).

### 21. Bảng `event_participants` (Danh sách tham gia họp)
- `id` (UUID, PRIMARY KEY).
- `event_id` (UUID, FOREIGN KEY -> `events(id)`).
- `user_id` (UUID, FOREIGN KEY -> `users(id)`).
- `status` (VARCHAR(20), NOT NULL): `PENDING` (chờ xác nhận), `ACCEPTED` (đồng ý), `DECLINED` (từ chối), `TENTATIVE` (chờ xem xét).

### 22. Bảng `notifications` (Thông báo)
- `id` (UUID, PRIMARY KEY).
- `user_id` (UUID, FOREIGN KEY -> `users(id)`): Người nhận thông báo.
- `title` (VARCHAR(150), NOT NULL).
- `content` (TEXT, NOT NULL).
- `notification_type` (VARCHAR(30), NOT NULL): `TASK_ASSIGNED`, `LEAVE_STATUS`, `MEETING_REMINDER`, `CHAT_MENTION`.
- `is_read` (BOOLEAN, DEFAULT FALSE).
- `reference_id` (UUID): ID tham chiếu tới thực thể liên quan (ví dụ: `issue_id`, `event_id`).
- `created_at` (TIMESTAMP, DEFAULT NOW()).
