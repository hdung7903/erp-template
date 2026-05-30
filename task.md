# Danh sách Nhiệm vụ Hoàn thành Form Disable, Khắc phục SMTP & Cải tiến Hợp đồng Lao động

Dưới đây là danh sách các nhiệm vụ chi tiết và trạng thái thực tế:

- `[x]` Khóa trạng thái các Form khi gửi API (Frontend Next.js)
  - `[x]` Cập nhật trang Đơn xin nghỉ phép `app/(dashboard)/hrm/leaves/page.tsx`
  - `[x]` Cập nhật trang Khởi tạo dự án `app/(dashboard)/projects/page.tsx`
  - `[x]` Cập nhật trang Quản lý Ticket `app/(dashboard)/tickets/page.tsx`
- `[x]` Nghiệm thu kỹ thuật Frontend
  - `[x]` Sửa lỗi cú pháp tag JSX lệch cấu trúc trong trang Hợp đồng `hrm/contracts/page.tsx`
- `[x]` Giải quyết vấn đề cấu hình SMTP Mắt Bão
  - `[x]` Phân tích lỗi Cloudflare Proxy chặn cổng 587 của máy chủ mail `mail.hdung7903.id.vn`
  - `[x]` Cung cấp giải pháp cấu hình DNS Cloudflare
- `[x]` Tích hợp tính năng Khóa / Kích hoạt quyền truy cập Nhân sự trực tiếp
  - `[x]` Thêm nhãn trạng thái `ACTIVE` / `INACTIVE` trên Card nhân sự và Dialog Chi tiết
  - `[x]` Tích hợp nút **"Khóa tài khoản (Inactive)"** và **"Kích hoạt tài khoản (Active)"** ở Dialog Chi tiết
  - `[x]` Ẩn hiển thị chuỗi ID UUID của người dùng trong Dialog Chi tiết hồ sơ
- `[x]` Cơ chế bảo mật chặn tài khoản INACTIVE đăng nhập và gọi API
  - `[x]` Cập nhật logic Login và Refresh Token trong `AuthService.java`
  - `[x]` Cập nhật bộ lọc `JwtAuthenticationFilter.java`
- `[x]` Tạo bản sao cục bộ của Tài liệu Hướng dẫn & Nhật ký
  - `[x]` Sao chép `walkthrough.md` và `task.md` vào gốc thư mục dự án

## Giai đoạn 2: Cải tiến UI/UX & Nghiệp vụ Hợp đồng lao động

- `[x]` Thay thế toàn bộ `confirm()` thô sơ còn lại bằng Dialog Alert UI tuỳ chỉnh Radix
  - `[x]` Triển khai state `confirmOpen` và `confirmAction` trong trang cấu hình `settings/page.tsx`
  - `[x]` Chuyển các hàm xóa vai trò/quyền hạn sang Dialog Alert tuỳ chỉnh với hiệu ứng Glassmorphism & icon `ShieldAlert` đỏ
  - `[x]` Thay thế confirm bằng Dialog Alert UI tuỳ chỉnh trong trang nhân sự (`employees/page.tsx`)
- `[x]` Khắc phục lỗi Dropdown Select Overlay trong Dialog
  - `[x]` Thêm `position="popper"` và `z-[100]` vào cả 3 SelectContent trong Dialog Hợp đồng (`contracts/page.tsx`)
- `[x]` Lọc nhân sự ký hợp đồng
  - `[x]` Cập nhật fetch danh sách nhân viên trong Dialog Hợp đồng để chỉ lấy những nhân sự đang hoạt động (`ACTIVE`)
- `[x]` Nghiệp vụ Hợp đồng Lao động & Kiểm tra Dữ liệu (Validation) Inline
  - `[x]` Khai báo state `errors` để lưu trữ lỗi inline
  - `[x]` Cài đặt hàm `validateForm` kiểm tra nghiệp vụ và luật lao động Việt Nam hiện hành (thời hạn thử việc tối đa 60/180 ngày, thời hạn HĐ xác định thời hạn 30 ngày - 3 năm, lương cơ bản tối thiểu vùng I 4.960.000 VND)
  - `[x]` Tích hợp lỗi inline, đổi viền đỏ input, reset lỗi khi nhập liệu và khi đóng/mở form
- `[x]` Chạy kiểm thử tự động
  - `[x]` Chạy biên dịch TypeScript `npx tsc --noEmit` để đảm bảo sạch lỗi kiểu dữ liệu

## Giai đoạn 3: Kết nối API Phân quyền & Vai trò vào Settings

- `[x]` Tạo service layer mới (`services/role-permission.ts`)
  - `[x]` CRUD Roles: GET/POST/PUT/DELETE `/api/hrm/roles`
  - `[x]` CRUD Permissions: GET/POST/PUT/DELETE `/api/hrm/permissions`
  - `[x]` Matrix: GET/POST `/api/hrm/roles/matrix`
- `[x]` Nâng cấp Redux Store (`store/auth-slice.ts`)
  - `[x]` Thêm `fetchRolesThunk`, `fetchPermissionsThunk`, `fetchMatrixThunk`
  - `[x]` Thêm extraReducers để cập nhật state từ API response
- `[x]` Nâng cấp `hooks/use-auth.ts`
  - `[x]` Expose `fetchRoles`, `fetchPermissions`, `fetchMatrix` actions
- `[x]` Refactor `settings/page.tsx` để dùng API thực
  - `[x]` Load roles/permissions/matrix từ API khi mở tab ROLES
  - `[x]` CRUD Roles gọi API thay vì Redux local
  - `[x]` CRUD Permissions gọi API thay vì Redux local
  - `[x]` Lưu ma trận phân quyền qua API
  - `[x]` Disable buttons/inputs khi đang submitting
  - `[x]` Hiển thị loading skeleton khi đang fetch
- `[x]` TypeScript check: `npx tsc --noEmit` → 0 lỗi
