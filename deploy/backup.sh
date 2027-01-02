#!/usr/bin/env bash
# Sao lưu CSDL và ảnh tải lên, giữ 7 bản. deploy.sh gọi ~/backups/backup.sh trước mỗi lần triển khai.
# Cài:  cp deploy/backup.sh ~/backups/backup.sh && chmod 700 ~/backups/backup.sh
set -euo pipefail
umask 077
DIR="$HOME/backups"
stamp=$(date +%Y%m%d-%H%M%S)
db=$(docker ps -q -f label=com.docker.compose.project=clinic-queue -f label=com.docker.compose.service=mysql)
api=$(docker ps -q -f label=com.docker.compose.project=clinic-queue -f label=com.docker.compose.service=api)
if [ -z "$db" ]; then
  # Đã từng có dữ liệu mà MySQL không chạy: dừng lại, đừng triển khai khi chưa sao lưu được
  if docker volume inspect clinic-queue_mysql_data >/dev/null 2>&1; then echo "MySQL không chạy, không sao lưu được" >&2; exit 1; fi
  echo "chưa cài lần nào, không có gì để sao lưu"; exit 0
fi
docker exec "$db" sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump -uroot --single-transaction --routines "$MYSQL_DATABASE"' | gzip > "$DIR/db-$stamp.sql.gz.tmp"
mv "$DIR/db-$stamp.sql.gz.tmp" "$DIR/db-$stamp.sql.gz"
[ -z "$api" ] || docker exec "$api" tar -C /app/build/public -cf - uploads | gzip > "$DIR/uploads-$stamp.tar.gz"
for kind in db uploads; do ls -1t "$DIR"/$kind-*.gz 2>/dev/null | tail -n +8 | xargs -r rm -f; done
echo "đã sao lưu $stamp"
