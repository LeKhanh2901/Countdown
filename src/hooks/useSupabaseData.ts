'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/utils/supabase/client';
import {
  Goal,
  TaskItem,
  MasterCategoryItem,
  WeightLog,
  WeightGoalProfile,
  DailyChecklistProgressPoint,
  AppNotification,
} from '@/types';

const fallbackGoal: Goal = {
  id: 'goal_default',
  title: 'Mỗi ngày tốt hơn 1%',
  targetDate: '2026-12-31T23:59:59',
  quote: '"Mỗi ngày tốt hơn 1% — sau 1 năm bạn sẽ tốt hơn 37 lần."',
  category: 'Phát triển bản thân',
  icon: '🎯',
  color: '#6366f1',
};

const fallbackWeightProfile: WeightGoalProfile = {
  startWeight: 0,
  currentWeight: 0,
  targetWeight: 0,
  heightCm: 165,
  startDate: new Date().toISOString().split('T')[0],
  targetDate: '2026-12-31',
  unit: 'kg',
};

// ============= Database Row Types =============

interface DbGoal {
  id: string;
  title: string;
  target_date: string;
  start_date?: string | null;
  quote?: string | null;
  category?: string | null;
  icon?: string | null;
  color?: string | null;
}

interface DbTask {
  id: string;
  title: string;
  completed: boolean;
  time: string | null;
  date: string | null;
  icon: string | null;
  category: string | null;
  is_master: boolean;
  created_at: string;
}

interface DbMasterCategory {
  id: string;
  order_num: number;
  title: string;
  subtitle: string;
  icon: string;
  theme_color: string;
  cover_gradient: string;
  cover_image?: string;
  summary: string;
  notes: string;
  metric?: {
    label: string;
    current: string;
    target: string;
    unit?: string;
  };
  subtasks: {
    id: string;
    text: string;
    completed: boolean;
    tag?: string;
    time?: string;
    icon?: string;
  }[];
  links: {
    id: string;
    title: string;
    url: string;
    type: 'youtube' | 'tiktok' | 'shopping' | 'doc' | 'web' | 'pinterest';
    platformName?: string;
    category?: string;
    tags?: string[];
    description?: string;
    createdAt: number;
  }[];
  updated_at: string;
}

interface DbWeightLog {
  id: string;
  date: string;
  weight: number;
  waist?: number | null;
  body_fat?: number | null;
  notes?: string | null;
  created_at: string;
}

interface DbWeightProfile {
  id: string;
  start_weight: number;
  current_weight: number;
  target_weight: number;
  height_cm: number;
  start_date: string;
  target_date: string;
  unit: string;
}

interface DbDailyProgress {
  id: string;
  date: string;
  day_label: string;
  total: number;
  completed: number;
  rate: number;
}

interface DbNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

// ============= Converters =============

function dbGoalToGoal(db: DbGoal): Goal {
  return {
    id: db.id,
    title: db.title,
    targetDate: db.target_date,
    startDate: db.start_date || undefined,
    quote: db.quote || '',
    category: db.category || 'Phát triển bản thân',
    icon: db.icon || '🎯',
    color: db.color || '#6366f1',
  };
}

function dbTaskToTaskItem(db: DbTask): TaskItem {
  return {
    id: db.id,
    title: db.title,
    completed: db.completed,
    time: db.time || '',
    date: db.date || '',
    icon: db.icon || '✨',
    category: db.category || 'Hàng ngày',
    createdAt: new Date(db.created_at).getTime(),
  };
}

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'Vừa xong';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Hôm qua';
  if (days < 7) return `${days} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}

function dbNotificationToAppNotification(db: DbNotification): AppNotification {
  return {
    id: db.id,
    type: db.type as AppNotification['type'],
    title: db.title,
    message: db.message,
    time: timeAgo(new Date(db.created_at)),
    read: db.read,
  };
}

// ============= Query Keys =============

let _taskOptCounter = 0;
const uniqueOptId = () => `${Date.now()}_${++_taskOptCounter}_${Math.random().toString(36).substr(2, 4)}`;

export const queryKeys = {
  goal: ['goal'] as const,
  tasks: ['tasks'] as const,
  masterCategories: ['masterCategories'] as const,
  weightLogs: ['weightLogs'] as const,
  weightProfile: ['weightProfile'] as const,
  dailyProgress: ['dailyProgress'] as const,
  notifications: ['notifications'] as const,
};

// ============= Supabase Client & Fetchers =============

const supabase = createClient();

async function fetchGoal(): Promise<Goal> {
  try {
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return fallbackGoal;
    return dbGoalToGoal(data as DbGoal);
  } catch {
    return fallbackGoal;
  }
}

async function fetchTasks(): Promise<{ daily: TaskItem[]; master: TaskItem[] }> {
  try {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      return { daily: [], master: [] };
    }

    const all = (data as DbTask[]).map(dbTaskToTaskItem);
    return {
      daily: all.filter((t) => !t.id.startsWith('master_')),
      master: all.filter((t) => t.id.startsWith('master_')),
    };
  } catch {
    return { daily: [], master: [] };
  }
}

async function fetchMasterCategories(): Promise<MasterCategoryItem[]> {
  try {
    const { data, error } = await supabase
      .from('master_categories')
      .select('*')
      .order('order_num', { ascending: true });

    if (error || !data || data.length === 0) {
      return [];
    }

    return (data as DbMasterCategory[]).map((row) => ({
      id: row.id,
      order: row.order_num,
      title: row.title,
      subtitle: row.subtitle,
      icon: row.icon,
      themeColor: row.theme_color,
      coverGradient: row.cover_gradient,
      coverImage: row.cover_image,
      summary: row.summary,
      notes: row.notes,
      metric: row.metric,
      subtasks: row.subtasks || [],
      links: row.links || [],
      updatedAt: new Date(row.updated_at).getTime(),
    }));
  } catch {
    return [];
  }
}

async function fetchWeightLogs(): Promise<WeightLog[]> {
  try {
    const { data, error } = await supabase
      .from('weight_logs')
      .select('*')
      .order('date', { ascending: true });

    if (error || !data || data.length === 0) {
      return [];
    }

    return (data as DbWeightLog[]).map((row) => ({
      id: row.id,
      date: row.date,
      weight: Number(row.weight),
      waist: row.waist ? Number(row.waist) : undefined,
      bodyFat: row.body_fat ? Number(row.body_fat) : undefined,
      notes: row.notes || undefined,
      createdAt: new Date(row.created_at).getTime(),
    }));
  } catch {
    return [];
  }
}

async function fetchWeightProfile(): Promise<WeightGoalProfile> {
  try {
    const { data, error } = await supabase
      .from('weight_profile')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return fallbackWeightProfile;
    }

    const row = data as DbWeightProfile;
    return {
      startWeight: Number(row.start_weight),
      currentWeight: Number(row.current_weight),
      targetWeight: Number(row.target_weight),
      heightCm: Number(row.height_cm),
      startDate: row.start_date,
      targetDate: row.target_date,
      unit: row.unit || 'kg',
    };
  } catch {
    return fallbackWeightProfile;
  }
}

async function fetchDailyProgress(): Promise<DailyChecklistProgressPoint[]> {
  try {
    const { data, error } = await supabase
      .from('daily_progress')
      .select('*')
      .order('date', { ascending: true });

    if (error || !data || data.length === 0) {
      return [];
    }

    return (data as DbDailyProgress[]).map((row) => ({
      date: row.date,
      dayLabel: row.day_label,
      total: row.total,
      completed: row.completed,
      rate: Number(row.rate),
    }));
  } catch {
    return [];
  }
}

async function fetchNotifications(): Promise<AppNotification[]> {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return (data as DbNotification[]).map(dbNotificationToAppNotification);
  } catch {
    return [];
  }
}

// ============= Central Hook =============

export function useSupabaseData() {
  const queryClient = useQueryClient();

  // Queries
  const goalQuery = useQuery({ queryKey: queryKeys.goal, queryFn: fetchGoal });
  const tasksQuery = useQuery({ queryKey: queryKeys.tasks, queryFn: fetchTasks });
  const masterCategoriesQuery = useQuery({ queryKey: queryKeys.masterCategories, queryFn: fetchMasterCategories });
  const weightLogsQuery = useQuery({ queryKey: queryKeys.weightLogs, queryFn: fetchWeightLogs });
  const weightProfileQuery = useQuery({ queryKey: queryKeys.weightProfile, queryFn: fetchWeightProfile });
  const dailyProgressQuery = useQuery({ queryKey: queryKeys.dailyProgress, queryFn: fetchDailyProgress });
  const notificationsQuery = useQuery({ queryKey: queryKeys.notifications, queryFn: fetchNotifications });

  // ============= Goal Mutation =============
  const saveGoalMutation = useMutation({
    mutationFn: async (updatedGoal: Goal) => {
      try {
        await supabase.from('goals').upsert({
          id: updatedGoal.id,
          title: updatedGoal.title,
          target_date: updatedGoal.targetDate,
          start_date: updatedGoal.startDate,
          quote: updatedGoal.quote,
          category: updatedGoal.category,
          icon: updatedGoal.icon,
          color: updatedGoal.color,
        });
      } catch {}
      return updatedGoal;
    },
    onMutate: async (updatedGoal) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.goal });
      const prev = queryClient.getQueryData<Goal>(queryKeys.goal);
      queryClient.setQueryData<Goal>(queryKeys.goal, updatedGoal);
      return { prev };
    },
    onError: (_err, _updatedGoal, context) => {
      if (context?.prev) queryClient.setQueryData(queryKeys.goal, context.prev);
    },
  });

  // ============= Task Mutations =============
  const addTaskMutation = useMutation({
    mutationFn: async (params: {
      title: string; time: string; icon: string; category: string;
      date: string; isMaster: boolean;
    }) => {
      const { title, time, icon, category, date, isMaster } = params;
      const id = `${isMaster ? 'master' : 'task'}_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
      try {
        await supabase.from('tasks').insert({
          id, title, completed: false, time, date: isMaster ? null : date,
          icon, category, is_master: isMaster,
        });
      } catch {}
      return id;
    },
    onMutate: async (params) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks });
      const prev = queryClient.getQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks);
      const newTask: TaskItem = {
        id: `${params.isMaster ? 'master' : 'task'}_opt_${uniqueOptId()}`,
        title: params.title,
        completed: false,
        time: params.time,
        date: params.date,
        icon: params.icon,
        category: params.category,
        createdAt: Date.now(),
      };
      queryClient.setQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks, (old) => {
        if (!old) return prev;
        return params.isMaster
          ? { ...old, master: [newTask, ...old.master] }
          : { ...old, daily: [newTask, ...old.daily] };
      });
      return { prev };
    },
    onError: (_err, _params, context) => {
      if (context?.prev) queryClient.setQueryData(queryKeys.tasks, context.prev);
    },
  });

  const toggleTaskMutation = useMutation({
    mutationFn: async (params: { taskId: string; isMaster: boolean; currentCompleted: boolean }) => {
      const newCompleted = !params.currentCompleted;
      try {
        await supabase.from('tasks').update({ completed: newCompleted }).eq('id', params.taskId);
      } catch {}
    },
    onMutate: async (params) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks });
      const prev = queryClient.getQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks);
      const updater = (arr: TaskItem[]) =>
        arr.map((t) => (t.id === params.taskId ? { ...t, completed: !t.completed } : t));
      queryClient.setQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks, (old) => {
        if (!old) return prev;
        return params.isMaster
          ? { ...old, master: updater(old.master) }
          : { ...old, daily: updater(old.daily) };
      });
      return { prev };
    },
    onError: (_err, _params, context) => {
      if (context?.prev) queryClient.setQueryData(queryKeys.tasks, context.prev);
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (params: { taskId: string; isMaster: boolean }) => {
      try {
        await supabase.from('tasks').delete().eq('id', params.taskId);
      } catch {}
    },
    onMutate: async (params) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks });
      const prev = queryClient.getQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks);
      const filterer = (arr: TaskItem[]) => arr.filter((t) => t.id !== params.taskId);
      queryClient.setQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks, (old) => {
        if (!old) return prev;
        return params.isMaster
          ? { ...old, master: filterer(old.master) }
          : { ...old, daily: filterer(old.daily) };
      });
      return { prev };
    },
    onError: (_err, _params, context) => {
      if (context?.prev) queryClient.setQueryData(queryKeys.tasks, context.prev);
    },
  });

  // ============= Master Categories Mutation =============
  const updateCategoryMutation = useMutation({
    mutationFn: async (updatedCat: MasterCategoryItem) => {
      try {
        await supabase.from('master_categories').upsert({
          id: updatedCat.id,
          order_num: updatedCat.order,
          title: updatedCat.title,
          subtitle: updatedCat.subtitle,
          icon: updatedCat.icon,
          theme_color: updatedCat.themeColor,
          cover_gradient: updatedCat.coverGradient,
          cover_image: updatedCat.coverImage,
          summary: updatedCat.summary,
          notes: updatedCat.notes,
          metric: updatedCat.metric,
          subtasks: updatedCat.subtasks,
          links: updatedCat.links,
        });
      } catch {}
      return updatedCat;
    },
    onMutate: async (updatedCat) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.masterCategories });
      const prev = queryClient.getQueryData<MasterCategoryItem[]>(queryKeys.masterCategories);
      queryClient.setQueryData<MasterCategoryItem[]>(queryKeys.masterCategories, (old) =>
        old ? old.map((c) => (c.id === updatedCat.id ? updatedCat : c)) : [updatedCat]
      );
      return { prev };
    },
    onError: (_err, _params, context) => {
      if (context?.prev) queryClient.setQueryData(queryKeys.masterCategories, context.prev);
    },
  });

  // ============= Weight Log Mutations =============
  const addWeightLogMutation = useMutation({
    mutationFn: async (newLog: Omit<WeightLog, 'id' | 'createdAt'>) => {
      const id = `wl_${Date.now()}`;
      try {
        await supabase.from('weight_logs').insert({
          id,
          date: newLog.date,
          weight: newLog.weight,
          waist: newLog.waist,
          body_fat: newLog.bodyFat,
          notes: newLog.notes,
        });

        // Sync weight_profile
        const currentProfile = queryClient.getQueryData<WeightGoalProfile>(queryKeys.weightProfile) || fallbackWeightProfile;
        const startW = currentProfile.startWeight > 0 ? currentProfile.startWeight : newLog.weight;
        await supabase.from('weight_profile').upsert({
          id: 'default_profile',
          start_weight: startW,
          current_weight: newLog.weight,
          target_weight: currentProfile.targetWeight,
          height_cm: currentProfile.heightCm,
          unit: 'kg',
          updated_at: new Date().toISOString(),
        });
      } catch {}
      return { ...newLog, id, createdAt: Date.now() };
    },
    onMutate: async (newLog) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.weightLogs });
      await queryClient.cancelQueries({ queryKey: queryKeys.weightProfile });

      const prevLogs = queryClient.getQueryData<WeightLog[]>(queryKeys.weightLogs);
      const prevProfile = queryClient.getQueryData<WeightGoalProfile>(queryKeys.weightProfile);

      const created: WeightLog = { ...newLog, id: `wl_${Date.now()}`, createdAt: Date.now() };
      queryClient.setQueryData<WeightLog[]>(queryKeys.weightLogs, (old) =>
        old ? [...old, created].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) : [created]
      );

      queryClient.setQueryData<WeightGoalProfile>(queryKeys.weightProfile, (old) => {
        const base = old || fallbackWeightProfile;
        return {
          ...base,
          startWeight: base.startWeight > 0 ? base.startWeight : newLog.weight,
          currentWeight: newLog.weight,
        };
      });

      return { prevLogs, prevProfile };
    },
    onError: (_err, _params, context) => {
      if (context?.prevLogs) queryClient.setQueryData(queryKeys.weightLogs, context.prevLogs);
      if (context?.prevProfile) queryClient.setQueryData(queryKeys.weightProfile, context.prevProfile);
    },
  });

  const deleteWeightLogMutation = useMutation({
    mutationFn: async (id: string) => {
      try {
        await supabase.from('weight_logs').delete().eq('id', id);

        // Sync weight_profile
        const remaining = (queryClient.getQueryData<WeightLog[]>(queryKeys.weightLogs) || []).filter((l) => l.id !== id);
        const currentProfile = queryClient.getQueryData<WeightGoalProfile>(queryKeys.weightProfile) || fallbackWeightProfile;
        const newStart = remaining.length > 0 ? remaining[0].weight : 0;
        const newCurrent = remaining.length > 0 ? remaining[remaining.length - 1].weight : 0;

        await supabase.from('weight_profile').upsert({
          id: 'default_profile',
          start_weight: newStart,
          current_weight: newCurrent,
          target_weight: currentProfile.targetWeight,
          height_cm: currentProfile.heightCm,
          unit: 'kg',
          updated_at: new Date().toISOString(),
        });
      } catch {}
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.weightLogs });
      await queryClient.cancelQueries({ queryKey: queryKeys.weightProfile });

      const prevLogs = queryClient.getQueryData<WeightLog[]>(queryKeys.weightLogs);
      const prevProfile = queryClient.getQueryData<WeightGoalProfile>(queryKeys.weightProfile);

      const nextLogs = (prevLogs || []).filter((l) => l.id !== id);
      queryClient.setQueryData<WeightLog[]>(queryKeys.weightLogs, nextLogs);

      queryClient.setQueryData<WeightGoalProfile>(queryKeys.weightProfile, (old) => {
        const base = old || fallbackWeightProfile;
        return {
          ...base,
          startWeight: nextLogs.length > 0 ? nextLogs[0].weight : 0,
          currentWeight: nextLogs.length > 0 ? nextLogs[nextLogs.length - 1].weight : 0,
        };
      });

      return { prevLogs, prevProfile };
    },
    onError: (_err, _params, context) => {
      if (context?.prevLogs) queryClient.setQueryData(queryKeys.weightLogs, context.prevLogs);
      if (context?.prevProfile) queryClient.setQueryData(queryKeys.weightProfile, context.prevProfile);
    },
  });

  const deleteAllWeightLogsMutation = useMutation({
    mutationFn: async () => {
      try {
        await supabase.from('weight_logs').delete().neq('id', 'never');

        const currentProfile = queryClient.getQueryData<WeightGoalProfile>(queryKeys.weightProfile) || fallbackWeightProfile;
        await supabase.from('weight_profile').upsert({
          id: 'default_profile',
          start_weight: 0,
          current_weight: 0,
          target_weight: currentProfile.targetWeight,
          height_cm: currentProfile.heightCm,
          unit: 'kg',
          updated_at: new Date().toISOString(),
        });
      } catch {}
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.weightLogs });
      await queryClient.cancelQueries({ queryKey: queryKeys.weightProfile });

      const prevLogs = queryClient.getQueryData<WeightLog[]>(queryKeys.weightLogs);
      const prevProfile = queryClient.getQueryData<WeightGoalProfile>(queryKeys.weightProfile);

      queryClient.setQueryData<WeightLog[]>(queryKeys.weightLogs, []);
      queryClient.setQueryData<WeightGoalProfile>(queryKeys.weightProfile, (old) => ({
        ...(old || fallbackWeightProfile),
        startWeight: 0,
        currentWeight: 0,
      }));

      return { prevLogs, prevProfile };
    },
    onError: (_err, _params, context) => {
      if (context?.prevLogs) queryClient.setQueryData(queryKeys.weightLogs, context.prevLogs);
      if (context?.prevProfile) queryClient.setQueryData(queryKeys.weightProfile, context.prevProfile);
    },
  });

  const deleteDailyTasksMutation = useMutation({
    mutationFn: async (date?: string) => {
      try {
        if (!date || date === 'all') {
          await supabase.from('tasks').delete().eq('is_master', false);
        } else {
          await supabase.from('tasks').delete().eq('is_master', false).eq('date', date);
        }
      } catch {}
    },
    onMutate: async (date?: string) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks });
      const prev = queryClient.getQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks);
      queryClient.setQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks, (old) => {
        if (!old) return prev;
        if (!date || date === 'all') {
          return { ...old, daily: [] };
        }
        return { ...old, daily: old.daily.filter((t) => t.date !== date) };
      });
      return { prev };
    },
    onError: (_err, _params, context) => {
      if (context?.prev) queryClient.setQueryData(queryKeys.tasks, context.prev);
    },
  });

  const updateWeightProfileMutation = useMutation({
    mutationFn: async (profile: WeightGoalProfile) => {
      try {
        await supabase.from('weight_profile').upsert({
          id: 'default_profile',
          start_weight: profile.startWeight,
          current_weight: profile.currentWeight,
          target_weight: profile.targetWeight,
          height_cm: profile.heightCm,
          start_date: profile.startDate,
          target_date: profile.targetDate,
          unit: profile.unit,
        });
      } catch {}
      return profile;
    },
    onMutate: async (profile) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.weightProfile });
      const prev = queryClient.getQueryData<WeightGoalProfile>(queryKeys.weightProfile);
      queryClient.setQueryData<WeightGoalProfile>(queryKeys.weightProfile, profile);
      return { prev };
    },
    onError: (_err, _profile, context) => {
      if (context?.prev) queryClient.setQueryData(queryKeys.weightProfile, context.prev);
    },
  });

  // ============= Notification Mutations =============
  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      try {
        await supabase.from('notifications').update({ read: true }).eq('read', false);
      } catch {}
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications });
      const prev = queryClient.getQueryData<AppNotification[]>(queryKeys.notifications);
      queryClient.setQueryData<AppNotification[]>(queryKeys.notifications, (old) =>
        old ? old.map((n) => ({ ...n, read: true })) : prev
      );
      return { prev };
    },
    onError: (_err, _params, context) => {
      if (context?.prev) queryClient.setQueryData(queryKeys.notifications, context.prev);
    },
  });

  const clearAllNotificationsMutation = useMutation({
    mutationFn: async () => {
      try {
        await supabase.from('notifications').delete().neq('id', 'never');
      } catch {}
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: queryKeys.notifications });
      const prev = queryClient.getQueryData<AppNotification[]>(queryKeys.notifications);
      queryClient.setQueryData(queryKeys.notifications, []);
      return { prev };
    },
    onError: (_err, _params, context) => {
      if (context?.prev) queryClient.setQueryData(queryKeys.notifications, context.prev);
    },
  });

  return {
    goal: goalQuery.data ?? fallbackGoal,
    tasks: tasksQuery.data?.daily ?? [],
    masterTasks: tasksQuery.data?.master ?? [],
    masterCategories: masterCategoriesQuery.data ?? [],
    weightLogs: weightLogsQuery.data ?? [],
    weightProfile: weightProfileQuery.data ?? fallbackWeightProfile,
    dailyProgressData: dailyProgressQuery.data ?? [],
    notifications: notificationsQuery.data ?? [],
    loading: goalQuery.isLoading || tasksQuery.isLoading,
    saveGoal: saveGoalMutation.mutate,
    addTask: (title: string, time: string, icon: string, category: string, date: string, isMaster: boolean) =>
      addTaskMutation.mutate({ title, time, icon, category, date, isMaster }),
    toggleTask: (taskId: string, isMaster: boolean, currentCompleted: boolean) =>
      toggleTaskMutation.mutate({ taskId, isMaster, currentCompleted }),
    deleteTask: (taskId: string, isMaster: boolean) =>
      deleteTaskMutation.mutate({ taskId, isMaster }),
    updateCategory: updateCategoryMutation.mutate,
    addWeightLog: addWeightLogMutation.mutate,
    deleteWeightLog: deleteWeightLogMutation.mutate,
    deleteAllWeightLogs: deleteAllWeightLogsMutation.mutate,
    deleteDailyTasks: (date?: string) => deleteDailyTasksMutation.mutate(date),
    updateWeightProfile: updateWeightProfileMutation.mutate,
    markAllNotificationsRead: markAllReadMutation.mutate,
    clearAllNotifications: clearAllNotificationsMutation.mutate,
    refetch: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.goal });
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks });
      queryClient.invalidateQueries({ queryKey: queryKeys.masterCategories });
      queryClient.invalidateQueries({ queryKey: queryKeys.weightLogs });
      queryClient.invalidateQueries({ queryKey: queryKeys.weightProfile });
      queryClient.invalidateQueries({ queryKey: queryKeys.dailyProgress });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  };
}
