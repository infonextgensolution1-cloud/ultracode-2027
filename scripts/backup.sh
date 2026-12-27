#!/usr/bin/env bash
# Nightly database + media backup for HostAfrica cron. Requires DB_* and MEDIA_ROOT in the environment.
# BACKUP_DIR must be outside public_html. Keeps 14 days.
set -euo pipefail
: "${DB_HOST:?}" "${DB_USER:?}" "${DB_PASSWORD:?}" "${DB_NAME:?}" "${MEDIA_ROOT:?}" "${BACKUP_DIR:?}"
umask 077
mkdir -p "$BACKUP_DIR"
stamp=$(date +%Y%m%d-%H%M%S)
MYSQL_PWD="$DB_PASSWORD" mysqldump --single-transaction --no-tablespaces -h "$DB_HOST" -P "${DB_PORT:-3306}" -u "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_DIR/db-$stamp.sql.gz"
if [ ! -d "$MEDIA_ROOT" ]; then
  echo "MEDIA_ROOT does not exist or is not a directory: $MEDIA_ROOT" >&2
  exit 1
fi
tar -czf "$BACKUP_DIR/media-$stamp.tar.gz" -C "$MEDIA_ROOT" .
find "$BACKUP_DIR" -type f \( -name 'db-*.sql.gz' -o -name 'media-*.tar.gz' \) -mtime +14 -delete
echo "Backup complete: $stamp"
