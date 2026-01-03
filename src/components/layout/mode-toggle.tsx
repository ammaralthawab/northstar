'use client';

import { DayMode } from '@/lib/types';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Zap, Shield, BookOpen } from 'lucide-react';

const modes: { id: DayMode; label: string; description: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'normal', label: 'Normal', description: 'Full day targets', icon: Zap },
    { id: 'fallback', label: 'Fallback', description: 'Minimum viable', icon: Shield },
    { id: 'exam', label: 'Exam', description: 'Study focused', icon: BookOpen },
];

interface ModeToggleProps {
    onChange?: (mode: DayMode) => void;
}

export function ModeToggle({ onChange }: ModeToggleProps) {
    const mode = useAppStore((s) => s.selectedMode);
    const setMode = useAppStore((s) => s.setSelectedMode);

    const handleModeChange = (newMode: DayMode) => {
        setMode(newMode);
        onChange?.(newMode);
    };

    return (
        <div className="flex gap-2 p-1 bg-muted/50 rounded-xl">
            {modes.map(({ id, label, description, icon: Icon }) => (
                <button
                    key={id}
                    onClick={() => handleModeChange(id)}
                    className={cn(
                        'flex-1 flex flex-col items-center gap-1 py-2 px-3 rounded-lg transition-all duration-200',
                        'text-xs font-medium',
                        mode === id
                            ? 'bg-card text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
                    )}
                >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                </button>
            ))}
        </div>
    );
}

// Full mode selector with descriptions
export function ModeSelector({ onChange }: ModeToggleProps) {
    const mode = useAppStore((s) => s.selectedMode);
    const setMode = useAppStore((s) => s.setSelectedMode);

    const handleModeChange = (newMode: DayMode) => {
        setMode(newMode);
        onChange?.(newMode);
    };

    return (
        <div className="grid grid-cols-3 gap-3">
            {modes.map(({ id, label, description, icon: Icon }) => (
                <button
                    key={id}
                    onClick={() => handleModeChange(id)}
                    className={cn(
                        'flex flex-col items-center gap-2 p-4 rounded-xl transition-all duration-200',
                        'border-2',
                        mode === id
                            ? 'border-primary bg-primary/10 text-foreground'
                            : 'border-border bg-card/50 text-muted-foreground hover:border-primary/50'
                    )}
                >
                    <div className={cn(
                        'p-2 rounded-lg',
                        mode === id ? 'bg-primary/20' : 'bg-muted'
                    )}>
                        <Icon className={cn('h-5 w-5', mode === id && 'text-primary')} />
                    </div>
                    <div className="text-center">
                        <p className="font-semibold text-sm">{label}</p>
                        <p className="text-[10px] text-muted-foreground">{description}</p>
                    </div>
                </button>
            ))}
        </div>
    );
}
