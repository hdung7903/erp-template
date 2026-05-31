# Hướng dẫn Kiểm nghiệm APIs Phòng họp, Lịch biểu & IT Support Tickets

Tài liệu này tổng hợp toàn bộ các phần backend đã triển khai, cấu trúc cơ sở dữ liệu và kết quả chạy kiểm thử tự động.

---

## 🛠️ Các thay đổi đã thực hiện

### 1. Cơ sở dữ liệu (Database Schema)
Tạo tệp migration [V9__Create_Tickets_Tables.sql](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/resources/db/migration/V9__Create_Tickets_Tables.sql):
- Bảng `tickets`: Quản lý yêu cầu hỗ trợ chung và yêu cầu tài khoản nâng cao.
- Bảng `ticket_comments`: Cho phép thảo luận trao đổi kỹ thuật.
- Bảng `ticket_timeline`: Ghi nhận lịch sử vòng đời của từng yêu cầu.

### 2. Phân hệ Lịch biểu & Phòng họp (`modules/calendar`)
- **[EventRepository.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/calendar/repository/EventRepository.java):** Tích hợp logic truy vấn JPQL nâng cao để kiểm tra trùng lịch phòng họp vật lý (xung đột khoảng thời gian).
- **[EventService.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/calendar/service/EventService.java):** Cung cấp các nghiệp vụ:
  * Đặt phòng họp (chặn xung đột phòng bằng `existsConflict`).
  * Danh sách sự kiện có lọc theo mốc thời gian và địa điểm.
  * Hủy sự kiện (chỉ cho phép creator hoặc Admin/HR).
  * Trả lời tham gia lời mời họp (`ACCEPTED`, `DECLINED`, `TENTATIVE`).
- **[EventController.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/calendar/controller/EventController.java):** REST Endpoints `/api/calendar/events`.

### 3. Phân hệ IT Support Tickets (`modules/ticket`)
- **Entities & Repositories:** Triển khai các JPA Entities `Ticket`, `TicketComment`, `TicketTimeline` cùng Repository đầy đủ hỗ trợ phân trang.
- **[TicketService.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/ticket/service/TicketService.java):** Nghiệp vụ xử lý:
  * Tạo ticket hỗ trợ, ghi nhận timeline khởi tạo.
  * Đăng bình luận thảo luận.
  * **Auto-Provisioning / Auto-Locking:**
    * Duyệt ticket tạo tài khoản (`ACCOUNT_REQUEST` + `CREATE` -> `RESOLVED`): Tự động onboard nhân sự mới (gọi `employeeService.onboardEmployee`), tự sinh mật khẩu và gửi email.
    * Duyệt ticket khóa tài khoản (`ACCOUNT_REQUEST` + `LOCK` -> `RESOLVED`): Tự động khóa tài khoản user (`employeeService.updateEmployeeStatus(id, INACTIVE)`).
- **[TicketController.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/ticket/controller/TicketController.java):** REST Endpoints `/api/tickets`.

---

## 🧪 Kết quả kiểm thử tự động (Automated Verification)

Chúng tôi đã viết các kịch bản kiểm thử tích hợp chuyên sâu và chạy thành công trên máy chủ cục bộ:

1. **[EventServiceTest.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/test/java/com/example/erp/modules/calendar/service/EventServiceTest.java):**
   - Xác thực đặt phòng họp thành công khi không trùng lịch.
   - Kiểm thử cơ chế chặn trùng lịch phòng họp vật lý (Conflict Resolution) ném đúng lỗi `IllegalArgumentException`.
   - Kiểm thử luồng hủy cuộc họp an toàn.

2. **[TicketServiceTest.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/test/java/com/example/erp/modules/ticket/service/TicketServiceTest.java):**
   - Kiểm thử tạo ticket thành công.
   - Xác thực luồng **Auto-Provisioning**: Khi duyệt ticket cấp tài khoản Dev sang `RESOLVED`, hệ thống tự động gọi service tạo User ở trạng thái `ACTIVE`.
   - Xác thực luồng **Auto-Locking**: Khi duyệt ticket khóa tài khoản sang `RESOLVED`, hệ thống tự động khóa tài khoản User thành `INACTIVE`.

### Kết quả chạy lệnh test: `./mvnw test -Dtest=EventServiceTest,TicketServiceTest`
```
[INFO] Running com.example.erp.modules.ticket.service.TicketServiceTest
13:46:43.192 [main] INFO com.example.erp.modules.ticket.service.TicketService -- Auto-provisioning user from ticket approval: newdev@company.com
13:46:43.200 [main] INFO com.example.erp.modules.ticket.service.TicketService -- Auto-locking user from ticket approval: hai.le@company.com
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.800 s -- in com.example.erp.modules.ticket.service.TicketServiceTest
[INFO] Running com.example.erp.modules.calendar.service.EventServiceTest
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.128 s -- in com.example.erp.modules.calendar.service.EventServiceTest
[INFO] 
[INFO] Results:
[INFO] 
[INFO] Tests run: 7, Failures: 0, Errors: 0, Skipped: 0
[INFO] ------------------------------------------------------------------------
[INFO] BUILD SUCCESS
[INFO] ------------------------------------------------------------------------
```
Toàn bộ **7/7 kịch bản kiểm thử** chạy thành công mỹ mãn! Backend đã sẵn sàng 100% để tích hợp lên Frontend Next.js.
