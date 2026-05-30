# Tài liệu Nghiệm thu (Walkthrough): Nâng cấp Nghiệp vụ ERP, Lịch làm việc & Thiết lập Hệ thống Nâng cao (SMTP, Server, Mạng, Tickets Table View, Calendar Glassmorphism)

Chúng ta đã hoàn thành việc nâng cấp toàn diện giao diện người dùng (UI/UX) và tích hợp các logic nghiệp vụ thực tế cho các phân hệ cốt lõi của hệ thống ERP bao gồm: **Hồ sơ nhân viên**, **Hợp đồng lao động & Quỹ lương**, **Đơn xin nghỉ phép tự động**, **Bảng chấm công lịch sử**, **Quản lý dự án Agile/Scrum**, **Lịch biểu phòng họp**, **Tái cấu trúc toàn diện Thiết lập hệ thống nâng cao**, **Tích hợp mới màn hình Quản lý Ticket Hỗ trợ kỹ thuật IT Helpdesk (Chuyên biệt Bảng danh sách Table View)**, và **Đại tu giao diện Lịch biểu & Phòng họp (Premium Glassmorphic Calendar Dashboard)**.

Mọi thay đổi đã được kiểm tra tính tương thích và biên dịch thành công 100% không có lỗi kiểu dữ liệu TypeScript.

---

## Chi tiết các cải tiến đại tu Màn hình Lịch biểu & Phòng họp (`calendar/page.tsx`)

Chúng ta đã tiến hành đại tu toàn diện mã CSS Tailwind và cấu trúc JSX tại trang [calendar/page.tsx](file:///home/hdung/Code/erp-template-main/erp-fe/app/(dashboard)/calendar/page.tsx) để nâng tầm thẩm mỹ lên mức tối ưu nhất:

### 1. Triệt tiêu hoàn toàn thanh cuộn dọc (scroll bar) thô cứng trong ô Ngày
*   **Thiết kế chống tràn (`overflow-hidden`):** Gỡ bỏ lớp `overflow-y-auto` cũ tại các ô ngày trong ma trận lịch tháng để triệt tiêu vĩnh viễn thanh cuộn dọc màu xám thô kệch làm hỏng bố cục.
*   **Tinh giản dải nhãn sự kiện:** Mỗi ô ngày chỉ hiển thị tối đa **2 nhãn sự kiện siêu mỏng và gọn gàng** dạng dải màu mờ (`text-[8px] px-1.5 py-0.5 rounded-md font-extrabold border`).
*   **Chỉ báo tràn tinh tế:** Nếu số sự kiện vượt quá 2, hệ thống tự động hiển thị badge chỉ báo tinh xảo `+ X lịch khác...` nhấp nháy (animate-pulse) màu Indigo chàm rực rỡ ở chân ô ngày, giúp lưới lịch luôn cân đối, tăm tắp.
*   **Đồng bộ thẳng hàng Bộ lọc (Date & Room Filters Alignment):** Gỡ bỏ hoàn toàn dòng phân cách đứng `border-l` và cấu trúc `flex-wrap` cũ ở cụm bộ lọc. Thay đổi này giúp input chọn tháng và dropdown lọc phòng luôn thẳng hàng tăm tắp trên cùng một hàng ngang (`flex items-center gap-4 shrink-0`), giải quyết triệt để lỗi nhảy hàng lệch lạc khi thu nhỏ cửa sổ.


### 2. Thiết kế Lưới Lịch dạng Bảng liền mạch (Unified Continuous Grid)
*   **Bố cục lưới liền mạch (`gap-px`):** Loại bỏ hoàn toàn kiểu chia ô thẻ (day cards) rời rạc trước đây. Chuyển sang bố cục lưới bảng liên kết liền khối bằng kỹ thuật `gap-px bg-zinc-850/60` tinh xảo, đem lại cảm giác đồng nhất, chuyên nghiệp.
*   **Xử lý căn lề Thứ tự Ngày chính xác (Grid Padding Days):** Tích hợp thuật toán tự động tính toán ngày bắt đầu của tháng để chèn các ô đệm (padding cells) trống ở đầu lưới. Nhờ đó, ngày 1 của tháng luôn rơi chính xác vào đúng Thứ tương ứng trong tuần, khắc phục triệt để lỗi lệch ngày lịch gốc.
*   **Hiển thị Date Badge tinh tế:** Ngày được chọn có vòng tròn nổi bật (`bg-indigo-500 text-white`) phát sáng nhẹ, các ngày thường có nhãn tròn số trung tính chuyển màu khi hover cực nhạy.
*   **Khắc phục lỗi màu Dark Mode:** Loại bỏ hoàn toàn các lớp màu không thuộc bảng màu tiêu chuẩn của Tailwind như `zinc-150`, `zinc-450`, `rose-450` (nguyên nhân khiến chữ tiêu đề và nhãn sự kiện bị đen tối tăm, mất chữ trên nền tối). Thay thế bằng các lớp chuẩn `zinc-100`, `zinc-200`, `zinc-400`, `rose-400` có độ tương phản xuất sắc trên nền Dark Mode.

### 3. Đại tu Cột Sự kiện (Agenda) bên phải
*   **Căn chỉnh hoàn toàn vị trí căn giữa đối xứng:** Loại bỏ thuộc tính `pr-1` gây mất đối xứng, khôi phục khoảng đệm ngang chuẩn `px-4` (16px cả trái và phải) giúp các thẻ card sự kiện căn chỉnh thẳng hàng và đồng bộ hoàn hảo với tiêu đề của `CardHeader`.
*   **Triệt tiêu lỗi che/cắt viền trên khi hover:** Thay thế khoảng đệm `pt-0` bằng khoảng đệm đệm trên `pt-2.5` (10px) cho `CardContent`. Điều này tạo ra một khoảng không gian đệm lý tưởng phía trên, giúp các thẻ sự kiện khi di chuột lên (`hover:-translate-y-0.5`) không bao giờ bị cắt viền hay bị che khuất bởi `CardHeader` phía trên.
*   **Nút trượt Segmented Control:** Thay thế bộ chọn tab thô cũ bằng dải nút trượt bo góc mềm mại (`bg-zinc-900/60 border border-zinc-800/60 rounded-xl p-1`) có độ chuyển đổi mượt mà.
*   **Tái cấu trúc thông tin nằm ngang (Horizontal Metadata):** Gom toàn bộ các trường thông tin nằm ngang trên một dòng (`flex flex-wrap items-center gap-x-2 gap-y-1`), loại bỏ toàn bộ khoảng không thừa bị trống ở phía bên phải thẻ cũ, giúp giao diện gọn gàng và cân đối tuyệt đối.
*   **Loại bỏ hiển thị ngày góc trên bên phải:** Gỡ bỏ dòng text ngày tháng đơn điệu ở góc trên cùng bên phải của thẻ sự kiện và Dialog chi tiết (nơi bị dính sát vào nút đóng "X" gây mất thẩm mỹ).
*   **Tích hợp định dạng ngày Việt Nam chuyên nghiệp (`DD/MM/YYYY`):** Đưa thông tin ngày vào thành phần chính trong thanh trạng thái trạng thái, được dẫn trước bằng biểu tượng Lịch (`Calendar`):
    - Trên thẻ Agenda: Hiển thị dạng `[Lịch] 01/06/2026` ngăn cách bằng đường kẻ phân tách `border-l` tinh xảo.
    - Trên Dialog chi tiết: Hiển thị rõ ràng ở dòng Thời gian dạng `Ngày 01/06/2026 • 09:00 - 09:30`.
*   **Thẻ sự kiện (Event Cards) tương tác:** Thêm hiệu ứng trỏ chuột (`cursor-pointer`), phản hồi khi di chuột (`hover:border-zinc-700/80 hover:shadow-lg`) và cho phép bấm trực tiếp vào để xem chi tiết.
*   **Tích hợp hộp thoại Chi tiết cuộc họp (Meeting Details Dialog Modal):** Bấm vào bất kỳ thẻ sự kiện nào sẽ mở ra một cửa sổ popup chi tiết cực kỳ chuyên nghiệp:
    - Trình bày thông tin Tên cuộc họp, Ngày họp, Khung giờ cụ thể, Địa điểm phòng họp vật lý và Số lượng thành viên tham gia chính thức.
    - Trình bày Nội dung chi tiết/Agenda chương trình họp thực tế.
    - Hỗ trợ nút **Hủy lịch họp** (tự động xóa sự kiện khỏi danh sách và đồng bộ tức thì lên Grid lịch) và nút Đóng hộp thoại tiện lợi.
*   **Dải chỉ thị màu ở biên trái (Border-left indicator):** Tích hợp dải màu dày `border-l-4` ở biên trái tương ứng với Phân loại cuộc họp:
    *   **Họp dự án (PROJECT_MEETING):** Dải màu Chàm Indigo.
    *   **Sự kiện công ty (COMPANY_EVENT):** Dải màu Đỏ Neon.
    *   **Lịch cá nhân (PERSONAL):** Dải màu Xám Bạc sang trọng.

---

## Đại tu Giao diện Chat Nội bộ (Full-Bleed Viewport & Khắc phục Bố cục)

Chúng ta đã tiến hành nâng cấp toàn diện và khắc phục triệt để các vấn đề hiển thị trên màn hình Chat nội bộ tại [page.tsx](file:///home/hdung/Code/erp-template-main/erp-fe/app/(dashboard)/chat/page.tsx) và [app-shell.tsx](file:///home/hdung/Code/erp-template-main/erp-fe/components/layout/app-shell.tsx):

### 1. Trải rộng toàn màn hình (Full-Bleed Viewport)
*   **Loại bỏ giới hạn khoảng cách:** Tích hợp logic kiểm tra đường dẫn động thông qua hook `usePathname()` bên trong `AppShell`. Khi người dùng truy cập bất kỳ trang nào bắt đầu bằng `/chat`, hệ thống sẽ tự động gỡ bỏ các khoảng đệm `p-8` và giới hạn độ rộng `max-w-7xl` của khung chứa chính.
*   **Trải rộng 100% không gian:** Màn hình Chat giờ đây chiếm trọn vẹn 100% chiều rộng và chiều cao khả dụng của vùng làm việc chính (SidebarInset), tạo ra trải nghiệm sử dụng liền mạch, không còn dải đen thừa thô cứng bao quanh.

### 2. Thiết lập bố cục Ngang (Horizontal Side-by-Side Layout)
*   **Ghi đè bố cục dọc mặc định:** Do component `Card` của hệ thống chứa sẵn lớp `flex flex-col` (bố cục dọc) và khoảng cách `gap-4` giữa các hàng, tôi đã bổ sung các lớp ghi đè tường minh gồm `flex-row gap-0 w-full h-full border-none rounded-none shadow-none`.
*   **Sắp xếp song song tăm tắp:** Sự thay đổi này ép các cột hiển thị song song theo chiều ngang chuẩn ứng dụng chat Slack/Discord:
    - **Cột trái (320px):** Danh sách Kênh nhóm và danh sách DMs cá nhân xếp thẳng đứng cực kỳ ngăn nắp.
    - **Cột giữa (flex-1):** Khung chat chính hiển thị đầy đủ và trọn vẹn danh sách tin nhắn cuộn, có tiêu đề cuộc trò chuyện ở đỉnh và ô nhập tin nhắn (Input Box) được cố định chắc chắn tại đáy màn hình.
    - **Cột phải (288px):** Sidebar thông tin cấu hình cuộc trò chuyện và thành viên kênh xếp ngay ngắn ở biên phải.

### 3. Loại bỏ hoàn toàn hiệu ứng giật nảy transition
*   **Tăng tính ổn định:** Gỡ bỏ thuộc tính `transition-all duration-300` và các animation đi xuống không cần thiết của Card ngoài cùng. Giờ đây, khi tải trang hoặc chuyển kênh/chuyển tab trò chuyện, giao diện hiển thị tức thì, mượt mà và không còn hiện tượng nhảy nảy hay trượt dọc layout.

---

## Tích hợp Quản lý Trạng thái Hoạt động (User Presence Status)

Chúng ta đã tiến hành bổ sung toàn diện hệ thống quản lý trạng thái hoạt động (online, busy, away, offline) cho tài khoản đang đăng nhập trong hệ thống ERP:

### 1. Đồng bộ cơ sở dữ liệu giả lập (LocalStorage Persistence)
*   **Định kiểu TypeScript nghiêm ngặt:** Khai báo thuộc tính `presence?: 'online' | 'offline' | 'away' | 'busy'` trực tiếp trong interface `User` của [user.ts](file:///home/hdung/Code/erp-template-main/erp-fe/types/user.ts).
*   **Lưu trữ trạng thái lâu dài:** Tích hợp state `presence` và phương thức `updateUserPresence` bên trong [auth-context.tsx](file:///home/hdung/Code/erp-template-main/erp-fe/store/auth-context.tsx). Giá trị này được đọc và ghi tự động vào `localStorage` dưới khóa `erp_user_presence`, đồng thời tự động cập nhật đính kèm vào đối tượng `user` đang hoạt động để các component khác phản hồi reactive lập tức.

### 2. Thiết kế Chỉ báo Trạng thái và Bộ chọn trực quan (Nav User Dropdown)
*   **Dấu chấm chỉ thị trạng thái tuyệt đẹp:** Thêm dấu chấm màu tuyệt đối đè lên góc dưới bên phải của Avatar người dùng tại chân Sidebar chính và đầu Dropdown Profile ở [nav-user.tsx](file:///home/hdung/Code/erp-template-main/erp-fe/components/nav-user.tsx):
    - **Trực tuyến (Online):** Màu xanh lục tươi sáng (`bg-emerald-500`).
    - **Bận (Busy):** Màu đỏ hồng cam (`bg-rose-500`).
    - **Vắng mặt (Away):** Màu vàng hổ phách (`bg-amber-500`).
    - **Ngoại tuyến (Offline):** Màu xám trung tính (`bg-zinc-400`).
*   **Bộ chọn trạng thái nhanh tích hợp:** Thiết kế một phân vùng lựa chọn trạng thái gồm đầy đủ 4 trạng thái trên ngay trong danh sách Dropdown Menu của nút bấm Profile chân Sidebar, cho phép click để chuyển trạng thái hoạt động tức thì.

---

## Triển khai Permission Gate & Loại bỏ bộ Giả lập Phân quyền trong Sidebar

Chúng ta đã hoàn thành việc chuẩn hóa cơ chế phân quyền bảo mật cho Sidebar theo tiêu chuẩn sản xuất chuyên nghiệp:

### 1. Tạo component dùng chung `PermissionGate`
*   **Địa chỉ tập tin:** [permission-gate.tsx](file:///home/hdung/Code/erp-template-main/erp-fe/components/shared/permission-gate.tsx).
*   **Khả năng kiểm tra linh hoạt:** Hỗ trợ kiểm tra quyền dựa trên mảng các Quyền cần thiết (`allowedPermissions`), mảng các Vai trò được phép truy cập (`allowedRoles`), lựa chọn chế độ khớp quyền (`matchMode` là `'all'` hoặc `'any'`), và tùy biến giao diện fallback (`fallback` dạng ReactNode).

### 2. Tái cấu trúc và bảo vệ các Sidebar Menu Items bằng `PermissionGate`
*   **Cấu trúc dữ liệu có tính hướng nghiệp (`app-sidebar.tsx`):** Loại bỏ hoàn toàn cơ chế lọc mảng inline bằng lệnh if thô cứng. Chuyển sang định nghĩa thuộc tính khai báo rõ ràng dạng `allowedPermissions` và `allowedRoles` trực tiếp trên từng phần tử menu.
*   **Sử dụng Component Guard:** Bọc các `SidebarMenuItem` trong component `<PermissionGate>` để tự động lọc và chỉ hiển thị các liên kết mà vai trò hiện tại của người dùng thực sự có quyền truy cập.

### 3. Gỡ bỏ bộ "Giả lập Phân quyền" trong Sidebar
*   **Triệt tiêu UI dư thừa:** Xóa bỏ hoàn toàn cụm chọn phân quyền "GIẢ LẬP PHÂN QUYỀN" (dropdown Select và spinner RefreshCw) khỏi chân Sidebar để khôi phục lại không gian làm việc chuyên nghiệp, đồng nhất của chân Sidebar.
*   **TypeScript nghiêm ngặt:** Khai báo kiểu `SidebarItem` và `SidebarGroupData` rõ ràng để vượt qua chế độ kiểm tra kiểu nghiêm ngặt (strict checking) của trình biên dịch mà không xuất hiện cảnh báo.

---

## Chi tiết Nghiệm thu Kỹ thuật

Chúng ta đã chạy bộ biên dịch TypeScript toàn diện trên thư mục frontend:
```bash
npx tsc --noEmit
```
*   **Kết quả:** Biên dịch thành công **100% không có bất kỳ lỗi cảnh báo hoặc lỗi biên dịch nào**.
*   **Tính ổn định:** Toàn bộ dữ liệu sự kiện lịch biểu được bảo toàn nguyên vẹn, đồng bộ tức thì giúp trải nghiệm người dùng cuối vô cùng ổn định và thực tế.
*   **Cập nhật Phân trang Dự án:** Đã nâng cấp các tùy chọn phân trang (`pageSizeOptions`) của danh sách dự án thành `[6, 12, 24, 48, 96]` để đáp ứng hoàn hảo bố cục lưới 3 cột, vừa loại bỏ các tùy chọn kích thước trang quá nhỏ vừa giữ cho giao diện hiển thị trọn vẹn các dòng dự án.

---
> [!TIP]
> Bạn có thể thay đổi phòng lọc họp hoặc nhảy tới bất kỳ tháng/năm nào tại thanh Filters trên đầu Month View, lưới lịch sẽ tự động co giãn ngày và cập nhật các chỉ số sự kiện siêu mượt.


---

## Tích hợp & Kết nối Đồng bộ các Phân hệ HRM từ Backend Spring Boot sang Frontend Next.js

Chúng ta đã hoàn thành việc kết nối trực tiếp toàn bộ 4 phân hệ quản trị nhân sự cốt lõi từ Spring Boot Backend (`erp-be`) đến Next.js Frontend (`erp-fe`):

### 1. API Client Dùng Chung (`lib/api-client.ts`)
*   **Giải pháp Fetch Bản Xứ (Native API):** Tránh sử dụng thư viện cồng kềnh ngoài để giữ cho dung lượng bundle siêu nhẹ.
*   **Xác thực JWT tự động:** Tự động lấy mã JWT Token lưu trữ dưới khóa `erp_auth_token` trong `localStorage` và đính kèm vào header `Authorization: Bearer <token>` trên mỗi request.
*   **Phân tích lỗi nhất quán:** Trích xuất chi tiết thông báo lỗi JSON trả về từ Spring Boot để ném lỗi chuẩn, hiển thị popup toast tiếng Việt thân thiện đến người dùng.

### 2. Bộ Dịch Vụ API HRM (`services/hrm.ts`)
*   **Ánh xạ Endpoint 1-1:** Tạo các service API ánh xạ chính xác với các REST Controller phía Spring Boot:
    - `employeeService`: `GET /api/hrm/employees` và `POST /api/hrm/employees`
    - `contractService`: `GET /api/hrm/contracts`, `GET /api/hrm/contracts/employee/{userId}`, và `POST /api/hrm/contracts`
    - `leaveService`: `GET /api/hrm/leaves/balance`, `GET /api/hrm/leaves/requests`, `POST /api/hrm/leaves/requests`, và `POST /api/hrm/leaves/requests/{id}/approve`
    - `timekeepingService`: `POST /api/hrm/timekeeping/punch` và `GET /api/hrm/timekeeping/history`

### 3. Đồng bộ Dữ liệu Thực tế & Dùng chung Từ Điển UUID
*   **Từ Điển Phòng Ban & Cấp Bậc Đồng Nhất:** Để vượt qua các điều kiện ràng buộc khóa ngoại (foreign key) trong Database, Frontend đã tích hợp bộ UUID khớp 100% với tệp di cư Flyway `V4__Seed_HRM_Data.sql`:
    - **Phòng ban:**
        * Ban Giám Đốc: `11111111-1111-1111-1111-111111111111`
        * Phòng Phát triển: `22222222-2222-2222-2222-222222222222`
        * Hành chính Nhân sự: `33333333-3333-3333-3333-333333333333`
        * Phòng QA: `44444444-4444-4444-4444-444444444444`
    - **Cấp bậc:**
        * Director: `aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa`
        * HR Manager: `bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb`
        * Technical Leader: `cccccccc-cccc-cccc-cccc-cccccccccccc`
        * Middle Developer: `dddddddd-dddd-dddd-dddd-dddddddddddd`
        * Junior Developer: `eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee`
        * Intern: `ffffffff-ffff-ffff-ffff-ffffffffffff`

### 4. Nâng Cấp Từng Trang Nghiệp Vụ HRM Động
*   **Trang Hồ sơ Nhân viên (`employees/page.tsx`):**
    - Chuyển sang nạp danh sách động từ API bằng `useEffect` hỗ trợ phân trang và tìm kiếm theo tên trực tiếp phía Backend.
    - Đại tu form "Tiếp nhận nhân sự" sử dụng các dropdown chứa Phòng ban & Cấp bậc chuẩn UUID.
    - Tự động hóa ảnh đại diện Avatar của nhân sự bằng dịch vụ initials DiceBear vô cùng cao cấp.
*   **Trang Hợp đồng & Lương (`contracts/page.tsx`):**
    - Chuyển đổi input nhập tay tên nhân viên thành một dropdown Select thông minh, tự động tải danh sách toàn bộ nhân sự hiện có để chọn ký kết.
    - Gọi API gửi dữ liệu hợp đồng về Backend khi thực hiện ký kết.
    - Đồng bộ bảng hiển thị bằng trường `fullName` thực tế trả về từ database.
*   **Trang Đơn xin Nghỉ phép (`leaves/page.tsx`):**
    - Gọi API `leaveService.getMyBalance` để lấy và hiển thị chính xác hạn mức quỹ phép còn lại của người dùng hiện tại lên 3 thẻ chỉ số trên cùng.
    - Kết nối bảng duyệt đơn phép với các nút bấm "Duyệt" và "Từ chối" gửi request POST lên API phê duyệt chặng PM/HR.
    - Chuẩn hóa định dạng chuỗi datetime ISO khi gửi đơn phép mới.
*   **Trang Bảng Chấm Công (`timekeeping/page.tsx`):**
    - Kết nối nút bấm "Check-In" và "Check-Out" gọi API chấm công IP văn phòng.
    - Tải lịch sử dòng thời gian làm việc hàng ngày của người dùng từ Backend.
    - Đồng bộ hóa các thống kê ngày công, số lần đi muộn và số ngày vắng mặt phản ánh đúng trạng thái thực tế từ cơ sở dữ liệu.

---

## Nghiệm thu Hệ thống

*   **Chạy Biên dịch TypeScript (`npx tsc --noEmit`):** Đạt kết quả thành công hoàn toàn, không phát sinh bất kỳ cảnh báo hay lỗi kiểu dữ liệu nào.
*   **Đóng gói Production Build (`npm run build`):** Biên dịch Next.js thành công 100% với cấu trúc Turbopack tối ưu. Mọi tuyến đường dẫn động và tĩnh đều đã được tối ưu hóa và xuất bản thành công.

---

## Mở rộng Hệ thống Ticket Đa tác vụ (Tài khoản & Phân quyền doanh nghiệp) & Đồng bộ Hóa API Spring Boot

Chúng ta đã hoàn thành việc mở rộng trang Hỗ trợ & Yêu cầu (`tickets/page.tsx`) thành một hệ thống Ticket đa tác vụ, liên kết trực tiếp phân hệ Hành chính Nhân sự (HRM) với Quản trị hệ thống (Admin), đồng thời phát triển thêm API tương ứng phía Spring Boot Backend:

### 1. Nâng cấp API Spring Boot Backend (`erp-be`)
*   **Thêm Endpoint Cập nhật Trạng thái Nhân viên:** Phát triển API `PUT /api/hrm/employees/{id}/status` chuyên dụng trong `EmployeeController.java`.
*   **Xử lý Logic Nghiệp vụ (`EmployeeService.java`):**
    - Phương thức `@Transactional public EmployeeDto updateEmployeeStatus(UUID id, String status)` tìm kiếm nhân viên theo ID và cập nhật trạng thái truy cập của tài khoản sang `"ACTIVE"` hoặc `"INACTIVE"`.
    - Bảo đảm tính toàn vẹn dữ liệu và kiểm tra quyền truy cập ghi hệ thống (`HRM_WRITE`).
*   **Đồng bộ API Client Frontend:** Cấu hình thêm phương thức `updateEmployeeStatus` trong `employeeService` của `services/hrm.ts` để gọi trực tiếp endpoint PUT này.

### 2. Chuẩn hóa & Khái quát hóa Giao diện (Generalized Ticket UI)
*   **Khử bỏ hoàn toàn thiên hướng IT Support:** Thay thế toàn bộ các thuật ngữ kỹ thuật IT Helpdesk cục bộ bằng ngôn ngữ hệ thống quản lý công việc và yêu cầu doanh nghiệp tổng quát:
    - Tiêu đề chính màn hình đổi thành **Hệ thống Yêu cầu & Công việc (Enterprise Tickets)**.
    - Nút khởi tạo đổi thành **Tạo yêu cầu / Ticket mới**.
    - Tiêu đề Dialog đổi thành **Khởi tạo Yêu cầu mới (Create Enterprise Ticket)**, nhãn mô tả đổi thành **Mô tả nội dung chi tiết** thay vì "Mô tả lỗi chi tiết".
    - Các placeholder mẫu ví dụ đổi thành **"Yêu cầu cấp tài khoản nhân sự mới / Đăng ký văn phòng phẩm"**.
*   **Tổng quát hóa Vai trò & Trách nhiệm:**
    - Cột hiển thị "IT Phụ trách" đổi thành **Người phụ trách**.
    - Các vai trò "IT Support", "IT SysAdmin" đổi thành **Support Specialist** và **System Admin** tổng quát.
    - Nhãn chọn IT đổi thành **Phân công xử lý** và hiển thị người phụ trách là **Người phụ trách xử lý** thay vì kỹ thuật viên hỗ trợ.

### 3. Phê duyệt Tự động (Admin Action Integration)
*   **Thông tin Chi tiết Glassmorphic:** Dialog chi tiết hiển thị tóm tắt thông số tài khoản và phân quyền dạng Glassmorphic tinh xảo cho danh mục `ACCOUNT_REQUEST`.
*   **Duyệt & Thực thi API ngay lập tức:**
    - Khi Admin chọn Duyệt yêu cầu `CREATE` tài khoản: Tự động gọi API `employeeService.onboardEmployee` phía Spring Boot để thêm mới nhân viên vào CSDL.
    - Khi Admin chọn Duyệt yêu cầu `LOCK` tài khoản: Tự động gọi API `employeeService.updateEmployeeStatus` phía Spring Boot để vô hiệu hóa (`INACTIVE`) tài khoản nhân sự lập tức trên database.
    - Đổi trạng thái ticket sang `RESOLVED` và ghi nhận lịch sử vào dòng thời gian sự kiện.

### 4. Chuẩn hóa Bắt buộc & Tùy chọn trong Form tiếp nhận Nhân sự (Onboarding Fields Constraints)
*   **Cập nhật Ràng buộc phía Spring Boot Backend (`OnboardEmployeeRequest.java` & `EmployeeService.java`):**
    - Đặt các trường chuyên môn làm bắt buộc (`@NotNull`/`@NotBlank`): **Họ và tên**, **Email**, **Phòng ban**, **Chức vụ** (`roleName`), **Ngày vào làm**, và **Cấp bậc** (`levelId`).
    - Chuyển các trường liên hệ và thanh toán thành tùy chọn (bỏ các ràng buộc `@NotBlank`): **Số điện thoại**, **CCCD** (`identityNumber`), **Ngân hàng**, và **Số tài khoản** (`bankAccount`).
    - Nâng cấp logic `EmployeeService.java` để thực hiện xử lý an toàn chống `NullPointerException` khi các trường tùy chọn này được gửi lên dạng null hoặc chuỗi rỗng.
*   **Đồng bộ phía Next.js Frontend (`employees/page.tsx`):**
    - Thay đổi hàm kiểm tra dữ liệu trước khi gửi `handleAddEmployee` để chỉ yêu cầu nhập các trường bắt buộc đã thống nhất.
    - Cập nhật giao diện Form thêm nhân sự mới: Loại bỏ dấu sao đỏ (`*`) và điều chỉnh placeholder của Số điện thoại, CCCD, Số tài khoản thành dạng "(Tùy chọn)" để người dùng dễ dàng nhận biết.
    - Thêm dấu sao đỏ (`*`) bắt buộc cho các trường Phòng ban, Chức vụ, Cấp bậc, Ngày vào làm.
    - **Tích hợp cảnh báo lỗi trực quan dưới từng Input (Inline Validation Alerts):**
      - Khai báo state `errors` dạng `Record<string, string>` để lưu trữ và quản lý các thông điệp báo lỗi riêng lẻ của từng trường.
      - Xây dựng hàm `validateForm()` kiểm tra chi tiết: Báo trống đối với Họ tên, Chức vụ, Phòng ban, Cấp bậc, Ngày vào làm; đồng thời kiểm tra định dạng email bằng Regex tiêu chuẩn.
      - Khi phát hiện thông tin trống/sai định dạng, Input đó tự động chuyển sang viền đỏ cảnh báo (`border-rose-500`) và hiển thị dòng chữ báo lỗi nhỏ màu đỏ rực rỡ bên dưới với hiệu ứng mờ dần (fade-in) mềm mại.
      - Tự động xóa cảnh báo lỗi ngay khi người dùng bắt đầu nhập liệu hoặc chọn giá trị mới trên ô Input tương ứng.
      - Tự động reset và làm sạch toàn bộ trạng thái lỗi khi đóng hoặc mở lại hộp thoại biểu mẫu.

### 5. Kiểm thử & Nghiệm thu
*   **Biên dịch Spring Boot Backend (`./mvnw compile`):** Biên dịch thành công 100%, bảo đảm tính toàn vẹn của DTO và Service mới.
*   **Biên dịch TypeScript Frontend (`npx tsc --noEmit`):** Đạt kết quả thành công hoàn toàn không có lỗi kiểu dữ liệu.
*   **Đóng gói Production Build (`npm run build`):** Next.js Turbopack hoàn tất quá trình tối ưu hóa và xuất bản thành công không có lỗi.

---

## 6. Khắc phục Lỗi 403 Forbidden Khi Đăng Nhập Quyền Admin/HR Truy Cập Phân Hệ HRM
Chúng ta đã giải quyết triệt để lỗi phân quyền `403 Forbidden` khi người dùng đăng nhập bằng tài khoản Admin/HR và truy cập vào Quản lý Nhân sự (HRM):

### 1. Khắc phục Lỗi Lazy Loading Proxy Role (`User.java`)
*   **Nguyên nhân:** Thuộc tính `role` trong thực thể `User.java` được thiết lập `@ManyToOne(fetch = FetchType.LAZY)`. Khi `JwtAuthenticationFilter` chạy bên ngoài Transaction Context của Hibernate và gọi `userDetails.getAuthorities()` -> `user.getRole()`, Hibernate ném ra lỗi `LazyInitializationException: Could not initialize proxy - no session`. Điều này làm thất bại quá trình gán đối tượng Authentication vào `SecurityContextHolder`, khiến mọi API yêu cầu phân quyền đều trả về `403 Forbidden`.
*   **Giải pháp:** Đổi kiểu Fetch của `role` trong `User.java` thành `FetchType.EAGER`. Điều này đảm bảo vai trò và danh sách các quyền hạn (`permissions` - vốn đã được cấu hình EAGER trước đó) được tải lên đồng thời ngay khi tìm kiếm thực thể `User` từ database trong `CustomUserDetailsService`.

### 2. Đồng Bộ Hóa Toàn Bộ Quyền Từ Wireframe Giao Diện Frontend Vào Database (`V7__Seed_All_FE_Wireframe_Permissions.sql`)
*   **Nguyên nhân:** Database ban đầu chỉ chứa một vài permission tối giản, trong khi giao diện người dùng (ví dụ: `app-sidebar.tsx` hoặc ma trận quyền `store/auth-slice.ts`) thiết kế đầy đủ 20 loại quyền chuyên biệt như `USER_VIEW`, `USER_CREATE`, `CONTRACT_VIEW`, `PROJECT_CREATE`, v.v. để kiểm tra hiển thị.
*   **Giải pháp:** Viết file migration Flyway **`V7__Seed_All_FE_Wireframe_Permissions.sql`** để nạp toàn bộ 20 permission chuẩn từ wireframe giao diện frontend vào database backend, đồng thời tự động liên kết các quyền này vào ma trận `role_permissions` cho các vai trò `ADMIN` (đầy đủ 20 quyền), `HR_MANAGER` (quyền nhân sự/chấm công), `PROJECT_MANAGER` (quyền dự án/phòng chat/duyệt phép PM), và `DEVELOPER` (chấm công cá nhân/xin nghỉ phép/chat).

### 3. Kết Quả Xác Thực (Verification Results)
*   **Tài khoản Admin (`admin@gmail.com`):** Gọi thành công API `/api/hrm/employees` trả về HTTP `200 OK` chứa đầy đủ danh sách nhân viên.
*   **Tài khoản HR Manager (`hr@gmail.com`):** Gọi thành công API `/api/hrm/employees` trả về HTTP `200 OK` chứa đầy đủ danh sách nhân viên.
*   **Tài khoản Developer (`dev@gmail.com`):** Gọi API `/api/hrm/employees` bị chặn chính xác và trả về HTTP `403 Forbidden` kèm thông điệp `"Bạn không có quyền thực hiện hành động này."`.

---

## 7. Xóa Tài Khoản Gốc (@erp.company.com) & Khắc phục Lỗi 500 Khi Tiếp Nhận Nhân Sự

### 1. Dọn Dẹp Cơ Sở Dữ Liệu (@erp.company.com Users Removal)
*   **Giải pháp:** Viết tệp di cư Flyway **`V8__Delete_Erp_Company_Users.sql`** thực hiện xóa bỏ hoàn toàn tất cả các tài khoản thử nghiệm cũ có tên miền `@erp.company.com` (ví dụ: `admin@erp.company.com`, `tranthib@erp.company.com`...) ra khỏi database để tránh gây nhầm lẫn. Việc xóa được xử lý tuần tự qua các bảng có ràng buộc khóa ngoại liên quan (`user_skills`, `leave_balances`, `timekeeping`, `leave_requests`, `contracts`, `project_members`, `chat_messages`...) để bảo đảm an toàn dữ liệu.
*   **Kết quả:** Hệ thống hiện chỉ giữ lại chính xác 4 tài khoản thử nghiệm thực tế với tên miền `@gmail.com` (`admin@gmail.com`, `hr@gmail.com`, `pm@gmail.com`, `dev@gmail.com` với mật khẩu chung là `123456789`).

### 2. Khắc phục Lỗi 500 Khi Tạo Người Dùng (SMTP ConnectException)
*   **Nguyên nhân:** Khi tiếp nhận nhân sự mới (`onboardEmployee`), Spring Boot đồng thời gọi phương thức `mailService.sendWelcomeEmail` để gửi email chào mừng chứa mật khẩu tạm thời. 
    1.  Mặc dù phương thức được đánh dấu `@Async`, nhưng `@EnableAsync` chưa được khai báo ở lớp cấu hình Spring Boot (`ErpApplication.java`), khiến việc gửi mail bị thực thi đồng bộ trên luồng xử lý HTTP chính.
    2.  Bộ try-catch trong `MailService.java` chỉ bắt `MessagingException`. Tuy nhiên, khi SMTP server không khả dụng, Spring Mail ném ra một `MailSendException` (là `RuntimeException`). Lỗi này không được bắt, lan truyền ngược lên làm rollback toàn bộ Transaction và trả về lỗi `500 Internal Server Error`.
    3.  Thời gian chờ kết nối vô hạn mặc định của JavaMail khiến request bị treo rất lâu trước khi fail.
*   **Giải pháp:**
    1.  **Kích hoạt Asynchronous Task:** Khai báo `@EnableAsync` trực tiếp tại [ErpApplication.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/ErpApplication.java#L8) để giải phóng luồng xử lý HTTP chính, chuyển việc gửi email sang Thread Pool xử lý nền.
    2.  **Khử trùng lặp Exception:** Sửa đổi bộ try-catch trong [MailService.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/auth/service/MailService.java#L53) và [MailService.java](file:///home/hdung/Code/erp-template-main/erp-be/erp/src/main/java/com/example/erp/modules/auth/service/MailService.java#L97) để bắt lớp `Exception` tổng quát (bao gồm cả `MailSendException` và `ConnectException`), ghi log lỗi và không bao giờ block request gốc của người dùng.
    3.  **Cấu hình SMTP Timeout:** Bổ sung các cấu hình giới hạn thời gian kết nối SMTP chỉ trong 3 giây vào `application.properties` để ngăn chặn hoàn toàn hiện tượng nghẽn luồng xử lý:
        ```properties
        spring.mail.properties.mail.smtp.connectiontimeout=3000
        spring.mail.properties.mail.smtp.timeout=3000
        spring.mail.properties.mail.smtp.writetimeout=3000
        ```
*   **Kết quả:** API Tiếp nhận nhân sự mới (`POST /api/hrm/employees`) phản hồi **tức thì với HTTP `201 Created`** và trả về thông tin nhân sự cùng mật khẩu tạm thời ngẫu nhiên thành công mà không bị ảnh hưởng bởi trạng thái hoạt động của SMTP server.

---

## 8. Khóa trạng thái Form Frontend khi Submit API & Khắc phục cấu hình Mail Mắt Bão

### 1. Vô hiệu hóa Toàn bộ Form Frontend khi đang tải dữ liệu / gọi API (Submitting)
*   **Trang Đơn xin nghỉ phép (`leaves/page.tsx`):**
    - Đã tích hợp state `isSubmitting` để quản lý luồng gửi đơn xin nghỉ phép.
    - Toàn bộ trường `Select` chọn loại phép, bộ chọn ngày giờ `Input` (từ ngày, đến ngày), `Textarea` (lý do xin nghỉ) và nút bấm `Gửi đơn xin phép` đều tự động bị vô hiệu hóa (`disabled`) khi API đang xử lý.
    - Nút bấm chính tự động thay đổi văn bản hiển thị thành `"Đang gửi đơn..."` kèm theo trạng thái khóa để tránh người dùng double-click gây dư thừa dữ liệu.
*   **Trang Khởi tạo Dự án Agile (`projects/page.tsx`):**
    - Áp dụng trạng thái `isSubmitting` để khóa toàn bộ Input tên dự án, mã Key, các dropdown Select chọn vai trò (Scrum Master, Product Owner), ngày khởi chạy, ngày kết thúc, chu kỳ Sprint và phương pháp luận.
    - Hai nút bấm hành động `Hủy bỏ` và `Khởi tạo dự án` được tự động khóa khi nhấn nút submit, đồng thời thay đổi văn bản nút thành `"Đang khởi tạo..."`.
*   **Trang Quản lý Ticket & Hỗ trợ (`tickets/page.tsx`):**
    - Khóa toàn bộ các trường nhập liệu trong biểu mẫu tạo ticket mới khi người dùng gửi yêu cầu.
    - **Nâng cấp nút phê duyệt tài khoản của Admin:** Khi Admin nhấn nút **"Duyệt & Tạo tài khoản lập tức"** hoặc **"Duyệt & Khóa tài khoản ngay"**, nút phê duyệt tự động chuyển trạng thái `disabled` và hiển thị văn bản `"Đang thực thi phê duyệt..."` để tránh click lặp trong khi Spring Boot đang xử lý nghiệp vụ tạo tài khoản/khóa tài khoản qua mạng.

### 2. Sửa lỗi Structural JSX trong trang Hợp đồng & Lương (`contracts/page.tsx`)
*   **Vấn đề:** Có một lỗi cú pháp thẻ đóng `</div>` dư thừa trong JSX của Dialog tạo hợp đồng mới khiến compiler TypeScript (`npx tsc`) báo lỗi lệch thẻ đóng của `form` và `Dialog`.
*   **Khắc phục:** Tiến hành loại bỏ hoàn toàn thẻ `</div>` dư thừa ở cuối Phân hệ 2, đồng thời bổ sung cấu trúc container mở cho **Phân hệ 3: Chế độ Lương & Phụ cấp**. Trình biên dịch TypeScript đã thông qua 100% sạch sẽ và thành công.

### 3. Hướng dẫn chi tiết Khắc phục kết nối SMTP Mắt Bão (`no-reply@hdung7903.id.vn`)
*   **Nguyên nhân lỗi gửi mail:** Tên miền phụ máy chủ mail `mail.hdung7903.id.vn` hiện tại đang được cấu hình **bật đám mây Proxy qua Cloudflare** (phân giải ra dải IP Cloudflare). Do Cloudflare mặc định chặn kết nối TCP các giao thức SMTP (cổng 587/465) trên các bản ghi được proxy, container backend Spring Boot không thể kết nối tới SMTP server của Mắt Bão và gây lỗi kết nối.
*   **Phương án Giải quyết Triệt để:**
    1.  **Phương án 1 (Dễ nhất & Khuyên dùng):** Truy cập trang quản lý DNS Cloudflare của bạn, tìm bản ghi `mail` (`mail.hdung7903.id.vn`) và chuyển trạng thái từ **"Proxied"** sang **"DNS only"** (đám mây chuyển sang màu xám). Lập tức kết nối gửi mail của bạn sẽ hoạt động hoàn hảo do phân giải thẳng ra IP thật của Mắt Bão.
    2.  **Phương án 2:** Điền máy chủ SMTP thực tế của Mắt Bão (thường có định dạng: `proXX.emailserver.vn`, ví dụ `pro28.emailserver.vn`...) vào thuộc tính `SPRING_MAIL_HOST` trong tệp `docker-compose.yml` rồi rebuild/restart lại dịch vụ backend.

### 4. 🔒 Tích hợp tính năng Khóa / Kích hoạt quyền truy cập Nhân sự trực tiếp từ Giao diện
*   **Hiển thị Trạng thái (Status Badges) Trực quan:**
    - Trên **Card nhân sự (Danh sách nhân viên)**: Hiển thị thêm badge trạng thái `Hoạt động` (màu xanh lục emerald) hoặc `Đã khóa` (màu đỏ rose, nhấp nháy animate-pulse) dựa trên giá trị `status` của đối tượng `EmployeeDto`.
    - Trong **Dialog Chi tiết Hồ sơ Điện tử**: Đồng bộ hiển thị badge trạng thái `Active` / `Inactive` nổi bật kế bên Họ và tên nhân viên.
*   **Thực thi Chức năng Khóa/Kích hoạt tài khoản trực tiếp:**
    - Phát triển hàm `handleToggleStatus` gọi API Spring Boot backend `employeeService.updateEmployeeStatus(empId, newStatus)`.
    - Tích hợp một nút bấm tương tác thông minh ở góc dưới Dialog Chi tiết dành riêng cho Admin/HR:
        * Nếu tài khoản đang hoạt động: Hiển thị nút **"Khóa tài khoản (Inactive)"** (màu đỏ) kèm cảnh báo xác nhận.
        * Nếu tài khoản đang bị khóa: Hiển thị nút **"Kích hoạt tài khoản (Active)"** (màu xanh lục) kèm xác nhận kích hoạt lại.
    - Trạng thái được cập nhật reactive lập tức trên cả Dialog chi tiết và danh sách nhân viên bên ngoài mà không cần tải lại toàn bộ trang.

### 5. 🛡️ Cơ chế Bảo mật Chặn Đăng nhập & Gọi API đối với Tài khoản Bị khóa (INACTIVE)
*   **Frontend (Ẩn ID người dùng):**
    - Loại bỏ hoàn toàn dòng hiển thị ID người dùng dạng UUID mờ ở dialog Chi tiết hồ sơ điện tử theo đúng yêu cầu bảo mật giao diện.
*   **Backend (Chặn Đăng nhập mới):**
    - Sửa đổi logic xác thực `authenticateUser` và `refreshToken` trong `AuthService.java`.
    - Khi người dùng INACTIVE cố gắng đăng nhập hoặc gửi refresh token, backend sẽ phát hiện trạng thái ngay lập tức và ném ra biệt lệ `RuntimeException` với thông điệp tiếng Việt cụ thể: **"Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Admin."**, từ chối phát hành Access Token mới.
*   **Backend (Chặn Request API hiện tại):**
    - Sửa đổi bộ lọc token `JwtAuthenticationFilter.java` để thực hiện kiểm tra `userDetails.isEnabled()`.
    - Đối với bất kỳ request API nào được gửi kèm JWT Token cũ/hợp lệ của một tài khoản đã bị chuyển sang `INACTIVE`, bộ lọc sẽ từ chối thiết lập Authentication vào Spring Security Context và ghi log cảnh báo.
    - Điều này giúp vô hiệu hóa lập tức mọi phiên hoạt động cũ của người dùng bị khóa trên toàn bộ các endpoints bảo mật của hệ thống (`401 Unauthorized` / `403 Forbidden`), đảm bảo an toàn bảo mật tuyệt đối.

### 6. Tạo bản sao Tài liệu Cục bộ trong Workspace
*   Đã tiến hành sao chép thành công hai tài liệu hướng dẫn nghiệp vụ và nhật ký tác vụ gồm [walkthrough.md](file:///home/hdung/Code/erp-template-main/walkthrough.md) và [task.md](file:///home/hdung/Code/erp-template-main/task.md) trực tiếp vào thư mục gốc của dự án `/home/hdung/Code/erp-template-main/` giúp bạn có thể dễ dàng xem xét, chỉnh sửa và tìm hiểu sâu về mã nguồn của hệ thống.




