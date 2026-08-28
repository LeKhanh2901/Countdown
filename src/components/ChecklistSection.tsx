import React, { useState } from 'react';
import {
  ClipboardList,
  Check,
  Plus,
  Trash2,
  Clock,
  Sparkles,
  Layers,
  Calendar,
  ExternalLink,
  BookOpen,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  TaskItem,
  ChecklistTab,
  MasterCategoryItem,
  WeightLog,
  WeightGoalProfile,
} from '../types';
import { soundManager } from '../utils/soundEffects';
import { WeightChartSection } from './charts/WeightChartSection';

const YoutubeIcon: React.FC<{ className?: string }> = ({ className = 'w-3 h-3 text-red-500' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

interface ChecklistSectionProps {
  dailyTasks: TaskItem[];
  masterCategories: MasterCategoryItem[];
  selectedDateStr: string;
  checklistTab: ChecklistTab;
  onChangeChecklistTab: (tab: ChecklistTab) => void;
  onToggleDailyTask: (taskId: string) => void;
  onAddDailyTask: (title: string, time: string, icon: string, category?: string) => void;
  onDeleteDailyTask: (taskId: string) => void;
  onOpenCategoryPage: (cat: MasterCategoryItem) => void;
  onToggleCategorySubtask: (categoryId: string, subtaskId: string) => void;
  onAddMasterCategory?: (title: string, icon: string, subtitle: string) => void;
  weightLogs?: WeightLog[];
  weightProfile?: WeightGoalProfile;
  onAddWeightLog?: (newLog: Omit<WeightLog, 'id' | 'createdAt'>) => void;
  onDeleteWeightLog?: (id: string) => void;
  onUpdateWeightProfile?: (profile: WeightGoalProfile) => void;
}

export const ChecklistSection: React.FC<ChecklistSectionProps> = React.memo(({
  dailyTasks,
  masterCategories,
  selectedDateStr,
  checklistTab,
  onChangeChecklistTab,
  onToggleDailyTask,
  onAddDailyTask,
  onDeleteDailyTask,
  onOpenCategoryPage,
  onToggleCategorySubtask,
  onAddMasterCategory,
  weightLogs,
  weightProfile,
  onAddWeightLog,
  onDeleteWeightLog,
  onUpdateWeightProfile,
}) => {
  const [isAddingDaily, setIsAddingDaily] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newCategory, setNewCategory] = useState('Sức khỏe');
  const [selectedEmoji, setSelectedEmoji] = useState('✨');

  // Master Category Creation
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCatTitle, setNewCatTitle] = useState('');
  const [newCatSubtitle, setNewCatSubtitle] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('🌟');

  const emojiOptions = ['⚖️', '✨', '🧴', '💇‍♀️', '👄', '👗', '🏋️', '📖', '💧', '❤️', '🥗', '🧘', '🎯', '🚀', '💰', '📚'];
  const categoryOptions = ['Cân nặng', 'Da mặt', 'Da body', 'Tóc', 'Răng - Môi', 'Quần áo', 'Học tập', 'Tài chính', 'Tâm trí'];

  const isDaily = checklistTab === 'daily';

  // Overall Master stats
  const totalMasterSubtasks = masterCategories.reduce((acc, cat) => acc + cat.subtasks.length, 0);
  const completedMasterSubtasks = masterCategories.reduce(
    (acc, cat) => acc + cat.subtasks.filter((s) => s.completed).length,
    0
  );
  const masterProgressPercent =
    totalMasterSubtasks > 0 ? Math.round((completedMasterSubtasks / totalMasterSubtasks) * 100) : 0;

  // Daily stats
  const completedDailyCount = dailyTasks.filter((t) => t.completed).length;
  const totalDailyCount = dailyTasks.length;
  const dailyProgressPercent =
    totalDailyCount > 0 ? Math.round((completedDailyCount / totalDailyCount) * 100) : 0;

  const handleDailyToggle = (taskId: string, currentCompleted: boolean) => {
    onToggleDailyTask(taskId);
    if (!currentCompleted) {
      soundManager.playCheck();
      if (completedDailyCount + 1 === totalDailyCount && totalDailyCount > 0) {
        soundManager.playCelebration();
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.7 },
          colors: ['#6366f1', '#a855f7', '#ec4899', '#3b82f6', '#10b981'],
        });
      }
    } else {
      soundManager.playUncheck();
    }
  };

  const handleCreateDailyTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    onAddDailyTask(
      newTitle.trim(),
      newTime.trim() || 'Hôm nay',
      selectedEmoji,
      newCategory
    );

    setNewTitle('');
    setNewTime('');
    setIsAddingDaily(false);
  };

  const handleCreateMasterCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatTitle.trim()) return;

    if (onAddMasterCategory) {
      onAddMasterCategory(newCatTitle.trim(), newCatEmoji, newCatSubtitle.trim() || 'Danh mục tự tạo');
    }

    setNewCatTitle('');
    setNewCatSubtitle('');
    setIsAddingCategory(false);
  };

  // Format date display for daily title (e.g. 18/08/2026)
  const formattedDate = (() => {
    try {
      const parts = selectedDateStr.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}`;
      }
    } catch {
      // fallback
    }
    return selectedDateStr;
  })();

  return (
    <div
      id="checklist-section"
      className="w-full bg-white dark:bg-gray-800/90 rounded-3xl p-5 sm:p-7 shadow-sm border border-indigo-50/80 dark:border-gray-700/60 transition-all duration-300"
    >
      {/* Top Header with Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        {/* Title */}
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0 shadow-2xs">
            {isDaily ? <ClipboardList className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              {isDaily ? `Checklist ngày (${formattedDate})` : 'Checklist Master • Glow-Up Hub (Notion)'}
            </h2>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
              {isDaily
                ? 'Công việc và thói quen cần hoàn thành trong ngày'
                : 'Tài liệu, Video YouTube, TikTok, Link đồ & Kế hoạch 6 danh mục'}
            </p>
          </div>
        </div>

        {/* Tab Switcher Pills */}
        <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-gray-700/60 border border-slate-200/70 dark:border-gray-700 self-start sm:self-auto shrink-0">
          <button
            onClick={() => {
              onChangeChecklistTab('daily');
              setIsAddingDaily(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
              isDaily
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Theo ngày</span>
          </button>
          <button
            onClick={() => {
              onChangeChecklistTab('master');
              setIsAddingCategory(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
              !isDaily
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Checklist tổng (Notion Hub)</span>
            <span className="sm:hidden">Notion Hub</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: DAILY CHECKLIST VIEW */}
      {isDaily ? (
        <>
          {/* Progress Metric Bar */}
          <div className="flex flex-col gap-1.5 mb-4 bg-slate-50/70 dark:bg-gray-800/40 p-3 rounded-2xl border border-slate-100 dark:border-gray-700/50">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-gray-600 dark:text-gray-300">
                Tiến độ ngày ({formattedDate}):
              </span>
              <span className="font-bold text-gray-900 dark:text-white">
                <span className="text-indigo-600 dark:text-indigo-400">{completedDailyCount}</span> / {totalDailyCount} việc ({dailyProgressPercent}%)
              </span>
            </div>

            <div className="w-full h-2 bg-slate-200/80 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-purple-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${dailyProgressPercent}%` }}
              />
            </div>
          </div>

          {/* Daily Task List */}
          <div className="flex flex-col gap-1.5">
            {dailyTasks.map((task) => (
              <div
                key={task.id}
                id={`task-item-${task.id}`}
                className="group flex items-center justify-between py-2.5 px-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-gray-700/40 transition-colors border border-transparent hover:border-slate-200/60 dark:hover:border-gray-700/60"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => handleDailyToggle(task.id, task.completed)}
                    className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                      task.completed
                        ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-xs'
                        : 'border-2 border-slate-300 dark:border-gray-600 hover:border-indigo-400'
                    }`}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>

                  <span className="text-base select-none shrink-0">
                    {task.icon || '✨'}
                  </span>

                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                    <span
                      onClick={() => handleDailyToggle(task.id, task.completed)}
                      className={`text-xs sm:text-sm font-medium cursor-pointer truncate select-none transition-colors ${
                        task.completed
                          ? 'line-through text-gray-400 dark:text-gray-500 font-normal'
                          : 'text-gray-800 dark:text-gray-200'
                      }`}
                    >
                      {task.title}
                    </span>

                    {task.category && (
                      <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 shrink-0">
                        {task.category}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {task.time && (
                    <span className="text-[11px] sm:text-xs font-medium text-gray-400 dark:text-gray-500">
                      {task.time}
                    </span>
                  )}

                  <button
                    onClick={() => onDeleteDailyTask(task.id)}
                    className="opacity-70 sm:opacity-0 sm:group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-all rounded active:scale-95"
                    title="Xóa công việc"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {dailyTasks.length === 0 && (
              <div className="text-center py-8 text-sm text-gray-400 dark:text-gray-500 bg-slate-50/50 dark:bg-gray-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-gray-700">
                Chưa có công việc nào cho ngày này. Nhấp bên dưới để thêm!
              </div>
            )}
          </div>

          {/* Add Daily Task Form */}
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-gray-700/60">
            {!isAddingDaily ? (
              <button
                onClick={() => setIsAddingDaily(true)}
                className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors w-full py-2 px-3 rounded-xl hover:bg-indigo-50/50 dark:hover:bg-gray-700/30"
              >
                <Plus className="w-4 h-4 text-indigo-500" />
                <span>Thêm công việc cho ngày {formattedDate}...</span>
              </button>
            ) : (
              <form onSubmit={handleCreateDailyTask} className="flex flex-col gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-gray-800/80 border border-slate-200/80 dark:border-gray-700 animate-in fade-in duration-200">
                <div className="flex items-center gap-2">
                  <select
                    value={selectedEmoji}
                    onChange={(e) => setSelectedEmoji(e.target.value)}
                    className="w-10 h-9 text-lg rounded-xl bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-center cursor-pointer appearance-none px-1 shrink-0"
                  >
                    {emojiOptions.map((em) => (
                      <option key={em} value={em}>
                        {em}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Tên công việc (vd: Tập gym, Skincare tối, Uống 2L nước)..."
                    autoFocus
                    className="flex-1 px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 flex-1 sm:flex-initial">
                      <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <input
                        type="text"
                        value={newTime}
                        onChange={(e) => setNewTime(e.target.value)}
                        placeholder="Thời gian (08:00, Tối)"
                        className="px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 w-full sm:w-36 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 cursor-pointer"
                    >
                      {categoryOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5 justify-end">
                    <button
                      type="button"
                      onClick={() => setIsAddingDaily(false)}
                      className="px-3 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-slate-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={!newTitle.trim()}
                      className="px-3.5 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-xs"
                    >
                      Thêm
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </>
      ) : (
        /* VIEW 2: MASTER GLOW-UP & PERSONAL CARE NOTION HUB (6 CATEGORIES) */
        <div className="space-y-4">
          {/* Master Progress Bar */}
          <div className="flex flex-col gap-1.5 bg-gradient-to-r from-indigo-50/70 to-purple-50/70 dark:from-gray-800/60 dark:to-gray-800/40 p-3.5 rounded-2xl border border-indigo-100/60 dark:border-gray-700/60">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                Tiến độ Glow-Up 6 Danh mục Tổng:
              </span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {completedMasterSubtasks} / {totalMasterSubtasks} việc ({masterProgressPercent}%)
              </span>
            </div>

            <div className="w-full h-2.5 bg-slate-200/70 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${masterProgressPercent}%` }}
              />
            </div>
          </div>

          {/* ========================================================================= */}
          {/* WEIGHT CHART & TRACKER COMPONENT (Right above Notion Glow-Up Hub)          */}
          {/* ========================================================================= */}
          {weightLogs && weightProfile && onAddWeightLog && onDeleteWeightLog && (
            <div className="p-1 sm:p-2 rounded-3xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-200/60 dark:border-amber-700/60 mb-2">
              <WeightChartSection
                logs={weightLogs}
                profile={weightProfile}
                onAddLog={onAddWeightLog}
                onDeleteLog={onDeleteWeightLog}
                onUpdateProfile={onUpdateWeightProfile}
              />
            </div>
          )}

          {/* 6 Notion Category Hub Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {masterCategories.map((cat) => {
              const compCount = cat.subtasks.filter((s) => s.completed).length;
              const totCount = cat.subtasks.length;
              const percent = totCount > 0 ? Math.round((compCount / totCount) * 100) : 0;

              return (
                <div
                  key={cat.id}
                  id={`master-cat-card-${cat.id}`}
                  className="group relative bg-white dark:bg-gray-800/90 rounded-2xl p-4 border border-slate-200/80 dark:border-gray-700/70 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  {/* Top Bar with Icon, Title, and Open Notion Page Button */}
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-gray-700 flex items-center justify-center text-xl select-none shadow-2xs group-hover:scale-105 transition-transform">
                          {cat.icon}
                        </div>
                        <div>
                          <h3
                            onClick={() => onOpenCategoryPage(cat)}
                            className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors cursor-pointer flex items-center gap-1"
                          >
                            <span>{cat.title}</span>
                          </h3>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-1">
                            {cat.subtitle}
                          </p>
                        </div>
                      </div>

                      {/* Open Page Pill */}
                      <button
                        onClick={() => onOpenCategoryPage(cat)}
                        className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white transition-all flex items-center gap-1 shrink-0"
                        title="Mở trang tài liệu Notion chi tiết"
                      >
                        <span>Mở trang</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Meta info tags (Links count, Metric) */}
                    <div className="flex items-center gap-2 my-2.5 flex-wrap">
                      {/* Attached Links Count Badge */}
                      <div
                        onClick={() => onOpenCategoryPage(cat)}
                        className="cursor-pointer inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-gray-700/80 text-gray-600 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 transition-colors"
                      >
                        <YoutubeIcon className="w-3 h-3 text-red-500" />
                        <ShoppingBag className="w-3 h-3 text-orange-500" />
                        <span>{cat.links.length} tài liệu & links</span>
                      </div>

                      {/* Progress indicator */}
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300">
                        <span>{compCount}/{totCount} việc ({percent}%)</span>
                      </div>
                    </div>

                    {/* Subtasks preview list (First 3 items) */}
                    <div className="space-y-1.5 mt-2">
                      {cat.subtasks.slice(0, 3).map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center gap-2 text-xs py-1 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-gray-700/40 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleCategorySubtask(cat.id, st.id)}
                            className={`w-4 h-4 rounded flex items-center justify-center transition-all ${
                              st.completed
                                ? 'bg-indigo-600 text-white'
                                : 'border border-gray-300 dark:border-gray-600 hover:border-indigo-400'
                            }`}
                          >
                            {st.completed && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>

                          <span
                            onClick={() => onToggleCategorySubtask(cat.id, st.id)}
                            className={`truncate cursor-pointer flex-1 ${
                              st.completed
                                ? 'line-through text-gray-400 dark:text-gray-500'
                                : 'text-gray-700 dark:text-gray-300'
                            }`}
                          >
                            {st.text}
                          </span>
                        </div>
                      ))}

                      {cat.subtasks.length > 3 && (
                        <div
                          onClick={() => onOpenCategoryPage(cat)}
                          className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer pl-6 pt-0.5"
                        >
                          + {cat.subtasks.length - 3} đầu việc khác trong trang...
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Bottom Quick Link */}
                  <div
                    onClick={() => onOpenCategoryPage(cat)}
                    className="mt-3 pt-2 border-t border-slate-100 dark:border-gray-700/50 flex items-center justify-between text-[11px] font-medium text-gray-400 dark:text-gray-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 cursor-pointer"
                  >
                    <span>Xem tài liệu, ghi chú & video hướng dẫn</span>
                    <ExternalLink className="w-3 h-3" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Custom Master Category button/form */}
          <div className="pt-2">
            {!isAddingCategory ? (
              <button
                onClick={() => setIsAddingCategory(true)}
                className="flex items-center justify-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors w-full py-2.5 px-3 rounded-2xl border border-dashed border-slate-200 dark:border-gray-700 hover:border-indigo-300"
              >
                <Plus className="w-4 h-4 text-indigo-500" />
                <span>Thêm danh mục Master mới vào Hub...</span>
              </button>
            ) : (
              <form
                onSubmit={handleCreateMasterCategory}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-gray-800/80 border border-slate-200 dark:border-gray-700 space-y-3 animate-in fade-in duration-200"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-900 dark:text-white">
                    Tạo danh mục Master mới
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddingCategory(false)}
                    className="text-xs text-gray-400 hover:text-gray-600"
                  >
                    Đóng
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={newCatEmoji}
                    onChange={(e) => setNewCatEmoji(e.target.value)}
                    className="w-10 h-9 text-lg rounded-xl bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-center cursor-pointer appearance-none px-1"
                  >
                    {emojiOptions.map((em) => (
                      <option key={em} value={em}>
                        {em}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newCatTitle}
                    onChange={(e) => setNewCatTitle(e.target.value)}
                    placeholder="Tiêu đề (vd: 7. Kỹ năng giao tiếp / Ngoại ngữ)..."
                    required
                    className="flex-1 px-3 py-2 text-xs sm:text-sm rounded-xl bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-900 dark:text-white"
                  />
                </div>

                <input
                  type="text"
                  value={newCatSubtitle}
                  onChange={(e) => setNewCatSubtitle(e.target.value)}
                  placeholder="Mô tả phụ (vd: Kế hoạch luyện nói tiếng Anh & phong thái)..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-900 dark:text-white"
                />

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAddingCategory(false)}
                    className="px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-xs"
                  >
                    Tạo danh mục
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Motivational Footer */}
      <div className="text-center mt-6 pt-2">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1">
          Kỷ luật là tự do • Tự tin tỏa sáng <span className="text-red-500">❤️</span>
        </p>
      </div>
    </div>
  );
});

ChecklistSection.displayName = 'ChecklistSection';

