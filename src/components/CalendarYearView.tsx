'use client';

import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMonthDays, CalendarDay } from '@/utils/dateUtils';

const MONTH_NAMES = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
];

interface CalendarYearViewProps {
  currentYear: number;
  currentMonth: number;
  onSelectMonth: (monthIndex: number) => void;
  onChangeYear: (offset: number) => void;
  activityDots: Record<string, boolean>;
}

export const CalendarYearView: React.FC<CalendarYearViewProps> = React.memo(({
  currentYear,
  currentMonth,
  onSelectMonth,
  onChangeYear,
  activityDots,
}) => {
  // Memoize all 12 months' days - only recompute when year changes
  const allMonthsDays = useMemo(() => {
    return MONTH_NAMES.map((_, mIdx) =>
      getMonthDays(currentYear, mIdx).filter((d) => d.isCurrentMonth)
    );
  }, [currentYear]);

  return (
    <div id="calendar-year-view" className="w-full select-none">
      {/* Year Navigation Header */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm sm:text-base font-bold text-gray-900 dark:text-white tracking-tight">
          Năm {currentYear}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onChangeYear(-1)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
            title="Năm trước"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          </button>
          <button
            onClick={() => onChangeYear(1)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
            title="Năm sau"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* 12 Months Grid (3 columns x 4 rows) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        {MONTH_NAMES.map((mName, mIdx) => {
          const isCurrent = mIdx === currentMonth;
          const miniDays = allMonthsDays[mIdx];

          return (
            <div
              key={mName}
              onClick={() => onSelectMonth(mIdx)}
              className={`p-2 rounded-xl transition-all cursor-pointer border ${
                isCurrent
                  ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-600/80 ring-1 ring-indigo-400/40 shadow-xs'
                  : 'bg-slate-50/50 dark:bg-gray-800/40 border-slate-100 dark:border-gray-700/50 hover:bg-slate-100 dark:hover:bg-gray-700/60'
              }`}
            >
              <div className={`text-xs font-bold text-center mb-1.5 ${
                isCurrent ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : 'text-gray-700 dark:text-gray-300'
              }`}>
                {mName}
              </div>

              {/* Mini dots matrix */}
              <div className="grid grid-cols-7 gap-0.5 justify-items-center">
                {miniDays.map((d: CalendarDay, dIdx: number) => {
                  const hasActivity = activityDots[d.dateString];
                  return (
                    <span
                      key={`${d.dateString}-${dIdx}`}
                      className={`w-1 h-1 rounded-full ${
                        hasActivity
                          ? 'bg-indigo-600 dark:bg-indigo-400'
                          : d.isCurrentMonth
                          ? 'bg-gray-300 dark:bg-gray-600'
                          : 'bg-transparent'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
CalendarYearView.displayName = 'CalendarYearView';
