import React, { useState, useMemo } from 'react';
import {
  Bar,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  X,
  BarChart3,
} from 'lucide-react';
import { DailyChecklistProgressPoint, TaskItem, MasterCategoryItem } from '../../types';

interface DailyProgressChartModalProps {
  isOpen: boolean;
  onClose: () => void;
  dailyProgressData: DailyChecklistProgressPoint[];
  tasks?: TaskItem[];
  masterCategories: MasterCategoryItem[];
  activityDots?: Record<string, boolean>;
}

const CATEGORY_COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6'];

export const DailyProgressChartModal: React.FC<DailyProgressChartModalProps> = ({
  isOpen,
  onClose,
  dailyProgressData,
  masterCategories,
  activityDots = {},
}) => {
  const [viewScope, setViewScope] = useState<'7d' | '14d' | '30d' | 'all'>('30d');

  // Filter progress data by scope
  const chartData = useMemo(() => {
    if (viewScope === 'all') return dailyProgressData;
    const sliceCount = viewScope === '7d' ? 7 : viewScope === '14d' ? 14 : 30;
    return dailyProgressData.slice(-sliceCount);
  }, [dailyProgressData, viewScope]);

  // Compute minimum width for horizontal scroll
  const chartMinWidth = useMemo(() => {
    if (viewScope === '7d') return Math.max(500, chartData.length * 56);
    if (viewScope === '14d') return Math.max(760, chartData.length * 48);
    if (viewScope === '30d') return Math.max(1020, chartData.length * 38);
    return Math.max(1200, chartData.length * 32);
  }, [viewScope, chartData.length]);

  // Overall calculations
  const totalCompletedInPeriod = chartData.reduce((acc, curr) => acc + curr.completed, 0);
  const totalTasksInPeriod = chartData.reduce((acc, curr) => acc + curr.total, 0);
  const averageRate =
    totalTasksInPeriod > 0 ? Math.round((totalCompletedInPeriod / totalTasksInPeriod) * 100) : 0;
  const perfectDaysCount = chartData.filter((d) => d.rate >= 100).length;

  // Category completion breakdown for Pie Chart
  const categoryBreakdownData = useMemo(() => {
    return masterCategories.map((cat, index) => {
      const total = cat.subtasks.length;
      const completed = cat.subtasks.filter((s) => s.completed).length;
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
      return {
        name: cat.title.replace(/^\d+\.\s*/, ''),
        fullName: cat.title,
        completed,
        total,
        rate,
        color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
      };
    });
  }, [masterCategories]);

  // Real consecutive streak calculation from activityDots
  const currentStreak = useMemo(() => {
    if (!activityDots) return 0;
    let streak = 0;
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const todayStr = `${y}-${m}-${d}`;

    const checkDate = new Date(now);
    if (!activityDots[todayStr]) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const cy = checkDate.getFullYear();
      const cm = String(checkDate.getMonth() + 1).padStart(2, '0');
      const cd = String(checkDate.getDate()).padStart(2, '0');
      const dateKey = `${cy}-${cm}-${cd}`;

      if (activityDots[dateKey]) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  }, [activityDots]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div className="bg-white dark:bg-gray-900 w-full max-w-5xl max-h-[94vh] rounded-[28px] shadow-2xl border border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden animate-scaleUp">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                <span>📊 Biểu đồ Tiến độ Checklist Toàn màn hình</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                  Phóng to
                </span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Phóng to rõ nét biểu đồ cột & đường xu hướng kỷ luật thực hiện mục tiêu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-2xl text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title="Đóng cửa sổ"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto max-h-[calc(94vh-80px)]">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
            <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-gray-800/80 border border-indigo-100 dark:border-gray-700">
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">Tỉ lệ hoàn thành TB</span>
              <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">
                {averageRate}%
              </div>
              <span className="text-[10px] text-gray-400">{totalCompletedInPeriod}/{totalTasksInPeriod} việc đã làm</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-gray-800/80 border border-emerald-100 dark:border-gray-700">
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">Ngày đạt 100%</span>
              <div className="text-2xl font-black text-emerald-500 mt-1">
                {perfectDaysCount} <span className="text-xs font-normal text-gray-500">ngày</span>
              </div>
              <span className="text-[10px] text-emerald-500 font-bold">Xuất sắc hoàn thành ✨</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-gray-800/80 border border-amber-100 dark:border-gray-700">
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase">Chuỗi ngày liên tục</span>
              <div className="text-2xl font-black text-amber-500 mt-1">
                {currentStreak} <span className="text-xs font-normal text-gray-500">ngày</span>
              </div>
              <span className="text-[10px] text-amber-500">
                {currentStreak > 0 ? 'Kỷ luật không gián đoạn 🔥' : 'Bắt đầu ngay hôm nay!'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-pink-50/50 dark:bg-gray-800/80 border border-pink-100 dark:border-gray-700">
              <span className="text-[11px] font-bold text-pink-600 dark:text-pink-400 uppercase">Việc Glow-Up 6 Hub</span>
              <div className="text-2xl font-black text-pink-600 dark:text-pink-400 mt-1">
                {masterCategories.reduce((acc, c) => acc + c.subtasks.filter((s) => s.completed).length, 0)}/
                {masterCategories.reduce((acc, c) => acc + c.subtasks.length, 0)}
              </div>
              <span className="text-[10px] text-pink-500">Đầu việc dài hạn</span>
            </div>
          </div>

          {/* Time Scope Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-gray-700 dark:text-gray-300 mr-1">Phạm vi ngày xem:</span>
              <div className="flex items-center bg-gray-200/80 dark:bg-gray-700 p-0.5 rounded-xl text-xs font-semibold">
                <button
                  onClick={() => setViewScope('7d')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    viewScope === '7d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  7 Ngày qua
                </button>
                <button
                  onClick={() => setViewScope('14d')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    viewScope === '14d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  14 Ngày qua
                </button>
                <button
                  onClick={() => setViewScope('30d')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    viewScope === '30d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  30 Ngày qua
                </button>
                <button
                  onClick={() => setViewScope('all')}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    viewScope === 'all' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  Toàn bộ ({dailyProgressData.length} ngày)
                </button>
              </div>
            </div>

            <div className="text-xs text-indigo-600 dark:text-indigo-400 font-bold">
              Đang hiển thị {chartData.length} ngày
            </div>
          </div>

          {/* High-Resolution Composed Bar + Line Chart */}
          <div className="p-4 rounded-3xl bg-white dark:bg-gray-850 border border-gray-200 dark:border-gray-700/80 shadow-xs space-y-2">
            <div className="w-full overflow-x-auto pb-2 scroll-smooth">
              <div style={{ minWidth: `${chartMinWidth}px` }} className="w-full h-80 sm:h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 15, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-gray-700" />

                    <XAxis
                      dataKey="dayLabel"
                      stroke="#94a3b8"
                      tick={{ fontSize: 12, fill: '#94a3b8' }}
                      tickLine={false}
                      axisLine={false}
                    />

                    <YAxis
                      yAxisId="left"
                      stroke="#94a3b8"
                      tick={{ fontSize: 12, fill: '#94a3b8' }}
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />

                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 100]}
                      stroke="#94a3b8"
                      tick={{ fontSize: 12, fill: '#94a3b8' }}
                      tickLine={false}
                      axisLine={false}
                      unit="%"
                    />

                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload as DailyChecklistProgressPoint;
                          return (
                            <div className="bg-gray-900 text-white p-3.5 rounded-2xl shadow-2xl border border-gray-700 text-xs space-y-1.5 z-50">
                              <div className="font-bold text-indigo-300 flex items-center justify-between gap-6">
                                <span>{data.date}</span>
                                <span className="text-emerald-400 font-bold text-sm">{data.rate}% Đạt</span>
                              </div>
                              <div className="text-gray-200">
                                Hoàn thành: <span className="font-bold text-white text-sm">{data.completed}</span> / {data.total} việc
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />

                    <Legend
                      verticalAlign="top"
                      align="right"
                      iconType="circle"
                      wrapperStyle={{ fontSize: '12px', paddingBottom: '12px' }}
                    />

                    <Bar
                      yAxisId="left"
                      name="Số việc hoàn thành"
                      dataKey="completed"
                      fill="#6366f1"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={32}
                    />

                    <Line
                      yAxisId="right"
                      name="Tỉ lệ % hoàn thành"
                      type="monotone"
                      dataKey="rate"
                      stroke="#10b981"
                      strokeWidth={3.5}
                      dot={{ r: 5, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2 }}
                      activeDot={{ r: 7, fill: '#10b981' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500 pt-2 border-t border-gray-100 dark:border-gray-700">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                👈 Vuốt ngang để cuộn xem đầy đủ toàn bộ {chartData.length} ngày 👉
              </span>
              <div className="flex items-center gap-3 font-medium">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-indigo-500 inline-block" /> Cột tím: Số việc xong
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Đường xanh: % Đạt
                </span>
              </div>
            </div>
          </div>

          {/* 6 Master Hub Category Breakdown */}
          <div className="p-4 rounded-3xl bg-gray-50 dark:bg-gray-850 border border-gray-200 dark:border-gray-700/80">
            <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider mb-3">
              Tỉ lệ hoàn thành 6 Danh mục Master Glow-Up
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {categoryBreakdownData.map((cat, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-2xs space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-900 dark:text-white truncate max-w-[170px]">{cat.fullName}</span>
                    <span className="font-black text-indigo-600 dark:text-indigo-400">{cat.rate}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${cat.rate}%`, backgroundColor: cat.color }}
                    />
                  </div>
                  <div className="text-[10px] text-gray-400 flex justify-between">
                    <span>{cat.completed}/{cat.total} việc đã xong</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-gray-100 dark:border-gray-800 flex justify-end bg-gray-50/50 dark:bg-gray-800/40">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 hover:opacity-90 transition-opacity"
          >
            Đóng biểu đồ
          </button>
        </div>
      </div>
    </div>
  );
};
