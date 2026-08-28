-- ==============================================================================
-- FIX ROW LEVEL SECURITY (RLS) FOR SUPABASE TABLES
-- Chạy đoạn mã này trong Supabase Dashboard > SQL Editor > Run
-- ==============================================================================

-- 1. Tắt RLS hoặc mở quyền toàn quyền cho các bảng để Client (Anon Key) đọc/ghi được
ALTER TABLE master_categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE weight_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE weight_profile DISABLE ROW LEVEL SECURITY;
ALTER TABLE daily_progress DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS ai_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS goals DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS tasks DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS notifications DISABLE ROW LEVEL SECURITY;

-- Hoặc nếu muốn bật RLS thì tạo Policy công khai:
ALTER TABLE master_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public for master_categories" ON master_categories;
CREATE POLICY "Allow public for master_categories" ON master_categories FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

ALTER TABLE weight_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public for weight_logs" ON weight_logs;
CREATE POLICY "Allow public for weight_logs" ON weight_logs FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

ALTER TABLE weight_profile ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public for weight_profile" ON weight_profile;
CREATE POLICY "Allow public for weight_profile" ON weight_profile FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

ALTER TABLE daily_progress ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public for daily_progress" ON daily_progress;
CREATE POLICY "Allow public for daily_progress" ON daily_progress FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

ALTER TABLE IF EXISTS ai_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public for ai_messages" ON ai_messages;
CREATE POLICY "Allow public for ai_messages" ON ai_messages FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
