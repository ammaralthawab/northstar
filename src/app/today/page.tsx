'use client';

import { useEffect, useState, useCallback } from 'react';
import { format } from 'date-fns';
import { db } from '@/lib/db';
import { useAppStore, useGoalsStore, useTodayStore, getTargetForMode, isGoalVisibleForMode } from '@/lib/store';
import { DayMode, PrayerName, PrayerStatus, GoalProgress, DEFAULT_PRAYER_LOG } from '@/lib/types';
import { GoalCard } from '@/components/goals/goal-card';
import { PrayerTracker } from '@/components/prayer/prayer-tracker';
import { ModeToggle } from '@/components/layout/mode-toggle';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
    CalendarDays,
    Moon as MoonIcon,
    Sparkles,
    ChevronLeft,
    ChevronRight,
    Trophy,
    Flame,
} from 'lucide-react';

export default function TodayPage() {
    const currentDate = useAppStore((s) => s.currentDate);
    const setCurrentDate = useAppStore((s) => s.setCurrentDate);
    const mode = useAppStore((s) => s.selectedMode);
    const setMode = useAppStore((s) => s.setSelectedMode);

    const goals = useGoalsStore((s) => s.goals);
    const targets = useGoalsStore((s) => s.targets);
    const goalsLoading = useGoalsStore((s) => s.isLoading);

    const goalProgress = useTodayStore((s) => s.goalProgress);
    const setGoalProgress = useTodayStore((s) => s.setGoalProgress);
    const updateGoalProgress = useTodayStore((s) => s.updateGoalProgress);
    const incrementGoalProgress = useTodayStore((s) => s.incrementGoalProgress);
    const prayers = useTodayStore((s) => s.prayers);
    const setPrayers = useTodayStore((s) => s.setPrayers);
    const updatePrayer = useTodayStore((s) => s.updatePrayer);
    const sleepHours = useTodayStore((s) => s.sleepHours);
    const setSleepHours = useTodayStore((s) => s.setSleepHours);
    const notes = useTodayStore((s) => s.notes);
    const setNotes = useTodayStore((s) => s.setNotes);

    const [isLoading, setIsLoading] = useState(true);
    const [mvdAchieved, setMvdAchieved] = useState(false);
    const [dailyScore, setDailyScore] = useState(0);

    // Load day log when date changes
    useEffect(() => {
        async function loadDayLog() {
            setIsLoading(true);
            try {
                const dayLog = await db.getOrCreateDayLog(currentDate);

                // Set mode
                setMode(dayLog.mode);

                // Set goal progress
                const progressMap: Record<string, number> = {};
                for (const [goalId, progress] of Object.entries(dayLog.goalProgress)) {
                    progressMap[goalId] = (progress as GoalProgress).value || 0;
                }
                setGoalProgress(progressMap);

                // Set prayers
                setPrayers(dayLog.prayers as unknown as Record<string, 'not_done' | 'late' | 'on_time'>);

                // Set sleep
                setSleepHours(dayLog.sleepHours);

                // Set notes
                setNotes(dayLog.notes);

                // Set MVD and score
                setMvdAchieved(dayLog.mvdAchieved);
                setDailyScore(dayLog.score);
            } catch (error) {
                console.error('Failed to load day log:', error);
            }
            setIsLoading(false);
        }

        if (!goalsLoading) {
            loadDayLog();
        }
    }, [currentDate, goalsLoading, setMode, setGoalProgress, setPrayers, setSleepHours, setNotes]);

    // Save day log when state changes
    const saveDayLog = useCallback(async () => {
        const goalProgressData: Record<string, GoalProgress> = {};
        for (const goal of goals) {
            const value = goalProgress[goal.id] || 0;
            const target = getTargetForMode(targets[goal.id], mode);
            goalProgressData[goal.id] = {
                goalId: goal.id,
                value,
                completed: value >= target,
            };
        }

        // Calculate MVD
        const mvdGoals = goals.filter(g => g.mvdCritical && g.active);
        const mvdComplete = mvdGoals.every(g => {
            const value = goalProgress[g.id] || 0;
            const target = getTargetForMode(targets[g.id], mode);
            return target === 0 || value >= target;
        });
        setMvdAchieved(mvdComplete);

        // Calculate score
        const activeGoals = goals.filter(g => g.active && isGoalVisibleForMode(targets[g.id], mode));
        let totalProgress = 0;
        for (const goal of activeGoals) {
            const value = goalProgress[goal.id] || 0;
            const target = getTargetForMode(targets[goal.id], mode);
            if (target > 0) {
                totalProgress += Math.min(1, value / target);
            }
        }
        const score = activeGoals.length > 0
            ? Math.round((totalProgress / activeGoals.length) * 100)
            : 0;
        setDailyScore(score);

        // Save to DB
        await db.updateDayLog(currentDate, {
            mode,
            goalProgress: goalProgressData,
            prayers: prayers as any,
            sleepHours,
            notes,
            mvdAchieved: mvdComplete,
            score,
        });
    }, [currentDate, mode, goals, targets, goalProgress, prayers, sleepHours, notes]);

    // Debounced save
    useEffect(() => {
        if (isLoading) return;
        const timeout = setTimeout(saveDayLog, 500);
        return () => clearTimeout(timeout);
    }, [saveDayLog, isLoading]);

    // Handle mode change
    const handleModeChange = async (newMode: DayMode) => {
        await db.updateDayLog(currentDate, { mode: newMode });
    };

    // Filter visible goals for current mode
    const visibleGoals = goals.filter(g =>
        g.active && isGoalVisibleForMode(targets[g.id], mode)
    );

    // Navigate dates
    const goToPreviousDay = () => {
        const date = new Date(currentDate);
        date.setDate(date.getDate() - 1);
        setCurrentDate(format(date, 'yyyy-MM-dd'));
    };

    const goToNextDay = () => {
        const date = new Date(currentDate);
        date.setDate(date.getDate() + 1);
        setCurrentDate(format(date, 'yyyy-MM-dd'));
    };

    const goToToday = () => {
        setCurrentDate(format(new Date(), 'yyyy-MM-dd'));
    };

    const isToday = currentDate === format(new Date(), 'yyyy-MM-dd');
    const displayDate = new Date(currentDate + 'T00:00:00');

    if (goalsLoading || isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
            {/* Header */}
            <header className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={goToPreviousDay}>
                            <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <div className="text-center">
                            <h1 className="text-xl font-bold">
                                {isToday ? 'Today' : format(displayDate, 'EEEE')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {format(displayDate, 'MMMM d, yyyy')}
                            </p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={goToNextDay}>
                            <ChevronRight className="h-5 w-5" />
                        </Button>
                    </div>
                    {!isToday && (
                        <Button variant="outline" size="sm" onClick={goToToday}>
                            Today
                        </Button>
                    )}
                </div>

                {/* Score and MVD indicator */}
                <div className="flex items-center gap-3">
                    <div className={cn(
                        'flex items-center gap-2 px-3 py-2 rounded-xl',
                        mvdAchieved ? 'bg-green-500/10 text-green-500' : 'bg-muted text-muted-foreground'
                    )}>
                        <Trophy className="h-4 w-4" />
                        <span className="text-sm font-medium">
                            {mvdAchieved ? 'MVD Achieved!' : 'Complete MVD goals'}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/10 text-primary">
                        <Flame className="h-4 w-4" />
                        <span className="text-sm font-medium">{dailyScore}%</span>
                    </div>
                </div>

                {/* Mode Toggle */}
                <ModeToggle onChange={handleModeChange} />
            </header>

            <Separator />

            {/* Goals Section */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Goals
                </h2>
                <div className="grid gap-3">
                    {visibleGoals.map((goal) => (
                        <GoalCard
                            key={goal.id}
                            goal={goal}
                            targets={targets[goal.id]}
                            currentValue={goalProgress[goal.id] || 0}
                            onIncrement={(amount) => incrementGoalProgress(goal.id, amount)}
                            onDecrement={(amount) => {
                                const current = goalProgress[goal.id] || 0;
                                updateGoalProgress(goal.id, Math.max(0, current - amount));
                            }}
                            onToggle={() => {
                                const current = goalProgress[goal.id] || 0;
                                const target = getTargetForMode(targets[goal.id], mode);
                                updateGoalProgress(goal.id, current >= target ? 0 : target);
                            }}
                        />
                    ))}
                    {visibleGoals.length === 0 && (
                        <Card className="p-8 text-center text-muted-foreground">
                            <p>No goals configured for {mode} mode.</p>
                            <p className="text-sm mt-1">Visit the Goals page to add some.</p>
                        </Card>
                    )}
                </div>
            </section>

            <Separator />

            {/* Prayer Section */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Prayer
                </h2>
                <PrayerTracker
                    prayers={prayers as any}
                    onUpdatePrayer={(prayer, status) => updatePrayer(prayer, status)}
                />
            </section>

            <Separator />

            {/* Sleep Section */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Sleep
                </h2>
                <Card className="p-4 bg-card/80 backdrop-blur-sm border-border/50">
                    <div className="flex items-center gap-4">
                        <div className="p-2.5 rounded-xl bg-indigo-500/10">
                            <MoonIcon className="h-5 w-5 text-indigo-500" />
                        </div>
                        <div className="flex-1">
                            <label className="text-sm font-medium">Hours of sleep</label>
                            <p className="text-xs text-muted-foreground">Track your rest quality</p>
                        </div>
                        <Input
                            type="number"
                            min={0}
                            max={24}
                            step={0.5}
                            value={sleepHours ?? ''}
                            onChange={(e) => setSleepHours(e.target.value ? parseFloat(e.target.value) : null)}
                            className="w-20 text-center"
                            placeholder="0"
                        />
                    </div>
                </Card>
            </section>

            <Separator />

            {/* Notes Section */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Daily Notes
                </h2>
                <Card className="p-4 bg-card/80 backdrop-blur-sm border-border/50">
                    <Textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Reflect on your day..."
                        className="min-h-[100px] resize-none border-0 p-0 focus-visible:ring-0"
                    />
                </Card>
            </section>
        </div>
    );
}
