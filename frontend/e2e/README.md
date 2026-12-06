# E2E kiểm thử hàng đợi (stack thật)

Hai bộ kiểm thử chạy trên hệ thống đang chạy thật (không mock), dùng tài khoản demo:

| Lệnh | Nội dung | Số kiểm tra |
|---|---|---|
| `npm run e2e:api` | API + socket: đăng nhập cookie/CORS, check-in, vãng lai, gọi số → TV (đo độ trễ), bảng bác sĩ, heatmap, thống kê, chuyển vé, phân quyền | ~115 |
| `npm run e2e:ui` | Chromium thật (Playwright): lễ tân, TV, bác sĩ, điều dưỡng (phân loại khẩn cấp), điều phối, admin (kể cả trang phân quyền và nhật ký), bệnh nhân (khung 420 px) — realtime giữa nhiều trình duyệt, chụp ảnh vào `e2e/screenshots/` | ~70 |
| `npm run e2e` | Chạy lần lượt cả hai | |

## Chuẩn bị

1. Chạy stack và seed demo (từ thư mục cha `medical-appointment-system`):
   ```
   docker compose up -d --build
   ```
   Container `api` tự seed demo khi khởi động (tài khoản `*@demo.local`, mật khẩu `Demo@12345`).
2. `npm install` trong `frontend/` (có `playwright-core`; **không** tự tải trình duyệt).
3. Cần một trình duyệt Chromium. Thứ tự thử: biến `CHROME_PATH` → Chromium của Playwright
   (`npx playwright-core install chromium`) → Chrome → Edge cài sẵn trên máy.

## Biến môi trường

| Biến | Mặc định |
|---|---|
| `WEB_URL` | `http://localhost:3000` |
| `API_URL` | `http://localhost:6969` |
| `DEMO_PASSWORD` | `Demo@12345` |
| `CHROME_PATH` | (tự tìm) |

## Lưu ý

- **Giới hạn đăng nhập:** API cho 30 lần đăng nhập / 15 phút / IP. Một lần `npm run e2e` dùng khoảng 20–25 lần;
  chạy liên tiếp sẽ gặp lỗi 429 (script báo rõ). Khi chạy trên máy dev có thể đặt `LOAD_TEST_DISABLE_RATE_LIMIT=true`
  cho container `api` — **không** bật ở môi trường thật.
- **Chạy đủ mọi đường:** các phần check-in bằng QR và mã vé cần lịch hẹn hôm nay chưa check-in. Đặt lại trước khi chạy: `cd ../backend && npm run demo:reset -- --yes` (hoặc `docker compose exec api node scripts/demo-reset.js --yes`); khi đó mục `BỎ QUA` biến mất (API ~110 đạt, trình duyệt ~65 đạt).
- **Dữ liệu:** mỗi lần chạy dọn hàng đợi hôm nay ở đầu và cuối (hoàn thành ca đang xử lý, huỷ vé đang chờ), nên chạy lại được.
  Kịch bản chính dùng vé *vãng lai* nên không phụ thuộc lịch hẹn. Phần check-in bằng QR/lịch hẹn chỉ chạy khi
  `benhnhan1`/`benhnhan2` còn lịch hôm nay chưa check-in; nếu không sẽ in `BỎ QUA` (làm mới bằng `npm run db:reset` ở `backend/`).
- **Không kiểm được ở đây:** giọng đọc `vi-VN` (Chromium headless không có giọng tiếng Việt — chỉ kiểm tra đường
  dự phòng chuông + hiện số), máy quét QR thật, TV thật. Cần thử tay trên thiết bị demo.
- Mã thoát 0 nếu không có lỗi, 1 nếu có (dùng được trong CI).
