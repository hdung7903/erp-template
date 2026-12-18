# ADR-0001: Modular monolith thay vì microservices

- Trạng thái: chấp nhận

## Bối cảnh
Hệ thống phục vụ một công ty phần mềm nhỏ, do một người phát triển và triển khai trên một máy chủ. Các nghiệp vụ (dự án, giờ làm, doanh thu) cần truy vấn chéo nhau thường xuyên, ví dụ lợi nhuận dự án = doanh thu hợp đồng trừ giờ làm nhân đơn giá cấp bậc.

## Quyết định
Một ứng dụng Spring Boot chia theo module (`modules/*`), mỗi module có controller/service/repository riêng. Module gọi nhau qua service hoặc repository công khai, không truy cập bảng của nhau bằng SQL ngầm.

## Hệ quả
- Giao dịch và join giữa module đơn giản, triển khai bằng một container.
- Ranh giới module chỉ được giữ bằng quy ước; nếu cần tách dịch vụ sau này, kiểm tra bằng ArchUnit/Spring Modulith là bước tiếp theo.
