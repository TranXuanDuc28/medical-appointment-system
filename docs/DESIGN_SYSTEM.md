# Life Care Design System ("Daylight Agency" Standard)

Tài liệu chuẩn hóa ngôn ngữ thiết kế và quy tắc UX/UI cho cổng thông tin bệnh nhân **Life Care** (`medical-appointment-system/frontend`).

## 1. Triết lý thị giác
- **Thân thiện chuẩn bệnh viện quốc tế, không "phong cách AI template":** Tránh banner gradient xanh đậm, nút bấm gradient 2 màu chéo, chữ gradient neon, thẻ nhiều viền màu trên đầu, hay lưới icon cầu vồng 7 sắc.
- **Ánh sáng dịu mắt (Muted Sage Daylight):** Dùng tông nền xanh ghi y tế dịu thay cho xanh bạc hà quá sáng để người dùng đọc lâu không bị chói mắt.

## 2. Bảng màu & Typography
| Vai trò | Mã màu | Ghi chú |
|---|---|---|
| Nền Hero / Section nhấn | `#e6efed` / `#eaf2f0` / `#f2faf8` | Dịu mắt, tương phản rõ với thẻ KPI trắng |
| Nền trang chính | `#f7fbfa` / `#f8fafc` | Thoáng, sạch |
| Nền thẻ nội dung | `#ffffff` | Viền mảnh `1px solid #d9e7e3`, bo `18px–22px` |
| Màu thương hiệu chính | `#0f766e` *(hover `#115e59`)* | Dùng phẳng đồng nhất cho nút CTA, link nhấn |
| Nền pill / hover nhẹ | `#d8f4ed` / `#e8f7f3` | Chữ `#0f766e`, bo tròn `999px` |
| Chữ chính / phụ | `#0f172a` / `#475569` | Độ tương phản cao dễ đọc |
| Tagline viết tay | Google Font `Dancing Script` | Khai báo sẵn trong `frontend/public/index.html` |

## 3. Bố cục & Hệ thống hình ảnh
- **Khung chuẩn toàn trang:** `max-width: 1480px; margin: 0 auto; padding: 0 24px` (riêng `/chat-patient` hiển thị full-width).
- **Editorial Hero:** Ảnh thật bác sĩ / bệnh nhân Việt Nam hòa mượt 3 cạnh trái–phải–đáy vào nền `#e6efed` (hạ độ chói nhẹ `brightness(0.94) contrast(1.03) saturate(0.92)`), chữ & nút pill căn trái, thẻ thống kê KPI trắng nằm gọn trên **1 hàng duy nhất** trên desktop.
- **Lưới thẻ cân đối:** 10 chuyên khoa chia lưới **5 cột** (`2 hàng × 5 thẻ`) trên màn hình lớn.
- **Icon điều khiển:** Chỉ dùng **`lucide-react`** (không tự vẽ inline `<svg>`, không dùng FontAwesome `fa-*`).
- **Tiết chế icon:** Không đặt icon trang trí lên các **tab lọc / tab chuyển mục** để tránh rối mắt — ưu tiên chữ sạch gọn trên nền pill.
- **Kho tài nguyên ảnh & 3D riêng (`frontend/src/assets/images/`):**
  - `departments/*.jpg` + `specialties-3d/*.png` (ánh xạ qua `frontend/src/utils/specialtyIcons.js`)
  - `process/patient-booking-hero.jpg` + `process/step1..4.png`
  - `banner/hospital-hero-consultation.jpg`

## 4. Quy tắc UX & Nghiệp vụ Life Care
1. **Không gắn nhãn phòng/tầng (`P101 (Tầng 1)`) đè lên thẻ duyệt ở trang ngoài:** Người bệnh chỉ cần thông tin phòng khám khi nhận **Phiếu khám (FastTrack)**, trong **Modal đặt lịch**, và ở tab **Sơ đồ tầng & Chỉ dẫn**.
2. **Router trực tiếp trên tên bác sĩ phụ trách:** Khi thẻ khoa có dòng bác sĩ phụ trách, gắn `<Link to="/detail-doctor/:id">` kèm hiệu ứng hover và mũi tên `ArrowUpRight` để người bệnh bấm xem hồ sơ bác sĩ ngay.
3. **Thông minh hóa điều hướng & phân quyền:** Các trang cần tài khoản (`/lich-hen`, `/ve-kham`) tự bật `LoginModal` nếu chưa đăng nhập và chuyển tiếp sau khi đăng nhập thành công.
4. **Song ngữ VI/EN & Dữ liệu DB thật:** 100% nhãn, thông báo, modal hỗ trợ VI/EN; không dùng dữ liệu giả hardcode.
5. **Thông tin chính thức:** `Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng` • Hotline `1900-2805` • `support@lifecare.vn`.
