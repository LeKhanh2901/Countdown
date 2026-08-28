'use client';

import React from 'react';
import {
  Hourglass,
  Settings,
  Sun,
  Moon,
  Smartphone,
  Monitor,
  Home,
  BarChart2,
  Target,
  Bell,
} from 'lucide-react';
import Image from 'next/image';
import { DeviceMode, NavTab } from '@/types';

interface HeaderProps {
  deviceMode?: DeviceMode;
  onToggleDeviceMode?: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenSettings: () => void;
  onOpenGoalModal: () => void;
  onOpenNotifications?: () => void;
  unreadCount?: number;
  currentTab?: NavTab;
  onChangeTab?: (tab: NavTab) => void;
  quote?: string;
  isMobileLayout?: boolean;
}

export const Header: React.FC<HeaderProps> = React.memo(({
  deviceMode = 'responsive',
  onToggleDeviceMode,
  darkMode,
  onToggleDarkMode,
  onOpenSettings,
  onOpenGoalModal,
  onOpenNotifications,
  unreadCount = 0,
  currentTab = 'home',
  onChangeTab,
  quote = '"Không phải còn bao lâu, mà là bạn đã đi được bao xa."',
  isMobileLayout = false,
}) => {
  const desktopTabs: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Trang chủ', icon: <Home className="w-4 h-4" /> },
    { id: 'stats', label: 'Thống kê & Biểu đồ', icon: <BarChart2 className="w-4 h-4" /> },
    { id: 'goals', label: 'Mục tiêu', icon: <Target className="w-4 h-4" /> },
    { id: 'settings', label: 'Cài đặt', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <header className="w-full max-w-5xl mx-auto pt-3 pb-2 px-0 select-none">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        {/* Brand Logo */}
        <div 
          id="brand-logo"
          onClick={onOpenGoalModal}
          className="flex items-center gap-2 cursor-pointer group transition-transform active:scale-95 shrink-0"
          title="Nhấp để đổi mục tiêu đếm ngược"
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20 shadow-xs group-hover:scale-105 transition-all">
            <Hourglass className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
          </div>
          <span className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white tracking-tight">
            My<span className="text-indigo-600 dark:text-indigo-400">Countdown</span>
          </span>
        </div>

        {/* Desktop Navigation Tabs (Trang chủ, Thống kê, Mục tiêu, Cài đặt) */}
        {!isMobileLayout && (
          <nav
            id="desktop-nav-tabs"
            className="hidden sm:flex items-center gap-1 bg-slate-100/90 dark:bg-gray-800/90 p-1 rounded-2xl border border-slate-200/70 dark:border-gray-700/60 shadow-2xs"
          >
            {desktopTabs.map((tab) => {
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    if (tab.id === 'settings') {
                      onOpenSettings();
                    } else if (onChangeTab) {
                      onChangeTab(tab.id);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-gray-700/60'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* Right Tools & Avatar */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Device Preview Mode Switcher (PC vs SP) */}
          {onToggleDeviceMode && (
            <button
              id="device-mode-btn"
              onClick={onToggleDeviceMode}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors border border-gray-200/60 dark:border-gray-700/60"
              title="Chuyển đổi giao diện PC / Điện thoại (SP)"
            >
              {deviceMode === 'mobile_preview' ? (
                <>
                  <Monitor className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Xem PC</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Xem Mobile</span>
                </>
              )}
            </button>
          )}

          {/* Notifications Button */}
          {onOpenNotifications && (
            <button
              id="notifications-btn"
              onClick={onOpenNotifications}
              className="relative p-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all active:scale-95"
              title="Thông báo"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white dark:ring-gray-900" />
              )}
            </button>
          )}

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

      {/* Subtitle / Quote for PC & Mobile View */}
      <div className="mt-2 text-center flex flex-col items-center">
        <h1 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
          Mỗi ngày tốt hơn 1% <Image src="/love-always-wins.png" alt="love" width={18} height={18} className="inline-block animate-bounce align-text-bottom" />
        </h1>
        <p 
          onClick={onOpenGoalModal}
          className="text-xs text-gray-500 dark:text-gray-400 font-medium cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors line-clamp-1 px-2 mt-0.5"
          title="Nhấp để thay đổi châm ngôn"
        >
          {quote}
        </p>
      </div>
    </header>
  );
});

Header.displayName = 'Header';
