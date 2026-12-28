#!/bin/sh
# Daily database backup. Needs mongodump (MongoDB Database Tools) and MONGODB_URI.
set -eu
: "${MONGODB_URI:?Set MONGODB_URI}"
DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$DIR"
mongodump --uri="$MONGODB_URI" --gzip --archive="$DIR/db-$(date +%F).gz"
find "$DIR" -name 'db-*.gz' -mtime +14 -delete
# Restore: mongorestore --uri="$MONGODB_URI" --gzip --archive=db-YYYY-MM-DD.gz --drop
