'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { X, Sparkles, Target, Check } from 'lucide-react';
import { Goal } from '@/types';
import { defaultQuotes } from '@/data/initialData';

interface GoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: Goal;
  onSaveGoal: (updatedGoal: Goal) => void;
}

export const GoalModal: React.FC<GoalModalProps> = React.memo(({
  isOpen,
  onClose,
  goal,
  onSaveGoal,
}) => {
  const [title, setTitle] = useState(goal.title);
  const [targetDate, setTargetDate] = useState(
    goal.targetDate.includes('T') ? goal.targetDate.split('T')[0] : goal.targetDate
  );
  const [quote, setQuote] = useState(goal.quote || defaultQuotes[0]);
  const [icon, setIcon] = useState(goal.icon || '🎯');
  const lastGoalIdRef = useRef<string>('');

  // Sync local state when goal changes or modal reopens
  useEffect(() => {
    if (isOpen && goal.id !== lastGoalIdRef.current) {
      lastGoalIdRef.current = goal.id;
      setTitle(goal.title);
      setTargetDate(goal.targetDate.includes('T') ? goal.targetDate.split('T')[0] : goal.targetDate);
      setQuote(goal.quote || defaultQuotes[0]);
      setIcon(goal.icon || '🎯');
    }
  }, [isOpen, goal]);

  const presets = useMemo(() => {
    const hundredDays = new Date();
    hundredDays.setDate(hundredDays.getDate() + 100);
    const dateStr = hundredDays.toISOString().split('T')[0];
    return [
      { label: 'Năm mới 2027', date: '2027-01-01', icon: '🎆' },
      { label: 'Tết Nguyên Đán 2027', date: '2027-02-06', icon: '🧧' },
      { label: 'Mục tiêu 100 ngày', date: dateStr, icon: '🔥' },
      { label: 'Cuối năm 2026', date: '2026-12-31', icon: '🎯' },
    ];
  }, []);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveGoal({
      ...goal,
      title,
      targetDate: `${targetDate}T23:59:59`,
      quote,
      icon,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        id="goal-edit-modal"
        className="w-full max-w-md bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-2xl border border-slate-100 dark:border-gray-700 overflow-hidden relative select-none"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-slate-100 dark:hover:bg-gray-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Cài đặt mục tiêu đếm ngược
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Tùy chỉnh sự kiện và cột mốc thời gian của bạn
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Quick Presets */}
          <div>
            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block">
              Gợi ý cột mốc phổ biến:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {presets.map((p) => (
                <button
                  type="button"
                  key={p.label}
                  onClick={() => {
                    setTitle(p.label);
                    setTargetDate(p.date);
                    setIcon(p.icon);
                  }}
                  className={`flex items-center gap-1.5 p-2 rounded-xl text-xs font-medium border text-left transition-colors ${
                    targetDate === p.date
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-600 text-indigo-700 dark:text-indigo-300'
                      : 'bg-slate-50 dark:bg-gray-700/50 border-slate-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <span>{p.icon}</span>
                  <span className="truncate">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Goal Title */}
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">
              Tên sự kiện / Mục tiêu
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Mục tiêu cuối năm 2026..."
              required
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Target Date */}
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 block">
              Ngày mục tiêu (Deadline)
            </label>
            <div className="relative">
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Motto / Quote */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                Câu nói truyền cảm hứng
              </label>
              <button
                type="button"
                onClick={() => {
                  const randomQ = defaultQuotes[Math.floor(Math.random() * defaultQuotes.length)];
                  setQuote(randomQ);
                }}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" /> Đổi câu khác
              </button>
            </div>
            <textarea
              rows={2}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-xl transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});
GoalModal.displayName = 'GoalModal';
