import React, { useState } from 'react';
import {
  Scale,
  BarChart3,
  Layers,
} from 'lucide-react';
import {
  TaskItem,
  MasterCategoryItem,
  WeightLog,
  WeightGoalProfile,
  DailyChecklistProgressPoint,
} from '../types';
import { WeightChartSection } from './charts/WeightChartSection';
import { DailyProgressChart } from './charts/DailyProgressChart';

interface StatsViewProps {
  tasks: TaskItem[];
  masterCategories: MasterCategoryItem[];
  activityDots: Record<string, boolean>;
  weightLogs: WeightLog[];
  weightProfile: WeightGoalProfile;
  dailyProgressData: DailyChecklistProgressPoint[];
  onAddWeightLog: (newLog: Omit<WeightLog, 'id' | 'createdAt'>) => void;
  onDeleteWeightLog: (id: string) => void;
  onUpdateWeightProfile?: (profile: WeightGoalProfile) => void;
}

export const StatsView: React.FC<StatsViewProps> = React.memo(({
  tasks,
  masterCategories,
  activityDots,
  weightLogs,
  weightProfile,
  dailyProgressData,
  onAddWeightLog,
  onDeleteWeightLog,
  onUpdateWeightProfile,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'checklist' | 'weight' | 'categories'>('all');

  return (
    <div id="stats-view" className="w-full space-y-5 animate-in fade-in duration-300">
      {/* Header Tabs Selector */}
      <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
            <span>📈 Trung tâm Thống kê & Biểu đồ</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Theo dõi trực quan tiến độ từng ngày, cân nặng thay đổi và 6 trang Master Hub.
          </p>
        </div>

        {/* View Switcher Pills */}
        <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-2xl text-xs font-bold overflow-x-auto">
          <button
            onClick={() => setActiveSubTab('all')}
            className={`px-3 py-1.5 rounded-xl transition-all whitespace-nowrap ${
              activeSubTab === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Tổng hợp
          </button>
          <button
            onClick={() => setActiveSubTab('checklist')}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 whitespace-nowrap ${
              activeSubTab === 'checklist'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Tiến độ Checklist</span>
          </button>
          <button
            onClick={() => setActiveSubTab('weight')}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 whitespace-nowrap ${
              activeSubTab === 'weight'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Biểu đồ Cân nặng</span>
          </button>
          <button
            onClick={() => setActiveSubTab('categories')}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1 whitespace-nowrap ${
              activeSubTab === 'categories'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>6 Master Hub</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: WEIGHT TRACKER CHART */}
      {(activeSubTab === 'all' || activeSubTab === 'weight') && (
        <div className="space-y-2">
          {activeSubTab === 'all' && (
            <div className="flex items-center gap-2 pt-2">
              <Scale className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                1. Biểu đồ Thay đổi Cân nặng (Weight Tracker)
              </h3>
            </div>
          )}
          <WeightChartSection
            logs={weightLogs}
            profile={weightProfile}
            onAddLog={onAddWeightLog}
            onDeleteLog={onDeleteWeightLog}
            onUpdateProfile={onUpdateWeightProfile}
          />
        </div>
      )}

      {/* SECTION 2: DAILY CHECKLIST COMPLETION PROGRESS CHART */}
      {(activeSubTab === 'all' || activeSubTab === 'checklist') && (
        <div className="space-y-2 pt-3">
          {activeSubTab === 'all' && (
            <div className="flex items-center gap-2 pt-2">
              <BarChart3 className="w-4 h-4 text-indigo-500" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                2. Biểu đồ Tiến độ Checklist từng ngày (Daily Progress)
              </h3>
            </div>
          )}
          <DailyProgressChart
            dailyProgressData={dailyProgressData}
            tasks={tasks}
            masterCategories={masterCategories}
            activityDots={activityDots}
          />
        </div>
      )}

      {/* SECTION 3: CATEGORIES DETAIL VIEW (when tab === 'categories') */}
      {activeSubTab === 'categories' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {masterCategories.map((cat) => {
              const total = cat.subtasks.length;
              const completed = cat.subtasks.filter((s) => s.completed).length;
              const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
              return (
                <div
                  key={cat.id}
                  className="p-5 rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{cat.icon}</span>
                      <div>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                          {cat.title}
                        </h4>
                        <p className="text-[11px] text-gray-500 line-clamp-1">{cat.subtitle}</p>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                      {rate}%
                    </span>
                  </div>

                  <div className="w-full h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                      style={{ width: `${rate}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                    <span>
                      Hoàn thành: <b className="text-gray-900 dark:text-white">{completed}</b>/{total} đầu việc
                    </span>
                    <span>
                      Liên kết tài liệu: <b className="text-indigo-600">{cat.links.length}</b> links
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
});

StatsView.displayName = 'StatsView';
