'use client';

import { useEffect, useState } from 'react';
import { db } from '@/lib/db';
import { useGoalsStore, useTodayStore, useAppStore } from '@/lib/store';
import { GoalTargets } from '@/lib/types';
import { format } from 'date-fns';

interface DatabaseProviderProps {
    children: React.ReactNode;
}

export function DatabaseProvider({ children }: DatabaseProviderProps) {
    const [isReady, setIsReady] = useState(false);
    const setGoals = useGoalsStore((s) => s.setGoals);
    const setTargets = useGoalsStore((s) => s.setTargets);
    const setGoalsLoading = useGoalsStore((s) => s.setLoading);

    useEffect(() => {
        async function initializeDatabase() {
            try {
                // Load goals and targets
                const goals = await db.getAllGoals();
                setGoals(goals);

                const targetsMap: Record<string, GoalTargets> = {};
                for (const goal of goals) {
                    const gt = await db.goalTargets.where('goalId').equals(goal.id).first();
                    if (gt) {
                        targetsMap[goal.id] = gt;
                    }
                }
                setTargets(targetsMap);
                setGoalsLoading(false);

                // Load settings
                const settings = await db.getSettings();
                if (settings) {
                    useAppStore.getState().setTheme(settings.theme);
                    useAppStore.getState().setAccentColor(settings.accentColor);
                }

                setIsReady(true);
            } catch (error) {
                console.error('Failed to initialize database:', error);
                setIsReady(true);
            }
        }

        initializeDatabase();
    }, [setGoals, setTargets, setGoalsLoading]);

    if (!isReady) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
                    <p className="text-muted-foreground text-sm">Loading Northstar...</p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
