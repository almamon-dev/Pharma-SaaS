import * as React from 'react';
import { cn } from '@/lib/cn';

const DEFAULT_PLACEHOLDERS = [
    'Search...',
];

export function buildSearchPhrases(placeholder?: string): string[] {
    const clean = (placeholder || '').trim();
    return clean ? [clean] : DEFAULT_PLACEHOLDERS;
}

export interface AnimatedSearchInputProps
    extends React.InputHTMLAttributes<HTMLInputElement> {
    placeholders?: string[];
    typingSpeedMs?: number;
    deletingSpeedMs?: number;
    pauseMs?: number;
    icon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    wrapperClassName?: string;
}

export const AnimatedSearchInput = React.forwardRef<
    HTMLInputElement,
    AnimatedSearchInputProps
>(
    (
        {
            placeholders = DEFAULT_PLACEHOLDERS,
            placeholder,
            typingSpeedMs: _typingSpeedMs,
            deletingSpeedMs: _deletingSpeedMs,
            pauseMs: _pauseMs,
            icon,
            rightIcon,
            className,
            wrapperClassName,
            value,
            ...props
        },
        ref
    ) => {
        const staticPlaceholder =
            placeholder ?? placeholders[0] ?? DEFAULT_PLACEHOLDERS[0];

        return (
            <div
                className={cn(
                    'relative flex items-center w-full rounded-[4px] border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-[#1e2329] focus-within:border-[#0E5F3F] transition-colors',
                    wrapperClassName
                )}
            >
                {icon && (
                    <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center z-10 text-slate-400">
                        {icon}
                    </div>
                )}

                <input
                    ref={ref}
                    value={value}
                    placeholder={staticPlaceholder}
                    aria-label={props['aria-label'] || staticPlaceholder}
                    className={cn(
                        'block h-[32px] w-full rounded-[4px] border-0 bg-transparent py-1 text-[12.5px] font-normal text-[#333333] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-0 font-sans',
                        icon ? 'pl-9' : 'pl-3',
                        rightIcon ? 'pr-10' : 'pr-3',
                        className
                    )}
                    {...props}
                />

                {rightIcon && (
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center z-10">
                        {rightIcon}
                    </div>
                )}
            </div>
        );
    }
);

AnimatedSearchInput.displayName = 'AnimatedSearchInput';

export default AnimatedSearchInput;
