'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/db';
import { useGoalsStore } from '@/lib/store';
import { Goal, GoalTargets, GoalType, GoalCategory } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import {
    Plus,
    Pencil,
    Trash2,
    GripVertical,
    Target,
    BookOpen,
    Dumbbell,
    GraduationCap,
    Laptop,
    Users,
    Heart,
    Wallet,
    Moon,
    Copy,
} from 'lucide-react';

const iconOptions = [
    { value: 'book-open', label: 'Book', icon: BookOpen },
    { value: 'dumbbell', label: 'Dumbbell', icon: Dumbbell },
    { value: 'graduation-cap', label: 'Study', icon: GraduationCap },
    { value: 'laptop', label: 'Laptop', icon: Laptop },
    { value: 'users', label: 'Users', icon: Users },
    { value: 'heart', label: 'Heart', icon: Heart },
    { value: 'wallet', label: 'Wallet', icon: Wallet },
    { value: 'moon', label: 'Moon', icon: Moon },
    { value: 'target', label: 'Target', icon: Target },
];

const colorOptions = [
    '#8b5cf6', '#6366f1', '#3b82f6', '#0ea5e9', '#14b8a6',
    '#10b981', '#22c55e', '#84cc16', '#eab308', '#f59e0b',
    '#f97316', '#ef4444', '#ec4899', '#d946ef',
];

const categoryOptions: { value: GoalCategory; label: string }[] = [
    { value: 'deen', label: 'Deen' },
    { value: 'health', label: 'Health' },
    { value: 'study', label: 'Study' },
    { value: 'work', label: 'Work' },
    { value: 'money', label: 'Money' },
    { value: 'custom', label: 'Custom' },
];

const typeOptions: { value: GoalType; label: string; description: string }[] = [
    { value: 'binary', label: 'Binary', description: 'Done / Not done' },
    { value: 'numeric', label: 'Numeric', description: 'Count-based' },
    { value: 'timed', label: 'Timed', description: 'Minutes-based' },
];

export default function GoalsPage() {
    const goals = useGoalsStore((s) => s.goals);
    const targets = useGoalsStore((s) => s.targets);
    const setGoals = useGoalsStore((s) => s.setGoals);
    const setTargets = useGoalsStore((s) => s.setTargets);
    const addGoal = useGoalsStore((s) => s.addGoal);
    const updateGoalStore = useGoalsStore((s) => s.updateGoal);
    const updateTargetsStore = useGoalsStore((s) => s.updateTargets);
    const removeGoal = useGoalsStore((s) => s.removeGoal);

    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
    const [editingTargets, setEditingTargets] = useState<GoalTargets | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        icon: 'target',
        category: 'custom' as GoalCategory,
        type: 'numeric' as GoalType,
        color: '#8b5cf6',
        mvdCritical: false,
        normalTarget: 0,
        fallbackTarget: 0,
        examTarget: 0,
    });

    const resetForm = () => {
        setFormData({
            name: '',
            icon: 'target',
            category: 'custom',
            type: 'numeric',
            color: '#8b5cf6',
            mvdCritical: false,
            normalTarget: 0,
            fallbackTarget: 0,
            examTarget: 0,
        });
        setEditingGoal(null);
        setEditingTargets(null);
    };

    const openEditor = (goal?: Goal) => {
        if (goal) {
            const target = targets[goal.id];
            setEditingGoal(goal);
            setEditingTargets(target);
            setFormData({
                name: goal.name,
                icon: goal.icon,
                category: goal.category,
                type: goal.type,
                color: goal.color,
                mvdCritical: goal.mvdCritical,
                normalTarget: target?.normalTarget || 0,
                fallbackTarget: target?.fallbackTarget || 0,
                examTarget: target?.examTarget || 0,
            });
        } else {
            resetForm();
        }
        setIsEditorOpen(true);
    };

    const handleSave = async () => {
        if (!formData.name.trim()) return;

        if (editingGoal) {
            // Update existing goal
            const updates: Partial<Goal> = {
                name: formData.name,
                icon: formData.icon,
                category: formData.category,
                type: formData.type,
                color: formData.color,
                mvdCritical: formData.mvdCritical,
            };
            await db.updateGoal(editingGoal.id, updates);
            updateGoalStore(editingGoal.id, updates);

            await db.updateGoalTargets(editingGoal.id, {
                normalTarget: formData.normalTarget,
                fallbackTarget: formData.fallbackTarget,
                examTarget: formData.examTarget,
            });
            updateTargetsStore(editingGoal.id, {
                normalTarget: formData.normalTarget,
                fallbackTarget: formData.fallbackTarget,
                examTarget: formData.examTarget,
            });
        } else {
            // Create new goal
            const goalId = await db.createGoal(
                {
                    name: formData.name,
                    icon: formData.icon,
                    category: formData.category,
                    type: formData.type,
                    color: formData.color,
                    active: true,
                    mvdCritical: formData.mvdCritical,
                    order: goals.length,
                },
                {
                    normalTarget: formData.normalTarget,
                    fallbackTarget: formData.fallbackTarget,
                    examTarget: formData.examTarget,
                }
            );

            // Reload goals
            const allGoals = await db.getAllGoals();
            setGoals(allGoals);
            const allTargets: Record<string, GoalTargets> = {};
            for (const g of allGoals) {
                const t = await db.goalTargets.where('goalId').equals(g.id).first();
                if (t) allTargets[g.id] = t;
            }
            setTargets(allTargets);
        }

        setIsEditorOpen(false);
        resetForm();
    };

    const handleDelete = async (goalId: string) => {
        await db.deleteGoal(goalId);
        removeGoal(goalId);
    };

    const handleToggleActive = async (goal: Goal) => {
        await db.updateGoal(goal.id, { active: !goal.active });
        updateGoalStore(goal.id, { active: !goal.active });
    };

    const copyTargetsToOtherModes = (source: 'normal' | 'fallback' | 'exam') => {
        const value = formData[`${source}Target` as keyof typeof formData] as number;
        setFormData({
            ...formData,
            normalTarget: value,
            fallbackTarget: value,
            examTarget: value,
        });
    };

    const IconComponent = iconOptions.find(i => i.value === formData.icon)?.icon || Target;

    return (
        <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
            <header className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Goals</h1>
                    <p className="text-sm text-muted-foreground">
                        Manage your custom goals and targets
                    </p>
                </div>
                <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={() => openEditor()}>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Goal
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>
                                {editingGoal ? 'Edit Goal' : 'Create Goal'}
                            </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            {/* Preview */}
                            <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/50">
                                <div
                                    className="p-3 rounded-xl"
                                    style={{ backgroundColor: `${formData.color}20`, color: formData.color }}
                                >
                                    <IconComponent className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="font-semibold">{formData.name || 'Goal Name'}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {typeOptions.find(t => t.value === formData.type)?.description}
                                    </p>
                                </div>
                                {formData.mvdCritical && (
                                    <Badge variant="outline" className="ml-auto text-amber-500 border-amber-500">
                                        MVD
                                    </Badge>
                                )}
                            </div>

                            <Separator />

                            {/* Name */}
                            <div className="space-y-2">
                                <Label>Name</Label>
                                <Input
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Enter goal name"
                                />
                            </div>

                            {/* Type */}
                            <div className="space-y-2">
                                <Label>Type</Label>
                                <Select
                                    value={formData.type}
                                    onValueChange={(v) => setFormData({ ...formData, type: v as GoalType })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {typeOptions.map((t) => (
                                            <SelectItem key={t.value} value={t.value}>
                                                {t.label} - {t.description}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Category */}
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select
                                    value={formData.category}
                                    onValueChange={(v) => setFormData({ ...formData, category: v as GoalCategory })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categoryOptions.map((c) => (
                                            <SelectItem key={c.value} value={c.value}>
                                                {c.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Icon */}
                            <div className="space-y-2">
                                <Label>Icon</Label>
                                <div className="grid grid-cols-5 gap-2">
                                    {iconOptions.map(({ value, icon: Icon }) => (
                                        <button
                                            key={value}
                                            onClick={() => setFormData({ ...formData, icon: value })}
                                            className={cn(
                                                'p-3 rounded-lg transition-all',
                                                formData.icon === value
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-muted hover:bg-muted/80'
                                            )}
                                        >
                                            <Icon className="h-5 w-5 mx-auto" />
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Color */}
                            <div className="space-y-2">
                                <Label>Color</Label>
                                <div className="grid grid-cols-7 gap-2">
                                    {colorOptions.map((color) => (
                                        <button
                                            key={color}
                                            onClick={() => setFormData({ ...formData, color })}
                                            className={cn(
                                                'w-8 h-8 rounded-full transition-all',
                                                formData.color === color && 'ring-2 ring-offset-2 ring-offset-background'
                                            )}
                                            style={{ backgroundColor: color }}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* MVD Critical */}
                            <div className="flex items-center justify-between py-2">
                                <div>
                                    <Label>MVD Critical</Label>
                                    <p className="text-xs text-muted-foreground">
                                        Required for minimum viable day
                                    </p>
                                </div>
                                <Switch
                                    checked={formData.mvdCritical}
                                    onCheckedChange={(checked) => setFormData({ ...formData, mvdCritical: checked })}
                                />
                            </div>

                            <Separator />

                            {/* Targets */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label>Mode Targets</Label>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => copyTargetsToOtherModes('normal')}
                                        className="text-xs"
                                    >
                                        <Copy className="h-3 w-3 mr-1" />
                                        Copy to all
                                    </Button>
                                </div>
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="space-y-1">
                                        <Label className="text-xs">Normal</Label>
                                        <Input
                                            type="number"
                                            min={0}
                                            value={formData.normalTarget}
                                            onChange={(e) => setFormData({ ...formData, normalTarget: Number(e.target.value) })}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-xs">Fallback</Label>
                                        <Input
                                            type="number"
                                            min={0}
                                            value={formData.fallbackTarget}
                                            onChange={(e) => setFormData({ ...formData, fallbackTarget: Number(e.target.value) })}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-xs">Exam</Label>
                                        <Input
                                            type="number"
                                            min={0}
                                            value={formData.examTarget}
                                            onChange={(e) => setFormData({ ...formData, examTarget: Number(e.target.value) })}
                                        />
                                    </div>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Set target to 0 to hide goal in that mode.
                                    {formData.type === 'timed' && ' Values are in minutes.'}
                                </p>
                            </div>

                            <Separator />

                            <div className="flex gap-2">
                                <Button variant="outline" className="flex-1" onClick={() => setIsEditorOpen(false)}>
                                    Cancel
                                </Button>
                                <Button className="flex-1" onClick={handleSave}>
                                    {editingGoal ? 'Update' : 'Create'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </header>

            <Separator />

            {/* Goals List */}
            <div className="space-y-3">
                {goals.map((goal) => {
                    const target = targets[goal.id];
                    const Icon = iconOptions.find(i => i.value === goal.icon)?.icon || Target;

                    return (
                        <Card
                            key={goal.id}
                            className={cn(
                                'p-4 transition-all',
                                !goal.active && 'opacity-50'
                            )}
                        >
                            <div className="flex items-center gap-3">
                                <div className="cursor-grab text-muted-foreground">
                                    <GripVertical className="h-5 w-5" />
                                </div>
                                <div
                                    className="p-2.5 rounded-xl"
                                    style={{ backgroundColor: `${goal.color}15`, color: goal.color }}
                                >
                                    <Icon className="h-5 w-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold truncate">{goal.name}</span>
                                        {goal.mvdCritical && (
                                            <Badge variant="outline" className="text-amber-500 border-amber-500 text-[10px]">
                                                MVD
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <span>{categoryOptions.find(c => c.value === goal.category)?.label}</span>
                                        <span>·</span>
                                        <span>
                                            {target?.normalTarget || 0} / {target?.fallbackTarget || 0} / {target?.examTarget || 0}
                                        </span>
                                    </div>
                                </div>
                                <Switch
                                    checked={goal.active}
                                    onCheckedChange={() => handleToggleActive(goal)}
                                />
                                <Button variant="ghost" size="icon" onClick={() => openEditor(goal)}>
                                    <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-destructive"
                                    onClick={() => handleDelete(goal.id)}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </Card>
                    );
                })}

                {goals.length === 0 && (
                    <Card className="p-8 text-center text-muted-foreground">
                        <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <p className="font-medium">No goals yet</p>
                        <p className="text-sm">Create your first goal to get started.</p>
                    </Card>
                )}
            </div>
        </div>
    );
}
