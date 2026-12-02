# KẾ HOẠCH TEST THỦ CÔNG HỆ THỐNG (V3) — đi từ A đến Z

> Viết 02/12/2026. Cài đặt và chạy: [HUONG_DAN_CAI_DAT.md](HUONG_DAN_CAI_DAT.md). Dùng để tự trải nghiệm giao diện theo đúng thứ tự nghiệp vụ. Phần máy đã kiểm tự động (136+ test, E2E API 140, E2E giao diện 82) **không thay** việc này: máy không nghe được giọng đọc, không quét QR thật, không thấy bố cục xấu/khó dùng.
> Mỗi bước ghi **Làm gì → Kỳ vọng**. Thấy khác kỳ vọng thì ghi vào bảng lỗi ở cuối (mẫu sẵn).

## 0. Chuẩn bị

**Nên test trên stack Docker** (có sẵn tài khoản và dữ liệu demo), không phải CSDL `webhealthcare_v2` ở máy: CSDL đó chưa có phòng và không có tài khoản demo.

| Thứ | Địa chỉ |
|---|---|
| Giao diện | http://localhost:3000 |
| API | http://localhost:6969 |

Bật stack (thư mục `medical-appointment-system`): `docker compose up -d` (có thể thêm `--build` nếu vừa đổi code).

**Đặt lại dữ liệu demo về sạch** (làm trước MỖI lượt test; PowerShell, thư mục `backend`):
```
$env:DB_HOST="127.0.0.1"; $env:DB_PORT="3307"; $env:DB_USERNAME="root"; $env:DB_PASSWORD="demo_root_pw"; $env:DB_DATABASE_NAME="clinic_queue"; $env:V2_DB_NAME="clinic_queue"; $env:DB_DIALECT="mysql"
node scripts/demo-reset.js --yes
```
Sau lệnh: hàng đợi trống, benhnhan1 và benhnhan2 có lịch hẹn hôm nay chưa check-in.

**Muốn có sẵn lịch sử khám để xem thống kê, bản đồ nhiệt, doanh thu:** chạy thêm `node scripts/seed-history.js --yes` (xem [HUONG_DAN_CAI_DAT.md](HUONG_DAN_CAI_DAT.md)); đó là dữ liệu tổng hợp, chỉ dùng để xem giao diện. Không chạy thì các màn đó gần như trống (chỉ có 2 lịch hẹn demo hôm nay).

**Tài khoản** (mật khẩu chung `Demo@12345`):

| Vai trò | Email | Màn hình chính |
|---|---|---|
| Quản trị | admin@demo.local | /system/... |
| Bác sĩ (Nội) | bacsi1@demo.local | /doctor/queue |
| Bác sĩ (Tim mạch) | bacsi2@demo.local | /doctor/queue |
| Bác sĩ (Nhi) | bacsi3@demo.local | /doctor/queue |
| Lễ tân | letan@demo.local | /reception |
| Điều dưỡng | yta@demo.local | /triage |
| Điều phối | dieuphoi@demo.local | /coordinator |
| Thu ngân | thungan@demo.local | /system/walk-in-billing |
| Màn hình TV | tv@demo.local | /tv |
| Bệnh nhân 1 | benhnhan1@demo.local | /ve-kham |
| Bệnh nhân 2 | benhnhan2@demo.local | /ve-kham |

**Cách mở nhiều vai cùng lúc:** mỗi vai một cửa sổ ẩn danh khác nhau (hoặc mỗi vai một trình duyệt/profile), vì đăng nhập dùng cookie chung của trình duyệt. Cần tối thiểu 3 cửa sổ: lễ tân, bác sĩ, TV (+ bệnh nhân bằng điện thoại hoặc cửa sổ thứ 4).

---

## 1. Khách chưa đăng nhập (trang công khai)
1. Mở `/home`. → Trang chủ hiện, có thẻ **một** bệnh viện (không còn danh sách nhiều phòng khám), có chuyên khoa, bác sĩ nổi bật (3 bác sĩ demo).
2. Bấm thẻ bệnh viện. → Sang `/hospital`: tên, địa chỉ, phần giới thiệu, danh sách bác sĩ. Đổi ngôn ngữ vi/en: tên đổi theo.
3. Gõ tay `/detail-clinic/3`. → Tự chuyển về `/hospital` (liên kết cũ).
4. Mở chuyên khoa, một bác sĩ, cẩm nang. → Trang chi tiết mở được, không trắng, không lỗi đỏ.
5. Vào thẳng `/system/rbac` khi chưa đăng nhập. → Bị chuyển về đăng nhập.

## 2. Quản trị viên (admin@demo.local)
1. Đăng nhập → vào khu quản trị. Menu có: Người dùng, Phân quyền và nhật ký, **Cấu hình hàng đợi**, **Thông tin bệnh viện**, Quản lý bác sĩ, Chuyên khoa.
2. **Thông tin bệnh viện** (`/system/manage-hospital`): đổi tên, thêm số điện thoại, lưu. → Thông báo "Đã lưu"; mở `/hospital` ở cửa sổ khác thấy tên mới (đợi/ F5). Chuyển tab English, lưu tên tiếng Anh → trang `/hospital` bản en đổi theo. **Trả tên cũ sau khi thử.**
3. **Người dùng** (`/system/user-redux`): tạo một người dùng thử, sửa, xoá. → Danh sách cập nhật đúng.
4. **Quản lý bác sĩ** (`/system/manage-doctor`): chọn bác sĩ, sửa nội dung, lưu. → Lưu được **không cần** chọn phòng khám; ô "Nơi khám" là tuỳ chọn.
5. **Phân quyền** (`/system/rbac`): xem vai trò và quyền; thử bỏ một quyền của vai thử rồi trả lại. → Có nhật ký thao tác; không được khoá quyền của chính admin (hệ thống từ chối).
6. **Cấu hình hàng đợi** (`/system/settings`): sửa "ân hạn đến trễ" thành giá trị lạ (vd 25) → "Lưu thay đổi" → dòng được đánh dấu lệch mặc định → bấm "Về mặc định". Thử nhập số ngoài khoảng. → Báo lỗi, không lưu.
7. Nhật ký truy cập (trong Phân quyền): → Có dòng `SETTINGS_UPDATE` và các thao tác vừa làm.

## 3. Bệnh nhân đặt lịch
> Gửi email xác nhận cần cấu hình SMTP; nếu chưa có thì bước xác nhận bằng email sẽ không chạy được trên máy bạn — khi đó dùng lịch demo có sẵn (đã xác nhận) ở mục 4.
1. Ẩn danh: `/home` → đăng nhập benhnhan1 (hoặc đăng ký tài khoản mới). → Vào được, tên hiện ở đầu trang.
2. Chọn bác sĩ → chọn ngày → chọn khung giờ → điền thông tin → đặt. → Báo giữ chỗ, chờ xác nhận qua email.
3. Đặt trùng đúng khung giờ đã hết chỗ bằng tài khoản khác. → Bị từ chối "hết chỗ"; không đặt được thêm.
4. `/lich-hen`: → Thấy lịch vừa đặt với nhãn "Chờ xác nhận"; lịch demo "Đã xác nhận".
5. Huỷ lịch vừa đặt. → Nhãn "Đã hủy"; khung giờ đó lại trống.

## 4. Check-in (cửa vào hàng đợi)
1. Lễ tân (letan@demo.local → `/reception`): nhập **mã lịch hẹn** của benhnhan1 (xem ở `/lich-hen` của bệnh nhân, dạng `DEMO…`) hoặc quét QR. → Có vé: số thứ tự, phòng, bác sĩ.
2. Nhập mã sai (`ZZZZZZZZ`). → "Không tìm thấy lịch hẹn".
3. Nhập mã vừa dùng lần nữa. → Trả đúng vé cũ, **không tạo vé trùng**.
4. benhnhan2 tự check-in ở điện thoại (`/ve-kham`): chỉ được trong 60 phút trước giờ hẹn; ngoài khung đó thì báo còn sớm kèm giờ được phép. → Đúng như vậy.
5. `/ve-kham` của benhnhan1: → Thấy vé, vị trí trong hàng, thời gian chờ ước tính (nhãn nguồn: ML/lịch sử/mặc định).

## 5. Màn hình TV
1. Cửa sổ riêng: đăng nhập tv@demo.local → `/tv` (hoặc `/tv/<mã phòng>`). → Hiện số đang gọi và hàng chờ theo phòng.
2. Bấm bật loa (trình duyệt chặn tự phát nếu chưa bấm). → Trạng thái loa "bật".
3. Để cửa sổ này mở khi làm mục 6.

## 6. Bác sĩ khám (bacsi1@demo.local → `/doctor/queue`)
1. Bảng bác sĩ hiện vé benhnhan1 đang chờ. → Đúng bác sĩ, đúng phòng.
2. **Gọi số** (hoặc "Gọi tiếp"). → TV đổi số **trong vòng khoảng 1 giây** và đọc loa; điện thoại bệnh nhân hiện "Số của bạn đã được gọi".
3. Gọi tiếp khi đang khám. → Báo bác sĩ đang bận, không gọi thêm.
4. **Bắt đầu khám.** → Vé chuyển "Đang khám".
5. **Kết thúc**: điền chẩn đoán, khám lâm sàng, kết luận, lời dặn, dị ứng, **phí khám**, thêm 1–2 dòng thuốc. → Vé "Hoàn thành".
6. Kiểm tra hậu quả: bệnh nhân `/lich-hen` thấy lịch "Đã khám xong"; thu ngân (mục 7) thấy **hoá đơn chưa thu** đúng phí khám + tiền thuốc.

## 7. Thu ngân (thungan@demo.local)
1. `/system/manage-payment`: → Có dòng của benhnhan1; thẻ "Chờ thanh toán" tính đúng. Tiền hiển thị khớp phí khám + thuốc ở bước 6.5.
2. Thu tiền mặt → xác nhận. → Dòng chuyển "Đã thanh toán"; thẻ doanh thu tăng đúng.
3. Thử thu **lần hai** cùng hoá đơn. → Không được (đã thu).
4. (Nếu có PayOS) tạo mã QR chuyển khoản. → QR hiện đúng số tiền; số tiền không sửa được từ trình duyệt.
5. `/system/walk-in-billing`: (dùng sau mục 8) vé vãng lai đã khám xong hiện "Chưa thu"; thu bằng "Chuyển khoản" nhập số tiền → "Đã thu".
6. Đăng nhập **lễ tân** rồi gõ `/system/walk-in-billing`. → Bị từ chối (không có quyền thu tiền).

## 8. Bệnh nhân vãng lai, ưu tiên, khẩn cấp
1. Lễ tân đăng ký vãng lai (tên, SĐT, ngày sinh): thử **không chọn bác sĩ, chỉ chọn chuyên khoa**. → Hệ thống tự chọn bác sĩ đang trực có hàng chờ ngắn nhất; ghi lý do chọn.
2. Đăng ký người cao tuổi hoặc trẻ nhỏ. → Được xếp sớm hơn một mức nhưng **không chen** người đã có lịch hẹn đúng giờ.
3. Đăng ký **cùng tên + SĐT** lần hai. → Dùng lại hồ sơ bệnh nhân cũ (không tạo trùng); tìm được bằng ô tìm bệnh nhân.
4. Điều dưỡng (yta@demo.local → `/triage`): nâng một vé lên **khẩn cấp**, ghi lý do. → Vé nhảy lên đầu hàng; TV/bác sĩ thấy.
5. Lễ tân thử nâng khẩn cấp. → **Không có quyền** (chỉ điều dưỡng).
6. Điều phối (dieuphoi@demo.local → `/coordinator`): xem **bản đồ nhiệt** các phòng (xanh/vàng/đỏ theo thời gian chờ) → **chuyển vé** sang phòng ngắn hơn. → Vé sang phòng mới, số mới hợp lệ; bác sĩ phòng cũ không còn thấy vé.
7. Bệnh nhân đã chọn đích danh bác sĩ: thử chuyển phòng. → Không được tự ý chuyển (chỉ vé chưa ràng buộc bác sĩ/vãng lai).

## 9. Các tình huống xấu (nhất định phải thử)
1. **Vắng mặt:** bác sĩ gọi một bệnh nhân nhiều lần không đến → đánh vắng. → Lần 1 xếp lại cuối hàng; lần 2 mới "Vắng mặt" và lịch hẹn bị huỷ, nhả khung giờ.
2. **Tự đánh vắng:** vé "Đã gọi" để quá thời gian cấu hình mà không ai xử lý. → Hệ thống tự đánh vắng theo cùng quy tắc.
3. **Dời lượt:** bệnh nhân xin dời (điện thoại). → Nhường 2 người sau; quá số lần cho phép thì từ chối.
4. **Huỷ vé** khi đang chờ rồi khôi phục. → Đúng trạng thái.
5. **Hai bác sĩ/hai tab thao tác cùng một vé** (gọi cùng lúc). → Chỉ một thao tác thành công; không lỗi 500, không số trùng.
6. **Mất mạng tạm thời** ở cửa sổ TV (tắt Wi-Fi vài giây rồi bật). → Tự nối lại và cập nhật đúng, không cần F5.
7. **Phân quyền chéo:** đăng nhập bệnh nhân rồi gõ `/system/settings`, `/reception`, `/doctor/queue`. → Không vào được.

## 10. Cấu hình có hiệu lực thật
1. Admin đổi **ân hạn đến trễ** (vd 5 phút), lễ tân check-in một lịch hẹn quá giờ hơn 5 phút. → Vé xếp theo giờ đến chứ không theo giờ hẹn.
2. Admin đổi **ngưỡng vàng/đỏ** bản đồ nhiệt thấp xuống. → Phòng đổi màu ngay ở màn điều phối.
3. **Trả lại mặc định** sau khi thử.

## 11. Phía bệnh nhân, sau khi khám
1. `/ve-kham`: vé cũ nằm ở phần đã xong. → Đúng trạng thái.
2. `/lich-hen`: đủ mọi lịch, nhãn đúng, mới nhất trước.
3. Lịch sử khám / bệnh án: → Thấy chẩn đoán, lời dặn, đơn thuốc vừa kê.

## 12. Những thứ chỉ thiết bị thật mới kiểm được
- Giọng đọc **tiếng Việt** (vi-VN) trên máy gắn TV: nghe có rõ, đọc đúng số và tên phòng không.
- **Quét QR** bằng camera/đầu đọc thật ở quầy lễ tân.
- Điện thoại thật khổ nhỏ: `/ve-kham`, `/lich-hen` có tràn chữ, nút bấm có đủ lớn.
- Màn hình TV thật: chữ đọc được từ xa, không bị cắt.

## 13. Kiểm tra nhanh bằng máy (chạy được bất cứ lúc nào)
Trong `backend`: `npm test` (cần CSDL; đặt `RUN_DB_TESTS=1`). Trong `frontend`: `npm run e2e` (cần stack đang chạy và Chromium). Nếu máy đỏ mà bạn thủ công thấy ổn, hoặc ngược lại, **ghi cả hai vào bảng lỗi**.

---

## Bảng ghi lỗi (copy dòng này cho mỗi lỗi)
| # | Mục | Vai | Làm gì | Kỳ vọng | Thực tế | Ảnh/log | Mức (chặn demo / khó chịu / nhỏ) |
|---|---|---|---|---|---|---|---|
| 1 | | | | | | | |

## Thứ tự ưu tiên nếu ít thời gian
**Bắt buộc cho buổi bảo vệ:** mục 4 → 5 → 6 → 7 (một vòng đầy đủ: check-in → TV → khám → thu tiền), rồi 8.1, 8.4, 9.1. Mục 1–3, 10–12 làm sau.
