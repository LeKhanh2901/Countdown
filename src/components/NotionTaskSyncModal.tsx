import React, { useState, useMemo } from 'react';
import {
  X,
  Sparkles,
  Check,
  Clock,
  AlertCircle,
  CheckCircle2,
  ListTodo,
  CalendarDays,
  Zap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Goal, MasterCategoryItem } from '../types';
import { getDateRangeList, getNextNDaysList, formatDateToYYYYMMDD } from '../utils/dateUtils';
import { soundManager } from '../utils/soundEffects';

interface NotionTaskSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: MasterCategoryItem;
  goal?: Goal;
  currentSelectedDate?: string;
  onSyncTasks: (
    tasksToSync: { title: string; time?: string; icon?: string; category: string }[],
    targetDates: string[],
    skipDuplicates: boolean
  ) => number | void;
}

export type SyncDateMode = 'single' | 'range' | 'all_goal';

export const NotionTaskSyncModal: React.FC<NotionTaskSyncModalProps> = ({
  isOpen,
  onClose,
  category,
  goal,
  currentSelectedDate,
  onSyncTasks,
}) => {
  const todayStr = formatDateToYYYYMMDD(new Date());
  const defaultSingleDate = currentSelectedDate || todayStr;

  // Selected Tasks state (mapped by subtask id)
  const [selectedSubtaskIds, setSelectedSubtaskIds] = useState<string[]>(() =>
    category?.subtasks ? category.subtasks.map((st) => st.id) : []
  );

  // Time overrides for tasks if any
  const [taskTimes, setTaskTimes] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    category?.subtasks?.forEach((st) => {
      map[st.id] = st.time || (st.tag === 'Sáng' ? '07:00' : st.tag === 'Tối' ? '21:00' : 'Cả ngày');
    });
    return map;
  });

  // Date selection modes
  const [dateMode, setDateMode] = useState<SyncDateMode>('range');

  // Single date mode
  const [singleDate, setSingleDate] = useState<string>(defaultSingleDate);

  // Range mode (defaults to next 7 days from today or current date)
  const [rangeStart, setRangeStart] = useState<string>(defaultSingleDate);
  const [rangeEnd, setRangeEnd] = useState<string>(() => {
    const start = new Date(defaultSingleDate);
    start.setDate(start.getDate() + 6);
    return formatDateToYYYYMMDD(start);
  });

  // Duplicate handling
  const [skipDuplicates, setSkipDuplicates] = useState<boolean>(true);

  // Sync Success Feedback state
  const [syncResult, setSyncResult] = useState<{
    success: boolean;
    tasksCount: number;
    daysCount: number;
    totalCreated: number;
  } | null>(null);

  // Calculate target dates based on active mode
  const calculatedDates = useMemo(() => {
    if (!isOpen) return [];
    if (dateMode === 'single') {
      return singleDate ? [singleDate] : [];
    }

    if (dateMode === 'range') {
      if (!rangeStart || !rangeEnd) return [];
      return getDateRangeList(rangeStart, rangeEnd);
    }

    if (dateMode === 'all_goal') {
      const targetDateStr = goal?.targetDate
        ? formatDateToYYYYMMDD(new Date(goal.targetDate))
        : formatDateToYYYYMMDD(new Date(new Date().getFullYear(), 11, 31));

      // from today to target date
      const start = todayStr;
      return getDateRangeList(start, targetDateStr);
    }

    return [];
  }, [isOpen, dateMode, singleDate, rangeStart, rangeEnd, goal, todayStr]);

  // Tasks ready to be synced
  const tasksToSync = useMemo(() => {
    if (!category?.subtasks) return [];
    return category.subtasks
      .filter((st) => selectedSubtaskIds.includes(st.id))
      .map((st) => ({
        title: st.text,
        time: taskTimes[st.id] || 'Cả ngày',
        icon: st.icon || category.icon || '✨',
        category: category.title.replace(/^\d+\.\s*/, ''),
      }));
  }, [category, selectedSubtaskIds, taskTimes]);

  if (!isOpen) return null;

  // Toggle single task checkbox
  const handleToggleTask = (id: string) => {
    setSelectedSubtaskIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Toggle all tasks
  const handleToggleAllTasks = () => {
    if (selectedSubtaskIds.length === category.subtasks.length) {
      setSelectedSubtaskIds([]);
    } else {
      setSelectedSubtaskIds(category.subtasks.map((st) => st.id));
    }
  };

  // Preset Date range pickers
  const handleApplyPresetRange = (days: number) => {
    const list = getNextNDaysList(days, defaultSingleDate);
    if (list.length > 0) {
      setRangeStart(list[0]);
      setRangeEnd(list[list.length - 1]);
      setDateMode('range');
    }
  };

  const handleApplyThisMonth = () => {
    const now = new Date(defaultSingleDate);
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setRangeStart(formatDateToYYYYMMDD(firstDay));
    setRangeEnd(formatDateToYYYYMMDD(lastDay));
    setDateMode('range');
  };

  // Execute Sync
  const handleExecuteSync = () => {
    if (tasksToSync.length === 0 || calculatedDates.length === 0) return;

    const count = onSyncTasks(tasksToSync, calculatedDates, skipDuplicates);
    const totalCreated = typeof count === 'number' ? count : tasksToSync.length * calculatedDates.length;

    soundManager.playCelebration();
    confetti({
      particleCount: 70,
      spread: 80,
      origin: { y: 0.6 },
    });

    setSyncResult({
      success: true,
      tasksCount: tasksToSync.length,
      daysCount: calculatedDates.length,
      totalCreated,
    });
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        id="notion-task-sync-modal"
        className="bg-white dark:bg-gray-900 rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl border border-gray-200/80 dark:border-gray-800 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-slate-50/80 dark:bg-gray-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xl border border-amber-500/20 shadow-xs">
              <Zap className="w-5 h-5 fill-amber-500 text-amber-500" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <span>Đồng bộ Thói quen vào Lịch Hàng ngày</span>
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Từ danh mục: <strong className="text-gray-800 dark:text-gray-200">{category.title}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {syncResult ? (
            /* Success Feedback Banner */
            <div className="py-8 px-4 text-center space-y-4 animate-in zoom-in-95">
              <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/20 shadow-md">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h4 className="text-lg font-black text-gray-900 dark:text-white">
                  Đồng bộ Thành công!
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 max-w-md mx-auto">
                  Đã tự động thêm <strong className="text-indigo-600 dark:text-indigo-400">{syncResult.tasksCount} thói quen</strong> vào{' '}
                  <strong className="text-indigo-600 dark:text-indigo-400">{syncResult.daysCount} ngày</strong> trong lịch theo dõi!
                </p>
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tổng cộng tạo mới: {syncResult.totalCreated} đầu việc</span>
                </div>
              </div>

              <div className="pt-4 flex justify-center gap-3">
                <button
                  onClick={() => setSyncResult(null)}
                  className="px-4 py-2 text-xs font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-xl hover:bg-gray-200"
                >
                  Đồng bộ thêm mục khác
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs"
                >
                  Xong & Đóng
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* ========================================================================= */}
              {/* STEP 1: CHOOSE TASKS TO SYNC                                             */}
              {/* ========================================================================= */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <label className="text-xs font-black uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                    <ListTodo className="w-4 h-4 text-indigo-500" />
                    <span>1. Chọn các đầu việc mẫu cần Sync ({selectedSubtaskIds.length}/{category.subtasks.length})</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleAllTasks}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    {selectedSubtaskIds.length === category.subtasks.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                  </button>
                </div>

                {category.subtasks.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Danh mục này chưa có đầu việc mẫu nào. Hãy thêm đầu việc trong phần Notion trước.</span>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {category.subtasks.map((st) => {
                      const isChecked = selectedSubtaskIds.includes(st.id);
                      return (
                        <div
                          key={st.id}
                          onClick={() => handleToggleTask(st.id)}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 shadow-2xs'
                              : 'bg-gray-50/70 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div
                              className={`w-4 h-4 rounded-md flex items-center justify-center transition-colors ${
                                isChecked
                                  ? 'bg-indigo-600 text-white'
                                  : 'border border-gray-300 dark:border-gray-600'
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                              {st.text}
                            </span>
                            {st.tag && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 shrink-0">
                                {st.tag}
                              </span>
                            )}
                          </div>

                          {/* Quick Time Pick */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1 shrink-0"
                          >
                            <Clock className="w-3 h-3 text-gray-400" />
                            <input
                              type="text"
                              value={taskTimes[st.id] || ''}
                              onChange={(e) =>
                                setTaskTimes({ ...taskTimes, [st.id]: e.target.value })
                              }
                              placeholder="07:00 / Sáng"
                              className="w-20 px-2 py-0.5 text-[11px] font-medium rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ========================================================================= */}
              {/* STEP 2: CHOOSE TARGET DATE SCOPE                                          */}
              {/* ========================================================================= */}
              <div>
                <label className="text-xs font-black uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-1.5 mb-2.5">
                  <CalendarDays className="w-4 h-4 text-indigo-500" />
                  <span>2. Chọn thời gian áp dụng vào Lịch ({calculatedDates.length} ngày)</span>
                </label>

                {/* 3 Scope Mode Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3.5">
                  {/* Mode 1: Single Date */}
                  <button
                    type="button"
                    onClick={() => setDateMode('single')}
                    className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                      dateMode === 'single'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-400/30'
                        : 'bg-gray-50/80 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-extrabold">📅 1 Ngày cụ thể</span>
                        {dateMode === 'single' && <Check className="w-4 h-4" />}
                      </div>
                      <p className={`text-[11px] leading-tight ${dateMode === 'single' ? 'text-indigo-100' : 'text-gray-500 dark:text-gray-400'}`}>
                        Áp dụng riêng cho 1 ngày đã chọn
                      </p>
                    </div>
                  </button>

                  {/* Mode 2: Date Range */}
                  <button
                    type="button"
                    onClick={() => setDateMode('range')}
                    className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                      dateMode === 'range'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-400/30'
                        : 'bg-gray-50/80 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-extrabold">📆 Khoảng ngày</span>
                        {dateMode === 'range' && <Check className="w-4 h-4" />}
                      </div>
                      <p className={`text-[11px] leading-tight ${dateMode === 'range' ? 'text-indigo-100' : 'text-gray-500 dark:text-gray-400'}`}>
                        Từ ngày này đến ngày khác
                      </p>
                    </div>
                  </button>

                  {/* Mode 3: All Goal Remaining */}
                  <button
                    type="button"
                    onClick={() => setDateMode('all_goal')}
                    className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                      dateMode === 'all_goal'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-400/30'
                        : 'bg-gray-50/80 dark:bg-gray-800/60 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-extrabold">🚀 Toàn bộ đếm ngược</span>
                        {dateMode === 'all_goal' && <Check className="w-4 h-4" />}
                      </div>
                      <p className={`text-[11px] leading-tight ${dateMode === 'all_goal' ? 'text-indigo-100' : 'text-gray-500 dark:text-gray-400'}`}>
                        Tất cả các ngày tới ngày mục tiêu
                      </p>
                    </div>
                  </button>
                </div>

                {/* Sub-controls based on active Mode */}
                <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-700/80 space-y-3">
                  {dateMode === 'single' && (
                    <div className="flex flex-wrap items-center gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 dark:text-gray-400 mb-1">Chọn ngày:</label>
                        <input
                          type="date"
                          value={singleDate}
                          onChange={(e) => setSingleDate(e.target.value)}
                          className="px-3 py-1.5 text-xs font-bold rounded-xl bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                        />
                      </div>
                      <div className="flex items-end gap-1.5 pt-4">
                        <button
                          type="button"
                          onClick={() => setSingleDate(todayStr)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100"
                        >
                          Hôm nay
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const tomorrow = new Date();
                            tomorrow.setDate(tomorrow.getDate() + 1);
                            setSingleDate(formatDateToYYYYMMDD(tomorrow));
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100"
                        >
                          Ngày mai
                        </button>
                      </div>
                    </div>
                  )}

                  {dateMode === 'range' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-600 dark:text-gray-400 mb-1">Từ ngày:</label>
                          <input
                            type="date"
                            value={rangeStart}
                            onChange={(e) => setRangeStart(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs font-bold rounded-xl bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-gray-600 dark:text-gray-400 mb-1">Đến ngày:</label>
                          <input
                            type="date"
                            value={rangeEnd}
                            onChange={(e) => setRangeEnd(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs font-bold rounded-xl bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                          />
                        </div>
                      </div>

                      {/* Quick presets */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-bold text-gray-400 mr-1">Chọn nhanh:</span>
                        <button
                          type="button"
                          onClick={() => handleApplyPresetRange(7)}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100"
                        >
                          ⚡ 7 ngày tới
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyPresetRange(14)}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100"
                        >
                          ⚡ 14 ngày (2 tuần)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyPresetRange(30)}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100"
                        >
                          ⚡ 30 ngày (1 tháng)
                        </button>
                        <button
                          type="button"
                          onClick={handleApplyThisMonth}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100"
                        >
                          ⚡ Cả tháng này
                        </button>
                      </div>
                    </div>
                  )}

                  {dateMode === 'all_goal' && (
                    <div className="text-xs text-gray-600 dark:text-gray-300">
                      <span>Tự động thêm vào toàn bộ các ngày từ hôm nay (<strong>{todayStr}</strong>) tới ngày mục tiêu (<strong>{goal?.targetDate ? formatDateToYYYYMMDD(new Date(goal.targetDate)) : 'Hết năm'}</strong>) = <strong>{calculatedDates.length} ngày liên tiếp</strong>.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* ========================================================================= */}
              {/* STEP 3: OPTIONS & LIVE SUMMARY                                            */}
              {/* ========================================================================= */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 dark:text-gray-300 select-none">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300"
                  />
                  <span>Tự động bỏ qua nếu ngày đó đã có công việc cùng tên (Tránh tạo trùng)</span>
                </label>

                {/* Summary Box */}
                <div className="p-3.5 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/15 border border-indigo-500/20 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-indigo-950 dark:text-indigo-200">
                        {tasksToSync.length} đầu việc × {calculatedDates.length} ngày = Dự kiến tạo tối đa {tasksToSync.length * calculatedDates.length} tasks
                      </div>
                      <div className="text-[11px] text-indigo-700 dark:text-indigo-300 truncate max-w-md">
                        {calculatedDates.slice(0, 4).join(', ')}
                        {calculatedDates.length > 4 && ` và +${calculatedDates.length - 4} ngày nữa`}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {!syncResult && (
          <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/90 dark:bg-gray-900/90 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              Hủy bỏ
            </button>

            <button
              type="button"
              onClick={handleExecuteSync}
              disabled={tasksToSync.length === 0 || calculatedDates.length === 0}
              className="px-6 py-2.5 text-xs sm:text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-40 disabled:pointer-events-none rounded-2xl shadow-md shadow-indigo-500/20 flex items-center gap-2 transition-all"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>Tiến hành Đồng bộ ngay ({tasksToSync.length * calculatedDates.length} tasks)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
