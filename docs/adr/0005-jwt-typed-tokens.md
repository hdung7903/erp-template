# ADR-0005: JWT có kiểu, refresh token thu hồi được

- Trạng thái: chấp nhận

## Quyết định
Access và refresh token khác nhau ở claim `typ`, mỗi token có `jti`. Filter xác thực chỉ chấp nhận `typ=access`; endpoint refresh chỉ chấp nhận `typ=refresh`. Refresh token lưu trong Redis và bị xoá khi đăng xuất hoặc đặt lại mật khẩu. Khoá ký lấy từ `APP_JWT_SECRET`; nếu để trống sẽ sinh khoá tạm (token mất hiệu lực khi khởi động lại).

## Hệ quả
- Refresh token bị đánh cắp không dùng được như access token, và đăng xuất có hiệu lực thật.
- Access token vẫn nằm trong `localStorage` (rủi ro XSS) — việc chuyển sang cookie httpOnly nằm trong nợ kỹ thuật.
