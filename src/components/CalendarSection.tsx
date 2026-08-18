'use client';

import React from 'react';
import { ViewMode } from '@/types';
import { CalendarMonthView } from './CalendarMonthView';
import { CalendarYearView } from './CalendarYearView';

interface CalendarSectionProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  currentYear: number;
  currentMonth: number;
  selectedDateStr: string;
  onSelectDate: (dateStr: string) => void;
  onChangeMonth: (offset: number) => void;
  onChangeYear: (offset: number) => void;
  onGoToday: () => void;
  onSelectMonth: (monthIndex: number) => void;
  activityDots: Record<string, boolean>;
}

export const CalendarSection: React.FC<CalendarSectionProps> = React.memo(({
  viewMode,
  onChangeViewMode,
  currentYear,
  currentMonth,
  selectedDateStr,
  onSelectDate,
  onChangeMonth,
  onChangeYear,
  onGoToday,
  onSelectMonth,
  activityDots,
}) => {
  return (
    <div className="w-full">
      {/* View Switcher Pill Toggle: [ Tháng ] [ Năm ] */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
          Xem theo
        </span>
        <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-gray-800 border border-slate-200/70 dark:border-gray-700/70">
          <button
            onClick={() => onChangeViewMode('month')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
              viewMode === 'month'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Tháng
          </button>
          <button
            onClick={() => onChangeViewMode('year')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
              viewMode === 'year'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Năm
          </button>
        </div>
      </div>

      {/* PC Layout: Month View on Left and Year View on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main Month View */}
        <div className={`${viewMode === 'year' ? 'lg:col-span-6' : 'lg:col-span-7'} bg-white dark:bg-gray-800/90 rounded-3xl p-5 sm:p-6 shadow-sm border border-indigo-50/80 dark:border-gray-700/60 transition-all`}>
          <CalendarMonthView
            currentYear={currentYear}
            currentMonth={currentMonth}
            selectedDateStr={selectedDateStr}
            onSelectDate={onSelectDate}
            onChangeMonth={onChangeMonth}
            onGoToday={onGoToday}
            activityDots={activityDots}
          />
        </div>

        {/* Year View Overview */}
        <div className={`${viewMode === 'year' ? 'lg:col-span-6' : 'lg:col-span-5'} bg-white dark:bg-gray-800/90 rounded-3xl p-5 sm:p-6 shadow-sm border border-indigo-50/80 dark:border-gray-700/60 transition-all`}>
          <CalendarYearView
            currentYear={currentYear}
            currentMonth={currentMonth}
            onSelectMonth={onSelectMonth}
            onChangeYear={onChangeYear}
            activityDots={activityDots}
          />
        </div>
      </div>
    </div>
  );
});
CalendarSection.displayName = 'CalendarSection';
