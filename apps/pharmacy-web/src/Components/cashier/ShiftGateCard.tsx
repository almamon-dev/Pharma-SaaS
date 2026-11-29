import React, { useEffect, useMemo, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Banknote,
    ExternalLink,
    Loader2,
    Monitor,
    Play,
    ShieldCheck,
} from 'lucide-react';
import { brtaInputClass } from '@/Components/ui/BrtaForm';
import {
    cashierBn,
    ShiftPeriodKey,
    toBnDigits,
} from '@/i18n/cashierBn';
import type { SharedPageProps } from '@/types';

export interface ShiftGateCounterOption {
    id: number;
    code: string;
    name: string;
    type?: string | null;
    status?: string | null;
    current_user_id?: number | null;
    current_user_name?: string | null;
    current_cashier?: string | null;
    current_session?: {
        id: number;
        user_id: number;
        user_name?: string | null;
    } | null;
}

interface ShiftGateCardProps {
    counters: ShiftGateCounterOption[];
    canManageCounters?: boolean;
    onShiftOpened?: () => void;
}

function detectShiftPeriod(): ShiftPeriodKey {
    const hour = new Date().getHours();
    if (hour >= 8 && hour < 16) return 'morning';
    if (hour >= 16) return 'evening';
    return 'night';
}

const QUICK_OPENING_AMOUNTS = [0, 500, 1000, 2000, 5000] as const;

export function ShiftGateCard({
    counters,
    canManageCounters = false,
    onShiftOpened,
}: ShiftGateCardProps) {
    const { flash, errors: pageErrors } = usePage<SharedPageProps & { errors?: Record<string, string> }>().props;
    const t = cashierBn.shiftGate;

    const isCounterBusy = (c: ShiftGateCounterOption) =>
        Boolean(c.current_session) ||
        ((c.status === 'active' || c.status === 'on_break') && c.current_user_id != null);

    const availableCounters = useMemo(
        () => counters.filter((c) => !isCounterBusy(c)),
        [counters]
    );

    const [selectedCounterId, setSelectedCounterId] = useState<string>(() => {
        const firstFree = counters.find((c) => !isCounterBusy(c));
        return firstFree ? String(firstFree.id) : '';
    });
    const [openingCash, setOpeningCash] = useState<string>('0');
    const [shiftPeriod, setShiftPeriod] = useState<ShiftPeriodKey>(detectShiftPeriod);
    const [submitting, setSubmitting] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);

    useEffect(() => {
        if (!selectedCounterId && availableCounters.length > 0) {
            setSelectedCounterId(String(availableCounters[0].id));
        }
    }, [availableCounters, selectedCounterId]);

    const serverError =
        localError ||
        flash?.error ||
        pageErrors?.counter ||
        pageErrors?.opening_float ||
        null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError(null);

        if (!selectedCounterId) {
            setLocalError(t.errors.selectCounter);
            return;
        }

        const parsedOpening = Number(openingCash === '' ? '0' : openingCash);
        if (Number.isNaN(parsedOpening) || parsedOpening < 0) {
            setLocalError(t.errors.invalidOpeningCash);
            return;
        }

        setSubmitting(true);
        router.post(
            route('counters.open-session', Number(selectedCounterId), false),
            {
                opening_float: parsedOpening,
                shift: shiftPeriod,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    onShiftOpened?.();
                },
                onError: (errs) => {
                    const firstMsg = Object.values(errs)[0];
                    setLocalError(typeof firstMsg === 'string' && firstMsg ? firstMsg : t.errors.genericOpenError);
                },
                onFinish: () => {
                    setSubmitting(false);
                },
            }
        );
    };

    const hasNoCounters = counters.length === 0;
    const allBusy = !hasNoCounters && availableCounters.length === 0;

    return (
        <div className="min-h-[64vh] flex items-center justify-center py-6 px-3">
            <div className="w-full max-w-lg rounded-[2px] border border-[#D5DBD3] dark:border-slate-800 bg-white dark:bg-[#12161c] shadow-sm overflow-hidden">
                {/* Top Header */}
                <div className="px-6 py-5 border-b border-[#E4EAE3] dark:border-slate-800 bg-[#F4F8F5] dark:bg-[#151b22] flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-[2px] bg-[#0E5F3F] text-white flex items-center justify-center shrink-0">
                        <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                            {t.title}
                        </h1>
                        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                            {t.subtitle}
                        </p>
                    </div>
                </div>

                {/* Body */}
                <div className="p-6">
                    {hasNoCounters ? (
                        <div className="space-y-4">
                            <div className="p-4 rounded-[2px] border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 flex items-start gap-3">
                                <AlertCircle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                                <p className="text-sm font-medium text-amber-950 dark:text-amber-100 leading-relaxed">
                                    {t.noCountersNotice}
                                </p>
                            </div>

                            {canManageCounters && (
                                <Link
                                    href={route('counters.index')}
                                    className="w-full min-h-[48px] px-5 py-3 rounded-[2px] bg-[#0E5F3F] hover:bg-[#09472E] border border-[#09472E] text-white font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-colors"
                                >
                                    <Monitor className="h-4 w-4" />
                                    <span>{t.createCounterLink}</span>
                                    <ExternalLink className="h-4 w-4" />
                                </Link>
                            )}
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            {serverError && (
                                <div
                                    role="alert"
                                    className="p-3.5 rounded-[2px] border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 flex items-start gap-2.5 text-sm font-medium text-rose-800 dark:text-rose-200"
                                >
                                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                    <span>{serverError}</span>
                                </div>
                            )}

                            {allBusy && (
                                <div className="p-3.5 rounded-[2px] border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 flex items-start gap-2.5 text-sm font-medium text-amber-900 dark:text-amber-200">
                                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                    <span>{t.allCountersOccupiedNotice}</span>
                                </div>
                            )}

                            {/* Counter Select */}
                            <div>
                                <label
                                    htmlFor="shift-gate-counter"
                                    className="block text-sm font-bold text-slate-800 dark:text-slate-100 mb-1.5"
                                >
                                    {t.counterLabel} <span className="text-rose-600">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        id="shift-gate-counter"
                                        value={selectedCounterId}
                                        onChange={(e) => {
                                            setSelectedCounterId(e.target.value);
                                            setLocalError(null);
                                        }}
                                        required
                                        className={`${brtaInputClass} !h-[46px] !text-[14px] font-medium`}
                                    >
                                        <option value="">{t.counterPlaceholder}</option>
                                        {counters.map((counter) => {
                                            const busy = isCounterBusy(counter);
                                            const occupant =
                                                counter.current_session?.user_name ||
                                                counter.current_user_name ||
                                                counter.current_cashier;
                                            return (
                                                <option
                                                    key={counter.id}
                                                    value={String(counter.id)}
                                                    disabled={busy}
                                                >
                                                    {counter.code} — {counter.name}{' '}
                                                    {busy
                                                        ? `(${t.counterOccupiedLabel}${occupant ? `: ${occupant}` : ''})`
                                                        : `(${t.counterFreeLabel})`}
                                                </option>
                                            );
                                        })}
                                    </select>
                                </div>
                            </div>

                            {/* Shift Period */}
                            <div>
                                <label
                                    htmlFor="shift-gate-period"
                                    className="block text-sm font-bold text-slate-800 dark:text-slate-100 mb-1.5"
                                >
                                    {t.shiftPeriodLabel}
                                </label>
                                <select
                                    id="shift-gate-period"
                                    value={shiftPeriod}
                                    onChange={(e) => setShiftPeriod(e.target.value as ShiftPeriodKey)}
                                    className={`${brtaInputClass} !h-[46px] !text-[14px] font-medium`}
                                >
                                    {(Object.keys(t.shifts) as ShiftPeriodKey[]).map((key) => (
                                        <option key={key} value={key}>
                                            {t.shifts[key]}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Opening Cash Input */}
                            <div>
                                <label
                                    htmlFor="shift-gate-opening-cash"
                                    className="block text-sm font-bold text-slate-800 dark:text-slate-100 mb-1.5"
                                >
                                    {t.openingCashLabel} ({cashierBn.currencySymbol}){' '}
                                    <span className="text-rose-600">*</span>
                                </label>
                                <div className="relative flex items-center">
                                    <span className="inline-flex items-center justify-center h-[46px] px-3.5 border border-r-0 border-[#CCCCCC] dark:border-slate-700 bg-slate-50 dark:bg-[#1a2029] text-slate-800 dark:text-slate-200 font-bold text-base rounded-l-[2px]">
                                        {cashierBn.currencySymbol}
                                    </span>
                                    <input
                                        id="shift-gate-opening-cash"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        inputMode="decimal"
                                        value={openingCash}
                                        onChange={(e) => {
                                            setOpeningCash(e.target.value);
                                            setLocalError(null);
                                        }}
                                        placeholder={t.openingCashPlaceholder}
                                        required
                                        className={`${brtaInputClass} !h-[46px] !text-[16px] font-bold tabular-nums !rounded-l-none`}
                                    />
                                </div>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300 mr-1 inline-flex items-center gap-1">
                                        <Banknote className="h-3.5 w-3.5 text-[#0E5F3F]" />
                                        {t.quickAmountsLabel}
                                    </span>
                                    {QUICK_OPENING_AMOUNTS.map((amt) => {
                                        const active = Number(openingCash || '0') === amt;
                                        return (
                                            <button
                                                key={amt}
                                                type="button"
                                                onClick={() => setOpeningCash(String(amt))}
                                                className={`min-h-[34px] px-2.5 py-1 rounded-[2px] border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                                                    active
                                                        ? 'bg-[#EAF5F0] dark:bg-[#0E5F3F]/25 border-[#0E5F3F] text-[#0E5F3F] dark:text-emerald-300'
                                                        : 'bg-white dark:bg-[#181d25] border-[#CCCCCC] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                                                }`}
                                            >
                                                {cashierBn.currencySymbol}
                                                {toBnDigits(amt.toLocaleString('en-US'))}
                                            </button>
                                        );
                                    })}
                                </div>
                                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                                    {t.openingCashHint}
                                </p>
                            </div>

                            {/* Big Primary Button */}
                            <button
                                type="submit"
                                disabled={submitting || allBusy || !selectedCounterId}
                                className="w-full min-h-[48px] px-5 py-3 rounded-[2px] bg-[#0E5F3F] hover:bg-[#09472E] border border-[#09472E] text-white font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                            >
                                {submitting ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        <span>{t.submittingButton}</span>
                                    </>
                                ) : (
                                    <>
                                        <Play className="h-4 w-4 fill-current" />
                                        <span>{t.submitButton}</span>
                                    </>
                                )}
                            </button>

                            {canManageCounters && (
                                <div className="pt-1 text-center">
                                    <Link
                                        href={route('counters.index')}
                                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E5F3F] hover:underline"
                                    >
                                        <span>{t.createCounterLink}</span>
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </Link>
                                </div>
                            )}
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}

