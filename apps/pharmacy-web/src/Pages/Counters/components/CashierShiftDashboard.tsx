import React, { useMemo } from 'react';
import { Link, usePage } from '@inertiajs/react';
import {
    Banknote,
    Clock,
    Coffee,
    CreditCard,
    FileText,
    KeyRound,
    LogOut,
    Receipt,
    ShoppingCart,
    Smartphone,
    TrendingUp,
    User,
    Users,
    Wallet,
} from 'lucide-react';
import { Button } from '@/Components/ui/Button';
import { TableActionMenu, TableActionItem } from '@/Components/tables';
import {
    cashierBn,
    formatBnCurrency,
    ShiftPeriodKey,
    toBnDigits,
} from '@/i18n/cashierBn';
import type { SharedPageProps } from '@/types';
import type { ExtendedCounterData } from '../Index';

export interface ShiftRecentOrder {
    id: number;
    invoice_number: string;
    customer_name: string;
    payment_method: string;
    total_amount: number;
    items_count: number;
    order_status: string;
    time?: string | null;
}

interface CashierShiftDashboardProps {
    counter: ExtendedCounterData;
    recentOrders: ShiftRecentOrder[];
    currency: string;
    roleLabel?: string;
    onCashMovement: () => void;
    onOpenXReport: (sessionId: number) => void;
    onTakeBreak: () => void;
    onResumeShift: () => void;
    onCloseShift: () => void;
}

function formatElapsedBn(openedAtIso?: string | null): string {
    const d = cashierBn.myShift.dashboard;
    if (!openedAtIso) return d.justStarted;
    const started = new Date(openedAtIso).getTime();
    if (Number.isNaN(started)) return d.running;
    const diffMinutes = Math.max(0, Math.floor((Date.now() - started) / 60000));
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    if (hours === 0) return `${toBnDigits(mins)} ${d.minutesSuffix}`;
    return `${toBnDigits(hours)} ${d.hoursLabel} ${toBnDigits(mins)} ${d.minutesSuffix}`;
}

export const CashierShiftDashboard: React.FC<CashierShiftDashboardProps> = ({
    counter,
    recentOrders,
    onCashMovement,
    onOpenXReport,
    onTakeBreak,
    onResumeShift,
    onCloseShift,
}) => {
    const { tenant } = usePage<SharedPageProps>().props;
    const d = cashierBn.myShift.dashboard;
    const shiftLabels = cashierBn.myShift.shiftLabels;

    const session = counter.current_session;
    const isActive = counter.status === 'active';
    const isOnBreak = counter.status === 'on_break';

    const openingFloat = Number(session?.opening_float ?? 0);
    const drawerCash = Number(session?.system_expected_cash ?? openingFloat);
    const shiftSales = Number(session?.total_sales_amount ?? 0);
    const totalOrders = Number(session?.total_transactions ?? 0);
    const queueCount = Number(counter.active_queue_count ?? 0);
    const maxCapacity = Number(counter.max_queue_capacity ?? 20);
    const queuePercent = maxCapacity > 0 ? Math.min(100, (queueCount / maxCapacity) * 100) : 0;
    const isQueueFull = queueCount >= maxCapacity;

    const rawShiftKey = (session?.shift || 'morning').toLowerCase();
    const configuredShift = tenant?.shiftConfig?.shifts?.find((s) => s.key === rawShiftKey);
    const shiftName = configuredShift
        ? `${configuredShift.label_bn} (${configuredShift.start_time}–${configuredShift.end_time})`
        : (shiftLabels[rawShiftKey as ShiftPeriodKey] ?? rawShiftKey);
    const startedDisplay = session?.opened_at_display
        ? toBnDigits(session.opened_at_display)
        : session?.opened_at_time
        ? toBnDigits(session.opened_at_time)
        : '—';
    const elapsedText = useMemo(() => formatElapsedBn(session?.opened_at), [session?.opened_at]);

    const paymentMethods = useMemo(() => {
        const pb = session?.payment_breakdown;
        const cashAmt = Number(pb?.cash ?? session?.cash_sales ?? 0);
        const cardAmt = Number(pb?.card ?? session?.card_sales ?? 0);
        const bkashAmt = Number(pb?.bkash ?? 0);
        const nagadAmt = Number(pb?.nagad ?? 0);
        const totalMethodSales = cashAmt + cardAmt + bkashAmt + nagadAmt;

        const rows = [
            {
                key: 'cash',
                label: d.methods.cash,
                amount: cashAmt,
                percent: totalMethodSales > 0 ? (cashAmt / totalMethodSales) * 100 : 0,
                barColor: 'bg-[#0E5F3F]',
                icon: Banknote,
                iconColor: 'text-[#0E5F3F] dark:text-emerald-400',
            },
            {
                key: 'card',
                label: d.methods.card,
                amount: cardAmt,
                percent: totalMethodSales > 0 ? (cardAmt / totalMethodSales) * 100 : 0,
                barColor: 'bg-[#337AB7]',
                icon: CreditCard,
                iconColor: 'text-[#337AB7] dark:text-sky-400',
            },
            {
                key: 'bkash',
                label: d.methods.bkash,
                amount: bkashAmt,
                percent: totalMethodSales > 0 ? (bkashAmt / totalMethodSales) * 100 : 0,
                barColor: 'bg-pink-600',
                icon: Smartphone,
                iconColor: 'text-pink-600 dark:text-pink-400',
            },
            {
                key: 'nagad',
                label: d.methods.nagad,
                amount: nagadAmt,
                percent: totalMethodSales > 0 ? (nagadAmt / totalMethodSales) * 100 : 0,
                barColor: 'bg-amber-600',
                icon: Smartphone,
                iconColor: 'text-amber-600 dark:text-amber-400',
            },
        ];

        const highest =
            totalMethodSales > 0
                ? rows.reduce((best, item) => (item.amount > best.amount ? item : best), rows[0])
                : null;

        return { rows, totalMethodSales, highest };
    }, [session, d.methods]);

    const actionItems: TableActionItem[] = isOnBreak
        ? [
              {
                  key: 'resume-shift',
                  label: d.actionResumeShift,
                  icon: <KeyRound className="h-4 w-4 text-amber-600" />,
                  onClick: onResumeShift,
              },
              {
                  key: 'close-shift',
                  label: d.actionCloseShift,
                  icon: <LogOut className="h-4 w-4 text-rose-600" />,
                  variant: 'danger' as const,
                  onClick: onCloseShift,
              },
          ]
        : [
              {
                  key: 'cash-movement',
                  label: d.actionCashMovement,
                  icon: <Wallet className="h-4 w-4 text-[#0E5F3F]" />,
                  onClick: onCashMovement,
              },
              ...(session
                  ? [
                        {
                            key: 'x-report',
                            label: d.actionXReport,
                            icon: <FileText className="h-4 w-4 text-[#337AB7]" />,
                            onClick: () => onOpenXReport(session.id),
                        },
                    ]
                  : []),
              {
                  key: 'take-break',
                  label: d.actionTakeBreak,
                  icon: <Coffee className="h-4 w-4 text-amber-600" />,
                  onClick: onTakeBreak,
              },
              {
                  key: 'close-shift',
                  label: d.actionCloseShift,
                  icon: <LogOut className="h-4 w-4 text-rose-600" />,
                  variant: 'danger' as const,
                  onClick: onCloseShift,
              },
          ];

    const paymentMethodBadge = (method: string) => {
        const key = method.toLowerCase();
        if (key === 'cash') return d.methods.cash;
        if (key === 'card') return d.methods.card;
        if (key === 'bkash') return d.methods.bkash;
        if (key === 'nagad') return d.methods.nagad;
        return method;
    };

    return (
        <div className="space-y-4">
            {/* Active Shift Action Strip */}
            <div className="rounded-[2px] border border-[#0E5F3F]/30 bg-[#EAF5F0]/70 dark:bg-[#0E5F3F]/15 px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#1E293B] dark:text-slate-100">
                    <span className="px-2.5 py-1 rounded-[2px] bg-[#0E5F3F] text-white font-bold tabular-nums">
                        {toBnDigits(counter.code)}
                    </span>
                    <span className="font-bold">{counter.name}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                        {shiftName} {d.shiftSuffix}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="tabular-nums text-slate-700 dark:text-slate-300">
                        {startedDisplay}
                    </span>
                    <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] text-xs font-bold border ${
                            isActive
                                ? 'bg-white text-[#0E5F3F] border-[#0E5F3F]/30 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                        }`}
                    >
                        <span
                            className={`w-2 h-2 rounded-full ${
                                isActive ? 'bg-[#0E5F3F]' : 'bg-amber-500 animate-pulse'
                            }`}
                        />
                        {isActive ? d.statusOpen : d.statusBreak}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onCashMovement}
                        disabled={isOnBreak}
                        className="min-h-[44px] px-3.5 text-sm font-semibold rounded-[2px] bg-white dark:bg-[#12161c]"
                    >
                        <Wallet className="h-4 w-4 text-[#0E5F3F]" />
                        <span>{d.actionCashMovement}</span>
                    </Button>
                    {session && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenXReport(session.id)}
                            className="min-h-[44px] px-3.5 text-sm font-semibold rounded-[2px] bg-white dark:bg-[#12161c]"
                        >
                            <FileText className="h-4 w-4 text-[#337AB7]" />
                            <span>{d.actionXReport}</span>
                        </Button>
                    )}
                    {isActive ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onTakeBreak}
                            className="min-h-[44px] px-3.5 text-sm font-semibold rounded-[2px] bg-white dark:bg-[#12161c]"
                        >
                            <Coffee className="h-4 w-4 text-amber-600" />
                            <span>{d.actionTakeBreak}</span>
                        </Button>
                    ) : (
                        <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={onResumeShift}
                            className="min-h-[44px] px-4 text-sm font-bold rounded-[2px] bg-amber-600 hover:bg-amber-700 border-amber-700 text-white"
                        >
                            <KeyRound className="h-4 w-4" />
                            <span>{d.actionResumeShift}</span>
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onCloseShift}
                        className="min-h-[44px] px-4 text-sm font-bold rounded-[2px] border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40 bg-white dark:bg-[#12161c]"
                    >
                        <LogOut className="h-4 w-4" />
                        <span>{d.actionCloseShift}</span>
                    </Button>
                </div>
            </div>

            {/* Row 1: 4 Equal-Height Full-Width KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
                {/* KPI 1: Drawer Cash */}
                <div className="h-full rounded-[2px] border border-[#D5DBD3] dark:border-slate-800 bg-white dark:bg-[#12161c] p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                            {d.drawerCash}
                        </span>
                        <span className="h-8 w-8 rounded-[2px] bg-[#EAF5F0] dark:bg-[#0E5F3F]/20 text-[#0E5F3F] dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <Wallet className="h-4 w-4" />
                        </span>
                    </div>
                    <div className="mt-3">
                        <div className="tabular-nums text-2xl font-bold text-[#1E293B] dark:text-white tracking-tight">
                            {formatBnCurrency(drawerCash)}
                        </div>
                        <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
                            {d.openingFloatPrefix}:{' '}
                            <span className="tabular-nums font-bold text-slate-900 dark:text-white">
                                {formatBnCurrency(openingFloat)}
                            </span>
                        </p>
                    </div>
                </div>

                {/* KPI 2: Shift Sales */}
                <div className="h-full rounded-[2px] border border-[#D5DBD3] dark:border-slate-800 bg-white dark:bg-[#12161c] p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                            {d.shiftSales}
                        </span>
                        <span className="h-8 w-8 rounded-[2px] bg-[#EAF5F0] dark:bg-[#0E5F3F]/20 text-[#0E5F3F] dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <TrendingUp className="h-4 w-4" />
                        </span>
                    </div>
                    <div className="mt-3">
                        <div className="tabular-nums text-2xl font-bold text-[#0E5F3F] dark:text-emerald-400 tracking-tight">
                            {formatBnCurrency(shiftSales)}
                        </div>
                        <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
                            <span className="tabular-nums font-bold text-slate-900 dark:text-white">
                                {toBnDigits(totalOrders)}
                            </span>{' '}
                            {d.ordersCompleted}
                        </p>
                    </div>
                </div>

                {/* KPI 3: Active Queue */}
                <div className="h-full rounded-[2px] border border-[#D5DBD3] dark:border-slate-800 bg-white dark:bg-[#12161c] p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                            {d.activeQueue}
                        </span>
                        <span className="h-8 w-8 rounded-[2px] bg-sky-50 dark:bg-sky-950/40 text-[#337AB7] dark:text-sky-400 flex items-center justify-center shrink-0">
                            <Users className="h-4 w-4" />
                        </span>
                    </div>
                    <div className="mt-3">
                        <div className="flex items-baseline justify-between gap-2">
                            <span
                                className={`tabular-nums text-2xl font-bold tracking-tight ${
                                    isQueueFull
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-[#1E293B] dark:text-white'
                                }`}
                            >
                                {toBnDigits(queueCount)} / {toBnDigits(maxCapacity)}
                            </span>
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {isQueueFull ? d.queueFull : queueCount === 0 ? d.queueIdle : d.queueServing}
                            </span>
                        </div>
                        <div className="mt-2.5 h-2 w-full rounded-full bg-[#EAECE9] dark:bg-slate-800 overflow-hidden">
                            <div
                                className={`h-full transition-all duration-300 ${
                                    isQueueFull
                                        ? 'bg-rose-500'
                                        : queuePercent > 70
                                        ? 'bg-amber-500'
                                        : 'bg-[#0E5F3F]'
                                }`}
                                style={{ width: `${queuePercent}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* KPI 4: Shift Running Since */}
                <div className="h-full rounded-[2px] border border-[#D5DBD3] dark:border-slate-800 bg-white dark:bg-[#12161c] p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                            {d.shiftRunningSince}
                        </span>
                        <span className="h-8 w-8 rounded-[2px] bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <Clock className="h-4 w-4" />
                        </span>
                    </div>
                    <div className="mt-3">
                        <div className="tabular-nums text-base font-bold text-[#1E293B] dark:text-white leading-snug">
                            {startedDisplay}
                        </div>
                        <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <span className="font-bold text-[#0E5F3F] dark:text-emerald-400">
                                {shiftName} {d.shiftSuffix}
                            </span>
                            <span>·</span>
                            <span className="tabular-nums">{elapsedText}</span>
                        </p>
                    </div>
                </div>
            </div>

            {/* Row 2: 3 Equal-Height Columns */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-stretch">
                {/* Column 1: Current Shift Terminal Card */}
                <div className="h-full rounded-[2px] border border-[#D5DBD3] dark:border-slate-800 bg-white dark:bg-[#12161c] flex flex-col justify-between overflow-hidden">
                    <div>
                        <div className="px-4 py-3 border-b border-[#E2E6E1] dark:border-slate-800 bg-[#F5F7F4] dark:bg-[#151921] flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                                <span className="px-2 py-0.5 rounded-[2px] bg-[#0E5F3F] text-white tabular-nums font-bold text-sm shrink-0 mt-0.5">
                                    {toBnDigits(counter.code)}
                                </span>
                                <div className="min-w-0">
                                    <h3 className="text-base font-bold text-[#1E293B] dark:text-white leading-snug truncate">
                                        {counter.name}
                                    </h3>
                                    {(counter.location || counter.zone) && (
                                        <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5 truncate">
                                            {[counter.location, counter.zone].filter(Boolean).join(' · ')}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-xs font-bold border ${
                                        isActive
                                            ? 'bg-[#EAF5F0] text-[#0E5F3F] border-[#0E5F3F]/30 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                            : 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                                    }`}
                                >
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                            isActive ? 'bg-[#0E5F3F] dark:bg-emerald-400' : 'bg-amber-500'
                                        }`}
                                    />
                                    {isActive ? d.statusOpen : d.statusBreak}
                                </span>
                                <TableActionMenu items={actionItems} label={`${counter.code}`} />
                            </div>
                        </div>

                        <div className="p-4 divide-y divide-[#ECEFEA] dark:divide-slate-800/80 text-sm">
                            <div className="py-2.5 first:pt-0 flex items-center justify-between gap-2">
                                <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                    <User className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                                    {d.cashierLabel}
                                </span>
                                <span className="font-bold text-[#1E293B] dark:text-white text-right">
                                    {session?.user_name || counter.current_user?.name || d.cashierRole}
                                    <span className="ml-1.5 text-xs font-semibold px-2 py-0.5 rounded-[2px] bg-[#EAECE9] dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                        {d.cashierRole}
                                    </span>
                                </span>
                            </div>
                            <div className="py-2.5 flex items-center justify-between gap-2">
                                <span className="text-slate-700 dark:text-slate-300">{d.shiftLabel}</span>
                                <span className="font-bold text-[#1E293B] dark:text-white">
                                    {shiftName}
                                </span>
                            </div>
                            <div className="py-2.5 flex items-center justify-between gap-2">
                                <span className="text-slate-700 dark:text-slate-300">{d.startedLabel}</span>
                                <span className="tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                                    {startedDisplay}
                                </span>
                            </div>
                            <div className="py-2.5 flex items-center justify-between gap-2">
                                <span className="text-slate-700 dark:text-slate-300">{d.openingFloatLabel}</span>
                                <span className="tabular-nums font-bold text-[#1E293B] dark:text-white">
                                    {formatBnCurrency(openingFloat)}
                                </span>
                            </div>
                            <div className="py-2.5 last:pb-0 flex items-center justify-between gap-2">
                                <span className="text-slate-700 dark:text-slate-300">{d.shiftSalesLabel}</span>
                                <span className="tabular-nums font-bold text-[#0E5F3F] dark:text-emerald-400">
                                    {formatBnCurrency(shiftSales)}{' '}
                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        ({toBnDigits(totalOrders)} {d.ordersCompleted})
                                    </span>
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="px-4 py-3 border-t border-[#E2E6E1] dark:border-slate-800 bg-[#F9FAF8] dark:bg-[#151921]/60 grid grid-cols-2 gap-2">
                        {isActive ? (
                            <Link href={route('pos.index', undefined, false)} className="w-full">
                                <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    className="w-full min-h-[44px] justify-center text-sm font-bold rounded-[2px]"
                                >
                                    <ShoppingCart className="h-4 w-4" />
                                    <span>{d.actionOpenPos}</span>
                                </Button>
                            </Link>
                        ) : (
                            <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={onResumeShift}
                                className="w-full min-h-[44px] justify-center text-sm font-bold rounded-[2px] bg-amber-600 hover:bg-amber-700 text-white"
                            >
                                <KeyRound className="h-4 w-4" />
                                <span>{d.actionResumeShift}</span>
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onCloseShift}
                            className="w-full min-h-[44px] justify-center text-sm font-bold rounded-[2px]"
                        >
                            <LogOut className="h-4 w-4" />
                            <span>{d.actionCloseShift}</span>
                        </Button>
                    </div>
                </div>

                {/* Column 2: Sales by Payment Method Card */}
                <div className="h-full rounded-[2px] border border-[#D5DBD3] dark:border-slate-800 bg-white dark:bg-[#12161c] flex flex-col justify-between overflow-hidden">
                    <div>
                        <div className="px-4 py-3 border-b border-[#E2E6E1] dark:border-slate-800 bg-[#F5F7F4] dark:bg-[#151921] flex items-center justify-between gap-2">
                            <div>
                                <h3 className="text-base font-bold text-[#0E5F3F] dark:text-emerald-400">
                                    {d.paymentBreakdownTitle}
                                </h3>
                                <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">
                                    {d.paymentBreakdownSubtitle}
                                </p>
                            </div>
                            <span className="tabular-nums text-sm font-bold px-2.5 py-1 rounded-[2px] bg-white dark:bg-[#12161c] border border-[#D5DBD3] dark:border-slate-700 text-[#1E293B] dark:text-white">
                                {formatBnCurrency(paymentMethods.totalMethodSales)}
                            </span>
                        </div>

                        <div className="p-4 space-y-4">
                            {paymentMethods.rows.map((method) => {
                                const Icon = method.icon;
                                return (
                                    <div key={method.key} className="space-y-1.5">
                                        <div className="flex items-center justify-between gap-2 text-sm">
                                            <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                                                <Icon className={`h-4 w-4 ${method.iconColor}`} />
                                                {method.label}
                                            </span>
                                            <div className="flex items-center gap-2 tabular-nums">
                                                <span className="font-bold text-[#1E293B] dark:text-white">
                                                    {formatBnCurrency(method.amount)}
                                                </span>
                                                <span className="w-14 text-right text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                    {toBnDigits(method.percent.toFixed(1))}%
                                                </span>
                                            </div>
                                        </div>
                                        <div className="h-2.5 w-full rounded-full bg-[#EAECE9] dark:bg-slate-800 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-300 ${method.barColor}`}
                                                style={{
                                                    width: `${method.amount > 0 ? Math.max(2, method.percent) : 0}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="px-4 py-3 border-t border-[#E2E6E1] dark:border-slate-800 bg-[#F9FAF8] dark:bg-[#151921]/60 flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {d.highestMethod}
                        </span>
                        {paymentMethods.highest ? (
                            <span className="font-bold text-[#0E5F3F] dark:text-emerald-400 flex items-center gap-1.5">
                                <span>{paymentMethods.highest.label}</span>
                                <span className="tabular-nums text-[#1E293B] dark:text-white">
                                    ({formatBnCurrency(paymentMethods.highest.amount)} ·{' '}
                                    {toBnDigits(paymentMethods.highest.percent.toFixed(0))}%)
                                </span>
                            </span>
                        ) : (
                            <span className="font-medium text-slate-600 dark:text-slate-400">
                                {d.noSalesYet}
                            </span>
                        )}
                    </div>
                </div>

                {/* Column 3: Recent Orders Card */}
                <div className="h-full rounded-[2px] border border-[#D5DBD3] dark:border-slate-800 bg-white dark:bg-[#12161c] flex flex-col justify-between overflow-hidden">
                    <div className="flex-1 flex flex-col">
                        <div className="px-4 py-3 border-b border-[#E2E6E1] dark:border-slate-800 bg-[#F5F7F4] dark:bg-[#151921] flex items-center justify-between gap-2">
                            <div>
                                <h3 className="text-base font-bold text-[#0E5F3F] dark:text-emerald-400">
                                    {d.recentOrdersTitle}
                                </h3>
                                <p className="text-sm text-slate-700 dark:text-slate-300 mt-0.5">
                                    {d.recentOrdersSubtitle}
                                </p>
                            </div>
                            <span className="tabular-nums text-sm font-bold px-2.5 py-0.5 rounded-[2px] bg-white dark:bg-[#12161c] border border-[#D5DBD3] dark:border-slate-700 text-slate-800 dark:text-slate-200">
                                {toBnDigits(recentOrders.length)}
                            </span>
                        </div>

                        {recentOrders.length === 0 ? (
                            <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
                                <div className="h-12 w-12 rounded-full bg-[#EAF5F0] dark:bg-[#0E5F3F]/20 text-[#0E5F3F] dark:text-emerald-400 flex items-center justify-center mb-3">
                                    <Receipt className="h-6 w-6" />
                                </div>
                                <h4 className="text-sm font-bold text-[#1E293B] dark:text-white">
                                    {d.noOrdersTitle}
                                </h4>
                                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 max-w-[260px]">
                                    {d.noOrdersSubtitle}
                                </p>
                                {isActive && (
                                    <Link href={route('pos.index', undefined, false)} className="mt-4">
                                        <Button
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            className="min-h-[44px] px-4 text-sm font-bold rounded-[2px]"
                                        >
                                            <ShoppingCart className="h-4 w-4" />
                                            <span>{d.startFirstSale}</span>
                                        </Button>
                                    </Link>
                                )}
                            </div>
                        ) : (
                            <div className="divide-y divide-[#ECEFEA] dark:divide-slate-800/80 flex-1 overflow-y-auto max-h-[280px]">
                                {recentOrders.map((order) => (
                                    <div
                                        key={order.id}
                                        className="px-4 py-3 flex items-center justify-between gap-2 hover:bg-[#F5F7F4] dark:hover:bg-slate-800/40 transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <span className="tabular-nums text-sm font-bold text-[#0E5F3F] dark:text-emerald-400 truncate">
                                                    {toBnDigits(order.invoice_number)}
                                                </span>
                                                <span className="text-xs font-semibold px-2 py-0.5 rounded-[2px] bg-[#EAECE9] dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                                    {paymentMethodBadge(order.payment_method)}
                                                </span>
                                            </div>
                                            <p className="text-sm text-slate-700 dark:text-slate-300 truncate mt-0.5">
                                                {order.customer_name === 'Walk-in Customer'
                                                    ? d.walkInCustomer
                                                    : order.customer_name}
                                                {order.items_count > 0 && (
                                                    <span>
                                                        {' '}
                                                        · <span className="tabular-nums">{toBnDigits(order.items_count)}</span>{' '}
                                                        {d.itemUnit}
                                                    </span>
                                                )}
                                            </p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <div className="tabular-nums text-sm font-bold text-[#1E293B] dark:text-white">
                                                {formatBnCurrency(order.total_amount)}
                                            </div>
                                            <div className="tabular-nums text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                                {order.time ? toBnDigits(order.time) : '—'}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="px-4 py-3 border-t border-[#E2E6E1] dark:border-slate-800 bg-[#F9FAF8] dark:bg-[#151921]/60 flex items-center justify-between text-sm">
                        <span className="text-slate-700 dark:text-slate-300">
                            {recentOrders.length > 0
                                ? `${d.showingLatestPrefix} ${toBnDigits(recentOrders.length)} ${d.showingLatestSuffix}`
                                : d.readyForBilling}
                        </span>
                        {isActive && (
                            <Link
                                href={route('pos.index', undefined, false)}
                                className="font-bold text-[#0E5F3F] dark:text-emerald-400 hover:underline"
                            >
                                {d.goToPos}
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CashierShiftDashboard;
