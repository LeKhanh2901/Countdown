'use client';

import React from 'react';
import { Hourglass, Settings, Sun, Moon, Bell } from 'lucide-react';

import Image from 'next/image';

interface HeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenSettings: () => void;
  onOpenGoalModal: () => void;
  onOpenNotifications: () => void;
  unreadCount?: number;
  quote?: string;
}

export const Header = React.memo<HeaderProps>(({
  darkMode,
  onToggleDarkMode,
  onOpenSettings,
  onOpenGoalModal,
  onOpenNotifications,
  unreadCount = 0,
  quote = '"Không phải còn bao lâu, mà là bạn đã đi được bao xa."',
}) => {
  return (
    <header className="w-full max-w-5xl mx-auto pt-4 pb-2 px-4 select-none">
      <div className="flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          id="brand-logo"
          onClick={onOpenGoalModal}
          className="flex items-center gap-2 cursor-pointer group transition-transform active:scale-95"
          title="Nhấp để đổi mục tiêu đếm ngược"
        >
          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20 shadow-xs group-hover:scale-105 transition-all">
            <Hourglass className="w-5 h-5 animate-pulse" />
          </div>
          <span className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
            My<span className="text-indigo-600 dark:text-indigo-400">Countdown</span>
          </span>
        </div>

        {/* Center Motto on PC / Desktop view */}
        <div className="hidden md:flex flex-col items-center text-center">
            <h1 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              Mỗi ngày tốt hơn 1% <Image src="/love-always-wins.png" alt="love" width={20} height={20} className="inline-block animate-bounce align-text-bottom" />
            </h1>
            <p 
              onClick={onOpenGoalModal}
              className="text-xs text-gray-500 dark:text-gray-400 font-medium cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              title="Nhấp để thay đổi châm ngôn"
            >
              {quote}
            </p>
          </div>

        {/* Right Tools & Avatar */}
        <div className="flex items-center gap-2">
          {/* Notifications Bell */}
          <button
            id="notifications-btn"
            onClick={onOpenNotifications}
            className="relative p-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all active:scale-95"
            title="Thông báo"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-gray-900">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Settings Button */}
          <button
            id="settings-btn"
            onClick={onOpenSettings}
            className="p-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all active:scale-95"
            title="Cài đặt"
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* Dark/Light mode toggle */}
          <button
            id="theme-toggle-btn"
            onClick={onToggleDarkMode}
            className="p-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all active:scale-95"
            title={darkMode ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
          >
            {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
          </button>

          {/* User Profile Avatar */}
          <div 
            id="user-avatar-btn"
            onClick={onOpenSettings}
            className="relative cursor-pointer group"
          >
            <Image
              src="/Image.png"
              alt="User profile"
              width={36}
              height={36}
              className="w-9 h-9 rounded-full object-cover ring-2 ring-indigo-500/20 group-hover:ring-indigo-500 transition-all"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-gray-900"></span>
          </div>
        </div>
      </div>
    </header>
  );
});

Header.displayName = 'Header';
