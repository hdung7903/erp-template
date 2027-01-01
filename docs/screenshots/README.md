# Ảnh chụp màn hình

Ảnh/GIF dùng trong README gốc, sinh tự động bằng [`erp-fe/scripts/capture-screenshots.ts`](../../erp-fe/scripts/capture-screenshots.ts) (Playwright, 1440x900, đăng nhập bằng nút đăng nhập nhanh). Chỉ dùng tài khoản demo và dữ liệu mẫu; không đưa dữ liệu thật vào ảnh.

| File | Trang |
| :--- | :--- |
| `login.png` | `/auth/login` (đăng nhập nhanh theo vai trò) |
| `dashboard.png` | `/dashboard` |
| `board.png` | `/projects/HDW/board` |
| `board-mobile.png` | board ở viewport 390px |
| `backlog.png` | `/projects/HDW/backlog` |
| `reports.png` | `/projects/HDW/reports` (CFD, cycle time) |
| `timesheet.png` | `/timesheet` |
| `resources.png` | `/resources` (heatmap) |
| `billing.png` | `/billing` (lợi nhuận) |
| `releases.png` | `/projects/HDW/releases` |
| `issue-detail.png` | hộp thoại chi tiết issue |
| `status.png` | `/status` |
| `demo.gif` | tour ~20s: đăng nhập PM, dashboard, kéo thẻ, báo cáo, billing |

## Chụp lại

1. Chạy stack với dữ liệu mẫu: backend `APP_DEMO_ENABLED=true APP_DEMO_LOCKDOWN=true` (nên đặt `APP_RATE_LIMIT_AUTH_MAX_REQUESTS=1000`), frontend `pnpm run build && pnpm start` với `NEXT_PUBLIC_API_URL` trỏ đúng backend và `APP_CORS_ALLOWED_ORIGINS` cho origin của frontend.
2. Cần `ffmpeg` trong PATH (tạo GIF) và Chromium của Playwright (`pnpm exec playwright install chromium`).
3. Từ `erp-fe/`:

```bash
E2E_BASE_URL=http://localhost:3000 npx --yes tsx scripts/capture-screenshots.ts
# chỉ chụp PNG, lưu video webm thay vì GIF:
E2E_BASE_URL=http://localhost:3000 npx --yes tsx scripts/capture-screenshots.ts --no-gif
```

Mỗi PNG được nén bằng `sharp` (palette) và giữ dưới 400 KB; GIF giảm fps/độ rộng cho tới khi dưới 8 MB. Script kéo một thẻ trên board trong lúc quay rồi kéo lại về cột cũ, nên dữ liệu mẫu không đổi. Script không nằm trong CI.
