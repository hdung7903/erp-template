# Danh sách Nhiệm vụ Triển khai Lịch biểu, Phòng họp & IT Support Tickets

Dưới đây là danh sách các đầu việc cần thực hiện để hoàn thành các API backend và cơ chế tự động hóa:

- `[x]` Giai đoạn 1: Cơ sở dữ liệu (Database Migrations)
  - `[x]` Tạo Flyway migration `V9__Create_Tickets_Tables.sql` trong `erp-be/erp/src/main/resources/db/migration`
  - `[x]` Chạy compile và migrate database để kiểm chứng schema

- `[x]` Giai đoạn 2: Phân hệ Lịch biểu & Phòng họp (Calendar)
  - `[x]` Thêm các phương thức check conflict trùng lịch họp trong `EventRepository`
  - `[x]` Tạo các DTOs: `CreateEventRequest`, `RespondEventRequest`, `EventDto`
  - `[x]` Triển khai service logic trong `EventService`
  - `[x]` Triển khai REST Controller `EventController` với đầy đủ endpoints

- `[x]` Giai đoạn 3: Phân hệ IT Support Tickets
  - `[x]` Tạo JPA Entities: `Ticket`, `TicketComment`, `TicketTimeline`
  - `[x]` Tạo JPA Repositories: `TicketRepository`, `TicketCommentRepository`, `TicketTimelineRepository`
  - `[x]` Tạo các DTOs: `CreateTicketRequest`, `UpdateTicketStatusRequest`, `TicketDto`, `TicketCommentDto`
  - `[x]` Triển khai service logic `TicketService` bao gồm luồng tự động cấp/khóa tài khoản nhân sự
  - `[x]` Triển khai REST Controller `TicketController` với đầy đủ endpoints

- `[x]` Giai đoạn 4: Viết Integration & Unit Tests
  - `[x]` Viết test suite `EventServiceTest.java`
  - `[x]` Viết test suite `TicketServiceTest.java`

- `[x]` Giai đoạn 5: Biên dịch & Nghiệm thu
  - `[x]` Chạy `mvn clean test` kiểm tra toàn bộ backend
