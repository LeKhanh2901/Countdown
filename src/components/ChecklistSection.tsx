'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ClipboardList, Check, Plus, Trash2, Clock, Layers, Calendar, Filter, Tag } from 'lucide-react';
import confetti from 'canvas-confetti';
import { TaskItem, ChecklistTab } from '@/types';
import { soundManager } from '@/utils/soundEffects';

const EMOJI_OPTIONS = ['🏋️', '📖', '💻', '💧', '❤️', '🛏️', '✍️', '🇬🇧', '🥗', '🧘', '🎯', '🚀', '💰', '📚', '✨'];
const CATEGORY_OPTIONS = ['Sức khỏe', 'Học tập', 'Công việc', 'Tài chính', 'Tâm trí', 'Đời sống', 'Phát triển'];
const ALL_CATEGORIES = ['Tất cả', ...CATEGORY_OPTIONS];

interface ChecklistSectionProps {
  dailyTasks: TaskItem[];
  masterTasks: TaskItem[];
  selectedDateStr: string;
  checklistTab: ChecklistTab;
  onChangeChecklistTab: (tab: ChecklistTab) => void;
  onToggleDailyTask: (taskId: string, currentCompleted: boolean) => void;
  onAddDailyTask: (title: string, time: string, icon: string, category?: string) => void;
  onDeleteDailyTask: (taskId: string) => void;
  onToggleMasterTask: (taskId: string, currentCompleted: boolean) => void;
  onAddMasterTask: (title: string, time: string, icon: string, category?: string) => void;
  onDeleteMasterTask: (taskId: string) => void;
}

export const ChecklistSection: React.FC<ChecklistSectionProps> = React.memo(({
  dailyTasks,
  masterTasks,
  selectedDateStr,
  checklistTab,
  onChangeChecklistTab,
  onToggleDailyTask,
  onAddDailyTask,
  onDeleteDailyTask,
  onToggleMasterTask,
  onAddMasterTask,
  onDeleteMasterTask,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [newCategory, setNewCategory] = useState('Phát triển');
  const [selectedEmoji, setSelectedEmoji] = useState('✨');

  const isDaily = checklistTab === 'daily';
  const currentList = isDaily ? dailyTasks : masterTasks;

  // Memoize derived values
  const displayList = useMemo(() => {
    if (isDaily) return currentList;
    if (selectedCategory === 'Tất cả') return masterTasks;
    return masterTasks.filter((t) => t.category === selectedCategory);
  }, [isDaily, currentList, masterTasks, selectedCategory]);

  const completedCount = useMemo(() => displayList.filter((t) => t.completed).length, [displayList]);
  const totalCount = displayList.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleToggle = useCallback((taskId: string, currentCompleted: boolean) => {
    if (isDaily) {
      onToggleDailyTask(taskId, currentCompleted);
    } else {
      onToggleMasterTask(taskId, currentCompleted);
    }

    if (!currentCompleted) {
      soundManager.playCheck();
      // If this completed all tasks in current view, celebrate!
      if (completedCount + 1 === totalCount && totalCount > 0) {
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
  }, [isDaily, onToggleDailyTask, onToggleMasterTask, completedCount, totalCount]);

  const handleCreateTask = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    if (isDaily) {
      onAddDailyTask(
        newTitle.trim(),
        newTime.trim() || 'Hôm nay',
        selectedEmoji,
        newCategory
      );
    } else {
      onAddMasterTask(
        newTitle.trim(),
        newTime.trim() || 'Mục tiêu chung',
        selectedEmoji,
        newCategory
      );
    }

    setNewTitle('');
    setNewTime('');
    setIsAdding(false);
  }, [isDaily, newTitle, newTime, selectedEmoji, newCategory, onAddDailyTask, onAddMasterTask]);

  // Format date display for daily title (e.g. 18/08)
  const formattedDate = useMemo(() => {
    const parts = selectedDateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}`;
    }
    return selectedDateStr;
  }, [selectedDateStr]);

  return (
    <div
      id="checklist-section"
      className="w-full bg-white dark:bg-gray-800/90 rounded-3xl p-5 sm:p-7 shadow-sm border border-indigo-50/80 dark:border-gray-700/60 transition-all duration-300"
    >
      {/* Top Header with Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        {/* Title */}
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
            {isDaily ? <ClipboardList className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              {isDaily ? `Checklist ngày (${formattedDate})` : 'Checklist tổng toàn bộ (Master)'}
            </h2>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
              {isDaily
                ? 'Công việc và thói quen cần hoàn thành trong ngày'
                : 'Mục tiêu, dự án lớn & thói quen tổng thể dài hạn'}
            </p>
          </div>
        </div>

        {/* Tab Switcher Pills */}
        <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-gray-700/60 border border-slate-200/70 dark:border-gray-700 self-start sm:self-auto">
          <button
            onClick={() => {
              onChangeChecklistTab('daily');
              setIsAdding(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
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
              setIsAdding(false);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
              !isDaily
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Checklist tổng</span>
          </button>
        </div>
      </div>

      {/* Category filter bar for Master Checklist */}
      {!isDaily && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3 scrollbar-none select-none">
          <span className="text-[11px] font-bold text-gray-400 dark:text-gray-500 flex items-center gap-1 pr-1 shrink-0">
            <Filter className="w-3 h-3" /> Lọc:
          </span>
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                selectedCategory === cat
                  ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-600'
                  : 'bg-slate-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-700 border border-transparent'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Progress Metric Bar */}
      <div className="flex flex-col gap-1.5 mb-4 bg-slate-50/70 dark:bg-gray-800/40 p-3 rounded-2xl border border-slate-100 dark:border-gray-700/50">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-gray-600 dark:text-gray-300">
            Tiến độ hoàn thành:
          </span>
          <span className="font-bold text-gray-900 dark:text-white">
            <span className="text-indigo-600 dark:text-indigo-400">{completedCount}</span> / {totalCount} việc ({progressPercent}%)
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-slate-200/80 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-purple-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Task List Items */}
      <div className="flex flex-col gap-1.5">
        {displayList.map((task) => (
          <div
            key={task.id}
            id={`task-item-${task.id}`}
            className="group flex items-center justify-between py-2.5 px-3 rounded-2xl hover:bg-slate-50 dark:hover:bg-gray-700/40 transition-colors border border-transparent hover:border-slate-200/60 dark:hover:border-gray-700/60"
          >
            {/* Left: Checkbox + Icon + Title + Category */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => handleToggle(task.id, task.completed)}
                className={`w-5 h-5 min-w-[1.25rem] min-h-[1.25rem] shrink-0 rounded-lg flex items-center justify-center transition-all ${
                  task.completed
                    ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-xs'
                    : 'border-2 border-slate-300 dark:border-gray-600 hover:border-indigo-400'
                }`}
              >
                {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </button>

              {/* Task Icon */}
              <span className="text-base select-none shrink-0">
                {task.icon || '✨'}
              </span>

              {/* Task Title and Badge */}
              <div className="flex items-center gap-2 truncate">
                <span
                  onClick={() => handleToggle(task.id, task.completed)}
                  className={`text-sm font-medium cursor-pointer truncate select-none transition-colors ${
                    task.completed
                      ? 'line-through text-gray-400 dark:text-gray-500 font-normal'
                      : 'text-gray-800 dark:text-gray-200'
                  }`}
                >
                  {task.title}
                </span>

                {!isDaily && task.category && (
                  <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                    {task.category}
                  </span>
                )}
              </div>
            </div>

            {/* Right: Time badge + delete button */}
            <div className="flex items-center gap-2 shrink-0 ml-3">
              {task.time && (
                <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                  {task.time}
                </span>
              )}

              <button
                onClick={() => {
                  if (isDaily) {
                    onDeleteDailyTask(task.id);
                  } else {
                    onDeleteMasterTask(task.id);
                  }
                }}
                className="opacity-0 group-hover:opacity-100 p-1 text-gray-300 hover:text-red-500 transition-all rounded"
                title="Xóa công việc"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

        {displayList.length === 0 && (
          <div className="text-center py-8 text-sm text-gray-400 dark:text-gray-500 bg-slate-50/50 dark:bg-gray-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-gray-700">
            {isDaily
              ? 'Chưa có công việc nào cho ngày này. Nhấp bên dưới để thêm!'
              : 'Chưa có mục tiêu nào trong danh mục này. Hãy thêm mục tiêu mới!'}
          </div>
        )}
      </div>

      {/* Add Task Input / Button */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-gray-700/60">
        {!isAdding ? (
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors w-full py-2 px-3 rounded-xl hover:bg-indigo-50/50 dark:hover:bg-gray-700/30"
          >
            <Plus className="w-4 h-4 text-indigo-500" />
            <span>{isDaily ? 'Thêm công việc cho ngày này...' : 'Thêm mục tiêu vào Checklist tổng...'}</span>
          </button>
        ) : (
          <form onSubmit={handleCreateTask} className="flex flex-col gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-gray-800/80 border border-slate-200/80 dark:border-gray-700 animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              {/* Emoji selector */}
              <div className="relative shrink-0">
                <select
                  value={selectedEmoji}
                  onChange={(e) => setSelectedEmoji(e.target.value)}
                  className="w-10 h-9 text-lg rounded-xl bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-center cursor-pointer appearance-none px-1"
                >
                  {EMOJI_OPTIONS.map((em) => (
                    <option key={em} value={em}>
                      {em}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title input */}
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={
                  isDaily
                    ? 'Tên công việc (vd: Đọc sách 30 phút)...'
                    : 'Tên mục tiêu tổng (vd: Đạt chứng chỉ IELTS 7.5)...'
                }
                autoFocus
                className="flex-1 px-3 py-2 text-sm rounded-xl bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                {/* Time or timeline input */}
                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Clock className="w-3.5 h-3.5 text-indigo-500" />
                  <input
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder={isDaily ? 'Thời gian (09:00, Cả ngày)' : 'Thời hạn / Giai đoạn (Quý 3, Năm nay)'}
                    className="px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 w-44 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                {/* Category selector */}
                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                  <Tag className="w-3.5 h-3.5 text-purple-500" />
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="px-2 py-1 text-xs rounded-lg bg-white dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 cursor-pointer"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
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

      {/* Motivational Footer */}
      <div className="text-center mt-6 pt-2">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center justify-center gap-1">
          Cố lên, bạn làm được mà! <span className="text-red-500">❤️</span>
        </p>
      </div>
    </div>
  );
});
ChecklistSection.displayName = 'ChecklistSection';
