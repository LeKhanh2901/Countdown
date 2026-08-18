'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { defaultGoal } from '@/data/initialData';
import { Goal, ViewMode, NavTab, ChecklistTab } from '@/types';
import { formatDateToYYYYMMDD } from '@/utils/dateUtils';
import { useSupabaseData } from '@/hooks/useSupabaseData';
import { Header } from '@/components/Header';
import { CountdownCard } from '@/components/CountdownCard';
import { CalendarSection } from '@/components/CalendarSection';
import { ChecklistSection } from '@/components/ChecklistSection';
import { BottomNav } from '@/components/BottomNav';
import { RefreshCw } from 'lucide-react';

// Lazy load tab views (not needed on initial home render)
const StatsView = React.lazy(() => import('@/components/StatsView').then(m => ({ default: m.StatsView })));
const GoalsView = React.lazy(() => import('@/components/GoalsView').then(m => ({ default: m.GoalsView })));

// Lazy load modals (not needed on initial render)
const GoalModal = React.lazy(() => import('@/components/GoalModal').then(m => ({ default: m.GoalModal })));
const SettingsModal = React.lazy(() => import('@/components/SettingsModal').then(m => ({ default: m.SettingsModal })));
const QuickAddModal = React.lazy(() => import('@/components/QuickAddModal').then(m => ({ default: m.QuickAddModal })));
const NotificationsPanel = React.lazy(() => import('@/components/NotificationsPanel').then(m => ({ default: m.NotificationsPanel })));

export function MyCountdownApp() {
  // Supabase data hook
  const {
    goal: dbGoal,
    tasks,
    masterTasks,
    notifications,
    loading,
    saveGoal,
    addTask,
    toggleTask,
    deleteTask,
    markAllNotificationsRead,
    clearAllNotifications,
    refetch,
  } = useSupabaseData();

  const goal = dbGoal || defaultGoal;

  // UI-only state (not persisted to DB)
  const [checklistTab, setChecklistTab] = useState<ChecklistTab>('daily');
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const [currentMonth, setCurrentMonth] = useState<number>(7);
  const [selectedDateStr, setSelectedDateStr] = useState<string>('2026-08-18');
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Modals
  const [isGoalModalOpen, setIsGoalModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState<boolean>(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  // Theme - localStorage only (UI preference, not DB data)
  const hydratedRef = React.useRef(false);
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    const savedTheme = localStorage.getItem('mycountdown_theme');
    if (savedTheme === 'dark') {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
    hydratedRef.current = true;
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mycountdown_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('mycountdown_theme', 'light');
    }
  }, [darkMode]);

  // Update browser tab title with unread notification count
  useEffect(() => {
    if (unreadCount > 0) {
      document.title = `(${unreadCount}) MyCountdown · Mỗi ngày tốt hơn 1%`;
    } else {
      document.title = 'MyCountdown · Mỗi ngày tốt hơn 1%';
    }
  }, [unreadCount]);

  // Compute Activity dots for calendar
  const activityDots = useMemo(() => {
    const dots: Record<string, boolean> = {};
    tasks.forEach((t) => {
      if (t.completed && t.date) dots[t.date] = true;
    });
    return dots;
  }, [tasks]);

  // Filter daily tasks for the selected date
  const filteredDailyTasks = useMemo(
    () => tasks.filter((t) => t.date === selectedDateStr),
    [tasks, selectedDateStr]
  );

  // All tasks combined for stats view
  const allTasks = useMemo(() => [...tasks, ...masterTasks], [tasks, masterTasks]);

  // ============= Handlers =============

  const handleToggleDailyTask = useCallback((taskId: string, currentCompleted: boolean) => toggleTask(taskId, false, currentCompleted), [toggleTask]);
  const handleAddDailyTask = useCallback((title: string, time: string, icon: string, category?: string) =>
    addTask(title, time, icon, category || 'Hàng ngày', selectedDateStr, false),
  [addTask, selectedDateStr]);
  const handleDeleteDailyTask = useCallback((taskId: string) => deleteTask(taskId, false), [deleteTask]);

  const handleToggleMasterTask = useCallback((taskId: string, currentCompleted: boolean) => toggleTask(taskId, true, currentCompleted), [toggleTask]);
  const handleAddMasterTask = useCallback((title: string, time: string, icon: string, category?: string) =>
    addTask(title, time, icon, category || 'Mục tiêu chung', '', true),
  [addTask]);
  const handleDeleteMasterTask = useCallback((taskId: string) => deleteTask(taskId, true), [deleteTask]);

  const handleResetData = useCallback(() => {
    setCurrentYear(2026);
    setCurrentMonth(7);
    setSelectedDateStr('2026-08-18');
  }, []);

  const handleChangeMonth = useCallback((offset: number) => {
    let newMonth = currentMonth + offset;
    let newYear = currentYear;
    if (newMonth < 0) { newMonth = 11; newYear -= 1; }
    else if (newMonth > 11) { newMonth = 0; newYear += 1; }
    setCurrentMonth(newMonth);
    if (newYear !== currentYear) setCurrentYear(newYear);
  }, [currentMonth, currentYear]);

  const handleChangeYear = useCallback((offset: number) => setCurrentYear((prev) => prev + offset), []);
  const handleGoToday = useCallback(() => {
    const today = new Date();
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    setSelectedDateStr(formatDateToYYYYMMDD(today));
  }, []);
  const handleToggleDarkMode = useCallback(() => setDarkMode((prev) => !prev), []);
  const handleToggleSound = useCallback(() => setSoundEnabled((prev) => !prev), []);
  const openSettings = useCallback(() => setIsSettingsModalOpen(true), []);
  const openGoalModal = useCallback(() => setIsGoalModalOpen(true), []);
  const closeGoalModal = useCallback(() => setIsGoalModalOpen(false), []);
  const closeSettingsModal = useCallback(() => setIsSettingsModalOpen(false), []);
  const closeQuickAdd = useCallback(() => setIsQuickAddOpen(false), []);
  const openNotifications = useCallback(() => setIsNotificationsOpen(true), []);
  const closeNotifications = useCallback(() => setIsNotificationsOpen(false), []);
  const closeSettingsTab = useCallback(() => setActiveTab('home'), []);
  const handleSelectMonth = useCallback((m: number) => {
    handleChangeMonth(m - currentMonth);
    setViewMode('month');
  }, [handleChangeMonth, currentMonth]);
  const handleSelectMainGoal = useCallback((selected: Goal) => {
    saveGoal(selected);
    setActiveTab('home');
  }, [saveGoal]);
  const handleTabChange = useCallback((tab: NavTab) => {
    if (tab === 'settings') setIsSettingsModalOpen(true);
    else setActiveTab(tab);
  }, []);
  const handleQuickAdd = useCallback(() => setIsQuickAddOpen(true), []);
  const handleQuickAddSubmit = useCallback((title: string, time: string, icon: string, category: string) => {
    if (checklistTab === 'daily') handleAddDailyTask(title, time, icon, category);
    else handleAddMasterTask(title, time, icon, category);
  }, [checklistTab, handleAddDailyTask, handleAddMasterTask]);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    refetch();
    setTimeout(() => setIsRefreshing(false), 1000);
  }, [refetch]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8FD] dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-gray-500 dark:text-gray-400">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FD] dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-200">
      <div className="w-full max-w-5xl mx-auto px-2 sm:px-6 py-4 pb-24 sm:pb-12 flex flex-col min-h-screen">
        <Header
          darkMode={darkMode}
          onToggleDarkMode={handleToggleDarkMode}
          onOpenSettings={openSettings}
          onOpenGoalModal={openGoalModal}
          onOpenNotifications={openNotifications}
          unreadCount={unreadCount}
          quote={goal.quote}
        />

        <main className="flex-1 w-full mt-3 space-y-5 px-2">
          <button
          onClick={handleRefresh}
          className="fixed bottom-20 sm:bottom-4 right-1 z-50 w-8 h-8 rounded-full bg-white/90 dark:bg-gray-800/90 shadow-md border border-slate-100 dark:border-gray-700 text-indigo-500 hover:bg-indigo-50 dark:hover:bg-gray-700 transition-colors active:scale-90 flex items-center justify-center"
          title="Làm mới dữ liệu"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>

        {activeTab === 'home' && (
            <>
              <CountdownCard goal={goal} onOpenGoalModal={openGoalModal} />
              <CalendarSection
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                currentYear={currentYear}
                currentMonth={currentMonth}
                selectedDateStr={selectedDateStr}
                onSelectDate={setSelectedDateStr}
                onChangeMonth={handleChangeMonth}
                onChangeYear={handleChangeYear}
                onGoToday={handleGoToday}
                onSelectMonth={handleSelectMonth}
                activityDots={activityDots}
              />
              <ChecklistSection
                dailyTasks={filteredDailyTasks}
                masterTasks={masterTasks}
                selectedDateStr={selectedDateStr}
                checklistTab={checklistTab}
                onChangeChecklistTab={setChecklistTab}
                onToggleDailyTask={handleToggleDailyTask}
                onAddDailyTask={handleAddDailyTask}
                onDeleteDailyTask={handleDeleteDailyTask}
                onToggleMasterTask={handleToggleMasterTask}
                onAddMasterTask={handleAddMasterTask}
                onDeleteMasterTask={handleDeleteMasterTask}
              />
            </>
          )}

          {activeTab === 'stats' && (
            <React.Suspense fallback={<div className="text-center py-10 text-sm text-gray-400">Đang tải...</div>}>
              <StatsView tasks={allTasks} activityDots={activityDots} />
            </React.Suspense>
          )}

          {activeTab === 'goals' && (
            <React.Suspense fallback={<div className="text-center py-10 text-sm text-gray-400">Đang tải...</div>}>
              <GoalsView
                currentGoal={goal}
                onSelectMainGoal={handleSelectMainGoal}
                onOpenNewGoalModal={openGoalModal}
              />
            </React.Suspense>
          )}

          {activeTab === 'settings' && (
            <div className="p-2">
              <div className="text-center py-4">
                <h2 className="text-lg font-bold">Cài đặt hệ thống</h2>
              </div>
              <SettingsModal
                isOpen={true}
                onClose={closeSettingsTab}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                darkMode={darkMode}
                onToggleDarkMode={handleToggleDarkMode}
                onResetData={handleResetData}
              />
            </div>
          )}
        </main>

        <BottomNav
          currentTab={activeTab}
          onChangeTab={handleTabChange}
          onQuickAdd={handleQuickAdd}
        />
      </div>

      {/* Goal Edit Modal */}
      {isGoalModalOpen && (
        <React.Suspense fallback={null}>
          <GoalModal isOpen={isGoalModalOpen} onClose={closeGoalModal} goal={goal} onSaveGoal={saveGoal} />
        </React.Suspense>
      )}

      {/* Settings Modal */}
      {isSettingsModalOpen && (
        <React.Suspense fallback={null}>
          <SettingsModal
            isOpen={isSettingsModalOpen}
            onClose={closeSettingsModal}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            darkMode={darkMode}
            onToggleDarkMode={handleToggleDarkMode}
            onResetData={handleResetData}
          />
        </React.Suspense>
      )}

      {/* Quick Add Modal */}
      {isQuickAddOpen && (
        <React.Suspense fallback={null}>
          <QuickAddModal
            key={checklistTab}
            isOpen={isQuickAddOpen}
            onClose={closeQuickAdd}
            onSubmit={handleQuickAddSubmit}
            isDaily={checklistTab === 'daily'}
          />
        </React.Suspense>
      )}

      {/* Notifications Panel */}
      {isNotificationsOpen && (
        <React.Suspense fallback={null}>
          <NotificationsPanel
            isOpen={isNotificationsOpen}
            onClose={closeNotifications}
            notifications={notifications}
            onMarkAllRead={markAllNotificationsRead}
            onClearAll={clearAllNotifications}
          />
        </React.Suspense>
      )}
    </div>
  );
}
