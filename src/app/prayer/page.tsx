'use client';

import { useEffect, useState } from 'react';
import { format, startOfWeek, addDays, subWeeks } from 'date-fns';
import { db } from '@/lib/db';
import { DayLog, PrayerLog, PrayerStatus } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { Moon, Sun, Sunset, Check, Clock, X, TrendingUp, TrendingDown } from 'lucide-react';

const prayerNames = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
const prayerLabels: Record<string, string> = {
    fajr: 'Fajr',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
};

export default function PrayerPage() {
    const [weekLogs, setWeekLogs] = useState<DayLog[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [weekOffset, setWeekOffset] = useState(0);

    useEffect(() => {
        async function loadWeekData() {
            setIsLoading(true);
            const today = new Date();
            const weekStart = startOfWeek(subWeeks(today, weekOffset), { weekStartsOn: 1 });
            const weekEnd = addDays(weekStart, 6);

            const startStr = format(weekStart, 'yyyy-MM-dd');
            const endStr = format(weekEnd, 'yyyy-MM-dd');

            const logs = await db.getDayLogRange(startStr, endStr);
            setWeekLogs(logs);
            setIsLoading(false);
        }
        loadWeekData();
    }, [weekOffset]);

    // Calculate weekly stats
    const weekDays = Array.from({ length: 7 }, (_, i) => {
        const today = new Date();
        const weekStart = startOfWeek(subWeeks(today, weekOffset), { weekStartsOn: 1 });
        return addDays(weekStart, i);
    });

    const getDayLog = (date: Date): DayLog | undefined => {
        const dateStr = format(date, 'yyyy-MM-dd');
        return weekLogs.find(log => log.date === dateStr);
    };

    // Calculate on-time percentage
    const totalPrayers = weekLogs.length * 5;
    const onTimePrayers = weekLogs.reduce((count, log) => {
        return count + Object.values(log.prayers).filter(s => s === 'on_time').length;
    }, 0);
    const latePrayers = weekLogs.reduce((count, log) => {
        return count + Object.values(log.prayers).filter(s => s === 'late').length;
    }, 0);
    const completedPrayers = onTimePrayers + latePrayers;
    const onTimePercentage = totalPrayers > 0 ? Math.round((onTimePrayers / totalPrayers) * 100) : 0;
    const completionPercentage = totalPrayers > 0 ? Math.round((completedPrayers / totalPrayers) * 100) : 0;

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
                <h1 className="text-2xl font-bold">Prayer Tracker</h1>
                <p className="text-sm text-muted-foreground">
                    Track your daily prayers and on-time consistency
                </p>
            </header>

            {/* Weekly Summary */}
            <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-green-500/10">
                            <Check className="h-5 w-5 text-green-500" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold">{onTimePercentage}%</p>
                            <p className="text-xs text-muted-foreground">On Time</p>
                        </div>
                    </div>
                    <Progress value={onTimePercentage} className="h-2" />
                </Card>

                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 rounded-lg bg-blue-500/10">
                            <TrendingUp className="h-5 w-5 text-blue-500" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold">{completionPercentage}%</p>
                            <p className="text-xs text-muted-foreground">Completed</p>
                        </div>
                    </div>
                    <Progress value={completionPercentage} className="h-2" />
                </Card>
            </div>

            <Separator />

            {/* Weekly Grid */}
            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        This Week
                    </h2>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setWeekOffset(prev => prev + 1)}
                            className="text-xs text-muted-foreground hover:text-foreground"
                        >
                            ← Previous
                        </button>
                        {weekOffset > 0 && (
                            <button
                                onClick={() => setWeekOffset(prev => prev - 1)}
                                className="text-xs text-muted-foreground hover:text-foreground"
                            >
                                Next →
                            </button>
                        )}
                    </div>
                </div>

                <Card className="p-4 bg-card/80 backdrop-blur-sm overflow-x-auto">
                    <div className="min-w-[500px]">
                        {/* Header */}
                        <div className="grid grid-cols-8 gap-2 mb-2">
                            <div className="text-xs font-medium text-muted-foreground">Prayer</div>
                            {weekDays.map((day) => (
                                <div key={day.toISOString()} className="text-xs font-medium text-center">
                                    <span className={cn(
                                        format(day, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd') && 'text-primary'
                                    )}>
                                        {format(day, 'EEE')}
                                    </span>
                                    <br />
                                    <span className="text-muted-foreground">{format(day, 'd')}</span>
                                </div>
                            ))}
                        </div>

                        {/* Prayer Rows */}
                        {prayerNames.map((prayer) => (
                            <div key={prayer} className="grid grid-cols-8 gap-2 py-2 border-t border-border/50">
                                <div className="text-sm font-medium flex items-center">
                                    {prayerLabels[prayer]}
                                </div>
                                {weekDays.map((day) => {
                                    const log = getDayLog(day);
                                    const status = log?.prayers[prayer] || 'not_done';

                                    return (
                                        <div
                                            key={day.toISOString()}
                                            className="flex items-center justify-center"
                                        >
                                            <div
                                                className={cn(
                                                    'w-8 h-8 rounded-full flex items-center justify-center',
                                                    status === 'not_done' && 'bg-muted',
                                                    status === 'on_time' && 'bg-green-500',
                                                    status === 'late' && 'bg-amber-500'
                                                )}
                                            >
                                                {status === 'on_time' && <Check className="h-4 w-4 text-white" />}
                                                {status === 'late' && <Clock className="h-4 w-4 text-white" />}
                                                {status === 'not_done' && <X className="h-4 w-4 text-muted-foreground" />}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </Card>
            </section>

            {/* Prayer-by-Prayer Stats */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Prayer Performance
                </h2>
                <div className="space-y-2">
                    {prayerNames.map((prayer) => {
                        const onTime = weekLogs.filter(log => log.prayers[prayer] === 'on_time').length;
                        const late = weekLogs.filter(log => log.prayers[prayer] === 'late').length;
                        const total = weekLogs.length;
                        const onTimePercent = total > 0 ? Math.round((onTime / total) * 100) : 0;

                        return (
                            <Card key={prayer} className="p-3 bg-card/80 backdrop-blur-sm">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="font-medium text-sm">{prayerLabels[prayer]}</span>
                                    <div className="flex items-center gap-4 text-xs">
                                        <span className="text-green-500">{onTime} on time</span>
                                        <span className="text-amber-500">{late} late</span>
                                        <span className="text-muted-foreground">{total - onTime - late} missed</span>
                                    </div>
                                </div>
                                <Progress value={onTimePercent} className="h-1.5" />
                            </Card>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
