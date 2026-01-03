import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DayMode, Goal, GoalTargets, AppSettings } from './types';
import { format } from 'date-fns';

// ============= APP STORE =============

interface AppState {
    // Current state
    currentDate: string;
    selectedMode: DayMode;
    sidebarOpen: boolean;

    // Theme
    theme: 'light' | 'dark' | 'system';
    accentColor: string;

    // Actions
    setCurrentDate: (date: string) => void;
    setSelectedMode: (mode: DayMode) => void;
    toggleSidebar: () => void;
    setSidebarOpen: (open: boolean) => void;
    setTheme: (theme: 'light' | 'dark' | 'system') => void;
    setAccentColor: (color: string) => void;
}

export const useAppStore = create<AppState>()(
    persist(
        (set) => ({
            currentDate: format(new Date(), 'yyyy-MM-dd'),
            selectedMode: 'normal',
            sidebarOpen: false,
            theme: 'dark',
            accentColor: '#8b5cf6',

            setCurrentDate: (date) => set({ currentDate: date }),
            setSelectedMode: (mode) => set({ selectedMode: mode }),
            toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
            setSidebarOpen: (open) => set({ sidebarOpen: open }),
            setTheme: (theme) => set({ theme }),
            setAccentColor: (color) => set({ accentColor: color }),
        }),
        {
            name: 'northstar-app-store',
            partialize: (state) => ({
                theme: state.theme,
                accentColor: state.accentColor,
            }),
        }
    )
);

// ============= GOALS STORE =============

interface GoalsState {
    goals: Goal[];
    targets: Record<string, GoalTargets>;
    isLoading: boolean;

    // Actions
    setGoals: (goals: Goal[]) => void;
    setTargets: (targets: Record<string, GoalTargets>) => void;
    setLoading: (loading: boolean) => void;
    addGoal: (goal: Goal, target: GoalTargets) => void;
    updateGoal: (goalId: string, updates: Partial<Goal>) => void;
    updateTargets: (goalId: string, updates: Partial<GoalTargets>) => void;
    removeGoal: (goalId: string) => void;
    reorderGoals: (orderedIds: string[]) => void;
}

export const useGoalsStore = create<GoalsState>((set) => ({
    goals: [],
    targets: {},
    isLoading: true,

    setGoals: (goals) => set({ goals }),
    setTargets: (targets) => set({ targets }),
    setLoading: (loading) => set({ isLoading: loading }),

    addGoal: (goal, target) => set((state) => ({
        goals: [...state.goals, goal],
        targets: { ...state.targets, [goal.id]: target },
    })),

    updateGoal: (goalId, updates) => set((state) => ({
        goals: state.goals.map((g) =>
            g.id === goalId ? { ...g, ...updates } : g
        ),
    })),

    updateTargets: (goalId, updates) => set((state) => ({
        targets: {
            ...state.targets,
            [goalId]: { ...state.targets[goalId], ...updates },
        },
    })),

    removeGoal: (goalId) => set((state) => {
        const { [goalId]: removed, ...remainingTargets } = state.targets;
        return {
            goals: state.goals.filter((g) => g.id !== goalId),
            targets: remainingTargets,
        };
    }),

    reorderGoals: (orderedIds) => set((state) => ({
        goals: orderedIds
            .map((id, index) => {
                const goal = state.goals.find((g) => g.id === id);
                return goal ? { ...goal, order: index } : null;
            })
            .filter((g): g is Goal => g !== null),
    })),
}));

// ============= TODAY STORE =============

interface TodayState {
    goalProgress: Record<string, number>;
    prayers: Record<string, 'not_done' | 'late' | 'on_time'>;
    sleepHours: number | null;
    notes: string;
    isLoading: boolean;

    // Actions
    setGoalProgress: (progress: Record<string, number>) => void;
    updateGoalProgress: (goalId: string, value: number) => void;
    incrementGoalProgress: (goalId: string, amount: number) => void;
    setPrayers: (prayers: Record<string, 'not_done' | 'late' | 'on_time'>) => void;
    updatePrayer: (prayer: string, status: 'not_done' | 'late' | 'on_time') => void;
    setSleepHours: (hours: number | null) => void;
    setNotes: (notes: string) => void;
    setLoading: (loading: boolean) => void;
    reset: () => void;
}

export const useTodayStore = create<TodayState>((set) => ({
    goalProgress: {},
    prayers: {
        fajr: 'not_done',
        dhuhr: 'not_done',
        asr: 'not_done',
        maghrib: 'not_done',
        isha: 'not_done',
    },
    sleepHours: null,
    notes: '',
    isLoading: true,

    setGoalProgress: (progress) => set({ goalProgress: progress }),

    updateGoalProgress: (goalId, value) => set((state) => ({
        goalProgress: { ...state.goalProgress, [goalId]: value },
    })),

    incrementGoalProgress: (goalId, amount) => set((state) => ({
        goalProgress: {
            ...state.goalProgress,
            [goalId]: (state.goalProgress[goalId] || 0) + amount,
        },
    })),

    setPrayers: (prayers) => set({ prayers }),

    updatePrayer: (prayer, status) => set((state) => ({
        prayers: { ...state.prayers, [prayer]: status },
    })),

    setSleepHours: (hours) => set({ sleepHours: hours }),
    setNotes: (notes) => set({ notes }),
    setLoading: (loading) => set({ isLoading: loading }),

    reset: () => set({
        goalProgress: {},
        prayers: {
            fajr: 'not_done',
            dhuhr: 'not_done',
            asr: 'not_done',
            maghrib: 'not_done',
            isha: 'not_done',
        },
        sleepHours: null,
        notes: '',
    }),
}));

// ============= BUDGET STORE =============

interface BudgetState {
    monthKey: string;
    allowance: number;
    savingsTarget: number;
    carryOver: number;
    totalSpent: number;
    isLoading: boolean;

    // Actions
    setMonthKey: (key: string) => void;
    setBudget: (budget: { allowance: number; savingsTarget: number; carryOver: number }) => void;
    setTotalSpent: (amount: number) => void;
    setLoading: (loading: boolean) => void;
}

export const useBudgetStore = create<BudgetState>((set) => ({
    monthKey: format(new Date(), 'yyyy-MM'),
    allowance: 0,
    savingsTarget: 0,
    carryOver: 0,
    totalSpent: 0,
    isLoading: true,

    setMonthKey: (key) => set({ monthKey: key }),
    setBudget: (budget) => set(budget),
    setTotalSpent: (amount) => set({ totalSpent: amount }),
    setLoading: (loading) => set({ isLoading: loading }),
}));

// ============= SELECTORS =============

// Get target for current mode
export const getTargetForMode = (
    targets: GoalTargets | undefined,
    mode: DayMode
): number => {
    if (!targets) return 0;
    switch (mode) {
        case 'normal':
            return targets.normalTarget;
        case 'fallback':
            return targets.fallbackTarget;
        case 'exam':
            return targets.examTarget;
        default:
            return targets.normalTarget;
    }
};

// Calculate progress percentage
export const calculateProgress = (
    current: number,
    target: number
): number => {
    if (target === 0) return 100;
    return Math.min(100, Math.round((current / target) * 100));
};

// Check if goal is visible for mode
export const isGoalVisibleForMode = (
    targets: GoalTargets | undefined,
    mode: DayMode
): boolean => {
    return getTargetForMode(targets, mode) > 0;
};
