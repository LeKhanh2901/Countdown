import { Goal } from '@/types';

// Default fallback goal (used while Supabase data is loading)
export const defaultGoal: Goal = {
  id: 'goal_tet_2027',
  title: 'Tết Nguyên Đán 2027',
  targetDate: '2027-02-06T00:00:00+07:00',
  startDate: '2026-01-01',
  quote: '"Mỗi ngày tốt hơn 1% — sau 1 năm bạn sẽ tốt hơn 37 lần."',
  category: 'Phát triển bản thân',
  icon: '🧧',
  color: '#6366f1',
};

export const defaultQuotes = [
  '"Không phải còn bao lâu, mà là bạn đã đi được bao xa."',
  '"Mỗi ngày tốt hơn 1% — sau 1 năm bạn sẽ tốt hơn 37 lần."',
  '"Kỷ luật là cầu nối giữa mục tiêu và thành tựu."',
  '"Bắt đầu từ nơi bạn đứng. Sử dụng những gì bạn có. Làm những gì bạn có thể."',
  '"Thời gian tốt nhất để trồng cây là 20 năm trước. Thời gian tốt thứ hai là ngay bây giờ."',
];
