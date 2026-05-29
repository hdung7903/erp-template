# Thư mục Nghiệp vụ (Features Business Layer)

Thư mục này chứa toàn bộ logic xử lý nghiệp vụ được cô lập theo từng phân hệ (Feature-driven). Việc phân tách này giúp đảm bảo mã nguồn dễ bảo trì, dễ mở rộng khi quy mô dự án ERP tăng lên.

## Cấu trúc chuẩn cho mỗi Feature:
Mỗi mô-đun phân hệ (ví dụ: `hrm/`) nên được chia nhỏ thành các thư mục con sau:
- `components/`: Chứa các Component đặc thù chỉ thuộc về nghiệp vụ này (ví dụ: `EmployeeForm.tsx`, `ContractDetailCard.tsx`).
- `hooks/`: Chứa các custom React Hook cô lập (ví dụ: `useLeaveManagement.ts`).
- `services/`: Chứa các hàm giao tiếp API cụ thể (ví dụ: `hrm.api.ts`).

## Danh sách các phân hệ chính:
1. **auth/**: Nghiệp vụ liên quan đến Đăng nhập, Quên mật khẩu, Xác thực phiên hoạt động.
2. **hrm/**: Nghiệp vụ Quản lý Nhân viên, Hợp đồng lao động, Chấm công IP/GPS và Nghỉ phép.
3. **projects/**: Nghiệp vụ quản lý các dự án Agile/Scrum, Product Backlog, Epic/Story/Task/Bug, Sprints và Bảng Kanban.
4. **calendar/**: Nghiệp vụ lên lịch làm việc, đặt phòng họp, kiểm tra trùng lịch (Conflict Resolution).
5. **chat/**: Nghiệp vụ Chat trực tuyến cộng tác, tin nhắn Kênh nhóm, Direct Messages (DM), gửi code Markdown.
6. **notifications/**: Quản lý thông báo tức thời, In-app banner, Push notification và thiết lập kênh nhận.
