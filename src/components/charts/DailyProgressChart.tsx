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
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Sparkles,
  TrendingUp,
  Award,
  Layers,
  Flame,
  Maximize2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { DailyChecklistProgressPoint, TaskItem, MasterCategoryItem } from '../../types';
import { DailyProgressChartModal } from './DailyProgressChartModal';

interface DailyProgressChartProps {
  dailyProgressData: DailyChecklistProgressPoint[];
  tasks: TaskItem[];
  masterCategories: MasterCategoryItem[];
  activityDots: Record<string, boolean>;
}

const CATEGORY_COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#8b5cf6'];

export const DailyProgressChart: React.FC<DailyProgressChartProps> = React.memo(({
  dailyProgressData,
  tasks,
  masterCategories,
  activityDots,
}) => {
  const [viewScope, setViewScope] = useState<'7d' | '14d' | '30d'>('14d');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSectionCollapsed, setIsSectionCollapsed] = useState(false);

  // Filter progress data by scope
  const chartData = useMemo(() => {
    const sliceCount = viewScope === '7d' ? 7 : viewScope === '14d' ? 14 : 30;
    return dailyProgressData.slice(-sliceCount);
  }, [dailyProgressData, viewScope]);

  // Compute minimum width for horizontal scroll on mobile & dense views
  const chartMinWidth = useMemo(() => {
    if (viewScope === '7d') return Math.max(320, chartData.length * 48);
    if (viewScope === '14d') return Math.max(560, chartData.length * 42);
    return Math.max(880, chartData.length * 36);
  }, [viewScope, chartData.length]);

  // Overall calculations
  const totalCompletedInPeriod = chartData.reduce((acc, curr) => acc + curr.completed, 0);
  const totalTasksInPeriod = chartData.reduce((acc, curr) => acc + curr.total, 0);
  const averageRate =
    totalTasksInPeriod > 0 ? Math.round((totalCompletedInPeriod / totalTasksInPeriod) * 100) : 0;

  // Perfect days count (100% completion)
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
    let streak = 0;
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const todayStr = `${y}-${m}-${d}`;

    const checkDate = new Date(now);
    // If today is completed, count starting from today. Otherwise, check if yesterday was completed.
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

  return (
    <div id="daily-progress-chart-section" className="w-full space-y-4">
      {/* Quick KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3.5">
        <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-gray-800 border border-indigo-100 dark:border-gray-700 shadow-xs flex flex-col justify-between min-h-[95px] sm:min-h-[108px]">
          <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">Tỉ lệ TB</span>
            <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </div>
          <div className="mt-1">
            <div className="text-xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
              {averageRate}%
            </div>
            <div className="text-[10px] sm:text-[11px] text-gray-400 font-medium mt-0.5 truncate">
              <span>{totalCompletedInPeriod}/{totalTasksInPeriod} việc</span>
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-gray-800 border border-emerald-100 dark:border-gray-700 shadow-xs flex flex-col justify-between min-h-[95px] sm:min-h-[108px]">
          <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">100% Đạt</span>
            <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </div>
          <div className="mt-1">
            <div className="text-xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
              {perfectDaysCount} <span className="text-xs sm:text-sm font-medium text-gray-500">ngày</span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 truncate">
              <span>Xuất sắc ✨</span>
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-gray-800 border border-amber-100 dark:border-gray-700 shadow-xs flex flex-col justify-between min-h-[95px] sm:min-h-[108px]">
          <div className="flex items-center justify-between text-amber-500">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">Chuỗi streak</span>
            <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </div>
          <div className="mt-1">
            <div className="text-xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
              {currentStreak} <span className="text-xs sm:text-sm font-medium text-gray-500">ngày</span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-amber-500 font-medium mt-0.5 truncate">
              <span>{currentStreak > 0 ? 'Liên tục 🔥' : 'Bắt đầu ngay hôm nay!'}</span>
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-gray-800 border border-pink-100 dark:border-gray-700 shadow-xs flex flex-col justify-between min-h-[95px] sm:min-h-[108px]">
          <div className="flex items-center justify-between text-pink-500">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider truncate">Glow-up</span>
            <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </div>
          <div className="mt-1">
            <div className="text-xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
              {masterCategories.reduce((acc, c) => acc + c.subtasks.filter((s) => s.completed).length, 0)}/
              {masterCategories.reduce((acc, c) => acc + c.subtasks.length, 0)}
            </div>
            <div className="text-[10px] sm:text-[11px] text-pink-500 font-medium mt-0.5 truncate">
              <span>6 danh mục</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Checklist Bar & Line Composed Chart */}
      <div className="p-3.5 sm:p-6 rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs space-y-3 sm:space-y-4">
        <div className="flex flex-col gap-2.5 pb-2 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-1.5">
              <span>📊 Tiến độ Checklist từng ngày</span>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                Daily
              </span>
            </h3>

            {/* Collapse toggle & popup toggle on mobile header */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-2 py-1 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-300/40 dark:border-indigo-700/60 text-[11px] font-bold flex items-center gap-1 transition-colors"
                title="Phóng to biểu đồ toàn màn hình"
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">Phóng to</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSectionCollapsed(!isSectionCollapsed)}
                className="p-1 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                title={isSectionCollapsed ? 'Mở rộng biểu đồ' : 'Thu gọn biểu đồ'}
              >
                {isSectionCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center bg-gray-100 dark:bg-gray-700/80 p-0.5 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setViewScope('7d')}
                className={`px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs transition-colors ${
                  viewScope === '7d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                7N
              </button>
              <button
                onClick={() => setViewScope('14d')}
                className={`px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs transition-colors ${
                  viewScope === '14d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                14N
              </button>
              <button
                onClick={() => setViewScope('30d')}
                className={`px-2 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs transition-colors ${
                  viewScope === '30d' ? 'bg-white dark:bg-gray-800 text-indigo-600 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                30N
              </button>
            </div>
          </div>
        </div>

        {/* Collapsed mini view banner */}
        {isSectionCollapsed ? (
          <div className="py-2 flex items-center justify-between bg-indigo-50/50 dark:bg-gray-750/50 p-3 rounded-2xl border border-indigo-100 dark:border-gray-700">
            <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              <span>Biểu đồ đang thu gọn (Tỉ lệ TB: <strong>{averageRate}%</strong> • Ngày 100%: <strong>{perfectDaysCount} ngày</strong>)</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-3 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/80 rounded-xl hover:bg-indigo-200 transition-colors flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Mở Popup</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSectionCollapsed(false)}
                className="px-2.5 py-1 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-white"
              >
                Mở rộng
              </button>
            </div>
          </div>
        ) : (
          <>

        {/* Composed Bar + Line Chart with Horizontal Scroll on Mobile & Narrow Views */}
        <div className="w-full">
          {/* Scrollable Canvas Container */}
          <div className="w-full overflow-x-auto pb-2 -mx-1 px-1 select-none scroll-smooth">
            <div style={{ minWidth: `${chartMinWidth}px` }} className="w-full h-64 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-gray-700" />

                  <XAxis
                    dataKey="dayLabel"
                    stroke="#94a3b8"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                  />

                  {/* Left Y Axis for Number of Tasks */}
                  <YAxis
                    yAxisId="left"
                    stroke="#94a3b8"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />

                  {/* Right Y Axis for Percentage */}
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 100]}
                    stroke="#94a3b8"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    unit="%"
                  />

                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload as DailyChecklistProgressPoint;
                        return (
                          <div className="bg-gray-900 text-white p-3 rounded-2xl shadow-xl border border-gray-700 text-xs space-y-1.5 z-50">
                            <div className="font-bold text-indigo-300 flex items-center justify-between gap-4">
                              <span>{data.date}</span>
                              <span className="text-emerald-400 font-bold">{data.rate}% Đạt</span>
                            </div>
                            <div className="text-gray-200">
                              Hoàn thành: <span className="font-bold text-white">{data.completed}</span> / {data.total} việc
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
                    wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                  />

                  {/* Bar for Completed Tasks */}
                  <Bar
                    yAxisId="left"
                    name="Số việc xong"
                    dataKey="completed"
                    fill="#6366f1"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={viewScope === '30d' ? 18 : 26}
                  />

                  {/* Line for % Completion Rate */}
                  <Line
                    yAxisId="right"
                    name="Tỉ lệ % hoàn thành"
                    type="monotone"
                    dataKey="rate"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#10b981', stroke: '#ffffff', strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: '#10b981' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Mobile Horizontal Scroll Indicator Footer */}
          <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500 pt-2 border-t border-gray-100 dark:border-gray-700/60 mt-1">
            <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold sm:hidden">
              <span>👈</span> Vuốt ngang xem đủ {chartData.length} ngày <span>👉</span>
            </span>
            <span className="hidden sm:inline-block">
              Hiển thị {chartData.length} ngày ({viewScope === '7d' ? '7 ngày qua' : viewScope === '14d' ? '14 ngày qua' : '30 ngày qua'})
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-indigo-500 inline-block" /> Cột: Số việc xong
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Đường: % Đạt
              </span>
            </div>
          </div>
        </div>
        </>
        )}
      </div>

      {/* Category Breakdown & Progress Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Left: Category Completion Donut Chart */}
        <div className="p-5 rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>Phân bố 6 Danh mục Glow-Up</span>
            </h4>
            <span className="text-[10px] text-gray-400">Tỉ lệ hoàn thành</span>
          </div>

          <div className="w-full h-44 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdownData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={4}
                  dataKey="rate"
                >
                  {categoryBreakdownData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown, _name: unknown, item: { payload?: { completed?: number; total?: number; fullName?: string } }) => [
                    `${value}% (${item.payload?.completed ?? 0}/${item.payload?.total ?? 0} việc)`,
                    item.payload?.fullName ?? '',
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-2 border-t border-gray-100 dark:border-gray-700">
            {categoryBreakdownData.map((c) => (
              <div key={c.name} className="flex items-center gap-1.5 truncate">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                <span className="text-gray-600 dark:text-gray-300 truncate">{c.name}:</span>
                <span className="font-bold text-gray-900 dark:text-white">{c.rate}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Category Progress List with Visual Bars */}
        <div className="p-5 rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs">
          <div className="flex items-center justify-between mb-3.5">
            <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-emerald-500" />
              <span>Chi tiết tiến độ từng mục</span>
            </h4>
          </div>

          <div className="space-y-3">
            {masterCategories.map((cat, idx) => {
              const total = cat.subtasks.length;
              const completed = cat.subtasks.filter((s) => s.completed).length;
              const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
              const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];

              return (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5 truncate">
                      <span>{cat.icon}</span>
                      <span className="truncate">{cat.title}</span>
                    </span>
                    <span className="font-bold text-gray-900 dark:text-white shrink-0 ml-2">
                      {completed}/{total} ({rate}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${rate}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Daily Progress Fullscreen Modal */}
      {isModalOpen && (
        <DailyProgressChartModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          dailyProgressData={dailyProgressData}
          tasks={tasks}
          masterCategories={masterCategories}
          activityDots={activityDots}
        />
      )}
    </div>
  );
});

DailyProgressChart.displayName = 'DailyProgressChart';
