# ADR-0003: Realtime chỉ đẩy id, dữ liệu tải lại qua REST

- Trạng thái: chấp nhận

## Bối cảnh
Board cần cập nhật tức thì khi người khác đổi issue. Đẩy nguyên dữ liệu qua WebSocket buộc phải lặp lại kiểm tra quyền xem ở kênh push.

## Quyết định
Server broadcast sự kiện nhỏ (`ISSUE_CHANGED`, `SPRINT_CHANGED`, `PRESENCE`) chỉ chứa id. Client nhận xong tải lại qua REST đã có phân quyền, debounce 400ms và bỏ qua khi người dùng đang kéo thả.

## Hệ quả
- Không có đường rò rỉ dữ liệu qua WebSocket, logic quyền chỉ ở một nơi.
- Thêm một lượt gọi REST mỗi khi có thay đổi; chấp nhận được ở quy mô này.
- Sự kiện được phát từ controller sau khi service đã commit, nên client không bao giờ thấy trạng thái chưa commit.
