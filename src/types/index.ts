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

export type LinkType = 'youtube' | 'tiktok' | 'shopping' | 'doc' | 'web' | 'pinterest';

export interface NotionPageLink {
  id: string;
  title: string;
  url: string;
  type: LinkType;
  platformName?: string;
  category?: string; // e.g. 'Cơ bụng / Core', 'Chân / Mông', 'Quần', 'Áo', 'Style Casual'
  tags?: string[]; // e.g. ['Tại nhà', '15 phút', 'Không tạ']
  description?: string;
  createdAt: number;
}

export interface NotionSubTask {
  id: string;
  text: string;
  completed: boolean;
  tag?: string;
  time?: string; // e.g. "07:00", "Sáng", "Tối", "Cả ngày"
  icon?: string; // e.g. "💧", "🥗", "🏃‍♂️", "🧴"
}

export interface MasterCategoryItem {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  icon: string;
  themeColor: string; // e.g. 'indigo', 'rose', 'amber', 'emerald', 'sky', 'purple'
  coverGradient: string;
  coverImage?: string;
  summary: string;
  notes: string;
  metric?: {
    label: string;
    current: string;
    target: string;
    unit?: string;
  };
  subtasks: NotionSubTask[];
  links: NotionPageLink[];
  updatedAt: number;
  createdAt?: number;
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

export interface WeightLog {
  id: string;
  date: string; // "YYYY-MM-DD"
  weight: number; // in kg e.g. 57.5
  waist?: number; // vòng eo cm (tùy chọn)
  bodyFat?: number; // % mỡ (tùy chọn)
  notes?: string; // ghi chú
  createdAt: number;
}

export interface WeightGoalProfile {
  startWeight: number; // kg
  currentWeight: number; // kg
  targetWeight: number; // kg
  heightCm: number; // cm e.g. 165
  startDate: string; // "YYYY-MM-DD"
  targetDate: string; // "YYYY-MM-DD"
  unit: string;
}

export interface DailyChecklistProgressPoint {
  date: string; // "YYYY-MM-DD"
  dayLabel: string; // e.g. "18/08" or "T3"
  total: number;
  completed: number;
  rate: number; // percentage 0-100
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
