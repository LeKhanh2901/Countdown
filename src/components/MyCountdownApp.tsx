'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Goal,
  MasterCategoryItem,
  WeightLog,
  WeightGoalProfile,
  ViewMode,
  NavTab,
  ChecklistTab,
  DeviceMode,
} from '@/types';
import { calculateCountdown, CountdownStats, formatDateToYYYYMMDD } from '@/utils/dateUtils';
import { soundManager } from '@/utils/soundEffects';
import { useSupabaseData } from '@/hooks/useSupabaseData';
import { Header } from '@/components/Header';
import { CountdownCard } from '@/components/CountdownCard';
import { CalendarSection } from '@/components/CalendarSection';
import { ChecklistSection } from '@/components/ChecklistSection';
import { BottomNav } from '@/components/BottomNav';
import { RotateCw } from 'lucide-react';

// Lazy load tab views
const StatsView = React.lazy(() => import('@/components/StatsView').then((m) => ({ default: m.StatsView })));
const GoalsView = React.lazy(() => import('@/components/GoalsView').then((m) => ({ default: m.GoalsView })));

// Lazy load modals
const GoalModal = React.lazy(() => import('@/components/GoalModal').then((m) => ({ default: m.GoalModal })));
const SettingsModal = React.lazy(() => import('@/components/SettingsModal').then((m) => ({ default: m.SettingsModal })));
const QuickAddModal = React.lazy(() => import('@/components/QuickAddModal').then((m) => ({ default: m.QuickAddModal })));
const NotificationsPanel = React.lazy(() => import('@/components/NotificationsPanel').then((m) => ({ default: m.NotificationsPanel })));
const NotionCategoryModal = React.lazy(() => import('@/components/NotionCategoryModal').then((m) => ({ default: m.NotionCategoryModal })));
const GeminiAssistantModal = React.lazy(() => import('@/components/GeminiAssistantModal').then((m) => ({ default: m.GeminiAssistantModal })));
const VoiceAIModal = React.lazy(() => import('@/components/VoiceAIModal').then((m) => ({ default: m.VoiceAIModal })));

export function MyCountdownApp() {
  // ================= Supabase Data (TanStack Query) =================
  const db = useSupabaseData();

  // Convenience aliases
  const goal = db.goal;
  const tasks = db.tasks;
  const masterCategories = db.masterCategories;
  const weightLogs = db.weightLogs;
  const weightProfile = db.weightProfile;
  const dailyProgressData = db.dailyProgressData;
  const notifications = db.notifications;

  // ================= UI-only State (not synced to DB) =================
  const [deviceMode, setDeviceMode] = useState<DeviceMode>(() => {
    if (typeof window !== 'undefined') {
      const savedDevice = localStorage.getItem('mycountdown_device_mode') as DeviceMode;
      if (savedDevice) return savedDevice;
    }
    return 'responsive';
  });
  const [checklistTab, setChecklistTab] = useState<ChecklistTab>('daily');
  const [currentYear, setCurrentYear] = useState<number>(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(new Date().getMonth());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(formatDateToYYYYMMDD(new Date()));
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('mycountdown_theme') === 'dark';
    }
    return false;
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const savedSound = localStorage.getItem('mycountdown_sound');
      if (savedSound !== null) return savedSound === 'true';
    }
    return true;
  });

  // Modals state
  const [isGoalModalOpen, setIsGoalModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState<boolean>(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<MasterCategoryItem | null>(null);
  const [isNotionCategoryOpen, setIsNotionCategoryOpen] = useState<boolean>(false);
  const [isAIOpen, setIsAIOpen] = useState<boolean>(false);
  const [isVoiceOpen, setIsVoiceOpen] = useState<boolean>(false);
  const [voiceInitialCommand, setVoiceInitialCommand] = useState<string>('');

  const openVoice = useCallback(() => {
    soundManager.playClick();
    setIsVoiceOpen(true);
  }, []);
  const closeVoice = useCallback(() => setIsVoiceOpen(false), []);

  // ================= LocalStorage Sync =================
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mycountdown_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('mycountdown_theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('mycountdown_sound', String(soundEnabled));
    soundManager.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    localStorage.setItem('mycountdown_device_mode', deviceMode);
  }, [deviceMode]);

  // Handle ESC key to close any open modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsGoalModalOpen(false);
        setIsSettingsModalOpen(false);
        setIsQuickAddOpen(false);
        setIsNotificationsOpen(false);
        setIsNotionCategoryOpen(false);
        setIsAIOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Filter tasks for the selected date
  const filteredDailyTasks = useMemo(() => {
    return tasks.filter((task) => task.date === selectedDateStr);
  }, [tasks, selectedDateStr]);

  // Compute countdown stats
  const countdownStats: CountdownStats = useMemo(() => {
    return calculateCountdown(goal.targetDate);
  }, [goal.targetDate]);

  // Unread notifications count
  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  // Update browser tab title
  useEffect(() => {
    if (unreadCount > 0) {
      document.title = `(${unreadCount}) MyCountdown · Mỗi ngày tốt hơn 1%`;
    } else {
      document.title = 'MyCountdown · Mỗi ngày tốt hơn 1%';
    }
  }, [unreadCount]);

  // Compute activity dots for calendar
  const activityDots = useMemo(() => {
    const dots: Record<string, boolean> = {};
    tasks.forEach((t) => {
      if (t.completed && t.date) {
        dots[t.date] = true;
      }
    });
    return dots;
  }, [tasks]);

  // Handlers
  const handleSelectDate = useCallback((dateStr: string) => {
    setSelectedDateStr(dateStr);
    const [y, m] = dateStr.split('-').map(Number);
    setCurrentYear(y);
    setCurrentMonth(m - 1);
    soundManager.playClick();
  }, []);

  const handleChangeMonth = useCallback((offset: number) => {
    setCurrentMonth((prev) => {
      let newMonth = prev + offset;
      if (newMonth < 0) {
        newMonth = 11;
        setCurrentYear((y) => y - 1);
      } else if (newMonth > 11) {
        newMonth = 0;
        setCurrentYear((y) => y + 1);
      }
      return newMonth;
    });
    soundManager.playClick();
  }, []);

  const handleChangeYear = useCallback((offset: number) => {
    setCurrentYear((prev) => prev + offset);
    soundManager.playClick();
  }, []);

  const handleGoToday = useCallback(() => {
    const today = new Date();
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    setSelectedDateStr(formatDateToYYYYMMDD(today));
    soundManager.playClick();
  }, []);

  // Daily Tasks
  const handleToggleDailyTask = useCallback((taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    if (!task.completed) soundManager.playCheck();
    else soundManager.playUncheck();
    db.toggleTask(taskId, false, task.completed);
  }, [tasks, db]);

  const handleAddDailyTask = useCallback((title: string, time?: string, icon?: string, category?: string) => {
    db.addTask(title, time || 'Cả ngày', icon || '✨', category || 'Hàng ngày', selectedDateStr, false);
    soundManager.playClick();
  }, [selectedDateStr, db]);

  const handleDeleteDailyTask = useCallback((taskId: string) => {
    db.deleteTask(taskId, false);
    soundManager.playClick();
  }, [db]);

  // Master Categories & Notion Hub
  const handleOpenCategoryPage = useCallback((cat: MasterCategoryItem) => {
    setSelectedCategory(cat);
    setIsNotionCategoryOpen(true);
    soundManager.playClick();
  }, []);

  const handleUpdateCategory = useCallback((updatedCat: MasterCategoryItem) => {
    db.updateCategory({ ...updatedCat, updatedAt: Date.now() });
    if (selectedCategory && selectedCategory.id === updatedCat.id) {
      setSelectedCategory(updatedCat);
    }
  }, [selectedCategory, db]);

  const handleToggleCategorySubtask = useCallback((categoryId: string, subtaskId: string) => {
    const cat = masterCategories.find((c) => c.id === categoryId);
    if (!cat) return;
    const updatedSubtasks = cat.subtasks.map((st) => {
      if (st.id === subtaskId) {
        const nextComp = !st.completed;
        if (nextComp) soundManager.playCheck();
        else soundManager.playUncheck();
        return { ...st, completed: nextComp };
      }
      return st;
    });
    const updatedCat = { ...cat, subtasks: updatedSubtasks, updatedAt: Date.now() };
    db.updateCategory(updatedCat);
    // Also keep the selected category in sync
    if (selectedCategory && selectedCategory.id === categoryId) {
      setSelectedCategory(updatedCat);
    }
  }, [masterCategories, selectedCategory, db]);

  const handleAddMasterCategory = useCallback((title: string, icon: string, subtitle: string) => {
    // For new categories: add optimistically to the DB via a local state approach
    // (no dedicated addCategory mutation yet — update if needed)
    const newCat: MasterCategoryItem = {
      id: `cat_${Date.now()}`,
      order: masterCategories.length + 1,
      title: `${masterCategories.length + 1}. ${title}`,
      subtitle: subtitle || 'Kế hoạch & thói quen mới',
      icon: icon || '🌟',
      themeColor: 'indigo',
      coverGradient: 'from-indigo-500/20 via-blue-500/10 to-transparent',
      summary: 'Mục tiêu cá nhân mới',
      notes: `### 🎯 Kế hoạch:\n- Bắt đầu thực hiện từ hôm nay.`,
      subtasks: [
        { id: `st_${Date.now()}_1`, text: 'Bắt đầu hành động đầu tiên', completed: false, tag: 'Hàng ngày' },
      ],
      links: [],
      updatedAt: Date.now(),
    };
    db.updateCategory(newCat); // upsert (insert) into Supabase
    soundManager.playCelebration();
  }, [masterCategories.length, db]);

  // Sync subtasks to daily checklist
  const handleSyncTasksToDaily = useCallback(
    (
      tasksToSync: { title: string; time?: string; icon?: string; category: string }[],
      targetDates: string[],
      skipDuplicates: boolean
    ) => {
      let createdCount = 0;
      targetDates.forEach((dateStr) => {
        tasksToSync.forEach((item) => {
          if (skipDuplicates) {
            const exists = tasks.some(
              (existing) => existing.date === dateStr && existing.title.trim().toLowerCase() === item.title.trim().toLowerCase()
            );
            if (exists) return;
          }
          db.addTask(item.title, item.time || 'Cả ngày', item.icon || '✨', item.category || 'Glow-Up', dateStr, false);
          createdCount++;
        });
      });
      return createdCount;
    },
    [tasks, db]
  );

  // Weight Logs & Profile
  const handleAddWeightLog = useCallback((newLog: Omit<WeightLog, 'id' | 'createdAt'>) => {
    db.addWeightLog(newLog);
    // Also update current weight in profile
    db.updateWeightProfile({ ...weightProfile, currentWeight: newLog.weight });
    soundManager.playCelebration();
  }, [db, weightProfile]);

  const handleDeleteWeightLog = useCallback((id: string) => {
    db.deleteWeightLog(id);
    soundManager.playClick();
  }, [db]);

  const handleUpdateWeightProfile = useCallback((profile: WeightGoalProfile) => {
    db.updateWeightProfile(profile);
    soundManager.playClick();
  }, [db]);

  // ================= AI Assistant Handlers =================

  const handleAIAddDailyTasks = useCallback(
    (tasks: { title: string; time?: string; icon?: string; category?: string }[], date?: string) => {
      tasks.forEach((t) => {
        db.addTask(t.title, t.time || 'Cả ngày', t.icon || '✨', t.category || 'AI Coach', date || selectedDateStr, false);
      });
      soundManager.playCelebration();
    },
    [db, selectedDateStr]
  );

  const handleAIAddNotionTasks = useCallback(
    (categoryIdentifier: string, tasks: { text: string; tag?: string; icon?: string }[]) => {
      const cat = masterCategories.find(
        (c) => c.id === categoryIdentifier || c.title.toLowerCase().includes(categoryIdentifier.toLowerCase())
      );
      if (!cat) return;
      const updatedSubtasks = [
        ...cat.subtasks,
        ...tasks.map((t) => ({
          id: `st_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          text: t.text,
          completed: false,
          tag: t.tag,
          icon: t.icon,
        })),
      ];
      db.updateCategory({ ...cat, subtasks: updatedSubtasks, updatedAt: Date.now() });
    },
    [masterCategories, db]
  );

  const handleAIAddNotionLink = useCallback(
    (categoryIdentifier: string, link: { title: string; url: string; type: string; description?: string }) => {
      const cat = masterCategories.find(
        (c) => c.id === categoryIdentifier || c.title.toLowerCase().includes(categoryIdentifier.toLowerCase())
      );
      if (!cat) return;
      const newLink = {
        id: `link_${Date.now()}`,
        title: link.title,
        url: link.url,
        type: link.type as 'youtube' | 'tiktok' | 'shopping' | 'doc' | 'web' | 'pinterest',
        description: link.description,
        createdAt: Date.now(),
      };
      db.updateCategory({ ...cat, links: [...cat.links, newLink], updatedAt: Date.now() });
    },
    [masterCategories, db]
  );

  const handleAICreateNotionCategory = useCallback(
    (title: string, subtitle: string, icon: string, tasks: string[], notes?: string) => {
      handleAddMasterCategory(title, icon, subtitle);
      // Note: tasks will be added after category is created via a separate call if needed
      void tasks; void notes;
    },
    [handleAddMasterCategory]
  );

  const handleAIDeleteNotionTask = useCallback(
    (categoryIdentifier: string, taskText: string) => {
      const cat = masterCategories.find(
        (c) => c.id === categoryIdentifier || c.title.toLowerCase().includes(categoryIdentifier.toLowerCase())
      );
      if (!cat) return;
      const lower = taskText.trim().toLowerCase();
      const updatedSubtasks = cat.subtasks.filter(
        (st) => !st.text.toLowerCase().includes(lower)
      );
      db.updateCategory({ ...cat, subtasks: updatedSubtasks, updatedAt: Date.now() });
    },
    [masterCategories, db]
  );

  const handleAIUpdateGoal = useCallback(
    (updates: { title?: string; targetDate?: string; quote?: string }) => {
      const updatedGoal = {
        ...goal,
        ...(updates.title && { title: updates.title }),
        ...(updates.targetDate && { targetDate: updates.targetDate }),
        ...(updates.quote && { quote: updates.quote }),
      };
      db.saveGoal(updatedGoal);
      soundManager.playCelebration();
    },
    [goal, db]
  );

  const handleAIUpdateWeightProfile = useCallback(
    (updates: { targetWeight?: number; currentWeight?: number; heightCm?: number }) => {
      db.updateWeightProfile({
        ...weightProfile,
        ...(updates.targetWeight !== undefined && { targetWeight: updates.targetWeight }),
        ...(updates.currentWeight !== undefined && { currentWeight: updates.currentWeight }),
        ...(updates.heightCm !== undefined && { heightCm: updates.heightCm }),
      });
      soundManager.playClick();
    },
    [weightProfile, db]
  );

  const handleOpenCategoryById = useCallback(
    (categoryId: string) => {
      const cat = masterCategories.find((c) => c.id === categoryId);
      if (cat) {
        setSelectedCategory(cat);
        setIsNotionCategoryOpen(true);
        setActiveTab('home');
        setChecklistTab('master');
      }
    },
    [masterCategories]
  );

  // Notifications
  const markAllNotificationsRead = useCallback(() => {
    db.markAllNotificationsRead();
  }, [db]);

  const clearAllNotifications = useCallback(() => {
    db.clearAllNotifications();
  }, [db]);

  // Goal
  const handleSaveGoal = useCallback((updatedGoal: Goal) => {
    db.saveGoal(updatedGoal);
    setIsGoalModalOpen(false);
    soundManager.playCelebration();
  }, [db]);

  const handleSelectMainGoal = useCallback((selected: Goal) => {
    db.saveGoal(selected);
    setActiveTab('home');
    soundManager.playClick();
  }, [db]);

  const handleToggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
    soundManager.playClick();
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev);
  }, []);

  const handleToggleDeviceMode = useCallback(() => {
    setDeviceMode((prev) => (prev === 'responsive' ? 'mobile_preview' : 'responsive'));
    soundManager.playClick();
  }, []);

  const handleResetData = useCallback(() => {
    // Refetch from Supabase — local state falls back to initial data automatically if DB is empty
    db.refetch();
    setCurrentYear(new Date().getFullYear());
    setCurrentMonth(new Date().getMonth());
    setSelectedDateStr(formatDateToYYYYMMDD(new Date()));
    soundManager.playCelebration();
  }, [db]);

  const openSettings = useCallback(() => setIsSettingsModalOpen(true), []);
  const closeSettingsModal = useCallback(() => setIsSettingsModalOpen(false), []);
  const openGoalModal = useCallback(() => setIsGoalModalOpen(true), []);
  const closeGoalModal = useCallback(() => setIsGoalModalOpen(false), []);
  const openNotifications = useCallback(() => setIsNotificationsOpen(true), []);
  const closeNotifications = useCallback(() => setIsNotificationsOpen(false), []);
  const openAI = useCallback((initialCmd?: string) => {
    setVoiceInitialCommand(initialCmd || '');
    setIsAIOpen(true);
  }, []);
  const closeAI = useCallback(() => {
    setIsAIOpen(false);
    setVoiceInitialCommand('');
  }, []);
  const handleQuickAdd = useCallback(() => setIsQuickAddOpen(true), []);
  const closeQuickAdd = useCallback(() => setIsQuickAddOpen(false), []);

  const handleQuickAddSubmit = useCallback(
    (title: string, time: string, icon: string, category: string) => {
      handleAddDailyTask(title, time, icon, category);
    },
    [handleAddDailyTask]
  );

  const handleTabChange = useCallback((tab: NavTab) => {
    if (tab === 'settings') {
      setIsSettingsModalOpen(true);
    } else {
      setActiveTab(tab);
    }
  }, []);

  // Main application content
  const appContent = (
    <div className="w-full max-w-5xl mx-auto px-2 sm:px-6 py-3 pb-24 sm:pb-12 flex flex-col min-h-screen select-text">
      <Header
        deviceMode={deviceMode}
        onToggleDeviceMode={handleToggleDeviceMode}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        onOpenSettings={openSettings}
        onOpenGoalModal={openGoalModal}
        onOpenNotifications={openNotifications}
        unreadCount={unreadCount}
        currentTab={activeTab}
        onChangeTab={handleTabChange}
        quote={goal.quote}
        isMobileLayout={deviceMode === 'mobile_preview'}
      />

      <main className="flex-1 w-full mt-2 space-y-4 px-1 sm:px-2">
        {activeTab === 'home' && (
          <>
            <CountdownCard goal={goal} stats={countdownStats} onOpenGoalModal={openGoalModal} />
            <CalendarSection
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              currentYear={currentYear}
              currentMonth={currentMonth}
              selectedDateStr={selectedDateStr}
              onSelectDate={handleSelectDate}
              onChangeMonth={handleChangeMonth}
              onChangeYear={handleChangeYear}
              onGoToday={handleGoToday}
              activityDots={activityDots}
            />
            <ChecklistSection
              dailyTasks={filteredDailyTasks}
              masterCategories={masterCategories}
              selectedDateStr={selectedDateStr}
              checklistTab={checklistTab}
              onChangeChecklistTab={setChecklistTab}
              onToggleDailyTask={handleToggleDailyTask}
              onAddDailyTask={handleAddDailyTask}
              onDeleteDailyTask={handleDeleteDailyTask}
              onOpenCategoryPage={handleOpenCategoryPage}
              onToggleCategorySubtask={handleToggleCategorySubtask}
              onAddMasterCategory={handleAddMasterCategory}
              weightLogs={weightLogs}
              weightProfile={weightProfile}
              onAddWeightLog={handleAddWeightLog}
              onDeleteWeightLog={handleDeleteWeightLog}
              onUpdateWeightProfile={handleUpdateWeightProfile}
            />
          </>
        )}

        {activeTab === 'stats' && (
          <React.Suspense fallback={<div className="text-center py-10 text-sm text-gray-400">Đang tải biểu đồ...</div>}>
            <StatsView
              tasks={tasks}
              masterCategories={masterCategories}
              activityDots={activityDots}
              weightLogs={weightLogs}
              weightProfile={weightProfile}
              dailyProgressData={dailyProgressData}
              onAddWeightLog={handleAddWeightLog}
              onDeleteWeightLog={handleDeleteWeightLog}
              onUpdateWeightProfile={handleUpdateWeightProfile}
            />
          </React.Suspense>
        )}

        {activeTab === 'goals' && (
          <React.Suspense fallback={<div className="text-center py-10 text-sm text-gray-400">Đang tải mục tiêu...</div>}>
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
              onClose={() => setActiveTab('home')}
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

      {/* Floating Action Area (Voice AI & AI Assistant & Quick Reload) */}
      <div className="fixed bottom-20 right-3 sm:bottom-8 sm:right-6 z-50 flex flex-col items-end gap-2.5 select-none">
        {/* Floating Voice AI Dialog Button (Sci-Fi Voice-to-Voice) */}
        <button
          onClick={openVoice}
          className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2.5 rounded-full bg-gradient-to-tr from-sky-600 via-indigo-600 to-cyan-500 text-white shadow-lg sm:shadow-xl shadow-sky-500/40 hover:scale-105 active:scale-95 transition-all duration-200 group border border-sky-300/40 animate-pulse"
          title="Mở Trò chuyện Giọng nói Voice AI (Trực tiếp)"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-xs sm:text-sm font-black tracking-wide font-mono">🎙️ VOICE AI</span>
        </button>

        {/* Floating AI Assistant Button (Text & Assistant) */}
        <button
          onClick={() => openAI()}
          className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2.5 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg sm:shadow-xl shadow-indigo-600/40 hover:scale-105 active:scale-95 transition-all duration-200 group"
          title="Mở AI Assistant (Chatbot & Cẩm nang)"
        >
          <span className="text-sm sm:text-base group-hover:animate-bounce">✨</span>
          <span className="text-xs sm:text-sm font-bold tracking-wide">AI Assistant</span>
        </button>

        {/* Quick Web Reload Button */}
        <button
          onClick={() => {
            soundManager.playClick();
            window.location.reload();
          }}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/95 dark:bg-gray-800/95 text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-gray-800 shadow-md sm:shadow-lg shadow-black/10 border border-slate-200/90 dark:border-gray-700/90 flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-200"
          title="Tải lại trang web (F5 / Reload)"
        >
          <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform active:rotate-180 duration-300" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FD] dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors duration-200">
      {/* Device Mode Wrapper (PC View vs Phone Preview Frame) */}
      {deviceMode === 'mobile_preview' ? (
        <div className="min-h-screen bg-slate-900/90 py-6 px-2 flex flex-col items-center justify-center">
          {/* Top Frame Bar for returning to PC view */}
          <div className="mb-4 flex items-center gap-3 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full text-white text-xs font-medium border border-white/20 shadow-lg">
            <span>📱 Khung xem trước Điện thoại (Mobile Frame)</span>
            <button
              onClick={handleToggleDeviceMode}
              className="px-2.5 py-1 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all active:scale-95"
            >
              Mở rộng toàn màn hình PC
            </button>
          </div>

          {/* Smartphone Simulator Frame */}
          <div className="relative w-full max-w-[420px] h-[880px] bg-[#F7F8FD] dark:bg-gray-950 rounded-[44px] shadow-2xl border-[10px] border-gray-900 dark:border-gray-800 overflow-hidden flex flex-col">
            {/* Phone Speaker & Dynamic Island / Notch */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-5 bg-gray-900 rounded-full z-50 flex items-center justify-center">
              <div className="w-10 h-1.5 bg-gray-700 rounded-full" />
            </div>

            {/* Phone Scrollable Screen */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden pt-4 custom-scrollbar">
              {appContent}
            </div>
          </div>
        </div>
      ) : (
        appContent
      )}

      {/* Goal Modal */}
      {isGoalModalOpen && (
        <React.Suspense fallback={null}>
          <GoalModal isOpen={isGoalModalOpen} onClose={closeGoalModal} goal={goal} onSaveGoal={handleSaveGoal} />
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

      {/* Notifications Drawer */}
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

      {/* Gemini AI Assistant Modal */}
      {isAIOpen && (
        <React.Suspense fallback={null}>
          <GeminiAssistantModal
            isOpen={isAIOpen}
            onClose={closeAI}
            goal={goal}
            weightProfile={weightProfile}
            weightLogs={weightLogs}
            masterCategories={masterCategories}
            selectedDateStr={selectedDateStr}
            onAddWeightLog={handleAddWeightLog}
            onDeleteAllWeightLogs={db.deleteAllWeightLogs}
            onDeleteWeightLog={handleDeleteWeightLog}
            onAddDailyTasks={handleAIAddDailyTasks}
            onDeleteDailyTasks={db.deleteDailyTasks}
            onAddNotionTasks={handleAIAddNotionTasks}
            onDeleteNotionTask={handleAIDeleteNotionTask}
            onAddNotionLink={handleAIAddNotionLink}
            onCreateNotionCategory={handleAICreateNotionCategory}
            onUpdateGoal={handleAIUpdateGoal}
            onUpdateWeightProfile={handleAIUpdateWeightProfile}
            onOpenCategoryById={handleOpenCategoryById}
            initialCommand={voiceInitialCommand}
          />
        </React.Suspense>
      )}

      {/* Notion Master Category Detail Slide-over Modal */}
      {isNotionCategoryOpen && selectedCategory && (
        <React.Suspense fallback={null}>
          <NotionCategoryModal
            isOpen={isNotionCategoryOpen}
            onClose={() => setIsNotionCategoryOpen(false)}
            category={selectedCategory}
            allCategories={masterCategories}
            onSelectCategory={(cat) => setSelectedCategory(cat)}
            onUpdateCategory={handleUpdateCategory}
            weightLogs={weightLogs}
            weightProfile={weightProfile}
            onAddWeightLog={handleAddWeightLog}
            onDeleteWeightLog={handleDeleteWeightLog}
            onUpdateWeightProfile={handleUpdateWeightProfile}
            goal={goal}
            currentSelectedDate={selectedDateStr}
            onSyncTasksToDaily={handleSyncTasksToDaily}
          />
        </React.Suspense>
      )}

      {/* Standalone Voice AI Assistant Modal (Direct Voice Dialogue) */}
      {isVoiceOpen && (
        <React.Suspense fallback={null}>
          <VoiceAIModal
            isOpen={isVoiceOpen}
            onClose={closeVoice}
            goal={goal}
            weightProfile={weightProfile}
            weightLogs={weightLogs}
            masterCategories={masterCategories}
            selectedDateStr={selectedDateStr}
            onAddWeightLog={handleAddWeightLog}
            onDeleteAllWeightLogs={db.deleteAllWeightLogs}
            onDeleteWeightLog={handleDeleteWeightLog}
            onAddDailyTasks={handleAIAddDailyTasks}
            onDeleteDailyTasks={db.deleteDailyTasks}
            onAddNotionTasks={handleAIAddNotionTasks}
            onDeleteNotionTask={handleAIDeleteNotionTask}
            onAddNotionLink={handleAIAddNotionLink}
            onCreateNotionCategory={handleAICreateNotionCategory}
            onUpdateGoal={handleAIUpdateGoal}
            onUpdateWeightProfile={handleAIUpdateWeightProfile}
            onOpenCategoryById={handleOpenCategoryById}
          />
        </React.Suspense>
      )}
    </div>
  );
}
