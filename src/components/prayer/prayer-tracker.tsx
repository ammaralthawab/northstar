'use client';

import { PrayerLog, PrayerName, PrayerStatus } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check, Clock, X, Sun, Sunset, Moon } from 'lucide-react';

const prayers: { name: PrayerName; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { name: 'fajr', label: 'Fajr', icon: Moon },
    { name: 'dhuhr', label: 'Dhuhr', icon: Sun },
    { name: 'asr', label: 'Asr', icon: Sun },
    { name: 'maghrib', label: 'Maghrib', icon: Sunset },
    { name: 'isha', label: 'Isha', icon: Moon },
];

const statusConfig: Record<PrayerStatus, { icon: React.ComponentType<{ className?: string }>; color: string; label: string }> = {
    not_done: { icon: X, color: 'text-muted-foreground', label: 'Not done' },
    late: { icon: Clock, color: 'text-amber-500', label: 'Late' },
    on_time: { icon: Check, color: 'text-green-500', label: 'On time' },
};

interface PrayerTrackerProps {
    prayers: PrayerLog;
    onUpdatePrayer: (prayer: PrayerName, status: PrayerStatus) => void;
}

export function PrayerTracker({ prayers: prayerLog, onUpdatePrayer }: PrayerTrackerProps) {
    const completedCount = Object.values(prayerLog).filter(s => s !== 'not_done').length;
    const onTimeCount = Object.values(prayerLog).filter(s => s === 'on_time').length;

    return (
        <Card className="p-4 bg-card/80 backdrop-blur-sm border-border/50">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="font-semibold text-sm">Daily Prayers</h3>
                    <p className="text-xs text-muted-foreground">
                        {completedCount}/5 completed · {onTimeCount} on time
                    </p>
                </div>
                <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div
                            key={i}
                            className={cn(
                                'w-2 h-2 rounded-full transition-colors',
                                i < completedCount ? 'bg-green-500' : 'bg-muted'
                            )}
                        />
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
                {prayers.map(({ name, label, icon: Icon }) => {
                    const status = prayerLog[name];
                    const config = statusConfig[status];

                    return (
                        <button
                            key={name}
                            onClick={() => {
                                // Cycle through statuses
                                const nextStatus: PrayerStatus =
                                    status === 'not_done' ? 'on_time' :
                                        status === 'on_time' ? 'late' : 'not_done';
                                onUpdatePrayer(name, nextStatus);
                            }}
                            className={cn(
                                'flex flex-col items-center gap-1 p-2 rounded-xl transition-all',
                                'hover:bg-muted/50 active:scale-95',
                                status === 'on_time' && 'bg-green-500/10',
                                status === 'late' && 'bg-amber-500/10'
                            )}
                        >
                            <div
                                className={cn(
                                    'p-2 rounded-lg transition-colors',
                                    status === 'not_done' && 'bg-muted',
                                    status === 'on_time' && 'bg-green-500/20',
                                    status === 'late' && 'bg-amber-500/20'
                                )}
                            >
                                {status === 'not_done' ? (
                                    <Icon className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                    <config.icon className={cn('h-4 w-4', config.color)} />
                                )}
                            </div>
                            <span className={cn(
                                'text-[10px] font-medium',
                                config.color
                            )}>
                                {label}
                            </span>
                        </button>
                    );
                })}
            </div>
        </Card>
    );
}

// Compact prayer status for progress page
export function PrayerStatusCompact({ prayers: prayerLog }: { prayers: PrayerLog }) {
    const onTimeCount = Object.values(prayerLog).filter(s => s === 'on_time').length;
    const lateCount = Object.values(prayerLog).filter(s => s === 'late').length;

    return (
        <div className="flex items-center gap-2">
            {prayers.map(({ name, label }) => {
                const status = prayerLog[name];
                return (
                    <div
                        key={name}
                        className={cn(
                            'w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold',
                            status === 'not_done' && 'bg-muted text-muted-foreground',
                            status === 'on_time' && 'bg-green-500 text-white',
                            status === 'late' && 'bg-amber-500 text-white'
                        )}
                        title={`${label}: ${statusConfig[status].label}`}
                    >
                        {label[0]}
                    </div>
                );
            })}
        </div>
    );
}
