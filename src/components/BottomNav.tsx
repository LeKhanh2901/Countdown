'use client';

import React from 'react';
import { Home, BarChart2, Plus, Target, Settings } from 'lucide-react';
import { NavTab } from '@/types';

const NAV_TABS: { id: NavTab; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Trang chủ', icon: <Home className="w-5 h-5" /> },
  { id: 'stats', label: 'Thống kê', icon: <BarChart2 className="w-5 h-5" /> },
  { id: 'goals', label: 'Mục tiêu', icon: <Target className="w-5 h-5" /> },
  { id: 'settings', label: 'Cài đặt', icon: <Settings className="w-5 h-5" /> },
];

interface BottomNavProps {
  currentTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  onQuickAdd: () => void;
}

export const BottomNav = React.memo<BottomNavProps>(({
  currentTab,
  onChangeTab,
  onQuickAdd,
}) => {
  return (
    <nav
      id="bottom-navigation-bar"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-t border-slate-200/80 dark:border-gray-800 py-1.5 px-4 select-none max-w-md mx-auto sm:hidden"
    >
      <div className="flex items-center justify-around relative">
        {/* First 2 tabs */}
        {NAV_TABS.slice(0, 2).map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-all ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab.icon}
              <span className="text-[10px] tracking-tight">{tab.label}</span>
            </button>
          );
        })}

        {/* Center elevated Plus button */}
        <div className="relative -top-3">
          <button
            onClick={onQuickAdd}
            className="w-12 h-12 rounded-full bg-indigo-600 dark:bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/40 hover:scale-105 active:scale-95 transition-all"
            title="Thêm nhanh công việc"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        {/* Last 2 tabs */}
        {NAV_TABS.slice(2, 4).map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-all ${
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {tab.icon}
              <span className="text-[10px] tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});

BottomNav.displayName = 'BottomNav';
