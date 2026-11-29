import React from 'react';
import Skeleton from './Skeleton';

/**
 * Full-page shimmer skeleton shown inside AppLayout during Inertia route transitions.
 */
export const PageLoadingSkeleton: React.FC = () => {
    return (
        <div className="w-full space-y-4 animate-in fade-in duration-150" aria-busy="true" aria-label="Loading page">
            {/* Page Header Skeleton */}
            <div className="bg-white dark:bg-[#12161c] border border-[#D5DBD3] dark:border-slate-800 rounded-[2px] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-2">
                    <Skeleton className="h-5 w-52" />
                    <Skeleton className="h-3.5 w-80 max-w-full" />
                </div>
                <div className="flex items-center gap-2">
                    <Skeleton className="h-8 w-28" />
                    <Skeleton className="h-8 w-28" />
                </div>
            </div>

            {/* Metric Cards Skeleton */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((idx) => (
                    <div
                        key={idx}
                        className="bg-white dark:bg-[#12161c] border border-slate-200 dark:border-slate-800 rounded-[2px] p-4 space-y-2.5"
                    >
                        <div className="flex items-center justify-between">
                            <Skeleton className="h-3.5 w-24" />
                            <Skeleton className="h-7 w-7 rounded-[2px]" />
                        </div>
                        <Skeleton className="h-6 w-28" />
                        <Skeleton className="h-3 w-36" />
                    </div>
                ))}
            </div>

            {/* Table / Main Card Skeleton */}
            <div className="bg-white dark:bg-[#12161c] border border-slate-200 dark:border-slate-800 rounded-[2px] overflow-hidden">
                <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <Skeleton className="h-9 w-64 max-w-full" />
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-9 w-28" />
                        <Skeleton className="h-9 w-24" />
                    </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {[0, 1, 2, 3, 4, 5, 6].map((row) => (
                        <div key={row} className="px-4 py-3 grid grid-cols-12 gap-3 items-center">
                            <Skeleton className="col-span-2 h-4" />
                            <Skeleton className="col-span-4 h-4" />
                            <Skeleton className="col-span-2 h-4" />
                            <Skeleton className="col-span-2 h-4" />
                            <Skeleton className="col-span-2 h-4" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default PageLoadingSkeleton;

