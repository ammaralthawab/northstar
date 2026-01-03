'use client';

import { useEffect, useState, useRef } from 'react';
import { format } from 'date-fns';
import { db } from '@/lib/db';
import { useAppStore } from '@/lib/store';
import { useTheme } from '@/components/layout/theme-provider';
import {
    createEncryptedBackup,
    parseEncryptedBackup,
    downloadBackup,
    validatePassword
} from '@/lib/crypto';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
    Moon,
    Sun,
    Laptop,
    Palette,
    Download,
    Upload,
    Shield,
    AlertTriangle,
    Check,
    Bell,
    Trash2,
    Info,
} from 'lucide-react';

const accentColors = [
    '#8b5cf6', // Purple
    '#6366f1', // Indigo
    '#3b82f6', // Blue
    '#0ea5e9', // Sky
    '#14b8a6', // Teal
    '#10b981', // Emerald
    '#22c55e', // Green
    '#84cc16', // Lime
    '#eab308', // Yellow
    '#f59e0b', // Amber
    '#f97316', // Orange
    '#ef4444', // Red
    '#ec4899', // Pink
    '#d946ef', // Fuchsia
];

export default function SettingsPage() {
    const { theme, setTheme, accentColor, setAccentColor } = useTheme();
    const [lastBackupDate, setLastBackupDate] = useState<string | null>(null);
    const [backupReminderEnabled, setBackupReminderEnabled] = useState(true);

    const [exportDialogOpen, setExportDialogOpen] = useState(false);
    const [importDialogOpen, setImportDialogOpen] = useState(false);
    const [clearDialogOpen, setClearDialogOpen] = useState(false);

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [importSuccess, setImportSuccess] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        async function loadSettings() {
            const settings = await db.getSettings();
            setLastBackupDate(settings.lastBackupDate);
            setBackupReminderEnabled(settings.backupReminderEnabled);
        }
        loadSettings();
    }, []);

    const handleExport = async () => {
        setPasswordError('');

        if (password !== confirmPassword) {
            setPasswordError('Passwords do not match');
            return;
        }

        const validation = validatePassword(password);
        if (!validation.valid) {
            setPasswordError(validation.error || 'Invalid password');
            return;
        }

        setIsProcessing(true);

        try {
            const data = await db.exportAllData();
            const blob = await createEncryptedBackup(data, password);
            downloadBackup(blob);

            // Update last backup date
            const now = new Date().toISOString();
            await db.updateSettings({ lastBackupDate: now });
            setLastBackupDate(now);

            setExportDialogOpen(false);
            setPassword('');
            setConfirmPassword('');
        } catch (error) {
            console.error('Export failed:', error);
            setPasswordError('Export failed. Please try again.');
        }

        setIsProcessing(false);
    };

    const handleImport = async (file: File) => {
        setPasswordError('');

        const validation = validatePassword(password);
        if (!validation.valid) {
            setPasswordError(validation.error || 'Invalid password');
            return;
        }

        setIsProcessing(true);

        try {
            const backupData = await parseEncryptedBackup(file, password);

            if (backupData && typeof backupData === 'object' && 'data' in backupData) {
                await db.importAllData((backupData as any).data);
                setImportSuccess(true);

                // Reload page after short delay
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
            }
        } catch (error) {
            console.error('Import failed:', error);
            setPasswordError('Import failed. Check your password and try again.');
        }

        setIsProcessing(false);
    };

    const handleClearData = async () => {
        await db.clearAllData();
        setClearDialogOpen(false);
        window.location.reload();
    };

    const handleBackupReminderToggle = async (enabled: boolean) => {
        setBackupReminderEnabled(enabled);
        await db.updateSettings({ backupReminderEnabled: enabled });
    };

    const handleThemeChange = async (newTheme: 'light' | 'dark' | 'system') => {
        setTheme(newTheme);
        await db.updateSettings({ theme: newTheme });
    };

    const handleAccentChange = async (color: string) => {
        setAccentColor(color);
        await db.updateSettings({ accentColor: color });
    };

    return (
        <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
            <header>
                <h1 className="text-2xl font-bold">Settings</h1>
                <p className="text-sm text-muted-foreground">
                    Customize your experience
                </p>
            </header>

            {/* Appearance */}
            <section className="space-y-4">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Appearance
                </h2>

                {/* Theme */}
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <Label className="text-sm font-medium mb-3 block">Theme</Label>
                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { id: 'light', label: 'Light', icon: Sun },
                            { id: 'dark', label: 'Dark', icon: Moon },
                            { id: 'system', label: 'System', icon: Laptop },
                        ].map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                onClick={() => handleThemeChange(id as 'light' | 'dark' | 'system')}
                                className={cn(
                                    'flex flex-col items-center gap-2 p-3 rounded-xl transition-all border-2',
                                    theme === id
                                        ? 'border-primary bg-primary/10'
                                        : 'border-transparent bg-muted hover:bg-muted/80'
                                )}
                            >
                                <Icon className={cn('h-5 w-5', theme === id && 'text-primary')} />
                                <span className="text-xs font-medium">{label}</span>
                            </button>
                        ))}
                    </div>
                </Card>

                {/* Accent Color */}
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <Label className="text-sm font-medium mb-3 block">Accent Color</Label>
                    <div className="grid grid-cols-7 gap-2">
                        {accentColors.map((color) => (
                            <button
                                key={color}
                                onClick={() => handleAccentChange(color)}
                                className={cn(
                                    'w-8 h-8 rounded-full transition-all',
                                    accentColor === color && 'ring-2 ring-offset-2 ring-offset-background'
                                )}
                                style={{ backgroundColor: color }}
                            />
                        ))}
                    </div>
                </Card>
            </section>

            <Separator />

            {/* Data & Backup */}
            <section className="space-y-4">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    Data & Backup
                </h2>

                {/* Backup Status */}
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-green-500/10">
                                <Shield className="h-5 w-5 text-green-500" />
                            </div>
                            <div>
                                <p className="font-medium text-sm">Last Backup</p>
                                <p className="text-xs text-muted-foreground">
                                    {lastBackupDate
                                        ? format(new Date(lastBackupDate), 'MMM d, yyyy h:mm a')
                                        : 'Never backed up'}
                                </p>
                            </div>
                        </div>
                        {!lastBackupDate && (
                            <Badge variant="outline" className="text-amber-500 border-amber-500">
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                Backup recommended
                            </Badge>
                        )}
                    </div>
                </Card>

                {/* Backup Reminder */}
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10">
                                <Bell className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <p className="font-medium text-sm">Weekly Backup Reminder</p>
                                <p className="text-xs text-muted-foreground">
                                    Get reminded to backup your data
                                </p>
                            </div>
                        </div>
                        <Switch
                            checked={backupReminderEnabled}
                            onCheckedChange={handleBackupReminderToggle}
                        />
                    </div>
                </Card>

                {/* Export/Import Buttons */}
                <div className="grid grid-cols-2 gap-3">
                    <Button
                        variant="outline"
                        className="h-auto py-4"
                        onClick={() => setExportDialogOpen(true)}
                    >
                        <Download className="h-5 w-5 mr-2" />
                        <div className="text-left">
                            <p className="font-medium">Export Data</p>
                            <p className="text-xs text-muted-foreground">Encrypted backup</p>
                        </div>
                    </Button>
                    <Button
                        variant="outline"
                        className="h-auto py-4"
                        onClick={() => setImportDialogOpen(true)}
                    >
                        <Upload className="h-5 w-5 mr-2" />
                        <div className="text-left">
                            <p className="font-medium">Import Data</p>
                            <p className="text-xs text-muted-foreground">Restore backup</p>
                        </div>
                    </Button>
                </div>
            </section>

            <Separator />

            {/* Danger Zone */}
            <section className="space-y-4">
                <h2 className="text-sm font-semibold text-red-500 uppercase tracking-wide">
                    Danger Zone
                </h2>
                <Card className="p-4 bg-red-500/5 border-red-500/20">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-red-500/10">
                                <Trash2 className="h-5 w-5 text-red-500" />
                            </div>
                            <div>
                                <p className="font-medium text-sm">Clear All Data</p>
                                <p className="text-xs text-muted-foreground">
                                    This action cannot be undone
                                </p>
                            </div>
                        </div>
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setClearDialogOpen(true)}
                        >
                            Clear
                        </Button>
                    </div>
                </Card>
            </section>

            <Separator />

            {/* About */}
            <section className="space-y-4">
                <Card className="p-4 bg-card/80 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10">
                            <Info className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <p className="font-medium text-sm">Northstar</p>
                            <p className="text-xs text-muted-foreground">
                                Personal Operating System v1.0.0
                            </p>
                        </div>
                    </div>
                </Card>
            </section>

            {/* Export Dialog */}
            <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Export Data</DialogTitle>
                        <DialogDescription>
                            Your data will be encrypted with a password before download.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Password</Label>
                            <Input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter password (min 8 characters)"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Confirm Password</Label>
                            <Input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm password"
                            />
                        </div>
                        {passwordError && (
                            <p className="text-sm text-red-500">{passwordError}</p>
                        )}
                        <Button
                            className="w-full"
                            onClick={handleExport}
                            disabled={isProcessing || !password || !confirmPassword}
                        >
                            {isProcessing ? 'Encrypting...' : 'Export Backup'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Import Dialog */}
            <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Import Data</DialogTitle>
                        <DialogDescription>
                            Select a backup file and enter the password to restore.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        {importSuccess ? (
                            <div className="flex flex-col items-center gap-4 py-8">
                                <div className="p-4 rounded-full bg-green-500/10">
                                    <Check className="h-8 w-8 text-green-500" />
                                </div>
                                <p className="font-medium">Import successful!</p>
                                <p className="text-sm text-muted-foreground">Reloading...</p>
                            </div>
                        ) : (
                            <>
                                <div className="space-y-2">
                                    <Label>Backup File</Label>
                                    <Input
                                        type="file"
                                        accept=".json"
                                        ref={fileInputRef}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Password</Label>
                                    <Input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Enter backup password"
                                    />
                                </div>
                                {passwordError && (
                                    <p className="text-sm text-red-500">{passwordError}</p>
                                )}
                                <Button
                                    className="w-full"
                                    onClick={() => {
                                        const file = fileInputRef.current?.files?.[0];
                                        if (file) handleImport(file);
                                    }}
                                    disabled={isProcessing || !password}
                                >
                                    {isProcessing ? 'Decrypting...' : 'Import Backup'}
                                </Button>
                            </>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Clear Data Dialog */}
            <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-red-500">Clear All Data</DialogTitle>
                        <DialogDescription>
                            This will permanently delete all your goals, progress, budget data, and settings.
                            This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex gap-2 pt-4">
                        <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => setClearDialogOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            className="flex-1"
                            onClick={handleClearData}
                        >
                            Clear Everything
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
