#!/usr/bin/env bash
# LỆNH CỐ ĐỊNH cho khoá SSH của CI (forced command trong ~/.ssh/authorized_keys). Cài tại ~/ci/entry.sh trên VPS
# (cố ý nằm NGOÀI thư mục repo). Khoá này KHÔNG mở được shell: chỉ nhận "<ref>" hoặc "<ref> force".
#
# TỰ CẬP NHẬT: lấy deploy/deploy.sh từ CHÍNH commit sắp triển khai rồi chạy bản đó, nên sửa deploy.sh có hiệu lực ngay
# ở lần deploy tạo ra nó (không cần pull tay trên VPS). Không resolve được commit thì dùng bản đang checkout.
# Sửa CHÍNH file này thì phải cài lại tay:  cp deploy/ci-entry.sh ~/ci/entry.sh && chmod 700 ~/ci/entry.sh
set -euo pipefail

cmd="${SSH_ORIGINAL_COMMAND:-main}"
[[ "$cmd" =~ ^[A-Za-z0-9._/-]{1,100}( force)?$ ]] || { echo "tham số không hợp lệ" >&2; exit 2; }
[[ "$cmd" != -* ]] || exit 2
read -r ref force <<<"$cmd"

REPO="${REPO_DIR:-$HOME/medical-appointment-system}"
cd "$REPO"
git fetch -q --tags origin 2>/dev/null || echo "cảnh báo: git fetch lỗi, dùng dữ liệu cục bộ" >&2
target=$(git rev-parse --verify -q "origin/$ref^{commit}" || git rev-parse --verify -q "refs/tags/$ref^{commit}" || git rev-parse --verify -q "$ref^{commit}" || true)

mkdir -p "$HOME/ci" && tmp=$(mktemp "$HOME/ci/deploy.XXXXXX")
trap 'rm -f "$tmp"' EXIT
if [ -n "$target" ] && git show "$target:deploy/deploy.sh" > "$tmp" 2>/dev/null && [ -s "$tmp" ]; then
  echo "[entry] dùng deploy.sh của commit ${target:0:8}"
else
  echo "[entry] không lấy được deploy.sh từ '$ref', dùng bản đang checkout" >&2
  cp "$REPO/deploy/deploy.sh" "$tmp"
fi
bash -n "$tmp" || { echo "[entry] deploy.sh của commit này lỗi cú pháp, huỷ (chưa đổi gì)" >&2; exit 3; }
REPO_DIR="$REPO" bash "$tmp" "$ref" "${force:-}"
