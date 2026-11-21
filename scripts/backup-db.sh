#!/usr/bin/env bash
# ==============================================================================
# Database Backup Script for Gloria E-Learning Platform
# ==============================================================================
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +'%Y%m%d_%H%M%S')"
BACKUP_FILE="${BACKUP_DIR}/gloria_backup_${TIMESTAMP}.sql"

mkdir -p "${BACKUP_DIR}"

# Source environment variables if .env exists
if [ -f .env ]; then
  # Export non-comment lines
  export $(grep -v '^#' .env | xargs -0) || true
fi

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-3306}"
DB_USER="${DB_USER:-root}"
DB_NAME="${DB_NAME:-elearning_studio}"

echo "==> Starting database backup of '${DB_NAME}' from ${DB_HOST}:${DB_PORT}..."

if [ -n "${DB_PASSWORD:-}" ]; then
  mysqldump -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" -p"${DB_PASSWORD}" \
    --single-transaction --quick --routines --triggers "${DB_NAME}" > "${BACKUP_FILE}"
else
  mysqldump -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USER}" \
    --single-transaction --quick --routines --triggers "${DB_NAME}" > "${BACKUP_FILE}"
fi

# Gzip archive
gzip -f "${BACKUP_FILE}"
echo "==> Backup completed successfully: ${BACKUP_FILE}.gz"

# Retain only last 14 days of backups
find "${BACKUP_DIR}" -name "gloria_backup_*.sql.gz" -type f -mtime +14 -delete || true
echo "==> Retention cleanup complete."

