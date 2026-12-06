#!/usr/bin/env bash
# LỆNH CỐ ĐỊNH cho khoá SSH của CI (forced command trong ~/.ssh/authorized_keys). Cài tại ~/ci/entry.sh trên VPS.
# Khoá này KHÔNG mở được shell: chỉ chạy deploy.sh với tham số "<ref>" hoặc "<ref> force".
set -euo pipefail
cmd="${SSH_ORIGINAL_COMMAND:-main}"
[[ "$cmd" =~ ^[A-Za-z0-9._/-]{1,100}( force)?$ ]] || { echo "tham số không hợp lệ" >&2; exit 2; }
[[ "$cmd" != -* ]] || exit 2
read -r ref force <<<"$cmd"
exec "$HOME/medical-appointment-system/deploy/deploy.sh" "$ref" "${force:-}"
