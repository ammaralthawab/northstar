'use client';

import { useEffect, useState } from 'react';
import { format, subDays, startOfWeek, addDays } from 'date-fns';
import { db } from '@/lib/db';
import { useGoalsStore, useBudgetStore, getTargetForMode } from '@/lib/store';
import { DayLog, Goal, GoalTargets } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import {
    Flame,
    Trophy,
    Target,
    TrendingUp,
    Calendar,
    Sparkles,
    Moon,
    Wallet,
    BarChart3,
} from 'lucide-react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
} from 'recharts';

export default function ProgressPage() {
    const goals = useGoalsStore((s) => s.goals);
    const targets = useGoalsStore((s) => s.targets);
    const allowance = useBudgetStore((s) => s.allowance);
    const totalSpent = useBudgetStore((s) => s.totalSpent);

    const [recentLogs, setRecentLogs] = useState<DayLog[]>([]);
    const [streaks, setStreaks] = useState({ mvdStreak: 0, fullDayStreak: 0 });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            setIsLoading(true);

            // Load last 30 days
            const today = new Date();
            const thirtyDaysAgo = subDays(today, 30);
            const logs = await db.getDayLogRange(
                format(thirtyDaysAgo, 'yyyy-MM-dd'),
                format(today, 'yyyy-MM-dd')
            );
            setRecentLogs(logs);

            // Calculate streaks
            const streakData = await db.calculateStreak();
            setStreaks(streakData);

            setIsLoading(false);
        }
        loadData();
    }, []);

    // Prepare chart data
    const chartData = Array.from({ length: 14 }, (_, i) => {
        const date = subDays(new Date(), 13 - i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const log = recentLogs.find(l => l.date === dateStr);
        return {
            date: format(date, 'MMM d'),
            score: log?.score || 0,
            mvd: log?.mvdAchieved ? 1 : 0,
        };
    });

    // Weekly heatmap data
    const heatmapWeeks = Array.from({ length: 4 }, (_, weekIndex) => {
        const weekStart = startOfWeek(subDays(new Date(), weekIndex * 7), { weekStartsOn: 1 });
        return Array.from({ length: 7 }, (_, dayIndex) => {
            const date = addDays(weekStart, dayIndex);
            const dateStr = format(date, 'yyyy-MM-dd');
            const log = recentLogs.find(l => l.date === dateStr);
            return {
                date: dateStr,
                day: format(date, 'EEE'),
                score: log?.score || 0,
                mvd: log?.mvdAchieved || false,
            };
        });
    }).reverse();

    // Average score
    const avgScore = recentLogs.length > 0
        ? Math.round(recentLogs.reduce((sum, l) => sum + l.score, 0) / recentLogs.length)
        : 0;

    // MVD days in last 30
    const mvdDays = recentLogs.filter(l => l.mvdAchieved).length;

    // Best day
    const bestDay = recentLogs.reduce((best, log) =>
        log.score > (best?.score || 0) ? log : best
        , null as DayLog | null);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
            <header>
                <h1 className="text-2xl font-bold">Progress</h1>
                <p className="text-sm text-muted-foreground">
                    Track your streaks, scores, and trends
                </p>
            </header>

            {/* Streak Cards */}
            <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 bg-gradient-to-br from-orange-500/10 to-red-500/10 border-orange-500/20">
                    <div className="flex items-center gap-3">
                        <div className="p-3 rounded-xl bg-orange-500/20">
                            <Flame className="h-6 w-6 text-orange-500" />
                        </div>
                        <div>
                            <p className="text-3xl font-bold">{streaks.mvdStreak}</p>
                            <p className="text-sm text-muted-foreground">MVD Streak</p>
                        </div>
                    </div>
                </Card>

                <Card className="p-4 bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-500/20">
                    <div className="flex items-center gap-3">
                        <div className="p-3 rounded-xl bg-green-500/20">
                            <Trophy className="h-6 w-6 text-green-500" />
                        </div>
                        <div>
                            <p className="text-3xl font-bold">{streaks.fullDayStreak}</p>
                            <p className="text-sm text-muted-foreground">Full-Day Streak</p>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-3 gap-3">
                <Card className="p-3 bg-card/80 backdrop-blur-sm text-center">
                    <BarChart3 className="h-5 w-5 mx-auto mb-1 text-primary" />
                    <p className="text-xl font-bold">{avgScore}%</p>
                    <p className="text-[10px] text-muted-foreground">Avg Score</p>
                </Card>
                <Card className="p-3 bg-card/80 backdrop-blur-sm text-center">
                    <Target className="h-5 w-5 mx-auto mb-1 text-green-500" />
                    <p className="text-xl font-bold">{mvdDays}</p>
                    <p className="text-[10px] text-muted-foreground">MVD Days</p>
                </Card>
                <Card className="p-3 bg-card/80 backdrop-blur-sm text-center">
                    <Sparkles className="h-5 w-5 mx-auto mb-1 text-amber-500" />
                    <p className="text-xl font-bold">{bestDay?.score || 0}%</p>
                    <p className="text-[10px] text-muted-foreground">Best Day</p>
                </Card>
            </div>

            <Separator />

            {/* Score Chart */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Daily Scores (14 Days)
                </h2>
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <ResponsiveContainer width="100%" height={200}>
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis
                                dataKey="date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 10, fill: '#888' }}
                            />
                            <YAxis
                                domain={[0, 100]}
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 10, fill: '#888' }}
                            />
                            <Tooltip
                                content={({ active, payload }) => {
                                    if (active && payload && payload.length) {
                                        return (
                                            <div className="bg-card border border-border rounded-lg p-2 text-xs">
                                                <p className="font-medium">{payload[0].payload.date}</p>
                                                <p className="text-primary">{payload[0].value}% score</p>
                                            </div>
                                        );
                                    }
                                    return null;
                                }}
                            />
                            <Area
                                type="monotone"
                                dataKey="score"
                                stroke="#8b5cf6"
                                strokeWidth={2}
                                fill="url(#scoreGradient)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </Card>
            </section>

            {/* Weekly Heatmap */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Weekly Heatmap
                </h2>
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="space-y-2">
                        {heatmapWeeks.map((week, weekIndex) => (
                            <div key={weekIndex} className="grid grid-cols-7 gap-1">
                                {week.map((day) => (
                                    <div
                                        key={day.date}
                                        className={cn(
                                            'aspect-square rounded-md flex items-center justify-center text-[10px] font-medium transition-colors',
                                            day.score === 0 && 'bg-muted text-muted-foreground',
                                            day.score > 0 && day.score < 50 && 'bg-red-500/30 text-red-500',
                                            day.score >= 50 && day.score < 80 && 'bg-amber-500/30 text-amber-500',
                                            day.score >= 80 && 'bg-green-500/30 text-green-500',
                                            day.mvd && 'ring-2 ring-green-500'
                                        )}
                                        title={`${day.date}: ${day.score}%`}
                                    >
                                        {day.score > 0 ? day.score : ''}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                    <div className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded bg-muted" /> 0%
                        </span>
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded bg-red-500/30" /> &lt;50%
                        </span>
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded bg-amber-500/30" /> 50-79%
                        </span>
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 rounded bg-green-500/30" /> ≥80%
                        </span>
                    </div>
                </Card>
            </section>

            <Separator />

            {/* Budget Widget */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Monthly Budget
                </h2>
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="flex items-center gap-4">
                        <div className="p-3 rounded-xl bg-primary/10">
                            <Wallet className="h-6 w-6 text-primary" />
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-medium">Spending</span>
                                <span className="text-sm text-muted-foreground">
                                    ${totalSpent.toFixed(2)} / ${allowance.toFixed(2)}
                                </span>
                            </div>
                            <Progress
                                value={allowance > 0 ? (totalSpent / allowance) * 100 : 0}
                                className="h-2"
                            />
                        </div>
                    </div>
                </Card>
            </section>
        </div>
    );
}
