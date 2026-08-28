-- ==============================================================================
-- MyCountdown Migration 0004: Glow-Up Hub, Weight Tracking & Daily Progress
-- Chạy đoạn mã SQL này trong Supabase Dashboard > SQL Editor
-- ==============================================================================

-- 1. Bảng master_categories (6 Trang Glow-Up & Personal Care kiểu Notion)
CREATE TABLE IF NOT EXISTS master_categories (
  id TEXT PRIMARY KEY,
  order_num INTEGER NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  icon TEXT DEFAULT '🌟',
  theme_color TEXT DEFAULT 'indigo',
  cover_gradient TEXT,
  cover_image TEXT,
  summary TEXT,
  notes TEXT,
  metric JSONB,
  subtasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  links JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Bảng weight_logs (Nhật ký theo dõi cân nặng & số đo)
CREATE TABLE IF NOT EXISTS weight_logs (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL, -- YYYY-MM-DD
  weight NUMERIC NOT NULL,
  waist NUMERIC,
  body_fat NUMERIC,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_weight_logs_date ON weight_logs(date);

-- 3. Bảng weight_profile (Hồ sơ & Mục tiêu cân nặng)
CREATE TABLE IF NOT EXISTS weight_profile (
  id TEXT PRIMARY KEY DEFAULT 'default_profile',
  start_weight NUMERIC NOT NULL DEFAULT 62.0,
  current_weight NUMERIC NOT NULL DEFAULT 57.0,
  target_weight NUMERIC NOT NULL DEFAULT 52.0,
  height_cm NUMERIC NOT NULL DEFAULT 165,
  start_date TEXT NOT NULL DEFAULT '2026-06-01',
  target_date TEXT NOT NULL DEFAULT '2026-12-24',
  unit TEXT NOT NULL DEFAULT 'kg',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Bảng daily_progress (Điểm tiến độ checklist theo ngày cho Recharts)
CREATE TABLE IF NOT EXISTS daily_progress (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL UNIQUE, -- YYYY-MM-DD
  day_label TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  rate NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_daily_progress_date ON daily_progress(date);

-- 5. Bổ sung các cột mới cho bảng goals (nếu chưa có)
ALTER TABLE goals ADD COLUMN IF NOT EXISTS start_date TEXT;
ALTER TABLE goals ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Phát triển bản thân';
ALTER TABLE goals ADD COLUMN IF NOT EXISTS color TEXT DEFAULT '#6366f1';

-- 6. Trigger tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS master_categories_updated_at ON master_categories;
CREATE TRIGGER master_categories_updated_at BEFORE UPDATE ON master_categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS weight_profile_updated_at ON weight_profile;
CREATE TRIGGER weight_profile_updated_at BEFORE UPDATE ON weight_profile
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 7. Kích hoạt Supabase Realtime cho các bảng mới (bỏ qua nếu đã tồn tại)
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE master_categories;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE weight_logs;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE weight_profile;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE daily_progress;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
END $$;

-- 8. Bảng ai_messages (Lưu lịch sử đàm thoại AI Assistant)
CREATE TABLE IF NOT EXISTS ai_messages (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  executed_actions JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_messages_created_at ON ai_messages(created_at DESC);
