import Dexie, { Table } from 'dexie';
import {
    Goal,
    GoalTargets,
    DayLog,
    BudgetMonth,
    Expense,
    WeeklyReview,
    NoSpendDay,
    AppSettings,
    DEFAULT_GOALS,
    DEFAULT_GOAL_TARGETS,
    DEFAULT_PRAYER_LOG
} from './types';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';

export class NorthstarDatabase extends Dexie {
    goals!: Table<Goal, string>;
    goalTargets!: Table<GoalTargets, string>;
    dayLogs!: Table<DayLog, string>;
    budgetMonths!: Table<BudgetMonth, string>;
    expenses!: Table<Expense, string>;
    weeklyReviews!: Table<WeeklyReview, string>;
    noSpendDays!: Table<NoSpendDay, string>;
    settings!: Table<AppSettings, string>;

    constructor() {
        super('northstar');

        this.version(1).stores({
            goals: 'id, category, active, order',
            goalTargets: 'id, goalId',
            dayLogs: 'id, date',
            budgetMonths: 'id, monthKey',
            expenses: 'id, date, monthKey, category',
            weeklyReviews: 'id, weekStart',
            noSpendDays: 'id, date',
            settings: 'id',
        });

        // Initialize with defaults on first open
        this.on('ready', async () => {
            const goalsCount = await this.goals.count();
            if (goalsCount === 0) {
                await this.initializeDefaults();
            }
        });
    }

    async initializeDefaults() {
        const now = new Date();

        // Create default goals
        const goalIds: string[] = [];
        for (let i = 0; i < DEFAULT_GOALS.length; i++) {
            const goal = DEFAULT_GOALS[i];
            const id = uuidv4();
            goalIds.push(id);

            await this.goals.add({
                ...goal,
                id,
                createdAt: now,
                updatedAt: now,
            });

            // Create corresponding targets
            await this.goalTargets.add({
                id: uuidv4(),
                goalId: id,
                ...DEFAULT_GOAL_TARGETS[i],
            });
        }

        // Create default settings
        await this.settings.add({
            id: 'default',
            theme: 'dark',
            accentColor: '#8b5cf6',
            lastBackupDate: null,
            backupReminderEnabled: true,
        });
    }

    // ============= GOAL OPERATIONS =============

    async getActiveGoals(): Promise<Goal[]> {
        return this.goals.where('active').equals(1).sortBy('order');
    }

    async getAllGoals(): Promise<Goal[]> {
        return this.goals.orderBy('order').toArray();
    }

    async getGoalWithTargets(goalId: string): Promise<{ goal: Goal; targets: GoalTargets } | null> {
        const goal = await this.goals.get(goalId);
        if (!goal) return null;

        const targets = await this.goalTargets.where('goalId').equals(goalId).first();
        if (!targets) return null;

        return { goal, targets };
    }

    async createGoal(
        goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>,
        targets: Omit<GoalTargets, 'id' | 'goalId'>
    ): Promise<string> {
        const now = new Date();
        const goalId = uuidv4();

        await this.goals.add({
            ...goal,
            id: goalId,
            createdAt: now,
            updatedAt: now,
        });

        await this.goalTargets.add({
            id: uuidv4(),
            goalId,
            ...targets,
        });

        return goalId;
    }

    async updateGoal(goalId: string, updates: Partial<Goal>): Promise<void> {
        await this.goals.update(goalId, {
            ...updates,
            updatedAt: new Date(),
        });
    }

    async updateGoalTargets(goalId: string, targets: Partial<GoalTargets>): Promise<void> {
        const existingTargets = await this.goalTargets.where('goalId').equals(goalId).first();
        if (existingTargets) {
            await this.goalTargets.update(existingTargets.id, targets);
        }
    }

    async deleteGoal(goalId: string): Promise<void> {
        await this.goals.delete(goalId);
        await this.goalTargets.where('goalId').equals(goalId).delete();
    }

    async reorderGoals(orderedIds: string[]): Promise<void> {
        const updates = orderedIds.map((id, index) =>
            this.goals.update(id, { order: index, updatedAt: new Date() })
        );
        await Promise.all(updates);
    }

    // ============= DAY LOG OPERATIONS =============

    async getDayLog(date: string): Promise<DayLog | undefined> {
        return this.dayLogs.where('date').equals(date).first();
    }

    async getOrCreateDayLog(date: string): Promise<DayLog> {
        let dayLog = await this.getDayLog(date);

        if (!dayLog) {
            const now = new Date();
            dayLog = {
                id: uuidv4(),
                date,
                mode: 'normal',
                goalProgress: {},
                prayers: { ...DEFAULT_PRAYER_LOG },
                sleepHours: null,
                notes: '',
                mvdAchieved: false,
                score: 0,
                createdAt: now,
                updatedAt: now,
            };
            await this.dayLogs.add(dayLog);
        }

        return dayLog;
    }

    async updateDayLog(date: string, updates: Partial<DayLog>): Promise<void> {
        const dayLog = await this.getDayLog(date);
        if (dayLog) {
            await this.dayLogs.update(dayLog.id, {
                ...updates,
                updatedAt: new Date(),
            });
        }
    }

    async getDayLogRange(startDate: string, endDate: string): Promise<DayLog[]> {
        return this.dayLogs
            .where('date')
            .between(startDate, endDate, true, true)
            .toArray();
    }

    // ============= BUDGET OPERATIONS =============

    async getBudgetMonth(monthKey: string): Promise<BudgetMonth | undefined> {
        return this.budgetMonths.where('monthKey').equals(monthKey).first();
    }

    async getOrCreateBudgetMonth(monthKey: string): Promise<BudgetMonth> {
        let budget = await this.getBudgetMonth(monthKey);

        if (!budget) {
            const now = new Date();
            budget = {
                id: uuidv4(),
                monthKey,
                allowance: 0,
                savingsTarget: 0,
                carryOver: 0,
                createdAt: now,
                updatedAt: now,
            };
            await this.budgetMonths.add(budget);
        }

        return budget;
    }

    async updateBudgetMonth(monthKey: string, updates: Partial<BudgetMonth>): Promise<void> {
        const budget = await this.getBudgetMonth(monthKey);
        if (budget) {
            await this.budgetMonths.update(budget.id, {
                ...updates,
                updatedAt: new Date(),
            });
        }
    }

    async getMonthExpenses(monthKey: string): Promise<Expense[]> {
        return this.expenses.where('monthKey').equals(monthKey).toArray();
    }

    async addExpense(expense: Omit<Expense, 'id' | 'createdAt'>): Promise<string> {
        const id = uuidv4();
        await this.expenses.add({
            ...expense,
            id,
            createdAt: new Date(),
        });
        return id;
    }

    async deleteExpense(expenseId: string): Promise<void> {
        await this.expenses.delete(expenseId);
    }

    async isNoSpendDay(date: string): Promise<boolean> {
        const day = await this.noSpendDays.where('date').equals(date).first();
        return !!day;
    }

    async toggleNoSpendDay(date: string): Promise<boolean> {
        const existing = await this.noSpendDays.where('date').equals(date).first();
        if (existing) {
            await this.noSpendDays.delete(existing.id);
            return false;
        } else {
            await this.noSpendDays.add({ id: uuidv4(), date });
            return true;
        }
    }

    // ============= WEEKLY REVIEW OPERATIONS =============

    async getWeeklyReview(weekStart: string): Promise<WeeklyReview | undefined> {
        return this.weeklyReviews.where('weekStart').equals(weekStart).first();
    }

    async getOrCreateWeeklyReview(weekStart: string, weekEnd: string): Promise<WeeklyReview> {
        let review = await this.getWeeklyReview(weekStart);

        if (!review) {
            const now = new Date();
            review = {
                id: uuidv4(),
                weekStart,
                weekEnd,
                outreachAttempts: 0,
                meetings: 0,
                revenue: 0,
                mvdDays: 0,
                fullDays: 0,
                blocker: '',
                adjustment: '',
                completed: false,
                createdAt: now,
                updatedAt: now,
            };
            await this.weeklyReviews.add(review);
        }

        return review;
    }

    async updateWeeklyReview(weekStart: string, updates: Partial<WeeklyReview>): Promise<void> {
        const review = await this.getWeeklyReview(weekStart);
        if (review) {
            await this.weeklyReviews.update(review.id, {
                ...updates,
                updatedAt: new Date(),
            });
        }
    }

    // ============= SETTINGS OPERATIONS =============

    async getSettings(): Promise<AppSettings> {
        let settings = await this.settings.get('default');
        if (!settings) {
            settings = {
                id: 'default',
                theme: 'dark',
                accentColor: '#8b5cf6',
                lastBackupDate: null,
                backupReminderEnabled: true,
            };
            await this.settings.add(settings);
        }
        return settings;
    }

    async updateSettings(updates: Partial<AppSettings>): Promise<void> {
        await this.settings.update('default', updates);
    }

    // ============= ANALYTICS =============

    async calculateStreak(): Promise<{ mvdStreak: number; fullDayStreak: number }> {
        const today = format(new Date(), 'yyyy-MM-dd');
        const logs = await this.dayLogs.orderBy('date').reverse().toArray();

        let mvdStreak = 0;
        let fullDayStreak = 0;
        let checkingMvd = true;
        let checkingFull = true;

        for (const log of logs) {
            if (log.date > today) continue;

            if (checkingMvd && log.mvdAchieved) {
                mvdStreak++;
            } else {
                checkingMvd = false;
            }

            if (checkingFull && log.mode === 'normal' && log.score >= 100) {
                fullDayStreak++;
            } else {
                checkingFull = false;
            }

            if (!checkingMvd && !checkingFull) break;
        }

        return { mvdStreak, fullDayStreak };
    }

    // ============= EXPORT/IMPORT =============

    async exportAllData(): Promise<object> {
        const [goals, goalTargets, dayLogs, budgetMonths, expenses, weeklyReviews, noSpendDays, settings] = await Promise.all([
            this.goals.toArray(),
            this.goalTargets.toArray(),
            this.dayLogs.toArray(),
            this.budgetMonths.toArray(),
            this.expenses.toArray(),
            this.weeklyReviews.toArray(),
            this.noSpendDays.toArray(),
            this.settings.toArray(),
        ]);

        return {
            version: 1,
            exportedAt: new Date().toISOString(),
            data: {
                goals,
                goalTargets,
                dayLogs,
                budgetMonths,
                expenses,
                weeklyReviews,
                noSpendDays,
                settings,
            },
        };
    }

    async importAllData(data: {
        goals: Goal[];
        goalTargets: GoalTargets[];
        dayLogs: DayLog[];
        budgetMonths: BudgetMonth[];
        expenses: Expense[];
        weeklyReviews: WeeklyReview[];
        noSpendDays: NoSpendDay[];
        settings: AppSettings[];
    }): Promise<void> {
        await this.transaction('rw',
            [this.goals, this.goalTargets, this.dayLogs, this.budgetMonths,
            this.expenses, this.weeklyReviews, this.noSpendDays, this.settings],
            async () => {
                // Clear all tables
                await Promise.all([
                    this.goals.clear(),
                    this.goalTargets.clear(),
                    this.dayLogs.clear(),
                    this.budgetMonths.clear(),
                    this.expenses.clear(),
                    this.weeklyReviews.clear(),
                    this.noSpendDays.clear(),
                    this.settings.clear(),
                ]);

                // Import new data
                await Promise.all([
                    this.goals.bulkAdd(data.goals),
                    this.goalTargets.bulkAdd(data.goalTargets),
                    this.dayLogs.bulkAdd(data.dayLogs),
                    this.budgetMonths.bulkAdd(data.budgetMonths),
                    this.expenses.bulkAdd(data.expenses),
                    this.weeklyReviews.bulkAdd(data.weeklyReviews),
                    this.noSpendDays.bulkAdd(data.noSpendDays),
                    this.settings.bulkAdd(data.settings),
                ]);
            }
        );
    }

    async clearAllData(): Promise<void> {
        await Promise.all([
            this.goals.clear(),
            this.goalTargets.clear(),
            this.dayLogs.clear(),
            this.budgetMonths.clear(),
            this.expenses.clear(),
            this.weeklyReviews.clear(),
            this.noSpendDays.clear(),
            this.settings.clear(),
        ]);
        await this.initializeDefaults();
    }
}

// Singleton instance
export const db = new NorthstarDatabase();
