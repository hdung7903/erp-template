# KẾ HOẠCH TRIỂN KHAI PHÒNG HỌP, LỊCH BIỂU & IT SUPPORT TICKETS

Kế hoạch này chi tiết hóa việc xây dựng cơ sở dữ liệu và triển khai toàn bộ các API Backend (Spring Boot + PostgreSQL) cho hai phân hệ: **Lịch biểu & Đặt phòng họp (Calendar)** và **IT Support Tickets**.

---

## 🎯 Mục tiêu
1. **Lịch biểu & Phòng họp:** Cung cấp các REST API thực tế, tích hợp kiểm tra xung đột trùng phòng họp vật lý (Conflict Resolution) trực tiếp trên database.
2. **IT Support Tickets:** Xây dựng cơ sở dữ liệu mới (bảng `tickets`, `ticket_comments`, `ticket_timeline`) và triển khai logic tự động hóa (Auto-Provisioning & Auto-Locking tài khoản) khi duyệt các ticket loại cấp/khóa tài khoản.
3. **Kiểm thử chất lượng cao:** Viết Unit Tests & Integration Tests chi tiết để đảm bảo APIs chạy chính xác và an toàn trước khi kết nối với Frontend.

---

## 🛠️ Chi tiết các thay đổi đề xuất

### 1. Cơ sở dữ liệu (Database Migrations)

#### [NEW] [V9__Create_Tickets_Tables.sql](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/resources/db/migration/V9__Create_Tickets_Tables.sql)
Tạo cấu trúc bảng quản lý ticket và lịch sử hoạt động:
```sql
CREATE TABLE tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(30) NOT NULL, -- HARDWARE, SOFTWARE, ACCOUNT_REQUEST, etc.
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM', -- LOW, MEDIUM, HIGH, URGENT
    status VARCHAR(20) NOT NULL DEFAULT 'NEW', -- NEW, IN_PROGRESS, RESOLVED, CLOSED
    creator_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assignee_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
    
    -- Account Request Details
    account_action VARCHAR(20), -- CREATE, LOCK
    target_full_name VARCHAR(100),
    target_email VARCHAR(100),
    target_role VARCHAR(100),
    target_system_role VARCHAR(50),
    target_level VARCHAR(50),
    target_user_id UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE ticket_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE ticket_timeline (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);
```

---

### 2. Phân hệ Lịch biểu & Phòng họp (`modules/calendar`)

#### [MODIFY] [EventRepository.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/calendar/repository/EventRepository.java)
Thêm JPQL query để phát hiện xung đột phòng họp:
```java
@Query("SELECT COUNT(e) > 0 FROM Event e WHERE e.location = :location " +
       "AND NOT (e.endTime <= :startTime OR e.startTime >= :endTime)")
boolean existsConflict(@Param("location") String location, 
                      @Param("startTime") LocalDateTime startTime, 
                      @Param("endTime") LocalDateTime endTime);

@Query("SELECT COUNT(e) > 0 FROM Event e WHERE e.location = :location AND e.id <> :eventId " +
       "AND NOT (e.endTime <= :startTime OR e.startTime >= :endTime)")
boolean existsConflictExcludingEvent(@Param("location") String location,
                                     @Param("startTime") LocalDateTime startTime,
                                     @Param("endTime") LocalDateTime endTime,
                                     @Param("eventId") UUID eventId);

List<Event> findByStartTimeBetween(LocalDateTime start, LocalDateTime end);
```

#### [NEW] DTOs & Services:
- `CreateEventRequest.java`, `RespondEventRequest.java`, `EventDto.java`
- `EventService.java`:
  * Xử lý tạo sự kiện: Kiểm tra trùng phòng bằng `existsConflict`. Nếu trùng, ném ra một custom `BusinessException` (ví dụ: `Conflict Room Allocation`).
  * Xử lý lấy danh sách sự kiện theo khoảng thời gian hoặc lọc theo phòng họp.
  * Hủy sự kiện: Chỉ cho phép người tạo hoặc Admin/HR xóa.
  * Phản hồi sự kiện: Tạo hoặc cập nhật trạng thái trong `EventParticipant`.

#### [NEW] [EventController.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/calendar/controller/EventController.java)
Các REST Endpoints:
- `POST /api/calendar/events`: Đặt lịch & Đặt phòng họp
- `GET /api/calendar/events`: Lấy danh sách sự kiện (hỗ trợ filter thời gian và địa điểm)
- `DELETE /api/calendar/events/{id}`: Hủy lịch họp
- `POST /api/calendar/events/{id}/respond`: Trả lời tham gia (`status` = ACCEPTED, DECLINED, TENTATIVE)

---

### 3. Phân hệ IT Support Tickets (`modules/ticket`)

#### [NEW] Entities & Repositories:
- `Ticket.java`, `TicketComment.java`, `TicketTimeline.java`
- `TicketRepository.java`, `TicketCommentRepository.java`, `TicketTimelineRepository.java`

#### [NEW] DTOs & Service:
- `CreateTicketRequest.java`, `UpdateTicketStatusRequest.java`, `TicketDto.java`, `TicketCommentDto.java`
- `TicketService.java`:
  * `createTicket()`: Khởi tạo ticket, tự động tạo sự kiện timeline đầu tiên (Trạng thái: Khởi tạo ticket).
  * `addComment()`: Thêm bình luận cho cuộc thảo luận kỹ thuật.
  * `updateTicketStatus()`: Cập nhật trạng thái ticket (`NEW` -> `IN_PROGRESS` -> `RESOLVED` -> `CLOSED`), đồng thời tạo ghi nhận timeline.
  * **Đột phá luồng Auto-Provisioning & Auto-Locking:**
    * Khi ticket thuộc loại `ACCOUNT_REQUEST` được chuyển sang trạng thái `RESOLVED` hoặc `CLOSED`:
      * Nếu `accountAction` = `CREATE`: Tự động gọi `EmployeeService.onboardEmployee(...)` để tạo tài khoản nhân viên mới trên database, tự động sinh mật khẩu ngẫu nhiên và gửi OTP qua MailService!
      * Nếu `accountAction` = `LOCK`: Tự động gọi `EmployeeService.updateEmployeeStatus(targetUserId, INACTIVE)` để vô hiệu hóa tài khoản của nhân viên thôi việc ngay lập tức, chặn hoàn toàn truy cập!

#### [NEW] [TicketController.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/ticket/controller/TicketController.java)
Các REST Endpoints:
- `POST /api/tickets`: Gửi yêu cầu hỗ trợ mới (Hardware, Account Request, v.v.)
- `GET /api/tickets`: Danh sách tickets (hỗ trợ phân trang và filter theo status, category, creator)
- `GET /api/tickets/{id}`: Chi tiết ticket kèm timeline và bình luận
- `PUT /api/tickets/{id}/status`: Cập nhật trạng thái ticket (kích hoạt luồng auto-provisioning)
- `POST /api/tickets/{id}/comments`: Thêm bình luận trao đổi

---

## 🧪 Kế hoạch Kiểm thử & Xác thực (Verification Plan)

### 1. Kiểm thử tự động (Automated Tests)
Chúng tôi sẽ viết 2 file kiểm thử tích hợp (Integration Tests) hoàn chỉnh sử dụng Spring Boot Test:

* `EventServiceTest.java` để xác thực:
  - Tạo cuộc họp hợp lệ thành công.
  - Chặn đứng hành vi tạo cuộc họp trùng địa điểm và thời gian (Conflict Room Allocation).
  - Cho phép đặt lịch họp ở hai phòng khác nhau trong cùng một khung giờ.
* `TicketServiceTest.java` để xác thực:
  - Gửi ticket hỗ trợ thông thường (Hardware, Software) thành công.
  - Khi duyệt ticket `ACCOUNT_REQUEST` dạng `CREATE` sang `RESOLVED`: Xác minh tài khoản nhân sự mới được tạo thành công trong database và trạng thái của user đó là `ACTIVE`.
  - Khi duyệt ticket `ACCOUNT_REQUEST` dạng `LOCK` sang `RESOLVED`: Xác minh trạng thái tài khoản nhân sự đó chuyển sang `INACTIVE` ngay lập tức.

**Lệnh chạy kiểm thử backend:**
```bash
cd erp-be/erp && ./mvnw test
```

### 2. Kiểm thử thủ công (Manual Verification)
- Khởi động backend Spring Boot và sử dụng `Postman` hoặc `cURL` để gọi thử các API:
  - Đặt thử 2 lịch họp trùng nhau để kiểm tra xem server có trả về mã lỗi `400 Bad Request` kèm thông báo tiếng Việt trực quan không.
  - Tạo một ticket `ACCOUNT_REQUEST` để khóa tài khoản một user đang hoạt động, sau đó cập nhật status ticket sang `RESOLVED` và thử đăng nhập bằng user đó để kiểm chứng xem hệ thống có trả về lỗi "Tài khoản bị khóa" hay không.
