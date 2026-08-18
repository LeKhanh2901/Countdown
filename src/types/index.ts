export interface Goal {
  id: string;
  title: string;
  targetDate: string; // ISO string e.g. "2026-12-31T23:59:59"
  startDate?: string;
  quote?: string;
  category?: string;
  icon?: string;
  color?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  time?: string; // e.g. "07:00", "Bữa trưa", "Cả ngày"
  date?: string; // "YYYY-MM-DD" for daily checklist, undefined or 'all' for master checklist
  icon?: string;
  category?: string;
  createdAt: number;
}

export type ChecklistTab = 'daily' | 'master';
export type ViewMode = 'month' | 'year';

export type NavTab = 'home' | 'stats' | 'goals' | 'settings';

export type DeviceMode = 'responsive' | 'mobile_preview' | 'desktop_preview';

export interface DayHabitSummary {
  date: string; // YYYY-MM-DD
  total: number;
  completed: number;
}

export type NotificationType = 'reminder' | 'achievement' | 'streak' | 'goal' | 'info';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  time: string; // e.g. "2 phút trước", "09:00"
  read: boolean;
}
