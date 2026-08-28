#!/bin/bash
# Script để chạy migration SQL vào Supabase
# Yêu cầu: psql hoặc node với pg package

# Lấy Postgres password từ arg $1 hoặc env
PGPASSWORD="${1:-$SUPABASE_DB_PASSWORD}"
if [ -z "$PGPASSWORD" ]; then
  echo "❌ Vui lòng truyền Postgres password: ./run_migration.sh <password>"
  echo ""
  echo "📋 Lấy password tại: https://supabase.com/dashboard/project/tdirdhxeuihaxajwsxkp/settings/database"
  echo "   > Section 'Connection string' > chọn tab 'URI'"
  exit 1
fi

export PGPASSWORD="$PGPASSWORD"

SQL_FILE="$(dirname "$0")/supabase/migrations/0004_glowup_and_weight_tables.sql"

echo "🚀 Đang chạy migration: $SQL_FILE"

psql "postgresql://postgres.tdirdhxeuihaxajwsxkp:${PGPASSWORD}@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require" -f "$SQL_FILE"

if [ $? -eq 0 ]; then
  echo "✅ Migration thành công!"
  echo ""
  echo "🌱 Đang seed dữ liệu..."
  node --env-file=.env src/scripts/seed_supabase.js
else
  echo "❌ Migration thất bại. Kiểm tra lại password."
fi
