'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/utils/supabase/client';
import { Goal, TaskItem, AppNotification } from '@/types';

// ============= Types =============

interface DbGoal {
  id: string;
  title: string;
  target_date: string;
  quote: string | null;
  icon: string | null;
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
    quote: db.quote || '',
    icon: db.icon || '🎯',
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

const queryKeys = {
  goal: ['goal'] as const,
  tasks: ['tasks'] as const,
  notifications: ['notifications'] as const,
};

// ============= Fetchers =============

const supabase = createClient();

async function fetchGoal(): Promise<Goal | null> {
  const { data } = await supabase
    .from('goals')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  return data ? dbGoalToGoal(data as DbGoal) : null;
}

async function fetchTasks(): Promise<{ daily: TaskItem[]; master: TaskItem[] }> {
  const { data } = await supabase
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: false });

  if (!data) return { daily: [], master: [] };

  const all = (data as DbTask[]).map(dbTaskToTaskItem);
  return {
    daily: all.filter((t) => !t.id.startsWith('master_')),
    master: all.filter((t) => t.id.startsWith('master_')),
  };
}

async function fetchNotifications(): Promise<AppNotification[]> {
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false });

  if (!data) return [];
  return (data as DbNotification[]).map(dbNotificationToAppNotification);
}

// ============= Hook =============

export function useSupabaseData() {
  const queryClient = useQueryClient();

  // Queries
  const goalQuery = useQuery({ queryKey: queryKeys.goal, queryFn: fetchGoal });
  const tasksQuery = useQuery({ queryKey: queryKeys.tasks, queryFn: fetchTasks });
  const notificationsQuery = useQuery({ queryKey: queryKeys.notifications, queryFn: fetchNotifications });

  // ============= Goal Mutation =============

  const saveGoalMutation = useMutation({
    mutationFn: async (updatedGoal: Goal) => {
      await supabase.from('goals').upsert({
        id: updatedGoal.id,
        title: updatedGoal.title,
        target_date: updatedGoal.targetDate,
        quote: updatedGoal.quote,
        icon: updatedGoal.icon,
      });
      return updatedGoal;
    },
    onSuccess: (updatedGoal) => {
      queryClient.setQueryData(queryKeys.goal, updatedGoal);
    },
  });

  // ============= Add Task Mutation =============

  const addTaskMutation = useMutation({
    mutationFn: async (params: {
      title: string; time: string; icon: string; category: string;
      date: string; isMaster: boolean;
    }) => {
      const { title, time, icon, category, date, isMaster } = params;
      const id = `${isMaster ? 'master' : 'task'}_${Date.now()}`;
      await supabase.from('tasks').insert({
        id, title, completed: false, time, date: isMaster ? null : date,
        icon, category, is_master: isMaster,
      });
      return { ...params, id, completed: false, createdAt: Date.now() } as TaskItem;
    },
    onMutate: async (params) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.tasks });
      const prev = queryClient.getQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks);
      const newTask: TaskItem = {
        id: `${params.isMaster ? 'master' : 'task'}_${Date.now()}`,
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
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks });
    },
  });

  // ============= Toggle Task Mutation =============

  const toggleTaskMutation = useMutation({
    mutationFn: async (params: { taskId: string; isMaster: boolean }) => {
      const { taskId } = params;
      const current = queryClient.getQueryData<{ daily: TaskItem[]; master: TaskItem[] }>(queryKeys.tasks);
      const all = current ? [...current.daily, ...current.master] : [];
      const task = all.find((t) => t.id === taskId);
      const newCompleted = task ? !task.completed : true;
      await supabase.from('tasks').update({ completed: newCompleted }).eq('id', taskId);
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
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks });
    },
  });

  // ============= Delete Task Mutation =============

  const deleteTaskMutation = useMutation({
    mutationFn: async (params: { taskId: string; isMaster: boolean }) => {
      await supabase.from('tasks').delete().eq('id', params.taskId);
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
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tasks });
    },
  });

  // ============= Notification Mutations =============

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await supabase.from('notifications').update({ read: true }).eq('read', false);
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
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });

  const clearAllNotificationsMutation = useMutation({
    mutationFn: async () => {
      await supabase.from('notifications').delete().neq('id', 'never');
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
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });

  return {
    goal: goalQuery.data ?? null,
    tasks: tasksQuery.data?.daily ?? [],
    masterTasks: tasksQuery.data?.master ?? [],
    notifications: notificationsQuery.data ?? [],
    loading: goalQuery.isLoading || tasksQuery.isLoading,
    saveGoal: saveGoalMutation.mutate,
    addTask: (title: string, time: string, icon: string, category: string, date: string, isMaster: boolean) =>
      addTaskMutation.mutate({ title, time, icon, category, date, isMaster }),
    toggleTask: (taskId: string, isMaster: boolean) =>
      toggleTaskMutation.mutate({ taskId, isMaster }),
    deleteTask: (taskId: string, isMaster: boolean) =>
      deleteTaskMutation.mutate({ taskId, isMaster }),
    markAllNotificationsRead: markAllReadMutation.mutate,
    clearAllNotifications: clearAllNotificationsMutation.mutate,
  };
}
