'use client';

import React from 'react';
import { X, Volume2, VolumeX, Moon, Sun, RotateCcw, Heart } from 'lucide-react';
import { soundManager } from '@/utils/soundEffects';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onResetData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = React.memo(({
  isOpen,
  onClose,
  soundEnabled,
  onToggleSound,
  darkMode,
  onToggleDarkMode,
  onResetData,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        id="settings-modal"
        className="w-full max-w-md bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-2xl border border-slate-100 dark:border-gray-700 overflow-hidden relative select-none"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-slate-100 dark:hover:bg-gray-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
            ⚙️
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Cài đặt ứng dụng
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Tùy chỉnh giao diện và trải nghiệm của bạn
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Theme Option */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-gray-700/50 border border-slate-200/70 dark:border-gray-600">
            <div className="flex items-center gap-3">
              {darkMode ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">Giao diện tối (Dark Mode)</div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">Bảo vệ mắt vào ban đêm</div>
              </div>
            </div>
            <button
              onClick={onToggleDarkMode}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                darkMode ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-gray-600 justify-start'
              }`}
            >
              <span className="bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform" />
            </button>
          </div>

          {/* Sound Effects Option */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-gray-700/50 border border-slate-200/70 dark:border-gray-600">
            <div className="flex items-center gap-3">
              {soundEnabled ? <Volume2 className="w-5 h-5 text-indigo-500" /> : <VolumeX className="w-5 h-5 text-gray-400" />}
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">Âm thanh tương tác</div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">Âm thanh vui tai khi hoàn thành việc</div>
              </div>
            </div>
            <button
              onClick={() => {
                onToggleSound();
                soundManager.setSoundEnabled(!soundEnabled);
              }}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                soundEnabled ? 'bg-indigo-600 justify-end' : 'bg-slate-300 dark:bg-gray-600 justify-start'
              }`}
            >
              <span className="bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform" />
            </button>
          </div>

          {/* Reset sample data */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-gray-700/50 border border-slate-200/70 dark:border-gray-600 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <RotateCcw className="w-5 h-5 text-red-500" />
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">Khôi phục dữ liệu gốc</div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">Đặt lại danh sách mẫu như hình ảnh</div>
              </div>
            </div>
            <button
              onClick={() => {
                if (window.confirm('Bạn có chắc muốn đặt lại dữ liệu về mặc định ban đầu?')) {
                  onResetData();
                  onClose();
                }
              }}
              className="px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg border border-red-200 dark:border-red-900 transition-colors"
            >
              Đặt lại
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-gray-700/60 text-center">
          <p className="text-[11px] text-gray-400 flex items-center justify-center gap-1">
            MyCountdown v1.0 • Xây dựng với <Heart className="w-3 h-3 text-red-500 fill-red-500" /> & Next.js
          </p>
        </div>
      </div>
    </div>
  );
});
SettingsModal.displayName = 'SettingsModal';
