# Triển khai Life Care lên VPS

## Server hiện tại (từ 01/2027)
- SSH qua **cổng 6000**, tài khoản `deploy`. **Nginx Proxy Manager** đã giữ cổng 80/443 và lo HTTPS.
- Mã nguồn ở `~/medical-appointment-system`, bí mật ở `deploy/.env.vps`, bản sao lưu ở `~/backups`.
- `gateway` trong `deploy/docker-compose.vps.yml` gộp web + API vào một cổng `172.17.0.1:8088`.

Cài lần đầu:
1. `sudo usermod -aG docker deploy`, rồi đăng xuất và vào lại.
2. `cp deploy/backup.sh ~/backups/backup.sh && chmod 700 ~/backups/backup.sh`
3. `docker compose -f docker-compose.yml -f deploy/docker-compose.vps.yml --env-file deploy/.env.vps up -d --build`
4. Nginx Proxy Manager > Proxy Hosts > Add: domain `lifecare.vku.com.vn`, `http`, host `172.17.0.1`, port `8088`,
   bật **Websockets Support**, tab SSL xin chứng chỉ và bật **Force SSL**.

GitHub: secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`; biến `VPS_PORT` = `6000`.

Phần dưới mô tả server cũ (Caddy, `deploy/edge/`), giữ để tham khảo.

---

# Triển khai Life Care lên VPS dùng chung (chạy song song đồ án khác)

## Kiến trúc
Một **edge proxy (Caddy)** duy nhất giữ cổng 80/443, tự cấp HTTPS và chia theo **tên miền**. Mỗi ứng dụng là một stack Docker riêng, **không publish cổng web ra host**, chỉ nối vào mạng `edge`. CSDL/Redis không bao giờ ra ngoài mạng nội bộ của stack.

```
Internet ─80/443─> edge-caddy ─mạng `edge`─┬─ /api, /uploads, /socket.io ─> clinic-api   ┐ Life Care
                                            ├─ còn lại ──────────────────> clinic-web   ┘ (1 tên miền)
                                            └─ toàn bộ ──────────────────> ems-frontend    event-management-system
```
Life Care dùng **một tên miền**, web và API cùng origin: không CORS, cookie first-party, không phải nhúng địa chỉ API riêng lúc build.

## 0. Chuẩn bị (làm trước, chưa ảnh hưởng gì)
1. DNS: A record của `LIFECARE_DOMAIN` và `EMS_DOMAIN` trỏ về IP VPS. Nếu tên miền đi qua Cloudflare, xem mục "Cloudflare" bên dưới.
2. Security Group (AWS): mở **80, 443/TCP, 443/UDP**. Không mở 3000, 6969, 3306, 3307.
3. Thêm swap 2–4 GB (RAM 7,6 GB khá chặt khi có `ai-service`): `sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile`; thêm dòng `/swapfile none swap sw 0 0` vào `/etc/fstab`.
4. **Sao lưu đồ án đang chạy** (mục 5).

## 1. Mã nguồn và cấu hình bí mật
```bash
cd ~ && git clone https://github.com/TranXuanDuc28/medical-appointment-system.git medical-appointment-system
cd medical-appointment-system
cp deploy/.env.vps.example deploy/.env.vps && chmod 600 deploy/.env.vps && nano deploy/.env.vps
```

## 2. Mạng chung + edge (tạo sẵn, chưa bật cổng)
```bash
docker network create edge
mkdir -p ~/infra/edge && cp deploy/edge/{docker-compose.yml,Caddyfile,.env.example} ~/infra/edge/
cd ~/infra/edge && cp .env.example .env && nano .env   # chỉ 2 tên miền (email Let's Encrypt là tuỳ chọn, xem Caddyfile)
```

## 3. Bật Life Care (không publish cổng)
```bash
cd ~/medical-appointment-system
docker compose -f docker-compose.yml -f deploy/docker-compose.vps.yml --env-file deploy/.env.vps up -d --build
docker compose -p clinic-queue ps          # chờ mọi dịch vụ healthy
```

## 4. Sửa đồ án event-management-system cho đúng chuẩn, rồi bật edge
Sửa **trực tiếp** `docker-compose.prod.yml` của nó (không dùng file ghi đè bên ngoài), chỉ ở service `frontend` và phần `networks`:
```yaml
  frontend:
    # xoá khối:  ports: ["80:80"]
    networks:
      - ems-network
      - edge
networks:
  ems-network: { driver: bridge }
  edge: { external: true }
```
Rồi (đồ án kia gián đoạn vài giây):
```bash
cd ~/event-management-system && docker compose -f docker-compose.prod.yml up -d
cd ~/infra/edge && docker compose up -d && docker logs -f edge-caddy   # chờ "certificate obtained"
```
Commit thay đổi compose vào repo của đồ án đó để lần deploy sau không bị mất.

## 5. Sao lưu
```bash
docker exec ems-mysql sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --all-databases' > ~/ems-backup-$(date +%F).sql
docker compose -p clinic-queue exec mysql sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" clinic_queue' > ~/lifecare-backup-$(date +%F).sql
```

## 6. Cập nhật
```bash
cd ~/medical-appointment-system && git pull
docker compose -f docker-compose.yml -f deploy/docker-compose.vps.yml --env-file deploy/.env.vps up -d --build
```

## CD (triển khai bằng GitHub Actions)
Một workflow duy nhất `.github/workflows/ci-cd.yml` ("CI/CD"): mỗi commit hoặc PR là **một lần chạy, một sơ đồ** `[backend, frontend, ai-service] → deploy (VPS)`.
- **Pull request:** chạy 3 job kiểm thử; job deploy bị bỏ qua.
- **Merge vào `main`:** 3 job kiểm thử xanh → job deploy **tự chạy** và triển khai **đúng commit đã qua kiểm thử** (không phải `main` lúc đó). CI đỏ thì không deploy.
- **Đẩy tag `v*`:** kiểm thử rồi deploy commit của tag.
- **Bấm tay** (Actions > CI/CD > Run workflow: nhánh/tag/commit, tuỳ chọn `force`): bỏ qua kiểm thử, chỉ deploy. Hoặc `gh workflow run ci-cd.yml -f ref=main`.

Nút điều khiển (không cần sửa mã):
- **Tắt tự động** (vd trước buổi báo cáo): Settings > Secrets and variables > Actions > **Variables** > đặt `AUTO_DEPLOY` = `false`. Bấm tay vẫn dùng được. Xoá biến hoặc đặt `true` để bật lại.
- **Cần người duyệt trước mỗi lần deploy**: Settings > Environments > `production` > Required reviewers.
- **Chặn merge khi CI đỏ**: Settings > Branches > thêm rule cho `main` > Require status checks > chọn `backend`, `frontend`, `ai-service`. (CI chạy mọi job cho mọi PR nên check luôn có mặt.)

**`deploy.sh` tự cập nhật:** script vào của CI (`deploy/ci-entry.sh`, cài tại `~/ci/entry.sh` trên VPS, nằm ngoài repo) luôn lấy `deploy/deploy.sh` từ **chính commit sắp deploy** rồi chạy bản đó, nên sửa `deploy.sh` có hiệu lực ngay ở lần deploy tạo ra nó, không cần pull tay. Bản lỗi cú pháp bị chặn trước khi đổi gì. Riêng **sửa `ci-entry.sh`** thì phải cài lại tay: `cd ~/medical-appointment-system && cp deploy/ci-entry.sh ~/ci/entry.sh && chmod 700 ~/ci/entry.sh`.

`deploy.sh`: khoá chống chạy song song → **sao lưu DB** → checkout → `up -d --build` → chờ healthy → gọi thử tên miền → dọn image. Lỗi sau khi đổi mã thì quay về commit trước (**migration DB đã chạy không tự hoàn tác**, bản sao lưu ở `~/backups`). Chạy thử không đổi gì: `DRY_RUN=1 deploy/deploy.sh main`. **Chỉ khởi động lại khi cần:** nếu so với bản đang chạy không có file nào đổi trong `backend/`, `frontend/`, `ai-service/`, `docker-compose.yml`, `deploy/docker-compose.vps.yml` (vd chỉ sửa tài liệu, workflow, script) thì deploy chỉ cập nhật mã: **không sao lưu, không build, không khởi động lại**, chỉ kiểm tra lại hệ thống. Không so sánh được thì mặc định vẫn build đầy đủ (an toàn). Đổi `deploy/.env.vps` (không nằm trong git) thì phải bấm tay với `force` để áp dụng. `chatbot/` chưa chạy trên VPS nên không kích hoạt gì. Đổi cấu hình Caddy (`deploy/edge/`) không nằm trong luồng này, cần áp dụng tay ở `~/infra/edge`.

Hai merge liên tiếp: lần đang deploy chạy xong, chỉ giữ lần chờ mới nhất (bản mới đã chứa bản cũ nên không mất gì). Chạy lại một lần deploy lỗi: mở lần chạy đó > Re-run failed jobs (kiểm thử xanh không chạy lại).

Secrets cần có ở repo: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`. Xoay khoá: tạo khoá mới, thay dòng trong `~/.ssh/authorized_keys` (mang tiền tố `command="/home/ubuntu/ci/entry.sh",...`), cập nhật secret.

## Ghi chú thực tế đã gặp
- **MySQL + mysql2 ≥ 3.2x**: API báo "MySQL không sẵn sàng" dù DB healthy do lỗi `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`. Đã xử lý bằng biến `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` (có trong `docker-compose.yml`; cần backend có commit tương ứng).
- **Cloudflare ở chế độ Full**: Cloudflare kết nối về VPS bằng HTTPS (cổng 443), nên cần Caddy mở 443; trước khi có Caddy sẽ thấy lỗi 521.
- Lần xin chứng chỉ đầu qua Cloudflare có thể báo lỗi `tls-alpn-01`; Caddy tự thử lại bằng HTTP-01 và thành công.
- Sao lưu file compose của đồ án kia trước khi sửa: `docker-compose.prod.yml.bak-before-edge`.

## Cloudflare (nếu có)
Nếu tên miền đang bật proxy cam của Cloudflare với chế độ SSL **Flexible**, đừng để Caddy ép HTTPS (sẽ lặp redirect): hoặc đổi sang **Full (strict)**, hoặc đặt khối tương ứng trong Caddyfile thành `http://ten-mien`.

## Vì sao không đụng nhau
| Chỗ dễ đụng | Cách xử lý |
|---|---|
| Cổng 80/443 | Chỉ edge-caddy giữ |
| MySQL | EMS giữ `127.0.0.1:3306`, Life Care `127.0.0.1:3307`; cả hai không ra Internet |
| Tên service `web/api/redis/mysql` | Tên dự án khác nhau; Caddy gọi bằng alias `clinic-web`, `clinic-api`, `ems-frontend` |
| Volume/mạng | Tiền tố theo tên dự án |
| Cookie/HTTPS | `APP_ENV=production` + HTTPS qua Caddy, web/api cùng origin |
| IP người dùng | `TRUST_PROXY=1` để giới hạn đăng nhập theo IP thật |

## Gỡ lỗi
- `docker logs edge-caddy` (lỗi chứng chỉ: DNS chưa trỏ / cổng 80,443 chưa mở)
- `docker compose -p clinic-queue logs -f api`
- Hoàn tác bước 4: `docker stop edge-caddy`, thêm lại `ports: ["80:80"]` cho `frontend` và `up -d`.
