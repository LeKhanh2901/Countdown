-- Simplify schema for single-user (no auth)
-- Run this in Supabase Dashboard > SQL Editor

-- Drop old tables (if exist from migration 0001)
DROP TABLE IF EXISTS push_subscriptions CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS goals CASCADE;

-- ============================================
-- 1. GOALS (single user, no auth)
-- ============================================
CREATE TABLE goals (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT 'Còn lại',
  target_date TIMESTAMPTZ NOT NULL,
  quote TEXT,
  icon TEXT DEFAULT '🎯',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- 2. TASKS (daily + master)
-- ============================================
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  time TEXT,
  date TEXT,
  icon TEXT DEFAULT '✨',
  category TEXT DEFAULT 'Hàng ngày',
  is_master BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_tasks_date ON tasks(date);
CREATE INDEX idx_tasks_is_master ON tasks(is_master);

-- ============================================
-- 3. NOTIFICATIONS
-- ============================================
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_read ON notifications(read);

-- ============================================
-- 4. PUSH_SUBSCRIPTIONS (no user_id)
-- ============================================
CREATE TABLE push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint TEXT NOT NULL UNIQUE,
  keys JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================
-- 5. No RLS (single user)
-- ============================================
-- No Row Level Security needed - single user app

-- ============================================
-- 6. Updated_at trigger
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER goals_updated_at BEFORE UPDATE ON goals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tasks_updated_at BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- 7. Realtime
-- ============================================
ALTER PUBLICATION supabase_realtime ADD TABLE goals;
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- ============================================
-- 8. SEED DATA
-- ============================================

-- Goal: Tết Nguyên Đán 2027 (06/02/2027)
INSERT INTO goals (id, title, target_date, quote, icon) VALUES
  ('goal_tet_2027', 'Tết Nguyên Đán 2027', '2027-02-06T00:00:00+07:00', '"Mỗi ngày tốt hơn 1% — sau 1 năm bạn sẽ tốt hơn 37 lần."', '🧧');

-- Daily tasks (sample for today)
INSERT INTO tasks (id, title, completed, time, date, icon, category, is_master, created_at) VALUES
  ('task_1', 'Tập thể dục 30 phút', false, '06:00', '2026-08-18', '🏋️', 'Sức khỏe', false, now()),
  ('task_2', 'Đọc sách 30 phút', true, '07:00', '2026-08-18', '📖', 'Học tập', false, now()),
  ('task_3', 'Uống 2 lít nước', false, 'Cả ngày', '2026-08-18', '💧', 'Sức khỏe', false, now()),
  ('task_4', 'Làm việc deep work 2 tiếng', false, '09:00', '2026-08-18', '💻', 'Công việc', false, now()),
  ('task_5', 'Học tiếng Anh 30 phút', false, '20:00', '2026-08-18', '🇬🇧', 'Học tập', false, now());

-- Master tasks (long-term goals)
INSERT INTO tasks (id, title, completed, time, date, icon, category, is_master, created_at) VALUES
  ('master_1', 'Đạt chứng chỉ IELTS 7.5', false, 'Quý 4/2026', NULL, '🎯', 'Học tập', true, now()),
  ('master_2', 'Đọc 12 cuốn sách trong năm', false, 'Năm 2026', NULL, '📚', 'Học tập', true, now()),
  ('master_3', 'Tập gym đều đặn 4 buổi/tuần', false, 'Liên tục', NULL, '🏋️', 'Sức khỏe', true, now()),
  ('master_4', 'Tiết kiệm 100 triệu', false, 'Cuối năm', NULL, '💰', 'Tài chính', true, now()),
  ('master_5', 'Học lập trình Next.js nâng cao', true, 'Quý 3/2026', NULL, '💻', 'Công việc', true, now());

-- Sample notifications
INSERT INTO notifications (id, type, title, message, read, created_at) VALUES
  ('n1', 'reminder', 'Nhắc nhở công việc', 'Bạn có 3 công việc chưa hoàn thành hôm nay. Đừng bỏ cuộc!', false, now() - interval '2 minutes'),
  ('n2', 'streak', 'Chuỗi 7 ngày! 🔥', 'Bạn đã hoàn thành checklist 7 ngày liên tiếp. Tiếp tục phát huy!', false, now() - interval '1 hour'),
  ('n3', 'achievement', 'Thành tích mới! 🏆', 'Bạn đã hoàn thành 50 công việc trong tháng này. Xuất sắc!', false, now() - interval '3 hours'),
  ('n4', 'goal', 'Mục tiêu sắp đến hạn', 'Tết Nguyên Đán 2027 còn khoảng 5 tháng nữa. Chuẩn bị gì chưa?', true, now() - interval '1 day'),
  ('n5', 'info', 'Chào mừng bạn!', 'Hãy bắt đầu xây dựng thói quen tốt mỗi ngày. Mỗi ngày tốt hơn 1%!', true, now() - interval '2 days');
