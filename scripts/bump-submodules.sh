#!/usr/bin/env bash
# Đưa con trỏ submodule (backend, frontend, chatbot) về commit mới nhất của nhánh mặc định trên GitHub.
# Chạy SAU KHI các PR của repo con đã merge vào main; nếu chạy trước, repo cha sẽ trỏ vào commit chưa có trên main.
#
#   bash scripts/bump-submodules.sh            # chỉ xem sẽ đổi gì
#   bash scripts/bump-submodules.sh --apply    # ghi con trỏ mới vào index (sau đó tự git commit)
#
# Chỉ đổi con trỏ trong index, KHÔNG đụng vào thư mục làm việc của repo con (an toàn khi đang sửa dở).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
apply=false; [ "${1:-}" = "--apply" ] && apply=true

for m in backend frontend chatbot; do
  if ! git -C "$m" rev-parse --git-dir >/dev/null 2>&1; then echo "⚠ $m: chưa khởi tạo (git submodule update --init $m)"; continue; fi
  git -C "$m" fetch -q origin
  remote=$(git -C "$m" rev-parse origin/HEAD)
  current=$(git ls-tree HEAD "$m" | awk '{print $3}')
  if [ "$remote" = "$current" ]; then echo "= $m: đã khớp ($remote)"; continue; fi
  ahead=$(git -C "$m" rev-list --count "$current..$remote" 2>/dev/null || echo "?")
  echo "→ $m: ${current:0:9} -> ${remote:0:9} (+$ahead commit)"
  $apply && git update-index --add --cacheinfo 160000,"$remote","$m"
done
$apply && echo "Đã ghi vào index. Xem: git diff --cached --submodule ; rồi git commit." || echo "(Thêm --apply để ghi.)"
