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
cd ~ && git clone --recurse-submodules <url-repo-cha> medical-appointment-system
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
cd ~/medical-appointment-system && git pull --recurse-submodules
docker compose -f docker-compose.yml -f deploy/docker-compose.vps.yml --env-file deploy/.env.vps up -d --build
```

## CD (triển khai bằng GitHub Actions)
Workflow `.github/workflows/deploy.yml` chỉ chạy khi **bấm tay** (Actions > Deploy (VPS) > Run workflow, chọn nhánh/tag) hoặc **đẩy tag `v*`**. Nó SSH vào VPS bằng khoá riêng của CI; khoá này bị ràng buộc (`command=`, `no-pty`, không forward) nên chỉ chạy được `~/ci/entry.sh` → `deploy/deploy.sh`.

`deploy.sh`: khoá chống chạy song song → **sao lưu DB** → checkout + submodule → `up -d --build` → chờ healthy → gọi thử tên miền → dọn image. Lỗi sau khi đổi mã thì quay về commit trước (**migration DB đã chạy không tự hoàn tác**, bản sao lưu ở `~/backups`). Chạy thử không đổi gì: `DRY_RUN=1 deploy/deploy.sh main`.

Phát hành một phiên bản: bump con trỏ submodule bằng PR → merge → bấm Run workflow (hoặc `git tag v1.0.0 && git push origin v1.0.0`).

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
