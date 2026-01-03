'use client';

import { useEffect, useState } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { db } from '@/lib/db';
import { useBudgetStore } from '@/lib/store';
import { Expense, ExpenseCategory, EXPENSE_CATEGORY_COLORS, EXPENSE_CATEGORY_ICONS } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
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
    Wallet,
    PiggyBank,
    TrendingDown,
    TrendingUp,
    Trash2,
    ChevronLeft,
    ChevronRight,
    Utensils,
    Car,
    Gamepad2,
    ShoppingBag,
    Receipt,
    HeartPulse,
    Book,
    CircleDot,
    Ban,
} from 'lucide-react';

const categoryIcons: Record<ExpenseCategory, React.ComponentType<{ className?: string }>> = {
    food: Utensils,
    transport: Car,
    entertainment: Gamepad2,
    shopping: ShoppingBag,
    bills: Receipt,
    health: HeartPulse,
    education: Book,
    other: CircleDot,
};

const categoryLabels: Record<ExpenseCategory, string> = {
    food: 'Food',
    transport: 'Transport',
    entertainment: 'Entertainment',
    shopping: 'Shopping',
    bills: 'Bills',
    health: 'Health',
    education: 'Education',
    other: 'Other',
};

export default function BudgetPage() {
    const monthKey = useBudgetStore((s) => s.monthKey);
    const setMonthKey = useBudgetStore((s) => s.setMonthKey);
    const allowance = useBudgetStore((s) => s.allowance);
    const savingsTarget = useBudgetStore((s) => s.savingsTarget);
    const setBudget = useBudgetStore((s) => s.setBudget);
    const totalSpent = useBudgetStore((s) => s.totalSpent);
    const setTotalSpent = useBudgetStore((s) => s.setTotalSpent);

    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [noSpendDays, setNoSpendDays] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(true);
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [isBudgetEditorOpen, setIsBudgetEditorOpen] = useState(false);

    // Form state
    const [expenseForm, setExpenseForm] = useState({
        amount: '',
        category: 'food' as ExpenseCategory,
        note: '',
        date: format(new Date(), 'yyyy-MM-dd'),
    });

    const [budgetForm, setBudgetForm] = useState({
        allowance: 0,
        savingsTarget: 0,
    });

    useEffect(() => {
        async function loadBudgetData() {
            setIsLoading(true);

            // Load budget month
            const budget = await db.getOrCreateBudgetMonth(monthKey);
            setBudget({
                allowance: budget.allowance,
                savingsTarget: budget.savingsTarget,
                carryOver: budget.carryOver,
            });
            setBudgetForm({
                allowance: budget.allowance,
                savingsTarget: budget.savingsTarget,
            });

            // Load expenses
            const monthExpenses = await db.getMonthExpenses(monthKey);
            setExpenses(monthExpenses);
            setTotalSpent(monthExpenses.reduce((sum, e) => sum + e.amount, 0));

            // Load no-spend days
            const [year, month] = monthKey.split('-').map(Number);
            const monthStart = startOfMonth(new Date(year, month - 1));
            const monthEnd = endOfMonth(monthStart);
            const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

            const noSpendSet = new Set<string>();
            for (const day of days) {
                const dateStr = format(day, 'yyyy-MM-dd');
                if (await db.isNoSpendDay(dateStr)) {
                    noSpendSet.add(dateStr);
                }
            }
            setNoSpendDays(noSpendSet);

            setIsLoading(false);
        }
        loadBudgetData();
    }, [monthKey, setBudget, setTotalSpent]);

    const remaining = allowance - totalSpent - savingsTarget;
    const spentPercentage = allowance > 0 ? Math.min(100, (totalSpent / allowance) * 100) : 0;
    const savedPercentage = allowance > 0 ? Math.min(100, (savingsTarget / allowance) * 100) : 0;

    // Group expenses by category
    const categoryTotals = expenses.reduce((acc, expense) => {
        acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
        return acc;
    }, {} as Record<ExpenseCategory, number>);

    const handleAddExpense = async () => {
        const amount = parseFloat(expenseForm.amount);
        if (isNaN(amount) || amount <= 0) return;

        await db.addExpense({
            amount,
            category: expenseForm.category,
            note: expenseForm.note,
            date: expenseForm.date,
            monthKey,
        });

        // Reload expenses
        const monthExpenses = await db.getMonthExpenses(monthKey);
        setExpenses(monthExpenses);
        setTotalSpent(monthExpenses.reduce((sum, e) => sum + e.amount, 0));

        setExpenseForm({
            amount: '',
            category: 'food',
            note: '',
            date: format(new Date(), 'yyyy-MM-dd'),
        });
        setIsEditorOpen(false);
    };

    const handleDeleteExpense = async (expenseId: string) => {
        await db.deleteExpense(expenseId);
        const monthExpenses = await db.getMonthExpenses(monthKey);
        setExpenses(monthExpenses);
        setTotalSpent(monthExpenses.reduce((sum, e) => sum + e.amount, 0));
    };

    const handleSaveBudget = async () => {
        await db.updateBudgetMonth(monthKey, {
            allowance: budgetForm.allowance,
            savingsTarget: budgetForm.savingsTarget,
        });
        setBudget({
            allowance: budgetForm.allowance,
            savingsTarget: budgetForm.savingsTarget,
            carryOver: 0,
        });
        setIsBudgetEditorOpen(false);
    };

    const navigateMonth = (direction: number) => {
        const [year, month] = monthKey.split('-').map(Number);
        const newDate = new Date(year, month - 1 + direction, 1);
        setMonthKey(format(newDate, 'yyyy-MM'));
    };

    if (isLoading) {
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
                    <Button variant="ghost" size="icon" onClick={() => navigateMonth(-1)}>
                        <ChevronLeft className="h-5 w-5" />
                    </Button>
                    <div className="text-center">
                        <h1 className="text-xl font-bold">
                            {format(new Date(monthKey + '-01'), 'MMMM yyyy')}
                        </h1>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => navigateMonth(1)}>
                        <ChevronRight className="h-5 w-5" />
                    </Button>
                </div>
                <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Expense
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Add Expense</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Amount</Label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    value={expenseForm.amount}
                                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                                    placeholder="0.00"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select
                                    value={expenseForm.category}
                                    onValueChange={(v) => setExpenseForm({ ...expenseForm, category: v as ExpenseCategory })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {(Object.keys(categoryLabels) as ExpenseCategory[]).map((cat) => (
                                            <SelectItem key={cat} value={cat}>
                                                {categoryLabels[cat]}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Date</Label>
                                <Input
                                    type="date"
                                    value={expenseForm.date}
                                    onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Note (optional)</Label>
                                <Input
                                    value={expenseForm.note}
                                    onChange={(e) => setExpenseForm({ ...expenseForm, note: e.target.value })}
                                    placeholder="What was this for?"
                                />
                            </div>
                            <Button className="w-full" onClick={handleAddExpense}>
                                Add Expense
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>
            </header>

            {/* Budget Overview */}
            <div className="grid grid-cols-3 gap-3">
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="flex items-center gap-2 mb-1">
                        <Wallet className="h-4 w-4 text-primary" />
                        <span className="text-xs text-muted-foreground">Allowance</span>
                    </div>
                    <p className="text-xl font-bold">${allowance.toFixed(2)}</p>
                </Card>
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="flex items-center gap-2 mb-1">
                        <TrendingDown className="h-4 w-4 text-red-500" />
                        <span className="text-xs text-muted-foreground">Spent</span>
                    </div>
                    <p className="text-xl font-bold text-red-500">${totalSpent.toFixed(2)}</p>
                </Card>
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className="h-4 w-4 text-green-500" />
                        <span className="text-xs text-muted-foreground">Remaining</span>
                    </div>
                    <p className={cn('text-xl font-bold', remaining >= 0 ? 'text-green-500' : 'text-red-500')}>
                        ${remaining.toFixed(2)}
                    </p>
                </Card>
            </div>

            {/* Progress Bar */}
            <Card className="p-4 bg-card/80 backdrop-blur-sm">
                <div className="flex justify-between text-xs text-muted-foreground mb-2">
                    <span>Budget Usage</span>
                    <span>{Math.round(spentPercentage)}%</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                    <div
                        className="h-full bg-red-500 transition-all"
                        style={{ width: `${spentPercentage}%` }}
                    />
                </div>
                <div className="flex items-center justify-between mt-3">
                    <Dialog open={isBudgetEditorOpen} onOpenChange={setIsBudgetEditorOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                                <PiggyBank className="h-4 w-4 mr-2" />
                                Edit Budget
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Edit Monthly Budget</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label>Monthly Allowance</Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={budgetForm.allowance}
                                        onChange={(e) => setBudgetForm({ ...budgetForm, allowance: parseFloat(e.target.value) || 0 })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Savings Target</Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={budgetForm.savingsTarget}
                                        onChange={(e) => setBudgetForm({ ...budgetForm, savingsTarget: parseFloat(e.target.value) || 0 })}
                                    />
                                </div>
                                <Button className="w-full" onClick={handleSaveBudget}>
                                    Save Budget
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                    <Badge variant="outline" className="text-green-500 border-green-500">
                        <PiggyBank className="h-3 w-3 mr-1" />
                        Savings: ${savingsTarget.toFixed(2)}
                    </Badge>
                </div>
            </Card>

            <Separator />

            {/* Category Breakdown */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    By Category
                </h2>
                <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(categoryLabels) as ExpenseCategory[]).map((category) => {
                        const amount = categoryTotals[category] || 0;
                        const percent = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
                        const Icon = categoryIcons[category];
                        const color = EXPENSE_CATEGORY_COLORS[category];

                        if (amount === 0) return null;

                        return (
                            <Card key={category} className="p-3 bg-card/80 backdrop-blur-sm">
                                <div className="flex items-center gap-2 mb-2">
                                    <div
                                        className="p-1.5 rounded-lg"
                                        style={{ backgroundColor: `${color}20`, color }}
                                    >
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <span className="text-sm font-medium">{categoryLabels[category]}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-lg font-bold">${amount.toFixed(2)}</span>
                                    <span className="text-xs text-muted-foreground">{Math.round(percent)}%</span>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            </section>

            <Separator />

            {/* Recent Expenses */}
            <section className="space-y-3">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Recent Expenses
                </h2>
                <div className="space-y-2">
                    {expenses.slice().reverse().slice(0, 10).map((expense) => {
                        const Icon = categoryIcons[expense.category];
                        const color = EXPENSE_CATEGORY_COLORS[expense.category];

                        return (
                            <Card key={expense.id} className="p-3 bg-card/80 backdrop-blur-sm">
                                <div className="flex items-center gap-3">
                                    <div
                                        className="p-2 rounded-lg"
                                        style={{ backgroundColor: `${color}20`, color }}
                                    >
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm truncate">
                                            {expense.note || categoryLabels[expense.category]}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {format(new Date(expense.date), 'MMM d')}
                                        </p>
                                    </div>
                                    <span className="font-semibold text-red-500">
                                        -${expense.amount.toFixed(2)}
                                    </span>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                        onClick={() => handleDeleteExpense(expense.id)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </Card>
                        );
                    })}

                    {expenses.length === 0 && (
                        <Card className="p-8 text-center text-muted-foreground">
                            <Wallet className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p className="font-medium">No expenses this month</p>
                            <p className="text-sm">Add your first expense to start tracking.</p>
                        </Card>
                    )}
                </div>
            </section>
        </div>
    );
}
