# ADR-0007: Quy tắc ghi nhận doanh thu dự án

- Trạng thái: chấp nhận

## Quyết định
- **Trọn gói (FIXED_PRICE):** doanh thu = tổng milestone ở trạng thái INVOICED hoặc PAID; tổng milestone không được vượt giá trị hợp đồng.
- **T&M:** doanh thu = tổng giờ làm của dự án × đơn giá hợp đồng.
- **Chi phí:** tổng giờ làm × `job_levels.hourly_rate` của người ghi giờ.
- Lợi nhuận gộp = doanh thu − chi phí; biên = lợi nhuận / doanh thu (null khi doanh thu bằng 0).

## Hệ quả
- Đơn giản, dễ giải thích với khách hàng, đủ cho demo. Chưa có nhiều tiền tệ, thuế, hay phân bổ chi phí gián tiếp.
- T&M hiện tính trên toàn bộ giờ từ trước đến nay của dự án, chưa giới hạn theo ngày hiệu lực hợp đồng.
