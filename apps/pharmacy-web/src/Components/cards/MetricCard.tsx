import React from 'react';
import { cn } from '@/lib/cn';

export interface MetricCardProps {
    title: string;
    description?: string;
    value: string | number;
    icon?: React.ElementType;
    colorClass?: string;
    isLoading?: boolean;
    isLastOnMobile?: boolean;
    onClick?: () => void;
    badge?: React.ReactNode;
    className?: string;
    valueClassName?: string;
    trend?: string | React.ReactNode;
}

export const MetricCard: React.FC<MetricCardProps> = ({
    title,
    description,
    value,
    icon: Icon,
    colorClass = 'bg-[#EAF5F0] dark:bg-[#0E5F3F]/10 text-[#0E5F3F]',
    isLoading = false,
    isLastOnMobile = false,
    onClick,
    badge,
    className = '',
    valueClassName = '',
    trend,
}) => {
    const inner = (
        <div
            className={cn(
                'bg-[#FFFFFF] dark:bg-[#1e2329] border border-[#E2E8F0] dark:border-slate-800 px-3 py-2.5 rounded-[4px] flex flex-col justify-between w-full shadow-none',
                onClick && 'cursor-pointer',
                isLastOnMobile && 'col-span-2 sm:col-span-1',
                className
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                            {title}
                        </p>
                        {badge}
                    </div>
                </div>
                {Icon && (
                    <div
                        className={cn(
                            'w-7 h-7 sm:w-8 sm:h-8 rounded-[2px] flex items-center justify-center shrink-0',
                            colorClass
                        )}
                    >
                        <Icon className="w-4 h-4" />
                    </div>
                )}
            </div>

            <div className="mt-1">
                {isLoading ? (
                    <div className="h-5 w-20 rounded-[2px] bg-slate-200 dark:bg-slate-700 animate-pulse" />
                ) : (
                    <div className="flex items-baseline justify-between gap-2">
                        <p
                            className={cn(
                                'text-base sm:text-lg md:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums',
                                valueClassName
                            )}
                        >
                            {value}
                        </p>
                        {trend && (
                            <div className="text-[11px] font-semibold shrink-0">
                                {trend}
                            </div>
                        )}
                    </div>
                )}
                {description && (
                    <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                        {description}
                    </p>
                )}
            </div>
        </div>
    );

    if (onClick) {
        return (
            <button
                type="button"
                onClick={onClick}
                className="text-left w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E5F3F] rounded-[2px]"
            >
                {inner}
            </button>
        );
    }

    return inner;
};

export default MetricCard;

