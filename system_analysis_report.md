# BÁO CÁO PHÂN TÍCH HIỆN TRẠNG HỆ THỐNG ERP
*Dự án ERP tích hợp HRM, Agile/Scrum, Calendar, Chat nội bộ và Thông báo tức thời*

Tài liệu này đánh giá chi tiết hiện trạng của dự án ERP ở cả hai tầng **Frontend (Next.js)** và **Backend (Spring Boot + PostgreSQL)** để xác định những phần đã hoàn thành, những phần mới chỉ dừng lại ở giao diện/giả lập (mock), và những phần hoàn toàn chưa thực hiện phân tích nghiệp vụ hoặc triển khai code.

---

## 📊 BẢNG TỔNG HỢP HIỆN TRẠNG CÁC PHÂN HỆ

| Phân hệ / Tính năng | Phân tích nghiệp vụ | Cơ sở dữ liệu (PostgreSQL) | Backend API (Java) | Frontend (Next.js UI) | Trạng thái tích hợp thực tế |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Đăng nhập & Bảo mật (Auth)** | ✅ Đầy đủ | ✅ Bảng `users`, `roles` | ✅ Đầy đủ | ✅ Đầy đủ | **100% Thực tế** |
| **2. Phân quyền (Settings/Roles)** | ✅ Đầy đủ | ✅ Bảng `permissions`, `role_permissions` | ✅ Đầy đủ | ✅ Đầy đủ | **100% Thực tế** |
| **3. Hồ sơ nhân viên (HRM)** | ✅ Đầy đủ | ✅ Bảng `users`, `user_skills` | ✅ Đầy đủ | ✅ Đầy đủ | **100% Thực tế** |
| **4. Hợp đồng lao động (HRM)** | ✅ Đầy đủ | ✅ Bảng `contracts`, `contract_amendments` | ✅ Đầy đủ | ✅ Đầy đủ | **100% Thực tế** *(Có validation Luật LĐ)* |
| **5. Quản lý Nghỉ phép (HRM)** | ✅ Đầy đủ | ✅ Bảng `leave_balances`, `leave_requests` | ✅ Đầy đủ | ✅ Đầy đủ | **100% Thực tế** *(Duyệt 2 cấp)* |
| **6. Chấm công (HRM)** | ✅ Đầy đủ | ✅ Bảng `timekeeping` | ✅ Đầy đủ | ✅ Đầy đủ | **100% Thực tế** *(IP & GPS)* |
| **7. Quản lý Dự án (Agile)** | ✅ Sơ bộ | ✅ Bảng `projects`, `project_members` | ❌ Chưa có | ⚠️ Mock 100% | **Chưa kết nối API** |
| **8. Quản lý Sprint (Scrum)** | ✅ Sơ bộ | ✅ Bảng `sprints` | ❌ Chưa có | ⚠️ Mock 100% | **Chưa kết nối API** |
| **9. Kanban Board / Backlog** | ✅ Sơ bộ | ✅ Bảng `issues`, `issue_comments` | ❌ Chưa có | ⚠️ Mock 100% | **Chưa kết nối API** |
| **10. Báo cáo Scrum (Burndown)** | ❌ Chưa có | ❌ Chưa có | ❌ Chưa có | ⚠️ Giao diện tĩnh | **Chưa có logic** |
| **11. Đặt phòng họp & Calendar** | ✅ Sơ bộ | ✅ Bảng `events`, `event_participants` | ❌ Chưa có | ⚠️ Mock 100% | **Chưa kết nối API** |
| **12. Chat nội bộ (Real-time)** | ✅ Sơ bộ | ✅ Bảng `chat_channels`, `chat_messages`... | ❌ Chưa có | ⚠️ Mock 100% | **Chưa kết nối API** |
| **13. Thông báo (Notifications)** | ✅ Sơ bộ | ✅ Bảng `notifications` | ❌ Chưa có | ⚠️ Giao diện tĩnh | **Chưa có logic** |
| **14. IT Support Tickets** | ❌ Chưa có | ❌ Chưa có | ❌ Chưa có | ⚠️ Mock 100% | **Chưa có database** |

---

## 🔍 PHÂN TÍCH CHI TIẾT TỪNG PHÂN HỆ

### 🟢 PHẦN 1: ĐÃ HOÀN THÀNH 100% (Phân tích, Database, BE API & FE Integration)

Các phân hệ này đã được kết nối hoàn chỉnh, hoạt động với dữ liệu thực tế từ database PostgreSQL thông qua các API RESTful bảo mật:

1. **Hệ thống Đăng nhập & Bảo mật (Authentication):**
   - **Nghiệp vụ:** Luồng đăng nhập bằng Email, xác thực OTP qua email (kết nối Gmail SMTP Mắt Bão), đổi mật khẩu lần đầu bắt buộc đối với nhân viên mới onboard, quên/đổi mật khẩu, cấp lại token (Refresh Token).
   - **Bảo mật:** Chặn truy cập tuyệt đối đối với các tài khoản ở trạng thái `INACTIVE` (Khóa). Bộ lọc `JwtAuthenticationFilter` ở backend tự động từ chối bất kỳ request nào từ tài khoản bị khóa mà không cần gọi database liên tục.
   - **Code:** Hoàn thành sạch lỗi trong `AuthService.java`, `AuthController.java`, `auth-slice.ts` (xóa hoàn toàn fallback mock).

2. **Cấu hình Vai trò & Phân quyền (Settings & Matrix):**
   - **Nghiệp vụ:** Bảng ma trận phân quyền trực quan cho phép bật/tắt quyền (`permissions`) cho từng vai trò (`roles`). Hỗ trợ thêm/sửa/xóa vai trò và quyền hạn trực tiếp.
   - **UI/UX:** Toàn bộ form/nút bấm tự động khóa (`disabled`) kèm spinner khi gửi yêu cầu lên server. Các cảnh báo thô sơ được thay bằng Radix Dialog Alert tùy chỉnh đồng bộ dark mode sang trọng.
   - **Code:** API RESTful `/api/hrm/roles` & `/api/hrm/permissions` đã kết nối đầy đủ lên Settings page ở Frontend.

3. **Quản lý Hồ sơ nhân sự (HRM Employees):**
   - **Nghiệp vụ:** Lưu trữ hồ sơ, kỹ năng chuyên môn (`user_skills`), phòng ban (`departments`), cấp bậc (`job_levels`). Hỗ trợ Onboarding nhân viên mới, tự động sinh mật khẩu ngẫu nhiên gửi qua email.
   - **Cải tiến:** Tính năng Kích hoạt / Khóa tài khoản nhân viên ngay trong Dialog chi tiết (ẩn hoàn toàn chuỗi UUID của database để đảm bảo bảo mật).

4. **Hợp đồng lao động (HRM Contracts):**
   - **Nghiệp vụ & Pháp lý:** Tạo hợp đồng lao động mới, tự động lọc danh sách nhân viên đang hoạt động (`ACTIVE`) để ký kết.
   - **Luật lao động Việt Nam:** Tích hợp kiểm thử validation nghiệp vụ chặt chẽ ngay khi tạo hợp đồng:
     * Thời gian thử việc tối đa không quá 60 ngày đối với trình độ chuyên môn, và không quá 180 ngày đối với quản lý (PM, PO).
     * Thời hạn hợp đồng xác định thời hạn phải nằm trong khoảng từ 30 ngày đến 3 năm.
     * Mức lương cơ bản tối thiểu phải lớn hơn hoặc bằng mức lương tối thiểu vùng I (4,960,000 VND).

5. **Nghiệp vụ Nghỉ phép (HRM Leaves):**
   - **Nghiệp vụ:** Quỹ phép năm tự động tính toán (`leave_balances`), nhân viên nộp đơn phép chọn người bàn giao, luồng phê duyệt 2 cấp (PM duyệt sơ bộ và HR duyệt cuối cùng). Đã kết nối API đầy đủ.

6. **Nghiệp vụ Chấm công (HRM Timekeeping):**
   - **Nghiệp vụ:** Check-in / Check-out ghi nhận địa chỉ IP mạng và tọa độ GPS thực tế của nhân viên. Báo cáo chấm công cá nhân theo tháng.

---

### 🟡 PHẦN 2: ĐÃ CÓ DATABASE & MOCK FRONTEND (Chưa viết API Backend & Logic kết nối)

Các phân hệ dưới đây đã được định nghĩa cấu trúc bảng trong PostgreSQL qua file migration `V1__Initial_Schema.sql` và có giao diện cực kỳ bắt mắt ở Frontend, nhưng **chưa có code logic ở Backend** (REST Controllers, Service Layers) và đang chạy bằng **dữ liệu giả lập (React local state)** trên Frontend:

#### 1. Phân hệ Quản lý Dự án & Sprint (Projects & Sprints)
* **Hiện trạng nghiệp vụ:**
  - File `tailieu_nghiepvu.md` đã thiết kế nghiệp vụ khởi tạo dự án, phân bổ thành viên dự án (`project_members`), vai trò nội bộ dự án (PO, SM, DEV, QA) và chu kỳ các Sprint phát triển phần mềm.
* **Hiện trạng Code:**
  - **Database:** Đã có các bảng `projects`, `project_members`, `sprints` ở database.
  - **Backend:** Chưa có `ProjectService`, `ProjectController`, `SprintService` hay `SprintController`.
  - **Frontend:** Trang `/projects` đang lưu danh sách dự án trong state React local (`useState<ProjectItem[]>`). Hành động tạo dự án mới chỉ thêm vào state tạm thời của client, sẽ mất hoàn toàn khi refresh trang.

#### 2. Bảng Kanban Board & Thẻ công việc (Task/Issue Management)
* **Hiện trạng nghiệp vụ:**
  - Nghiệp vụ Scrum/Agile: Tạo Epic, User Story, Task, Bug; ước lượng Story Points, gán Assignee, chuyển trạng thái trên bảng Kanban (To Do, In Progress, In Review, Done).
* **Hiện trạng Code:**
  - **Database:** Đã có các bảng `issues` và `issue_comments` trong database.
  - **Backend:** Hoàn toàn chưa triển khai bất kỳ REST API nào để quản lý Issue hay Comments.
  - **Frontend:** Bảng Kanban tại route `/projects/[projectId]/board` hiển thị các card ticket cực kỳ chi tiết, nhưng luồng kéo thả/di chuyển trạng thái là **giả lập**.

#### 3. Lịch biểu & Đặt phòng họp (Calendar & Room Booking)
* **Hiện trạng nghiệp vụ:**
  - Nghiệp vụ đặt phòng họp vật lý (Phòng họp A, Phòng họp B, Hội trường Lớn), mời thành viên tham gia, tự động kiểm tra trùng lịch (Conflict Resolution) và đưa ra cảnh báo trùng phòng.
* **Hiện trạng Code:**
  - **Database:** Đã có các bảng `events` và `event_participants`.
  - **Backend:** Chưa có Controller/Service xử lý đặt lịch họp hay kiểm tra xung đột thời gian thực trên database.
  - **Frontend:** Trang `/calendar` được xây dựng giao diện lịch tháng, lịch ngày cực kỳ tinh xảo. Logic kiểm tra xung đột trùng lịch họp đang viết **giả lập bằng JavaScript ở client** trên state local.

#### 4. Chat nội bộ Thời gian thực (Real-time Chat & Collaboration)
* **Hiện trạng nghiệp vụ:**
  - Tạo kênh chat nhóm dự án tự động (`#proj-[key]`), kênh chung công ty (`#general`), chat riêng tư 1-1 (Direct Message), gửi emoji, code snippet định dạng Markdown, file đính kèm, hiển thị trạng thái hoạt động (Online/Busy/Offline).
* **Hiện trạng Code:**
  - **Database:** Đã có đầy đủ các bảng `chat_channels`, `chat_channel_members`, `chat_messages`, `direct_messages`.
  - **Backend:** **Hoàn toàn chưa viết WebSocket Config, WebSocket Handlers, STOMP endpoint hay REST APIs cho chat.**
  - **Frontend:** Trang `/chat` có giao diện chia 3 cột chuẩn Slack/Discord chuyên nghiệp. Tuy nhiên, hành động gửi tin nhắn đang **giả lập** (`toast.success('Gửi tin nhắn thành công qua Socket real-time (Giả lập)')`) và lưu tạm vào state component.

#### 5. Hệ thống Thông báo (Notifications)
* **Hiện trạng nghiệp vụ:**
  - Gửi thông báo in-app (quả chuông đỏ), desktop push notifications, và email nhắc lịch họp, task mới, phê duyệt nghỉ phép.
* **Hiện trạng Code:**
  - **Database:** Đã có bảng `notifications`.
  - **Backend:** Chưa có Service xử lý trigger thông báo tự động khi phát sinh sự kiện hệ thống.
  - **Frontend:** Quả chuông trên thanh Navbar chỉ có giao diện tĩnh, chưa kết nối API thực.

---

### 🔴 PHẦN 3: CHƯA PHÂN TÍCH NGHIỆP VỤ & CHƯA TRIỂN KHAI DATABASE/CODE

Các phần này hoàn toàn chưa có phân tích nghiệp vụ kỹ lưỡng và chưa được cài đặt nền tảng kỹ thuật (chưa có database table, chưa có code backend/frontend thực tế):

#### 1. Hệ thống IT Support Tickets (Trang `/tickets`)
* **Vấn đề hiện tại:**
  - **Nghiệp vụ:** Trang `/tickets` hiển thị giao diện cho phép HR tạo yêu cầu cấp tài khoản mới hoặc khóa tài khoản nhân sự khi nghỉ việc. Tuy nhiên, luồng nghiệp vụ tự động hóa (Ví dụ: khi IT duyệt ticket "Cấp tài khoản" thì hệ thống có tự động chạy script tạo user trong database, gán quyền và tự động gửi email chào mừng kèm mật khẩu ngẫu nhiên hay không?) **chưa được phân tích thiết kế**.
  - **Database:** Bảng `tickets` **hoàn toàn không tồn tại** trong PostgreSQL migrations (V1 đến V8).
  - **Code:** Giao diện đang lưu mock state hoàn toàn cô lập ở client.

#### 2. Báo cáo Scrum chuyên sâu (Scrum Reports)
* **Vấn đề hiện tại:**
  - **Nghiệp vụ & Kỹ thuật:** Các báo cáo hiệu suất Scrum quan trọng như **Biểu đồ Burndown Chart** (tiến độ Story Point hoàn thành theo thời gian của Sprint hiện tại) và **Velocity Chart** (năng suất trung bình qua các Sprint) hoàn toàn **chưa có thuật toán thu thập dữ liệu** và tính toán logic.
  - **Giao diện:** Nút "Biểu đồ Burndown" trên Kanban board chỉ là nút bấm tĩnh, click vào không có biểu đồ trực quan.

---

## 🚀 ĐỀ XUẤT KẾ HOẠCH TRIỂN KHAI TIẾP THEO (ROADMAP)

Để đưa hệ thống ERP này từ trạng thái "Bán Thực Tế" thành một hệ thống doanh nghiệp hoàn chỉnh, chúng tôi đề xuất kế hoạch triển khai tiếp theo chia làm 3 giai đoạn:

### 📅 Giai đoạn 1: Hiện thực hóa Quản lý Dự án & Kanban Board
1. **Backend:** Viết REST API CRUD dự án, thành viên dự án, quản lý Sprint và Issues (Epics, Stories, Tasks, Bugs).
2. **Frontend:** Nối API thực vào các trang `/projects` và `/projects/[projectId]/board`. Chuyển đổi trạng thái ticket kéo thả thông qua REST API `/api/issues/{id}/status`.
3. **Database:** Cập nhật trigger tự động cập nhật thời gian thay đổi công việc (`updated_at`).

### 📅 Giai đoạn 2: Hiện thực hóa Chat Thời gian thực & Thông báo (WebSockets)
1. **Backend:** Tích hợp `spring-boot-starter-websocket`, cấu hình Message Broker (STOMP) để phân phối tin nhắn tức thời. Kết nối logic chat vào các bảng database đã có sẵn.
2. **Frontend:** Sử dụng `@stomp/stompjs` hoặc `sockjs-client` kết nối tới WebSocket server. Nối API phòng chat thực tế.
3. **Thông báo:** Viết Notification Service ở backend để tự động sinh dòng thông báo trong bảng `notifications` khi có sự kiện (ví dụ: được giao task, được tag `@` trong chat) và đẩy qua STOMP.

### 📅 Giai đoạn 3: Hiện thực hóa Lịch biểu & Phòng họp vật lý
1. **Backend:** Triển khai `EventService` và `EventController`. Viết logic kiểm tra xung đột trùng phòng họp (Conflict Resolution) phía server bằng câu lệnh SQL check trùng thời gian `(start_time, end_time)` của cùng một phòng họp (`room`).
2. **Frontend:** Kết nối trang `/calendar` để kéo lịch họp thực tế từ database, đồng bộ hóa lịch nghỉ phép của nhân viên (tự động fetch đơn nghỉ phép `APPROVED` sang hiển thị trên lịch dự án/công ty).
