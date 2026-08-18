'use client';

import React, { useMemo } from 'react';
import { Plus, Calendar } from 'lucide-react';
import { Goal } from '@/types';
import { calculateCountdown } from '@/utils/dateUtils';

interface GoalsViewProps {
  currentGoal: Goal;
  onSelectMainGoal: (goal: Goal) => void;
  onOpenNewGoalModal: () => void;
}

const SAMPLE_GOALS: Goal[] = [
  {
    id: 'goal_new_year_2027',
    title: 'Tết Dương Lịch 2027 🎆',
    targetDate: '2027-01-01T00:00:00',
    icon: '🎆',
    category: 'Sự kiện',
  },
  {
    id: 'goal_tet_ta_2027',
    title: 'Tết Nguyên Đán 2027 (Đinh Mùi) 🧧',
    targetDate: '2027-02-06T00:00:00',
    icon: '🧧',
    category: 'Lễ hội',
  },
  {
    id: 'goal_ielts',
    title: 'Kỳ thi IELTS 7.5 Target 🎓',
    targetDate: '2026-11-15T08:00:00',
    icon: '🎓',
    category: 'Học tập',
  },
];

export const GoalsView = React.memo<GoalsViewProps>(({
  currentGoal,
  onSelectMainGoal,
  onOpenNewGoalModal,
}) => {
  const sampleGoals = useMemo(() => [currentGoal, ...SAMPLE_GOALS], [currentGoal]);

  const goalsWithStats = useMemo(() => {
    const now = new Date();
    return sampleGoals.map((g) => ({ goal: g, stats: calculateCountdown(g.targetDate, now) }));
  }, [sampleGoals]);

  return (
    <div id="goals-view" className="w-full space-y-4 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-900 dark:text-white">
            Danh sách mục tiêu & Sự kiện
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Chọn mục tiêu để hiển thị chính trên đồng hồ đếm ngược
          </p>
        </div>

        <button
          onClick={onOpenNewGoalModal}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tạo mục tiêu</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {goalsWithStats.map(({ goal: g, stats }) => {
          const isSelected = g.id === currentGoal.id;

          return (
            <div
              key={g.id}
              onClick={() => onSelectMainGoal(g)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-600/80 ring-2 ring-indigo-500/20'
                  : 'bg-white dark:bg-gray-800 border-slate-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-600'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{g.icon || '🎯'}</span>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                      {g.title}
                    </h3>
                    <span className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3" />
                      {g.targetDate.split('T')[0]}
                    </span>
                  </div>
                </div>

                {isSelected && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-indigo-600 text-white">
                    Đang hiển thị
                  </span>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-gray-700/60 flex items-baseline justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-400">Còn lại:</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                    {stats.totalDays}
                  </span>
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                    ngày
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

GoalsView.displayName = 'GoalsView';
