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

## Bổ sung: đa tiền tệ
- Mỗi hợp đồng có `currency` (mặc định VND); số tiền hợp đồng và milestone tính theo tiền tệ đó. Chi phí nhân công luôn là VND. Tiền tệ báo cáo là VND.
- Bảng `exchange_rates(currency, rate_date, rate_to_vnd)`: 1 đơn vị ngoại tệ = `rate_to_vnd` VND, duy nhất theo (currency, rate_date). Xem/ghi bằng quyền `BILLING_VIEW`/`BILLING_MANAGE`.
- Quy đổi dùng tỷ giá gần nhất có `rate_date <=` ngày liên quan: hạn của milestone (không có hạn thì hôm nay); giá trị hợp đồng dùng hôm nay; doanh thu T&M quy đổi theo từng ngày ghi giờ (giờ mỗi ngày × đơn giá × tỷ giá gần nhất `<=` ngày đó).
- Thiếu tỷ giá thì không cộng lẫn đơn vị: dự án đó trả `rateMissing = true`, `rateWarning` nêu tiền tệ/ngày thiếu, còn doanh thu, lợi nhuận và biên là null; giao diện loại dự án khỏi tổng và hiện cảnh báo.
- Thiếu tỷ giá ở bất kỳ ngày ghi giờ nào thì dự án bị đánh dấu `rateMissing` và cảnh báo nêu ngày thiếu.
- Chưa làm: chi phí nhân công theo tiền tệ khác VND.
