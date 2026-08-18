'use client';

import React, { useMemo } from 'react';
import { Flame, CheckCircle2, TrendingUp, Award, Calendar } from 'lucide-react';
import { TaskItem } from '@/types';

interface StatsViewProps {
  tasks: TaskItem[];
  activityDots: Record<string, boolean>;
}

const STAT_CATEGORIES = [
  { label: 'Sức khỏe & Thể chất (Gym, Nước)', percent: 75, color: 'bg-emerald-500' },
  { label: 'Học tập & Trí tuệ (Đọc sách, Tiếng Anh)', percent: 90, color: 'bg-indigo-500' },
  { label: 'Công việc & Tập trung (Deep Work)', percent: 60, color: 'bg-blue-500' },
  { label: 'Nghỉ ngơi & Tinh thần (Ngủ sớm, Thiền)', percent: 85, color: 'bg-purple-500' },
];

export const StatsView = React.memo<StatsViewProps>(({ tasks, activityDots }) => {
  const { completedTasks, totalTasks, rate, totalActiveDays } = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const r = total > 0 ? Math.round((completed / total) * 100) : 0;
    const activeDays = Object.keys(activityDots).length;
    return { completedTasks: completed, totalTasks: total, rate: r, totalActiveDays: activeDays };
  }, [tasks, activityDots]);

  return (
    <div id="stats-view" className="w-full space-y-4 animate-in fade-in duration-300">
      {/* Top Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-indigo-50 dark:border-gray-700 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 text-amber-500 mb-2">
            <Flame className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Chuỗi ngày</span>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white">18 ngày</span>
          <span className="text-[11px] text-gray-400 mt-0.5">Kỷ lục liên tục 🔥</span>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-indigo-50 dark:border-gray-700 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 text-emerald-500 mb-2">
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Tỉ lệ hôm nay</span>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white">{rate}%</span>
          <span className="text-[11px] text-gray-400 mt-0.5">{completedTasks}/{totalTasks} công việc</span>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-indigo-50 dark:border-gray-700 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 text-indigo-500 mb-2">
            <Calendar className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Đã theo dõi</span>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white">{totalActiveDays} ngày</span>
          <span className="text-[11px] text-gray-400 mt-0.5">Trong năm 2026</span>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-indigo-50 dark:border-gray-700 shadow-xs flex flex-col">
          <div className="flex items-center gap-2 text-pink-500 mb-2">
            <Award className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Huy hiệu</span>
          </div>
          <span className="text-2xl font-black text-gray-900 dark:text-white">Bậc thầy 1%</span>
          <span className="text-[11px] text-gray-400 mt-0.5">Cấp độ 4</span>
        </div>
      </div>

      {/* Habits Progress Breakdown */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-5 border border-indigo-50 dark:border-gray-700 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              Phân bố thói quen theo danh mục
            </h3>
          </div>
        </div>

        <div className="space-y-3">
          {STAT_CATEGORIES.map((cat) => (
            <div key={cat.label} className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-gray-700 dark:text-gray-300">
                <span>{cat.label}</span>
                <span className="font-bold">{cat.percent}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className={`h-full ${cat.color} rounded-full transition-all duration-500`}
                  style={{ width: `${cat.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

StatsView.displayName = 'StatsView';
