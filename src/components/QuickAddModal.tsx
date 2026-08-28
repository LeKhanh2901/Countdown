'use client';

import React, { useState, useCallback } from 'react';
import { X, Clock, Plus, Tag } from 'lucide-react';

const EMOJI_OPTIONS = ['🎯', '🏋️', '📖', '💻', '💧', '❤️', '🛏️', '✍️', '🇬🇧', '🥗', '🧘', '🚀', '💰', '📚', '✨'];
const CATEGORY_DAILY = ['Hàng ngày', 'Sức khỏe', 'Học tập', 'Công việc', 'Tài chính', 'Tâm trí', 'Đời sống', 'Phát triển'];
const CATEGORY_MASTER = ['Mục tiêu chung', 'Sức khỏe', 'Học tập', 'Công việc', 'Tài chính', 'Tâm trí', 'Đời sống', 'Phát triển', 'Sự nghiệp'];

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (title: string, time: string, icon: string, category: string) => void;
  isDaily: boolean;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = React.memo(({
  isOpen,
  onClose,
  onSubmit,
  isDaily,
}) => {
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [icon, setIcon] = useState('🎯');
  const [category, setCategory] = useState(isDaily ? 'Hàng ngày' : 'Mục tiêu chung');
  const categories = isDaily ? CATEGORY_DAILY : CATEGORY_MASTER;

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit(
      title.trim(),
      time.trim() || (isDaily ? 'Hôm nay' : 'Mục tiêu chung'),
      icon,
      category
    );
    onClose();
  }, [title, time, icon, category, isDaily, onSubmit, onClose]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-xs overflow-y-auto overscroll-contain animate-in fade-in duration-200"
      onKeyDown={handleKeyDown}
      onClick={onClose}
    >
      <div
        id="quick-add-modal"
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-gray-800 rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-100 dark:border-gray-700 relative select-none custom-scrollbar my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-slate-100 dark:hover:bg-gray-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              {isDaily ? 'Thêm công việc mới' : 'Thêm mục tiêu tổng'}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {isDaily ? 'Tạo công việc cho ngày đã chọn' : 'Thêm mục tiêu dài hạn'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Emoji + Title */}
          <div className="flex items-center gap-2">
            <select
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="w-12 h-11 text-xl rounded-xl bg-slate-50 dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-center cursor-pointer appearance-none shrink-0 px-1"
            >
              {EMOJI_OPTIONS.map((em) => (
                <option key={em} value={em}>{em}</option>
              ))}
            </select>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isDaily ? 'Tên công việc (vd: Đọc sách 30 phút)...' : 'Tên mục tiêu (vd: Đạt IELTS 7.5)...'}
              required
              autoFocus
              className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Time + Category */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder={isDaily ? 'Thời gian' : 'Giai đoạn'}
                className="w-full px-2.5 py-2 text-xs rounded-lg bg-slate-50 dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-purple-500 shrink-0" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-2 py-2 text-xs rounded-lg bg-slate-50 dark:bg-gray-700 border border-slate-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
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
              disabled={!title.trim()}
              className="px-5 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-xs flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
});
QuickAddModal.displayName = 'QuickAddModal';
