'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
    Calendar,
    Target,
    Moon,
    Wallet,
    BarChart3,
    ClipboardCheck,
    Settings,
    Menu,
    X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useState } from 'react';

const navItems = [
    { href: '/today', label: 'Today', icon: Calendar },
    { href: '/goals', label: 'Goals', icon: Target },
    { href: '/prayer', label: 'Prayer', icon: Moon },
    { href: '/budget', label: 'Budget', icon: Wallet },
    { href: '/progress', label: 'Progress', icon: BarChart3 },
    { href: '/review', label: 'Review', icon: ClipboardCheck },
    { href: '/settings', label: 'Settings', icon: Settings },
];

export function Navigation() {
    const pathname = usePathname();

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card/50 backdrop-blur-xl fixed left-0 top-0 h-full z-40">
                <div className="p-6 border-b border-border">
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-violet-500 to-purple-500 bg-clip-text text-transparent">
                        Northstar
                    </h1>
                    <p className="text-xs text-muted-foreground mt-1">Personal Operating System</p>
                </div>
                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
                                    isActive
                                        ? 'bg-primary/10 text-primary shadow-sm'
                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                )}
                            >
                                <item.icon className="h-5 w-5" />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>
                <div className="p-4 border-t border-border">
                    <div className="px-4 py-2 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground">Stay consistent.</p>
                    </div>
                </div>
            </aside>

            {/* Mobile Bottom Tabs */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-t border-border safe-area-pb">
                <div className="flex items-center justify-around py-2">
                    {navItems.slice(0, 5).map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all duration-200 min-w-[60px]',
                                    isActive
                                        ? 'text-primary'
                                        : 'text-muted-foreground'
                                )}
                            >
                                <item.icon className={cn('h-5 w-5', isActive && 'scale-110')} />
                                <span className="text-[10px] font-medium">{item.label}</span>
                            </Link>
                        );
                    })}
                    <MobileMenu pathname={pathname} />
                </div>
            </nav>
        </>
    );
}

function MobileMenu({ pathname }: { pathname: string }) {
    const [open, setOpen] = useState(false);
    const remainingItems = navItems.slice(5);

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <button className="flex flex-col items-center gap-1 px-3 py-2 rounded-xl text-muted-foreground min-w-[60px]">
                    <Menu className="h-5 w-5" />
                    <span className="text-[10px] font-medium">More</span>
                </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-auto rounded-t-3xl">
                <div className="py-4 space-y-2">
                    {remainingItems.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setOpen(false)}
                                className={cn(
                                    'flex items-center gap-4 px-6 py-4 rounded-xl text-base font-medium transition-all',
                                    isActive
                                        ? 'bg-primary/10 text-primary'
                                        : 'text-foreground hover:bg-muted'
                                )}
                            >
                                <item.icon className="h-5 w-5" />
                                {item.label}
                            </Link>
                        );
                    })}
                </div>
            </SheetContent>
        </Sheet>
    );
}
