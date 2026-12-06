#!/usr/bin/env bash
# Triển khai Life Care TRÊN VPS. Dùng:  deploy/deploy.sh [nhánh|tag] [force]      (DRY_RUN=1: chỉ kiểm tra, không đổi gì)
# Thứ tự: khoá chống chạy đồng thời -> sao lưu DB -> checkout + submodule -> build/up -> chờ healthy -> kiểm tra tên miền.
# Lỗi sau khi đã đổi mã: tự quay về commit trước (LƯU Ý: migration DB đã chạy KHÔNG tự hoàn tác; có bản sao lưu ở ~/backups).
set -Eeuo pipefail

main() {
  local REPO="${REPO_DIR:-$HOME/medical-appointment-system}"
  local REF="${1:-main}" FORCE="${2:-}"
  local URL="${HEALTH_URL:-https://lifecare.vku.com.vn}"
  local COMPOSE=(docker compose -f docker-compose.yml -f deploy/docker-compose.vps.yml --env-file deploy/.env.vps)
  log() { echo "[deploy $(date +%H:%M:%S)] $*"; }
  die() { log "LỖI: $*"; exit 1; }

  exec 9>"$HOME/.lifecare-deploy.lock"
  flock -n 9 || die "đang có lần triển khai khác chạy"
  cd "$REPO"
  [ -f deploy/.env.vps ] || die "thiếu deploy/.env.vps"
  [ -z "$(git status --porcelain --untracked-files=no)" ] || die "repo trên VPS có thay đổi chưa commit, dừng để không ghi đè"

  local PREV TARGET
  PREV=$(git rev-parse HEAD)
  git fetch -q --tags origin
  TARGET=$(git rev-parse --verify -q "origin/$REF^{commit}" || git rev-parse --verify -q "refs/tags/$REF^{commit}") || die "không tìm thấy '$REF' (nhánh hoặc tag)"
  log "hiện tại ${PREV:0:8} -> mục tiêu ${TARGET:0:8} ($REF)"

  if [ "$TARGET" = "$PREV" ] && [ "$FORCE" != "force" ] && ! git submodule status | grep -q '^[-+U]'; then
    log "không có thay đổi, bỏ qua (thêm 'force' để build lại)"; exit 0
  fi
  "${COMPOSE[@]}" config -q || die "cấu hình compose hiện tại không hợp lệ"
  if [ "${DRY_RUN:-}" = "1" ]; then log "DRY_RUN: kiểm tra xong, không đổi gì"; exit 0; fi

  log "sao lưu trước khi triển khai"
  "$HOME/backups/backup.sh" || die "sao lưu thất bại, huỷ triển khai (chưa đổi gì)"

  rollback() {
    local rc=$?; trap - ERR
    log "THẤT BẠI (mã $rc) -> quay về ${PREV:0:8}"
    git checkout -q --detach "$PREV" && git submodule update -q --init --recursive \
      && "${COMPOSE[@]}" up -d --build >/dev/null 2>&1 && log "đã quay về bản trước" || log "QUAY VỀ CŨNG LỖI, cần xử lý tay"
    exit "$rc"
  }
  trap rollback ERR

  git checkout -q --detach "$TARGET"
  git submodule update -q --init --recursive
  log "build + khởi động"
  "${COMPOSE[@]}" up -d --build

  log "chờ các dịch vụ healthy (tối đa 300s)"
  local svc id st i
  for svc in mysql redis ai api web; do
    id=$("${COMPOSE[@]}" ps -q "$svc"); [ -n "$id" ] || false
    for i in $(seq 1 60); do
      st=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id")
      [ "$st" = healthy ] || [ "$st" = running ] && break
      sleep 5
    done
    [ "$st" = healthy ] || [ "$st" = running ] || { log "$svc không healthy ($st)"; false; }
    log "  $svc: $st"
  done

  log "kiểm tra qua tên miền $URL"
  for i in 1 2 3 4 5 6; do
    curl -fsS -m 15 -o /dev/null "$URL/" \
      && curl -fsS -m 15 -X POST "$URL/api/login" -H 'content-type: application/json' -d '{"email":"healthcheck@invalid","password":"x"}' | grep -q '"errCode"' \
      && break
    [ "$i" -lt 6 ] && sleep 10 || { log "tên miền không phản hồi đúng"; false; }
  done

  trap - ERR
  docker image prune -f >/dev/null 2>&1 || true
  docker builder prune -f --filter until=24h >/dev/null 2>&1 || true
  log "XONG: ${TARGET:0:8} ($REF)"
}
main "$@"   # gọi sau khi định nghĩa xong để bash đã đọc trọn file trước khi chạy (an toàn nếu git checkout thay file này giữa chừng)
exit 0
