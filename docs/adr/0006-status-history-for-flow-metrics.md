# ADR-0006: Bảng lịch sử trạng thái cho chỉ số luồng

- Trạng thái: chấp nhận

## Bối cảnh
`issues.status` chỉ lưu trạng thái hiện tại; không thể suy ra Cumulative Flow hay cycle time từ `updated_at`.

## Quyết định
Mỗi lần tạo issue hoặc đổi trạng thái ghi một dòng `issue_status_history` (từ, đến, thời điểm, người đổi). CFD phát lại lịch sử đến cuối từng ngày; cycle time = lần đầu vào IN_PROGRESS/IN_REVIEW đến lần chuyển DONE cuối; lead time tính từ lúc tạo. Issue bị mở lại sau DONE không được tính là hoàn thành.

## Hệ quả
- Số liệu chính xác theo thời gian thực nhưng chỉ bắt đầu từ khi bảng này tồn tại (không backfill dữ liệu cũ). Dữ liệu demo được seeder tạo lịch sử giả lập.
