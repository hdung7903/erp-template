# ADR-0002: Xoá mềm và nhật ký kiểm toán

- Trạng thái: chấp nhận

## Quyết định
Thực thể nghiệp vụ chính dùng `@SQLDelete` + `@SQLRestriction("deleted = false")`; `AuditListener` ghi nhật ký thay đổi vào `audit_logs`.

## Hệ quả
- Không mất dữ liệu khi xoá nhầm, khoá ngoại từ lịch sử/worklog luôn hợp lệ (xoá chỉ là `UPDATE`).
- Mã issue (`HDW-12`) không bao giờ bị tái sử dụng: số tiếp theo lấy từ `MAX` trên cả bản ghi đã xoá mềm bằng native query.
- Truy vấn native phải tự thêm điều kiện `deleted = false`.
