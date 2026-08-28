import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMonthDays, CalendarDay } from '../utils/dateUtils';

interface CalendarMonthViewProps {
  currentYear: number;
  currentMonth: number; // 0-based
  selectedDateStr: string;
  onSelectDate: (dateStr: string) => void;
  onChangeMonth: (offset: number) => void;
  onGoToday: () => void;
  activityDots: Record<string, boolean>;
}

export const CalendarMonthView: React.FC<CalendarMonthViewProps> = React.memo(({
  currentYear,
  currentMonth,
  selectedDateStr,
  onSelectDate,
  onChangeMonth,
  onGoToday,
  activityDots,
}) => {
  const days = useMemo(() => getMonthDays(currentYear, currentMonth), [currentYear, currentMonth]);
  const weekDays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  return (
    <div id="calendar-month-view" className="w-full select-none">
      {/* Month Navigation Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onChangeMonth(-1)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors active:scale-95 text-base font-semibold"
            title="Tháng trước"
          >
            <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
          </button>

          <span className="text-sm sm:text-base font-bold text-gray-900 dark:text-white px-1 tracking-tight">
            Tháng {currentMonth + 1}, {currentYear}
          </span>

          <button
            onClick={() => onChangeMonth(1)}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors active:scale-95 text-base font-semibold"
            title="Tháng sau"
          >
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Today quick button */}
        <button
          onClick={onGoToday}
          className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
        >
          Hôm nay
        </button>
      </div>

      {/* Days of week header */}
      <div className="grid grid-cols-7 gap-1 text-center mb-2">
        {weekDays.map((wd, index) => (
          <div
            key={wd}
            className={`text-xs font-bold py-1 ${
              index === 6 ? 'text-red-500 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Days Matrix */}
      <div className="grid grid-cols-7 gap-y-1.5 sm:gap-y-2 gap-x-0.5 sm:gap-x-1 text-center">
        {days.map((day: CalendarDay, index: number) => {
          const isSelected = day.dateString === selectedDateStr;
          const hasDot = activityDots[day.dateString];

          let textStyle = 'text-gray-800 dark:text-gray-200';
          if (!day.isCurrentMonth) {
            textStyle = 'text-gray-300 dark:text-gray-600';
          } else if (day.isSunday) {
            textStyle = 'text-red-500 dark:text-red-400 font-semibold';
          }

          let circleStyle = `hover:bg-slate-100 dark:hover:bg-gray-800 ${textStyle}`;
          if (isSelected) {
            circleStyle = day.isToday
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/40 ring-2 ring-indigo-400 dark:ring-indigo-300 ring-offset-2 ring-offset-white dark:ring-offset-gray-800 scale-105 font-bold'
              : 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30 scale-105 font-bold';
          } else if (day.isToday) {
            circleStyle = 'bg-indigo-50/90 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-black border-2 border-indigo-600 dark:border-indigo-400 shadow-xs hover:bg-indigo-100 dark:hover:bg-indigo-900/60 scale-102';
          }

          return (
            <div
              key={`${day.dateString}-${index}`}
              onClick={() => onSelectDate(day.dateString)}
              className="flex flex-col items-center justify-center cursor-pointer group py-0.5 relative"
              title={day.isToday ? `Hôm nay (${day.dateString})` : day.dateString}
            >
              <div
                className={`relative w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs sm:text-sm transition-all duration-200 ${circleStyle}`}
              >
                {day.dayNumber}

                {/* Today tiny indicator dot on top right if not selected */}
                {day.isToday && !isSelected && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 border border-white dark:border-gray-800" />
                )}
              </div>

              {/* Habit / Completed task dot indicator */}
              <div className="h-1 flex items-center justify-center mt-0.5">
                {hasDot ? (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-indigo-600 dark:bg-indigo-400' : 'bg-blue-500 dark:bg-blue-400'
                    }`}
                  />
                ) : (
                  <span className="w-1.5 h-1.5 opacity-0" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Calendar Legend / Info Footer */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-gray-700/60 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 px-1">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-indigo-600 dark:border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 inline-block" />
            <span>Hôm nay</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500 dark:bg-blue-400 inline-block" />
            <span>Đã làm việc</span>
          </div>
        </div>

        <span className="text-[10px] text-gray-400 dark:text-gray-500 hidden sm:inline">
          Nhấp ngày để xem & thêm việc
        </span>
      </div>
    </div>
  );
});

CalendarMonthView.displayName = 'CalendarMonthView';
