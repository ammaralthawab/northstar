'use client';

import * as React from 'react';
import { ThemeProvider as NextThemesProvider, useTheme as useNextTheme } from 'next-themes';
import { useAppStore } from '@/lib/store';

interface ThemeProviderProps {
    children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
    return (
        <NextThemesProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange={false}
        >
            <AccentColorProvider>{children}</AccentColorProvider>
        </NextThemesProvider>
    );
}

function AccentColorProvider({ children }: { children: React.ReactNode }) {
    const accentColor = useAppStore((s) => s.accentColor);

    React.useEffect(() => {
        // Update CSS custom properties for accent color
        const root = document.documentElement;
        root.style.setProperty('--accent-color', accentColor);

        // Convert hex to HSL for Tailwind compatibility
        const hsl = hexToHSL(accentColor);
        if (hsl) {
            root.style.setProperty('--accent-h', String(hsl.h));
            root.style.setProperty('--accent-s', `${hsl.s}%`);
            root.style.setProperty('--accent-l', `${hsl.l}%`);
        }
    }, [accentColor]);

    return <>{children}</>;
}

// Utility to convert hex to HSL
function hexToHSL(hex: string): { h: number; s: number; l: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return null;

    let r = parseInt(result[1], 16) / 255;
    let g = parseInt(result[2], 16) / 255;
    let b = parseInt(result[3], 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r:
                h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
                break;
            case g:
                h = ((b - r) / d + 2) / 6;
                break;
            case b:
                h = ((r - g) / d + 4) / 6;
                break;
        }
    }

    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100),
    };
}

export function useTheme() {
    const { theme, setTheme } = useNextTheme();
    const accentColor = useAppStore((s) => s.accentColor);
    const setAccentColor = useAppStore((s) => s.setAccentColor);

    return {
        theme,
        setTheme,
        accentColor,
        setAccentColor,
    };
}
