import { BrtaOnboardingPortal } from '@/Components/BrtaOnboardingPortal';
import { BrtaFormModal } from '@/Components/ui/BrtaForm';
import { PageHeader, PageHeaderBreadcrumb } from '@/Components/ui/PageHeader';
import { PageLoadingSkeleton } from '@/Components/ui/PageLoadingSkeleton';
import { cn } from '@/lib/cn';
import { SharedPageProps } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Clock, LucideIcon, Maximize2, Minimize2, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import Sidebar from './components/Sidebar';

interface AppLayoutProps {
    title?: string;
    subtitle?: string;
    icon?: LucideIcon | React.ComponentType<{ className?: string }>;
    badge?: string | React.ReactNode;
    breadcrumbs?: PageHeaderBreadcrumb[];
    actions?: React.ReactNode;
    hidePageHeader?: boolean;
    /**
     * Enables a "Full Screen" toggle that hides sidebar, header, banners and footer.
     * The value is used as the localStorage key so each page remembers its own preference.
     */
    focusModeKey?: string;
    children: React.ReactNode;
}

let persistedSidebarOpen: boolean | null = null;

export const AppLayout: React.FC<AppLayoutProps> = ({
    title,
    subtitle,
    icon,
    badge,
    breadcrumbs,
    actions,
    hidePageHeader = false,
    focusModeKey,
    children,
}) => {
    const { auth, flash, subscription, tenant } =
        usePage<SharedPageProps>().props;
    const isSuperAdmin = Boolean(auth?.user?.is_super_admin);
    const isSubscriberAdmin = Boolean(auth?.user?.is_subscriber_admin);
    const isTrialing = subscription?.status === 'trialing';
    const daysLeft = subscription?.days_left ?? 0;

    const [flashVisible, setFlashVisible] = useState(Boolean(flash?.success || flash?.error));

    useEffect(() => {
        if (!flash?.success && !flash?.error) {
            setFlashVisible(false);
            return;
        }
        setFlashVisible(true);
        if (flash?.success && !flash?.error) {
            const timer = window.setTimeout(() => setFlashVisible(false), 4000);
            return () => window.clearTimeout(timer);
        }
    }, [flash?.success, flash?.error]);
    const canViewFeatures =
        !isSuperAdmin &&
        Boolean(tenant?.currentTenant) &&
        Boolean(subscription?.is_usable);

    const [isSidebarOpen, setIsSidebarOpenState] = useState(() => {
        if (persistedSidebarOpen !== null) {
            return persistedSidebarOpen;
        }
        if (typeof window !== 'undefined') {
            return window.innerWidth >= 1024;
        }
        return true;
    });

    const setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>> = (value) => {
        setIsSidebarOpenState((prev) => {
            const next = typeof value === 'function' ? value(prev) : value;
            persistedSidebarOpen = next;
            return next;
        });
    };
    const focusStorageKey = focusModeKey ? `focusMode.${focusModeKey}` : null;
    const [focusMode, setFocusMode] = useState<boolean>(
        () =>
            focusStorageKey !== null &&
            typeof window !== 'undefined' &&
            window.localStorage.getItem(focusStorageKey) === '1'
    );
    const [focusConfirmOpen, setFocusConfirmOpen] = useState(false);
    const toggleFocusMode = () => {
        if (!focusStorageKey) return;
        setFocusMode((prev) => {
            const next = !prev;
            window.localStorage.setItem(focusStorageKey, next ? '1' : '0');
            return next;
        });
    };
    const focusToggleButton = focusStorageKey ? (
        <button
            type="button"
            onClick={() => setFocusConfirmOpen(true)}
            title={focusMode ? 'Exit full screen (show sidebar & header)' : 'Full screen (hide sidebar & header)'}
            className={cn(
                'inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] border text-[12px] font-semibold transition-colors cursor-pointer shrink-0',
                focusMode
                    ? 'border-[#0E5F3F] bg-[#0E5F3F] text-white hover:bg-[#0b4d33]'
                    : 'border-[#CCCCCC] dark:border-slate-700 bg-white dark:bg-[#1e2329] text-[#333333] dark:text-slate-200 hover:border-[#0E5F3F] hover:text-[#0E5F3F]'
            )}
        >
            {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {focusMode ? 'Exit Full Screen' : 'Full Screen'}
        </button>
    ) : null;
    const headerActions =
        focusToggleButton && actions ? (
            <div className="flex flex-wrap items-center gap-2">
                {focusToggleButton}
                {actions}
            </div>
        ) : (
            focusToggleButton ?? actions
        );

    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isNavigating, setIsNavigating] = useState(false);
    const profileRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const offStart = router.on('start', (event) => {
            const visit = event.detail.visit;
            if (
                visit.method === 'get' &&
                !visit.preserveState &&
                visit.only.length === 0
            ) {
                setIsNavigating(true);
            }
        });
        const offFinish = router.on('finish', () => {
            setIsNavigating(false);
        });

        return () => {
            offStart();
            offFinish();
        };
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                profileRef.current &&
                !profileRef.current.contains(event.target as Node)
            ) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (Boolean(tenant?.needsOnboarding && !isSuperAdmin)) {
        return (
            <>
                <Head title="Workspace Setup" />
                <BrtaOnboardingPortal
                    tenantName={tenant?.currentTenant?.name}
                    ownerName={auth?.user?.name}
                    initialMode={tenant?.currentTenant?.operation_mode ?? 'standard'}
                    initialLicenseNumber=""
                    initialCity=""
                    initialAlertDays=""
                />
            </>
        );
    }

    return (
        <div data-focus-mode={focusMode ? 'true' : undefined} className="flex h-screen bg-[#F8FAFC] dark:bg-[#12161c] overflow-hidden font-sans text-[#333333] dark:text-slate-100">
            {title && <Head title={title} />}

            {focusMode && focusStorageKey && (
                <button
                    type="button"
                    onClick={() => setFocusConfirmOpen(true)}
                    title="Exit full screen"
                    aria-label="Exit full screen"
                    className="fixed top-1 right-1 z-40 h-6 w-6 flex items-center justify-center rounded-[2px] text-slate-500 opacity-15 hover:opacity-100 hover:bg-white hover:text-[#0E5F3F] hover:shadow dark:hover:bg-[#1e2329] transition-opacity cursor-pointer"
                >
                    <Minimize2 className="h-3.5 w-3.5" />
                </button>
            )}

            <BrtaFormModal
                open={focusConfirmOpen}
                onClose={() => setFocusConfirmOpen(false)}
                onSubmit={(e) => {
                    e.preventDefault();
                    toggleFocusMode();
                    setFocusConfirmOpen(false);
                }}
                maxWidth="md"
                icon={focusMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                title={focusMode ? 'Exit Full Screen?' : 'Switch to Full Screen?'}
                footerProps={{
                    cancelLabel: 'Cancel',
                    submitLabel: focusMode ? 'Yes, Exit Full Screen' : 'Yes, Full Screen',
                }}
            >
                <p className="text-[13px] text-[#444444] dark:text-slate-300">
                    {focusMode
                        ? 'Are you sure you want to exit full screen? The sidebar and header will be shown again.'
                        : 'Are you sure you want to switch to full screen? The sidebar and header will be hidden.'}
                </p>
            </BrtaFormModal>

            {!focusMode && isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-20 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {!focusMode && (
                <Sidebar
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                />
            )}

            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {!focusMode && (
                    <Header
                        title={title}
                        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                        isProfileOpen={isProfileOpen}
                        setIsProfileOpen={setIsProfileOpen}
                        profileRef={profileRef}
                    />
                )}

                <main
                    className={cn(
                        'flex-1 overflow-y-auto overflow-x-hidden flex flex-col',
                        focusMode && 'lg:overflow-hidden'
                    )}
                >
                    <div
                        className={cn(
                            'flex-1 min-w-0 w-full',
                            focusMode ? 'p-2 md:p-3 flex flex-col lg:min-h-0' : 'p-4 md:p-6'
                        )}
                    >
                        {flashVisible && (flash?.success || flash?.error) && (
                            <div
                                className={cn(
                                    'mb-4 flex items-center justify-between gap-2 rounded-[2px] border px-3.5 py-2.5 text-xs font-medium',
                                    flash.error
                                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                                        : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                )}
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    {flash.error ? (
                                        <AlertCircle className="h-4 w-4 shrink-0" />
                                    ) : (
                                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                                    )}
                                    <span>{flash.error || flash.success}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setFlashVisible(false)}
                                    className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer shrink-0"
                                    aria-label="Dismiss"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        )}

                        {!focusMode && subscription?.banner && (
                            <div
                                className={cn(
                                    'mb-4 rounded-[2px] border px-4 py-3 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-none',
                                    subscription.banner.type === 'error'
                                        ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                                        : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    <AlertCircle className="w-5 h-5 shrink-0" />
                                    <div>
                                        <p className="font-bold">
                                            {subscription.banner.title}
                                        </p>
                                        <p className="text-[11px] mt-0.5 opacity-90">
                                            {subscription.banner.message}
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href={subscription.banner.action_url}
                                    className="shrink-0 inline-flex items-center gap-1.5 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white px-3 py-1.5 text-xs font-semibold shadow-xs transition-colors"
                                >
                                    {subscription.banner.action_label}
                                </Link>
                            </div>
                        )}

                        {!focusMode && isTrialing && (
                            <div className="mb-3 rounded-[4px] border border-[#E2E8F0] border-l-[3px] border-l-[#0E5F3F] dark:border-slate-800 dark:border-l-emerald-500 bg-white dark:bg-[#1e2329] px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 text-slate-700 dark:text-slate-200">
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-[4px] bg-[#EAF5F0] dark:bg-emerald-950/60 text-[#0E5F3F] dark:text-emerald-400 shrink-0">
                                        <Clock className="h-3.5 w-3.5" />
                                    </span>
                                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                                        ১৪ দিনের ফ্রি ট্রায়াল চলছে
                                    </span>
                                    {subscription?.plan?.name && (
                                        <span className="rounded-[4px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10.5px] px-1.5 py-0.5 font-semibold">
                                            {subscription.plan.name}
                                        </span>
                                    )}
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                        · আর <strong className="text-slate-800 dark:text-slate-200 font-semibold">{daysLeft} দিন</strong> বাকি আছে
                                    </span>
                                </div>
                                {isSubscriberAdmin && (
                                    <Link
                                        href={route('plans.index')}
                                        className="shrink-0 inline-flex items-center gap-1 rounded-[4px] border border-[#0E5F3F]/30 bg-[#EAF5F0]/70 hover:bg-[#0E5F3F] text-[#0E5F3F] hover:text-white dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300 px-2.5 py-1 text-[11px] font-semibold transition-colors"
                                    >
                                        প্ল্যান আপগ্রেড / বিলিং
                                    </Link>
                                )}
                            </div>
                        )}

                        {isNavigating ? (
                            <PageLoadingSkeleton />
                        ) : (
                            <>
                                {!focusMode && !hidePageHeader && (subtitle || headerActions) && (
                                    <PageHeader
                                        title={title}
                                        description={subtitle}
                                        icon={icon}
                                        badge={badge}
                                        breadcrumbs={breadcrumbs}
                                        actions={headerActions}
                                    />
                                )}

                                {children}
                            </>
                        )}
                    </div>
                </main>

                {!focusMode && (
                    <footer className="min-h-14 sm:h-14 shrink-0 bg-[#FFFFFF] dark:bg-[#12161c] border-t border-[#E2E8F0] dark:border-slate-800/80 px-4 sm:px-5 py-2 sm:py-0 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 transition-colors">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                                © {new Date().getFullYear()} PharmaCore SaaS
                            </span>
                            <span>·</span>
                            <span>
                                {tenant?.currentTenant
                                    ? `Workspace: ${tenant.currentTenant.name}${tenant.currentTenant.domain ? ` (${tenant.currentTenant.domain})` : ''}`
                                    : isSuperAdmin
                                        ? 'Platform Super Admin Console'
                                        : 'Multi-Tenant Pharmacy Operations'}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                            {isSuperAdmin ? (
                                <>
                                    <Link
                                        href={route('admin.plans')}
                                        className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                    >
                                        Plans
                                    </Link>
                                    <Link
                                        href={route('admin.features')}
                                        className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                    >
                                        Features
                                    </Link>
                                    <Link
                                        href={route('admin.subscribers')}
                                        className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                    >
                                        Subscribers
                                    </Link>
                                </>
                            ) : (
                                <>
                                    {isSubscriberAdmin && (
                                        <Link
                                            href={route('plans.index')}
                                            className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                        >
                                            Plans
                                        </Link>
                                    )}
                                    {canViewFeatures && (
                                        <Link
                                            href={route('features.index')}
                                            className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                        >
                                            Feature Access
                                        </Link>
                                    )}
                                    <Link
                                        href={route('subscription.index')}
                                        className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                                    >
                                        Billing
                                    </Link>
                                </>
                            )}
                            <Link
                                href={route('settings.profile')}
                                className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                            >
                                Account Settings
                            </Link>
                        </div>
                    </footer>
                )}
            </div>
        </div>
    );
};
