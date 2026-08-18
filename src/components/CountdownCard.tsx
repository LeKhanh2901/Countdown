'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Hourglass, Calendar, Flame, Clock, Target, Edit3, ChevronRight } from 'lucide-react';
import { calculateCountdown, formatNumberWithDots } from '@/utils/dateUtils';
import { Goal } from '@/types';

interface CountdownCardProps {
  goal: Goal;
  onOpenGoalModal: () => void;
}

export const CountdownCard: React.FC<CountdownCardProps> = React.memo(({
  goal,
  onOpenGoalModal,
}) => {
  // Isolate ticking state inside CountdownCard so only this component re-renders
  // Tick every 60s since we don't display seconds (reduces re-renders by 60x)
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Memoize countdown stats - only recompute when goal.targetDate or now changes
  const stats = useMemo(() => calculateCountdown(goal.targetDate, now), [goal.targetDate, now]);

  return (
    <div 
      id="countdown-card"
      className="relative w-full bg-white dark:bg-gray-800/90 rounded-3xl p-6 sm:p-8 shadow-sm border border-indigo-50/80 dark:border-gray-700/60 overflow-hidden transition-all duration-300 hover:shadow-md group"
    >
      {/* Decorative subtle background glow */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-indigo-100/50 dark:bg-indigo-900/20 rounded-full blur-3xl pointer-events-none" />

      {/* Edit goal quick button on hover */}
      <button
        onClick={onOpenGoalModal}
        className="absolute top-4 right-4 p-2 rounded-full bg-gray-50 dark:bg-gray-700/60 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 opacity-0 group-hover:opacity-100 transition-all active:scale-95"
        title="Chỉnh sửa mục tiêu & thời gian"
      >
        <Edit3 className="w-4 h-4" />
      </button>

      {/* Target badge */}
      <div className="flex justify-center items-center mb-2">
        <div 
          onClick={onOpenGoalModal}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-950/40 text-red-500 dark:text-red-400 font-semibold text-xs sm:text-sm tracking-tight cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
        >
          <Target className="w-3.5 h-3.5" />
          <span>{goal.title ? `${goal.title}` : 'Còn lại'}</span>
        </div>
      </div>

      {/* Giant Main Countdown Display with Arrows */}
      <div 
        onClick={onOpenGoalModal}
        className="relative flex items-center justify-center gap-2 sm:gap-4 my-2 cursor-pointer select-none"
        title="Nhấp để thay đổi thời gian đếm ngược"
      >
        {/* Left Arrow */}
        <ChevronRight className="w-10 h-10 sm:w-12 sm:h-12 text-indigo-300 dark:text-indigo-400/60 rotate-180 shrink-0" strokeWidth={3} />

        {/* Center Number & Label */}
        <div className="flex flex-col items-center">
          <span className="text-6xl sm:text-8xl md:text-9xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight leading-none drop-shadow-xs">
            {stats.totalDays}
          </span>
          <span className="text-lg sm:text-2xl font-bold text-gray-700 dark:text-gray-300 mt-1">
            ngày
          </span>
        </div>

        {/* Right Arrow */}
        <ChevronRight className="w-10 h-10 sm:w-12 sm:h-12 text-indigo-300 dark:text-indigo-400/60 shrink-0" strokeWidth={3} />
      </div>

      {/* 4 Summary Stat Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mt-6">
        {/* Months */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-2xl bg-slate-50 dark:bg-gray-700/40 border border-slate-100 dark:border-gray-700/60 transition-transform hover:scale-[1.02]">
          <Hourglass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500 shrink-0 mb-0.5 sm:mb-0 sm:mr-0" />
          <div className="flex items-baseline gap-1">
            <span className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white">
              {stats.months}
            </span>
            <span className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium shrink-0">
              tháng
            </span>
          </div>
        </div>

        {/* Weeks */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-2xl bg-slate-50 dark:bg-gray-700/40 border border-slate-100 dark:border-gray-700/60 transition-transform hover:scale-[1.02]">
          <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-500 shrink-0 mb-0.5 sm:mb-0 sm:mr-0" />
          <div className="flex items-baseline gap-1">
            <span className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white">
              {stats.weeks}
            </span>
            <span className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium shrink-0">
              tuần
            </span>
          </div>
        </div>

        {/* Hours */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-2xl bg-slate-50 dark:bg-gray-700/40 border border-slate-100 dark:border-gray-700/60 transition-transform hover:scale-[1.02]">
          <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0 mb-0.5 sm:mb-0 sm:mr-0" />
          <div className="flex items-baseline gap-1">
            <span className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white">
              {formatNumberWithDots(stats.hours)}
            </span>
            <span className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium shrink-0">
              giờ
            </span>
          </div>
        </div>

        {/* Minutes */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-2xl bg-slate-50 dark:bg-gray-700/40 border border-slate-100 dark:border-gray-700/60 transition-transform hover:scale-[1.02]">
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-400 shrink-0 mb-0.5 sm:mb-0 sm:mr-0" />
          <div className="flex items-baseline gap-1">
            <span className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white">
              {formatNumberWithDots(stats.minutes)}
            </span>
            <span className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium shrink-0">
              phút
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});
CountdownCard.displayName = 'CountdownCard';
