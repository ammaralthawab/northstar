'use client';

import { Goal, GoalTargets, GoalType } from '@/lib/types';
import { useAppStore, useGoalsStore, useTodayStore, getTargetForMode, calculateProgress } from '@/lib/store';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
    BookOpen,
    Dumbbell,
    GraduationCap,
    Laptop,
    Users,
    Moon,
    Heart,
    Wallet,
    Target,
    Plus,
    Minus,
    Check,
    Clock,
} from 'lucide-react';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    'book-open': BookOpen,
    'dumbbell': Dumbbell,
    'graduation-cap': GraduationCap,
    'laptop': Laptop,
    'users': Users,
    'moon': Moon,
    'heart': Heart,
    'wallet': Wallet,
    'target': Target,
};

interface GoalCardProps {
    goal: Goal;
    targets: GoalTargets;
    currentValue: number;
    onIncrement: (amount: number) => void;
    onDecrement: (amount: number) => void;
    onToggle?: () => void;
}

export function GoalCard({
    goal,
    targets,
    currentValue,
    onIncrement,
    onDecrement,
    onToggle,
}: GoalCardProps) {
    const mode = useAppStore((s) => s.selectedMode);
    const target = getTargetForMode(targets, mode);
    const progress = calculateProgress(currentValue, target);
    const isCompleted = currentValue >= target;

    const Icon = iconMap[goal.icon] || Target;

    // Quick add buttons for timed/numeric goals
    const quickAddAmounts = goal.type === 'timed'
        ? [5, 15, 30]
        : [1, 3, 5];

    return (
        <Card
            className={cn(
                'p-4 transition-all duration-300 animate-slide-up',
                'bg-card/80 backdrop-blur-sm border-border/50',
                'hover:shadow-lg hover:shadow-primary/5',
                isCompleted && 'ring-2 ring-green-500/50 bg-green-500/5'
            )}
        >
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                    <div
                        className={cn(
                            'p-2.5 rounded-xl transition-colors',
                            isCompleted ? 'bg-green-500/20' : 'bg-muted'
                        )}
                        style={{
                            backgroundColor: isCompleted ? undefined : `${goal.color}15`,
                            color: isCompleted ? '#22c55e' : goal.color
                        }}
                    >
                        <Icon className="h-5 w-5" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-sm">{goal.name}</h3>
                        <p className="text-xs text-muted-foreground">
                            {goal.type === 'binary' ? (
                                isCompleted ? 'Completed' : 'Not done'
                            ) : (
                                <>
                                    {currentValue} / {target} {goal.type === 'timed' ? 'min' : ''}
                                </>
                            )}
                        </p>
                    </div>
                </div>

                {goal.mvdCritical && (
                    <span className="text-[10px] font-medium text-amber-500 bg-amber-500/10 px-2 py-1 rounded-full">
                        MVD
                    </span>
                )}
            </div>

            {/* Progress bar */}
            <div className="mb-3">
                <Progress
                    value={progress}
                    className="h-2"
                    style={{
                        '--progress-color': isCompleted ? '#22c55e' : goal.color,
                    } as React.CSSProperties}
                />
            </div>

            {/* Actions */}
            {goal.type === 'binary' ? (
                <Button
                    variant={isCompleted ? 'default' : 'outline'}
                    size="sm"
                    className={cn(
                        'w-full',
                        isCompleted && 'bg-green-600 hover:bg-green-700'
                    )}
                    onClick={onToggle}
                >
                    {isCompleted ? (
                        <>
                            <Check className="h-4 w-4 mr-2" />
                            Completed
                        </>
                    ) : (
                        'Mark Done'
                    )}
                </Button>
            ) : (
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        onClick={() => onDecrement(quickAddAmounts[0])}
                        disabled={currentValue <= 0}
                    >
                        <Minus className="h-3 w-3" />
                    </Button>

                    <div className="flex-1 flex gap-1">
                        {quickAddAmounts.map((amount) => (
                            <Button
                                key={amount}
                                variant="secondary"
                                size="sm"
                                className="flex-1 text-xs h-8"
                                onClick={() => onIncrement(amount)}
                            >
                                +{amount}
                            </Button>
                        ))}
                    </div>
                </div>
            )}
        </Card>
    );
}

// Compact goal card for progress overview
export function GoalCardCompact({
    goal,
    targets,
    currentValue,
}: {
    goal: Goal;
    targets: GoalTargets;
    currentValue: number;
}) {
    const mode = useAppStore((s) => s.selectedMode);
    const target = getTargetForMode(targets, mode);
    const progress = calculateProgress(currentValue, target);
    const isCompleted = currentValue >= target;

    const Icon = iconMap[goal.icon] || Target;

    return (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
            <div
                className="p-2 rounded-lg"
                style={{ backgroundColor: `${goal.color}20`, color: goal.color }}
            >
                <Icon className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium truncate">{goal.name}</span>
                    <span className="text-xs text-muted-foreground">
                        {progress}%
                    </span>
                </div>
                <Progress value={progress} className="h-1.5" />
            </div>
            {isCompleted && (
                <Check className="h-4 w-4 text-green-500 shrink-0" />
            )}
        </div>
    );
}
