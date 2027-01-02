#!/usr/bin/env bash
# LỆNH CỐ ĐỊNH cho khoá SSH của CI (forced command trong ~/.ssh/authorized_keys). Cài tại ~/ci/entry.sh trên VPS
# (cố ý nằm NGOÀI thư mục repo). Khoá này KHÔNG mở được shell: chỉ nhận "<ref>" hoặc "<ref> force".
#
# TỰ CẬP NHẬT: lấy deploy/deploy.sh từ CHÍNH commit sắp triển khai rồi chạy bản đó, nên sửa deploy.sh có hiệu lực ngay
# ở lần deploy tạo ra nó (không cần pull tay trên VPS). Không resolve được commit thì dùng bản đang checkout.
# Sửa CHÍNH file này thì phải cài lại tay:  cp deploy/ci-entry.sh ~/ci/entry.sh && chmod 700 ~/ci/entry.sh
set -euo pipefail

cmd="${SSH_ORIGINAL_COMMAND:-main}"
STATE="$HOME/ci"; LOG="$STATE/deploy.log"; PID="$STATE/deploy.pid"; RC="$STATE/deploy.rc"
mkdir -p "$STATE"

# Deploy chạy tách khỏi phiên SSH: đứt kết nối thì build vẫn chạy tiếp, CI gọi "status" để xem tiếp và lấy mã thoát.
running() { [ -s "$PID" ] && kill -0 "$(cat "$PID")" 2>/dev/null; }
follow() {
  if running; then tail -n +1 -f --pid="$(cat "$PID")" "$LOG"; else cat "$LOG"; fi
  [ -s "$RC" ] || { echo "[entry] deploy dừng giữa chừng, không có mã thoát" >&2; exit 4; }
  exit "$(cat "$RC")"
}
if [ "$cmd" = status ]; then
  [ -f "$LOG" ] || { echo "[entry] chưa có lần deploy nào" >&2; exit 2; }
  follow
fi
[[ "$cmd" =~ ^[A-Za-z0-9._/-]{1,100}( force)?$ ]] || { echo "tham số không hợp lệ" >&2; exit 2; }
[[ "$cmd" != -* ]] || exit 2
read -r ref force <<<"$cmd"
! running || { echo "[entry] đang có lần deploy khác chạy" >&2; exit 5; }

REPO="${REPO_DIR:-$HOME/medical-appointment-system}"
cd "$REPO"
git fetch -q --tags origin 2>/dev/null || echo "cảnh báo: git fetch lỗi, dùng dữ liệu cục bộ" >&2
target=$(git rev-parse --verify -q "origin/$ref^{commit}" || git rev-parse --verify -q "refs/tags/$ref^{commit}" || git rev-parse --verify -q "$ref^{commit}" || true)

tmp=$(mktemp "$STATE/deploy.XXXXXX")
if [ -n "$target" ] && git show "$target:deploy/deploy.sh" > "$tmp" 2>/dev/null && [ -s "$tmp" ]; then
  echo "[entry] dùng deploy.sh của commit ${target:0:8}"
else
  echo "[entry] không lấy được deploy.sh từ '$ref', dùng bản đang checkout" >&2
  cp "$REPO/deploy/deploy.sh" "$tmp"
fi
bash -n "$tmp" || { rm -f "$tmp"; echo "[entry] deploy.sh của commit này lỗi cú pháp, huỷ (chưa đổi gì)" >&2; exit 3; }
rm -f "$RC"; : > "$LOG"
REPO_DIR="$REPO" setsid nohup bash -c 'bash "$1" "$2" "$3"; echo $? > "$4"; rm -f "$1"' _ "$tmp" "$ref" "${force:-}" "$RC" >"$LOG" 2>&1 </dev/null &
echo $! > "$PID"
follow
