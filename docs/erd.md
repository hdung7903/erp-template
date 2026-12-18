# Sơ đồ quan hệ dữ liệu (ERD)

Sinh từ các entity JPA trong `erp-be` (các trường chỉ liệt kê khoá và cột quan trọng). Schema đầy đủ nằm trong `erp-be/erp/src/main/resources/db/migration` (Flyway V1–V20).

## Lõi: người dùng, phân quyền, dự án và issue

```mermaid
erDiagram
    ROLES ||--o{ USERS : "có vai trò"
    ROLES }o--o{ PERMISSIONS : "role_permissions"
    DEPARTMENTS ||--o{ USERS : "thuộc phòng"
    JOB_LEVELS ||--o{ USERS : "cấp bậc (hourly_rate)"
    USERS ||--o{ USER_SKILLS : "có kỹ năng"

    PROJECTS ||--o{ PROJECT_MEMBERS : "thành viên"
    USERS ||--o{ PROJECT_MEMBERS : "tham gia"
    PROJECTS ||--o{ SPRINTS : "có"
    PROJECTS ||--o{ ISSUES : "chứa"
    SPRINTS ||--o{ ISSUES : "gom"
    USERS ||--o{ ISSUES : "reporter / assignee"
    ISSUES ||--o{ ISSUES : "parent"
    ISSUES ||--o{ ISSUE_COMMENTS : "bình luận"
    ISSUES ||--o{ ISSUE_STATUS_HISTORY : "lịch sử trạng thái"
    ISSUES ||--o{ ISSUE_LINKS : "commit / PR GitHub"
    ISSUES ||--o{ WORK_LOGS : "giờ làm"
    USERS ||--o{ WORK_LOGS : "ghi giờ"

    USERS { uuid id PK
            string email UK
            string status
            uuid role_id FK
            uuid department_id FK
            uuid level_id FK }
    PROJECTS { uuid id PK
               string project_key UK
               string methodology
               string status }
    ISSUES { uuid id PK
             string issue_key UK
             string issue_type
             string status
             int story_points
             uuid sprint_id FK
             uuid assignee_id FK }
    WORK_LOGS { uuid id PK
                date work_date
                numeric hours }
    ISSUE_STATUS_HISTORY { uuid id PK
                           string from_status
                           string to_status
                           timestamp changed_at }
```

## Kế hoạch nguồn lực, khách hàng/doanh thu và phát hành

```mermaid
erDiagram
    USERS ||--o{ ALLOCATIONS : "được phân bổ"
    PROJECTS ||--o{ ALLOCATIONS : "nhận nhân sự"
    CLIENTS ||--o{ CLIENT_CONTRACTS : "ký"
    PROJECTS ||--o{ CLIENT_CONTRACTS : "thuộc dự án"
    CLIENT_CONTRACTS ||--o{ CONTRACT_MILESTONES : "mốc thanh toán"
    PROJECTS ||--o{ RELEASES : "phát hành"
    RELEASES }o--o{ ISSUES : "release_issues"

    ALLOCATIONS { uuid id PK
                  int percent "1..100"
                  date start_date
                  date end_date }
    CLIENT_CONTRACTS { uuid id PK
                       string contract_type "FIXED_PRICE | TIME_MATERIALS"
                       numeric fixed_value
                       numeric hourly_rate }
    CONTRACT_MILESTONES { uuid id PK
                          numeric amount
                          string status "PLANNED | INVOICED | PAID" }
    RELEASES { uuid id PK
               string version
               string status "PLANNED | RELEASED" }
```

## Nhân sự (HRM), giao tiếp và hỗ trợ

```mermaid
erDiagram
    USERS ||--o{ LEAVE_REQUESTS : "xin nghỉ"
    USERS ||--o{ LEAVE_BALANCES : "số dư phép"
    LEAVE_REQUESTS ||--o{ LEAVE_REQUEST_APPROVALS : "duyệt"
    USERS ||--o{ TIMEKEEPING : "chấm công"
    USERS ||--o{ CONTRACTS : "hợp đồng lao động"
    CONTRACTS ||--o{ CONTRACT_AMENDMENTS : "phụ lục"

    PROJECTS ||--o{ CHAT_CHANNELS : "kênh dự án"
    CHAT_CHANNELS ||--o{ CHAT_CHANNEL_MEMBERS : "thành viên"
    CHAT_CHANNELS ||--o{ CHAT_MESSAGES : "tin nhắn"
    USERS ||--o{ DIRECT_MESSAGES : "nhắn trực tiếp"
    USERS ||--o{ NOTIFICATIONS : "nhận"

    EVENTS ||--o{ EVENT_PARTICIPANTS : "người tham dự"
    USERS ||--o{ TICKETS : "tạo / xử lý"
    TICKETS ||--o{ TICKET_COMMENTS : "trao đổi"
    TICKETS ||--o{ TICKET_TIMELINE : "dòng thời gian"
```

Ghi chú: `contracts` là hợp đồng **lao động** (HRM), còn `client_contracts` là hợp đồng **thương mại** với khách hàng. Hai khái niệm này được tách bảng cố ý.
