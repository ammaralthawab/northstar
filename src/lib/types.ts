// TypeScript types for Northstar Personal Operating System

// ============= ENUMS =============

export type DayMode = 'normal' | 'fallback' | 'exam';

export type GoalType = 'binary' | 'numeric' | 'timed';

export type GoalCategory = 'deen' | 'health' | 'study' | 'money' | 'work' | 'custom';

export type PrayerStatus = 'not_done' | 'late' | 'on_time';

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

// ============= GOAL ENTITIES =============

export interface Goal {
  id: string;
  name: string;
  icon: string;
  category: GoalCategory;
  type: GoalType;
  color: string;
  active: boolean;
  mvdCritical: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface GoalTargets {
  id: string;
  goalId: string;
  normalTarget: number;
  fallbackTarget: number;
  examTarget: number;
}

export interface GoalProgress {
  goalId: string;
  value: number;
  completed: boolean;
}

// ============= DAY LOG =============

export interface PrayerLog {
  fajr: PrayerStatus;
  dhuhr: PrayerStatus;
  asr: PrayerStatus;
  maghrib: PrayerStatus;
  isha: PrayerStatus;
}

export interface DayLog {
  id: string;
  date: string; // YYYY-MM-DD
  mode: DayMode;
  goalProgress: Record<string, GoalProgress>;
  prayers: PrayerLog;
  sleepHours: number | null;
  notes: string;
  mvdAchieved: boolean;
  score: number;
  createdAt: Date;
  updatedAt: Date;
}

// ============= BUDGET ENTITIES =============

export interface BudgetMonth {
  id: string;
  monthKey: string; // YYYY-MM
  allowance: number;
  savingsTarget: number;
  carryOver: number;
  createdAt: Date;
  updatedAt: Date;
}

export type ExpenseCategory = 
  | 'food'
  | 'transport'
  | 'entertainment'
  | 'shopping'
  | 'bills'
  | 'health'
  | 'education'
  | 'other';

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  category: ExpenseCategory;
  note: string;
  monthKey: string; // YYYY-MM for easy querying
  createdAt: Date;
}

export interface NoSpendDay {
  id: string;
  date: string; // YYYY-MM-DD
}

// ============= WEEKLY REVIEW =============

export interface WeeklyReview {
  id: string;
  weekStart: string; // YYYY-MM-DD (Monday)
  weekEnd: string; // YYYY-MM-DD (Sunday)
  outreachAttempts: number;
  meetings: number;
  revenue: number;
  mvdDays: number;
  fullDays: number;
  blocker: string;
  adjustment: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ============= APP SETTINGS =============

export interface AppSettings {
  id: string;
  theme: 'light' | 'dark' | 'system';
  accentColor: string;
  lastBackupDate: string | null;
  backupReminderEnabled: boolean;
}

// ============= STREAK DATA =============

export interface StreakData {
  mvdStreak: number;
  fullDayStreak: number;
  longestMvdStreak: number;
  longestFullDayStreak: number;
}

// ============= HELPER TYPES =============

export interface DateRange {
  start: string;
  end: string;
}

export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

// Default prayer log
export const DEFAULT_PRAYER_LOG: PrayerLog = {
  fajr: 'not_done',
  dhuhr: 'not_done',
  asr: 'not_done',
  maghrib: 'not_done',
  isha: 'not_done',
};

// Default goals for new users
export const DEFAULT_GOALS: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'Quran',
    icon: 'book-open',
    category: 'deen',
    type: 'timed',
    color: '#10b981',
    active: true,
    mvdCritical: true,
    order: 0,
  },
  {
    name: 'Exercise',
    icon: 'dumbbell',
    category: 'health',
    type: 'timed',
    color: '#f59e0b',
    active: true,
    mvdCritical: true,
    order: 1,
  },
  {
    name: 'Study',
    icon: 'graduation-cap',
    category: 'study',
    type: 'timed',
    color: '#3b82f6',
    active: true,
    mvdCritical: true,
    order: 2,
  },
  {
    name: 'Deep Work',
    icon: 'laptop',
    category: 'work',
    type: 'timed',
    color: '#8b5cf6',
    active: true,
    mvdCritical: true,
    order: 3,
  },
  {
    name: 'Outreach',
    icon: 'users',
    category: 'work',
    type: 'numeric',
    color: '#ec4899',
    active: true,
    mvdCritical: false,
    order: 4,
  },
];

// Default targets for default goals
export const DEFAULT_GOAL_TARGETS: Omit<GoalTargets, 'id' | 'goalId'>[] = [
  { normalTarget: 30, fallbackTarget: 15, examTarget: 10 }, // Quran
  { normalTarget: 45, fallbackTarget: 20, examTarget: 15 }, // Exercise
  { normalTarget: 120, fallbackTarget: 60, examTarget: 180 }, // Study
  { normalTarget: 180, fallbackTarget: 90, examTarget: 60 }, // Deep Work
  { normalTarget: 3, fallbackTarget: 1, examTarget: 0 }, // Outreach
];

// Expense category colors
export const EXPENSE_CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  food: '#ef4444',
  transport: '#f59e0b',
  entertainment: '#8b5cf6',
  shopping: '#ec4899',
  bills: '#6366f1',
  health: '#10b981',
  education: '#3b82f6',
  other: '#6b7280',
};

// Expense category icons
export const EXPENSE_CATEGORY_ICONS: Record<ExpenseCategory, string> = {
  food: 'utensils',
  transport: 'car',
  entertainment: 'gamepad-2',
  shopping: 'shopping-bag',
  bills: 'receipt',
  health: 'heart-pulse',
  education: 'book',
  other: 'circle-dot',
};
