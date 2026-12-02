# HƯỚNG DẪN CÀI ĐẶT VÀ CHẠY DỰ ÁN (cho thành viên mới — Lành)

> Viết 02/12/2026, theo bản V3 (đã merge hết pha 0–6c). Tổng quan hệ thống: [README.md](../README.md).

## 0. Cần cài trước
| Công cụ | Phiên bản | Dùng để |
|---|---|---|
| Git | bất kỳ | lấy code |
| Node.js | **22.x** (`node -v`) | backend + frontend |
| Docker Desktop | mới | MySQL, Redis, AI (cách A, B) |
| Trình duyệt Chrome/Edge | — | xem giao diện |
| MySQL Workbench hoặc DBeaver | tuỳ chọn | xem dữ liệu |

## 1. Lấy code
```
git clone --recurse-submodules https://github.com/TranXuanDuc28/medical-appointment-system.git
cd medical-appointment-system
```
`backend` và `frontend` là **submodule** (repo riêng). Nếu quên `--recurse-submodules`: `git submodule update --init`.
Repo cha đã trỏ sẵn tới bản `main` mới nhất của hai repo con (V3), nên clone xong là đúng bản, không cần kéo thêm. Hai repo con: `medical-appointment-system-NodeJs` (backend) và `medical-appointment-system-ReactJs` (frontend).
Sau này nếu **repo con có commit mới** mà repo cha chưa cập nhật con trỏ: `git submodule update --remote backend frontend` (hoặc vào từng thư mục `git checkout main && git pull`).

## 2. Chọn cách chạy

| Cách | Hợp với | Cần MySQL cài máy? | Sửa code thấy ngay? |
|---|---|---|---|
| **A. Docker toàn bộ** | chỉ muốn xem hệ thống chạy | Không | Không (phải build lại) |
| **B. Docker cho backend + DB, frontend chạy local** | chỉ làm giao diện, không đụng backend | Không | Frontend: có (hot reload) |
| **C. Tất cả chạy local** | người sửa backend, đã có MySQL 8 | Có | Cả hai: có |
| **D. Backend + frontend + MySQL chạy local, chỉ Redis chạy Docker** | **giai đoạn debug / phát triển — khuyên dùng bây giờ** | Có (MySQL 8) | Cả hai: có |

### Cách A — Docker toàn bộ (1 lệnh)
```
docker compose up --build
```
Lần đầu mất vài phút đến ~20 phút. Xong mở **http://localhost:3000**. API ở `localhost:6969`, MySQL ở `127.0.0.1:3307` (user `root`, mật khẩu `demo_root_pw`, CSDL `clinic_queue`).
Dữ liệu demo được nạp tự động. Dừng: `docker compose down` (giữ dữ liệu); `docker compose down -v` (XOÁ dữ liệu).

### Cách B — Docker cho backend + DB, frontend chạy local (chỉ sửa giao diện)
1. Chạy các dịch vụ **trừ `web`** (để cổng 3000 cho bản local):
   ```
   docker compose up -d --build mysql redis ai api
   ```
2. Frontend:
   ```
   cd frontend
   copy .env.example .env      (macOS/Linux: cp)
   ```
   Mở `frontend/.env`, đặt `REACT_APP_BACKEND_URL=http://localhost:6969` (cổng API của Docker). Rồi:
   ```
   npm install
   npm start
   ```
3. Mở **http://localhost:3000**. Sửa file trong `frontend/src` là trình duyệt tự cập nhật.

### Cách D — Backend, frontend, MySQL chạy local; chỉ Redis chạy Docker (khuyên dùng khi đang debug)
Mọi thứ cần đặt breakpoint/xem log đều chạy trực tiếp trên máy (backend tự khởi động lại, frontend tự cập nhật). Docker chỉ lo Redis. Khi mọi thứ ổn, chuyển sang cách A (chạy hết bằng Docker); không phải sửa code.

1. **MySQL 8 cài sẵn trên máy** và đang chạy (Workbench thấy được). Có tài khoản ghi được và quyền tạo CSDL.
2. **Redis bằng Docker** (một lệnh, độc lập với `docker-compose.yml`):
   ```
   docker run -d --name clinic-redis -p 6379:6379 redis:7-alpine
   ```
   Lần sau: `docker start clinic-redis` (dừng: `docker stop clinic-redis`). Kiểm tra: `docker exec clinic-redis redis-cli ping` trả `PONG`.
   *(Cổng 6379 phải trống. Nếu máy đã có Redis khác chiếm cổng thì dừng nó trước. Container Redis của `docker-compose.yml` không mở cổng nên không xung đột, nhưng đừng chạy cách A cùng lúc với cách D vì cổng 3000 và 6969 của các dịch vụ khác sẽ tranh nhau.)*
3. **Backend**
   ```
   cd backend
   copy .env.example .env      (macOS/Linux: cp)
   ```
   Điền trong `backend/.env`:
   ```
   PORT=5000
   NODE_ENV=development
   URL_REACT=http://localhost:3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_DIALECT=mysql
   DB_USERNAME=<user MySQL của bạn>
   DB_PASSWORD=<mật khẩu>
   DB_DATABASE_NAME=<tên CSDL, vd clinic_dev>
   V2_DB_NAME=<cùng tên CSDL>
   JWT_SECRET=<chuỗi ngẫu nhiên >= 32 ký tự>
   JWT_REFRESH_SECRET=<chuỗi khác, >= 32 ký tự>
   REDIS_URL=redis://127.0.0.1:6379
   REDIS_HOST=127.0.0.1
   REDIS_PORT=6379
   ```
   Rồi dựng CSDL và chạy:
   ```
   npm install
   npm run db:create          # tạo CSDL (bỏ qua nếu đã có)
   npm run db:migrate         # dựng schema V3 (15 migration)
   npm run db:seed            # mã tham chiếu, khung giờ
   node scripts/seed-demo.js  # dữ liệu demo: 3 bác sĩ, phòng, lịch trực, tài khoản ở mục 4
   npm run dev
   ```
   Backend in ra dòng "Backend Nodejs dang chay voi cong port: 5000". Nếu **không** thấy cảnh báo `ECONNREFUSED 127.0.0.1:6379` nghĩa là đã nối được Redis.
4. **Frontend**
   ```
   cd frontend
   copy .env.example .env
   ```
   Trong `frontend/.env`: `REACT_APP_BACKEND_URL=http://localhost:5000` (khớp `PORT` của backend). Rồi `npm install` và `npm start`.
5. Mở http://localhost:3000, đăng nhập bằng tài khoản ở mục 4.

**Debug**
- **Backend (VS Code):** dừng `npm run dev`, mở Run and Debug → JavaScript Debug Terminal, chạy `npm run dev` trong terminal đó rồi đặt breakpoint ở file trong `backend/src`. Log và lỗi hiện thẳng ở terminal.
- **Frontend:** F12 trong trình duyệt (Console, Network); breakpoint đặt được ở tab Sources.
- **Xem dữ liệu:** Workbench trên chính CSDL ở `.env`.

**Lưu ý riêng cách D**
- Sửa **migration hoặc model** thì server chỉ tự khởi động lại, không tự đổi bảng: chạy `npm run db:migrate`.
- `git pull` xong mà lỗi "cột/bảng không tồn tại" nghĩa là có migration mới: `npm run db:migrate`.
- Dữ liệu demo "bẩn" sau khi test (hàng đợi, lịch hôm nay đã dùng): `node scripts/demo-reset.js --yes` trong `backend` (dùng đúng CSDL của `.env`).
- Test tự động ghi vào CSDL ở `.env` (tự dọn): đừng trỏ vào dữ liệu thật. Chạy: `$env:RUN_DB_TESTS=1; npm test` (PowerShell).
- **Hết cách D, chuyển sang A:** `docker stop clinic-redis` rồi `docker compose up --build`. Docker dùng CSDL riêng `clinic_queue` (cổng 3307), không phải CSDL local của bạn.

### Cách C — Tất cả chạy local, không Redis
Làm đúng như **cách D** nhưng bỏ bước Redis (bước 2) và bỏ 3 dòng `REDIS_*` trong `backend/.env`. Không có Redis thì cache dùng bộ nhớ và nhắc hẹn chạy dự phòng trong tiến trình; backend in vài cảnh báo `ECONNREFUSED 127.0.0.1:6379`, bỏ qua được.
AI Service cũng tuỳ chọn: không chạy thì ETA dùng trung bình lịch sử của bác sĩ. Muốn chạy AI: xem `ai-service/README.md`, rồi đặt `AI_SERVICE_URL` trong `backend/.env`.

## 3. Cái bẫy hay gặp (đã gặp thật)
- **Hai CSDL khác nhau:** `backend/.env` trỏ vào một CSDL, Docker dùng CSDL `clinic_queue` riêng (cổng 3307). Sửa/ghi vào cái này không thấy ở cái kia. Luôn kiểm tra `DB_DATABASE_NAME` và `DB_PORT` trước khi chạy script ghi dữ liệu.
- **Cổng 3000 bị chiếm** (lỗi `EADDRINUSE`): đang có bản `web` của Docker. `docker compose stop web`.
- **Đăng nhập bị chặn "quá nhiều lần":** có giới hạn tốc độ. Khi test nhiều, đặt `LOAD_TEST_DISABLE_RATE_LIMIT=true` trong môi trường của backend (chỉ dùng cho dev).
- **Sau khi `git pull` mà thấy lỗi cột/bảng không tồn tại:** có migration mới. `npm run db:migrate` (với Docker: `docker compose up -d --build api`, container tự migrate khi khởi động).
- **Thông tin bệnh viện/phòng trống:** CSDL mới không có phòng và lịch trực. `node scripts/seed-rooms.js --yes` (xem trước bằng chạy không `--yes`) tạo phòng cho từng chuyên khoa và lịch trực 7 ngày; `node scripts/seed-staff.js --yes` tạo tài khoản lễ tân/điều dưỡng/điều phối/TV. **Lịch trực hết hạn sau 7 ngày**, chạy lại là xong.
- **Dùng Docker mà dữ liệu demo "cũ":** `node scripts/demo-reset.js --yes` (đặt biến `DB_HOST=127.0.0.1 DB_PORT=3307 DB_USERNAME=root DB_PASSWORD=demo_root_pw DB_DATABASE_NAME=clinic_queue V2_DB_NAME=clinic_queue DB_DIALECT=mysql` trước).

## 4. Tài khoản demo (mật khẩu chung `Demo@12345`)
| Vai | Email | Màn hình |
|---|---|---|
| Quản trị | admin@demo.local | /system/... |
| Bác sĩ | bacsi1 / bacsi2 / bacsi3 @demo.local | /doctor/queue |
| Lễ tân | letan@demo.local | /reception |
| Điều dưỡng | yta@demo.local | /triage |
| Điều phối | dieuphoi@demo.local | /coordinator |
| Thu ngân | thungan@demo.local | /system/walk-in-billing |
| TV sảnh | tv@demo.local | /tv |
| Bệnh nhân | benhnhan1 / benhnhan2 @demo.local | /ve-kham |

(Các tài khoản này có khi chạy Docker hoặc `seed-demo.js`. Một CSDL có dữ liệu thật thì có tài khoản riêng.)

### Dữ liệu demo, lịch sử và các script nạp dữ liệu (thư mục `backend`)
| Lệnh | Làm gì |
|---|---|
| `node scripts/seed-demo.js` | Dữ liệu demo cơ bản: 3 bác sĩ, 3 phòng, lịch trực, 11 tài khoản, 2 lịch hẹn hôm nay chưa check-in |
| `node scripts/seed-rooms.js --yes` | Tạo phòng + lịch trực 7 ngày cho CSDL có bác sĩ thật mà chưa có phòng (không `--yes` = chỉ xem trước) |
| `node scripts/seed-staff.js --yes` | Tạo tài khoản lễ tân / điều dưỡng / điều phối / TV (email đã có thì giữ nguyên) |
| `node scripts/seed-history.js --yes` | **Lịch sử khám mẫu** (mặc định 21 ngày gần nhất, hơn 800 lượt, có hoá đơn, bệnh án, đơn thuốc) để các màn thống kê, bản đồ nhiệt, doanh thu và "lịch sử khám" có số liệu |
| `node scripts/seed-history.js --purge --yes` | Xoá đúng dữ liệu lịch sử mẫu đã tạo |
| `node scripts/demo-reset.js --yes` | Đưa dữ liệu **hôm nay** về sạch (hàng đợi trống, 2 lịch hẹn demo chưa check-in); không đụng lịch sử |

Các script đều dùng CSDL đang trỏ ở `backend/.env` và in tên CSDL khi chạy: **kiểm tra tên trước khi thêm `--yes`**. Dữ liệu `seed-history` là **tổng hợp** (sinh ngẫu nhiên có tham số): đừng dùng số đo từ nó làm số liệu thực trong báo cáo, nhất là thời lượng khám / thời gian chờ cho ML.

## 5. Kiểm tra mọi thứ chạy đúng
- Mở http://localhost:3000, đăng nhập `admin@demo.local`. Menu quản trị có "Cấu hình hàng đợi", "Thông tin bệnh viện".
- Trang http://localhost:3000/hospital hiện thông tin bệnh viện và bác sĩ.
- Test tự động (tuỳ chọn, cần CSDL): `cd backend && set RUN_DB_TESTS=1 && npm test` (PowerShell: `$env:RUN_DB_TESTS=1; npm test`). Test **ghi vào CSDL đang trỏ ở `.env`** (tự dọn), nên đừng trỏ vào dữ liệu thật.
- Test giao diện tự động: `cd frontend && npm run e2e` (cần stack đang chạy và Chromium).

## 6. Quy trình làm việc với git (đã thống nhất; cập nhật 02/12)
1. Mỗi chức năng một nhánh: `git checkout -b feat/<tên>` **trong repo con** (`backend` hoặc `frontend`), từ `main` mới nhất (`git pull` trước).
2. Làm xong → push nhánh → mở **Pull Request vào `main` của repo con**. Người còn lại xem rồi merge.
3. Repo cha `medical-appointment-system` chứa `docker-compose.yml`, `ai-service`, `docs` và **con trỏ submodule**. Thay đổi ở các phần đó cũng làm nhánh + PR vào `main` của repo cha. Sau khi repo con có thay đổi quan trọng đã merge, cập nhật con trỏ bằng một PR ở repo cha (nhắc Đức).
4. Không commit file `.env`, mật khẩu, khoá.

## 7. Tài liệu nên đọc (theo thứ tự)
1. [KE_HOACH_TEST_THU_CONG.md](KE_HOACH_TEST_THU_CONG.md) — đi từ A đến Z để biết hệ thống làm gì.
2. `backend/docs/THIET_KE_V3.md` — vì sao mô hình dữ liệu như hiện nay, nhật ký từng pha.
3. `backend/docs/UML_V3.md` — sơ đồ trạng thái và trình tự.
4. `backend/docs/CSDL_V3.md` — mọi bảng/cột (sinh tự động).
5. `backend/QUEUE_ENGINE.md` — lõi hàng đợi.

## 8. Cần giúp
Gặp lỗi: chụp màn hình, copy dòng lỗi đỏ ở terminal (backend) và Console của trình duyệt (F12), gửi kèm bạn đang chạy **cách nào (A/B/C)** và CSDL nào.
