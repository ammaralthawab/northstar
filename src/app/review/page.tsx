'use client';

import { useEffect, useState } from 'react';
import { format, startOfWeek, endOfWeek, subWeeks, addWeeks } from 'date-fns';
import { db } from '@/lib/db';
import { WeeklyReview, DayLog } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
    ChevronLeft,
    ChevronRight,
    Users,
    Calendar,
    DollarSign,
    Trophy,
    Flame,
    AlertCircle,
    Target,
    Check,
    Save,
} from 'lucide-react';

export default function ReviewPage() {
    const [weekOffset, setWeekOffset] = useState(0);
    const [review, setReview] = useState<WeeklyReview | null>(null);
    const [weekLogs, setWeekLogs] = useState<DayLog[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const today = new Date();
    const weekStart = startOfWeek(subWeeks(today, weekOffset), { weekStartsOn: 1 });
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
    const weekStartStr = format(weekStart, 'yyyy-MM-dd');
    const weekEndStr = format(weekEnd, 'yyyy-MM-dd');

    useEffect(() => {
        async function loadWeekData() {
            setIsLoading(true);

            // Load or create review
            const reviewData = await db.getOrCreateWeeklyReview(weekStartStr, weekEndStr);

            // Load day logs for the week
            const logs = await db.getDayLogRange(weekStartStr, weekEndStr);

            // Calculate MVD and full days from logs
            const mvdDays = logs.filter(l => l.mvdAchieved).length;
            const fullDays = logs.filter(l => l.mode === 'normal' && l.score >= 100).length;

            setReview({
                ...reviewData,
                mvdDays,
                fullDays,
            });
            setWeekLogs(logs);
            setIsLoading(false);
        }
        loadWeekData();
    }, [weekStartStr, weekEndStr]);

    const handleSave = async () => {
        if (!review) return;
        setIsSaving(true);

        await db.updateWeeklyReview(weekStartStr, {
            outreachAttempts: review.outreachAttempts,
            meetings: review.meetings,
            revenue: review.revenue,
            blocker: review.blocker,
            adjustment: review.adjustment,
            completed: true,
            mvdDays: review.mvdDays,
            fullDays: review.fullDays,
        });

        setIsSaving(false);
    };

    const updateField = (field: keyof WeeklyReview, value: any) => {
        if (review) {
            setReview({ ...review, [field]: value });
        }
    };

    // Calculate week stats
    const avgScore = weekLogs.length > 0
        ? Math.round(weekLogs.reduce((sum, l) => sum + l.score, 0) / weekLogs.length)
        : 0;

    const prayerOnTime = weekLogs.reduce((count, log) => {
        return count + Object.values(log.prayers).filter(s => s === 'on_time').length;
    }, 0);
    const totalPrayers = weekLogs.length * 5;
    const prayerPercentage = totalPrayers > 0 ? Math.round((prayerOnTime / totalPrayers) * 100) : 0;

    if (isLoading || !review) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
            <header className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => setWeekOffset(o => o + 1)}>
                        <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <div className="text-center">
                        <h1 className="text-xl font-bold">Weekly Review</h1>
                        <p className="text-sm text-muted-foreground">
                            {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}
                        </p>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setWeekOffset(o => Math.max(0, o - 1))}
                        disabled={weekOffset === 0}
                    >
                        <ChevronRight className="h-5 w-5" />
                    </Button>
                </div>
                {review.completed && (
                    <Badge variant="outline" className="text-green-500 border-green-500">
                        <Check className="h-3 w-3 mr-1" />
                        Completed
                    </Badge>
                )}
            </header>

            {/* Week Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Card className="p-3 bg-card/80 backdrop-blur-sm text-center">
                    <Trophy className="h-5 w-5 mx-auto mb-1 text-green-500" />
                    <p className="text-xl font-bold">{review.mvdDays}/7</p>
                    <p className="text-[10px] text-muted-foreground">MVD Days</p>
                </Card>
                <Card className="p-3 bg-card/80 backdrop-blur-sm text-center">
                    <Flame className="h-5 w-5 mx-auto mb-1 text-orange-500" />
                    <p className="text-xl font-bold">{review.fullDays}/7</p>
                    <p className="text-[10px] text-muted-foreground">Full Days</p>
                </Card>
                <Card className="p-3 bg-card/80 backdrop-blur-sm text-center">
                    <Target className="h-5 w-5 mx-auto mb-1 text-primary" />
                    <p className="text-xl font-bold">{avgScore}%</p>
                    <p className="text-[10px] text-muted-foreground">Avg Score</p>
                </Card>
                <Card className="p-3 bg-card/80 backdrop-blur-sm text-center">
                    <Calendar className="h-5 w-5 mx-auto mb-1 text-blue-500" />
                    <p className="text-xl font-bold">{prayerPercentage}%</p>
                    <p className="text-[10px] text-muted-foreground">Prayer On-Time</p>
                </Card>
            </div>

            <Separator />

            {/* Outreach & Business */}
            <section className="space-y-4">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Outreach & Business
                </h2>

                <div className="grid grid-cols-3 gap-3">
                    <Card className="p-4 bg-card/80 backdrop-blur-sm">
                        <div className="flex items-center gap-2 mb-2">
                            <Users className="h-4 w-4 text-primary" />
                            <Label className="text-xs">Outreach</Label>
                        </div>
                        <Input
                            type="number"
                            min={0}
                            value={review.outreachAttempts}
                            onChange={(e) => updateField('outreachAttempts', parseInt(e.target.value) || 0)}
                            className="text-center text-lg font-bold"
                        />
                    </Card>

                    <Card className="p-4 bg-card/80 backdrop-blur-sm">
                        <div className="flex items-center gap-2 mb-2">
                            <Calendar className="h-4 w-4 text-green-500" />
                            <Label className="text-xs">Meetings</Label>
                        </div>
                        <Input
                            type="number"
                            min={0}
                            value={review.meetings}
                            onChange={(e) => updateField('meetings', parseInt(e.target.value) || 0)}
                            className="text-center text-lg font-bold"
                        />
                    </Card>

                    <Card className="p-4 bg-card/80 backdrop-blur-sm">
                        <div className="flex items-center gap-2 mb-2">
                            <DollarSign className="h-4 w-4 text-amber-500" />
                            <Label className="text-xs">Revenue</Label>
                        </div>
                        <Input
                            type="number"
                            min={0}
                            step={0.01}
                            value={review.revenue}
                            onChange={(e) => updateField('revenue', parseFloat(e.target.value) || 0)}
                            className="text-center text-lg font-bold"
                        />
                    </Card>
                </div>
            </section>

            <Separator />

            {/* Reflection */}
            <section className="space-y-4">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Reflection
                </h2>

                <Card className="p-4 bg-card/80 backdrop-blur-sm space-y-4">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-amber-500" />
                            <Label>Biggest Blocker</Label>
                        </div>
                        <Textarea
                            value={review.blocker}
                            onChange={(e) => updateField('blocker', e.target.value)}
                            placeholder="What was the main obstacle this week?"
                            className="resize-none"
                            rows={3}
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <Target className="h-4 w-4 text-green-500" />
                            <Label>One Adjustment for Next Week</Label>
                        </div>
                        <Textarea
                            value={review.adjustment}
                            onChange={(e) => updateField('adjustment', e.target.value)}
                            placeholder="What will you change or improve?"
                            className="resize-none"
                            rows={3}
                        />
                    </div>
                </Card>
            </section>

            {/* Save Button */}
            <Button
                className="w-full"
                size="lg"
                onClick={handleSave}
                disabled={isSaving}
            >
                {isSaving ? (
                    <>Saving...</>
                ) : (
                    <>
                        <Save className="h-4 w-4 mr-2" />
                        Save Review
                    </>
                )}
            </Button>
        </div>
    );
}
