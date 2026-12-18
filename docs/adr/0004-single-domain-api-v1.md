# ADR-0004: Một domain, API dưới `/api/v1`

- Trạng thái: chấp nhận

## Quyết định
Frontend ở `/`, backend ở `/api/v1/...` trên cùng domain; Traefik tách theo path. Mọi thứ của backend (actuator, Swagger, WebSocket) đều nằm dưới `/api/v1`.

## Hệ quả
- Không cần CORS thực sự giữa hai origin, cookie phiên dùng chung origin, chỉ một chứng chỉ TLS.
- Tiền tố `v1` cho phép ra `v2` song song mà không đổi domain.
- Coolify mặc định cắt tiền tố path trước khi chuyển tiếp; phải tắt `is_stripprefix_enabled` để backend nhận đủ `/api/v1/...`.
- `/api/session` của Next.js vẫn nằm ngoài `/api/v1`, nên không đụng vào backend.
