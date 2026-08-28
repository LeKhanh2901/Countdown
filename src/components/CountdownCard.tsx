import React from 'react';
import { Hourglass, Calendar, Flame, Clock, Target, Edit3, ChevronLeft, ChevronRight } from 'lucide-react';
import { CountdownStats, formatNumberWithDots } from '../utils/dateUtils';
import { Goal } from '../types';

interface CountdownCardProps {
  goal: Goal;
  stats: CountdownStats;
  onOpenGoalModal: () => void;
}

export const CountdownCard: React.FC<CountdownCardProps> = React.memo(({
  stats,
  onOpenGoalModal,
}) => {
  return (
    <div 
      id="countdown-card"
      className="relative w-full bg-white dark:bg-gray-800/90 rounded-3xl p-4 sm:p-8 shadow-xs border border-indigo-50/80 dark:border-gray-700/60 overflow-hidden transition-all duration-300 hover:shadow-md group"
    >
      {/* Decorative subtle background glow */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-indigo-100/50 dark:bg-indigo-900/20 rounded-full blur-3xl pointer-events-none" />

      {/* Edit goal quick button on hover */}
      <button
        onClick={onOpenGoalModal}
        className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-2 rounded-full bg-gray-50 dark:bg-gray-700/60 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-all active:scale-95"
        title="Chỉnh sửa mục tiêu & thời gian"
      >
        <Edit3 className="w-4 h-4" />
      </button>

      {/* Target badge */}
      <div className="flex justify-center items-center mb-1 sm:mb-2">
        <div 
          onClick={onOpenGoalModal}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-950/40 text-red-500 dark:text-red-400 font-semibold text-xs sm:text-sm tracking-tight cursor-pointer hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
        >
          <Target className="w-3.5 h-3.5" />
          <span>Còn lại</span>
        </div>
      </div>

      {/* Giant Main Countdown Display with Clean Chevron Accents */}
      <div 
        onClick={onOpenGoalModal}
        className="relative flex items-center justify-center gap-3 sm:gap-6 my-1 sm:my-2 cursor-pointer select-none group/num"
        title="Nhấp để thay đổi thời gian đếm ngược"
      >
        {/* Left Chevron Accent */}
        <ChevronLeft className="w-7 h-7 sm:w-9 sm:h-9 text-indigo-400 dark:text-indigo-400 stroke-[2.5] shrink-0 opacity-80 group-hover/num:-translate-x-1 transition-transform" />

        {/* Center Number & Label */}
        <div className="flex flex-col items-center">
          <span 
            suppressHydrationWarning 
            className="text-6xl sm:text-8xl md:text-9xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight leading-none drop-shadow-xs"
          >
            {stats.totalDays}
          </span>
          <span className="text-lg sm:text-2xl font-bold text-gray-700 dark:text-gray-300 mt-1">
            ngày
          </span>
        </div>

        {/* Right Chevron Accent */}
        <ChevronRight className="w-7 h-7 sm:w-9 sm:h-9 text-indigo-400 dark:text-indigo-400 stroke-[2.5] shrink-0 opacity-80 group-hover/num:translate-x-1 transition-transform" />
      </div>

      {/* 4 Summary Stat Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mt-4 sm:mt-6">
        {/* Months */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2.5 sm:py-2.5 sm:px-3 rounded-2xl bg-slate-50 dark:bg-gray-700/40 border border-slate-100 dark:border-gray-700/60 transition-transform hover:scale-[1.02]">
          <Hourglass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500 shrink-0" />
          <div className="flex items-baseline gap-1 truncate">
            <span suppressHydrationWarning className="font-extrabold text-xs sm:text-base text-gray-900 dark:text-white">
              {stats.months}
            </span>
            <span className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium">
              tháng
            </span>
          </div>
        </div>

        {/* Weeks */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2.5 sm:py-2.5 sm:px-3 rounded-2xl bg-slate-50 dark:bg-gray-700/40 border border-slate-100 dark:border-gray-700/60 transition-transform hover:scale-[1.02]">
          <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-500 shrink-0" />
          <div className="flex items-baseline gap-1 truncate">
            <span suppressHydrationWarning className="font-extrabold text-xs sm:text-base text-gray-900 dark:text-white">
              {stats.weeks}
            </span>
            <span className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium">
              tuần
            </span>
          </div>
        </div>

        {/* Hours */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2.5 sm:py-2.5 sm:px-3 rounded-2xl bg-slate-50 dark:bg-gray-700/40 border border-slate-100 dark:border-gray-700/60 transition-transform hover:scale-[1.02]">
          <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
          <div className="flex items-baseline gap-1 truncate">
            <span suppressHydrationWarning className="font-extrabold text-xs sm:text-base text-gray-900 dark:text-white">
              {formatNumberWithDots(stats.hours)}
            </span>
            <span className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium">
              giờ
            </span>
          </div>
        </div>

        {/* Minutes */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-2.5 sm:py-2.5 sm:px-3 rounded-2xl bg-slate-50 dark:bg-gray-700/40 border border-slate-100 dark:border-gray-700/60 transition-transform hover:scale-[1.02]">
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-400 shrink-0" />
          <div className="flex items-baseline gap-1 truncate">
            <span suppressHydrationWarning className="font-extrabold text-xs sm:text-base text-gray-900 dark:text-white">
              {formatNumberWithDots(stats.minutes)}
            </span>
            <span className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-400 font-medium">
              phút
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});

CountdownCard.displayName = 'CountdownCard';
