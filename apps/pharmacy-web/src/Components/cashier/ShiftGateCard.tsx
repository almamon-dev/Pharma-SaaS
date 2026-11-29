import React, { useEffect, useMemo, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ExternalLink,
    Loader2,
    Monitor,
    Play,
    ShieldCheck,
} from 'lucide-react';
import { brtaInputClass } from '@/Components/ui/BrtaForm';
import { cashierBn } from '@/i18n/cashierBn';
import type { SharedPageProps, ShiftDefinition } from '@/types';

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

function toMinutes(hhmm: string): number {
    const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
    return h * 60 + m;
}

function detectDynamicShift(shifts: ShiftDefinition[]): ShiftDefinition | undefined {
    const active = shifts.filter((s) => s.is_active);
    const pool = active.length > 0 ? active : shifts;
    if (!pool.length) return undefined;

    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();

    for (const s of pool) {
        const start = toMinutes(s.start_time || '08:00');
        const end = toMinutes(s.end_time || '16:00');
        if (start <= end) {
            if (nowMins >= start && nowMins <= end) return s;
        } else {
            if (nowMins >= start || nowMins <= end) return s;
        }
    }
    return pool[0];
}

export function ShiftGateCard({
    counters,
    canManageCounters = false,
    onShiftOpened,
}: ShiftGateCardProps) {
    const {
        tenant,
        errors: pageErrors,
    } = usePage<SharedPageProps & { errors?: Record<string, string> }>().props;
    const t = cashierBn.shiftGate;

    const shiftConfig = tenant?.shiftConfig;
    const activeShifts = useMemo<ShiftDefinition[]>(() => {
        const list = shiftConfig?.shifts ?? [
            {
                key: 'morning',
                label_en: 'Morning Shift',
                label_bn: 'সকাল শিফট',
                start_time: '08:00',
                end_time: '16:00',
                default_float: 2000,
                is_active: true,
            },
            {
                key: 'evening',
                label_en: 'Evening Shift',
                label_bn: 'বিকাল শিফট',
                start_time: '16:00',
                end_time: '23:59',
                default_float: 2000,
                is_active: true,
            },
            {
                key: 'night',
                label_en: 'Night Shift',
                label_bn: 'রাত শিফট',
                start_time: '00:00',
                end_time: '08:00',
                default_float: 1500,
                is_active: true,
            },
        ];
        const enabled = list.filter((s) => s.is_active);
        return enabled.length > 0 ? enabled : list;
    }, [shiftConfig]);

    const detected = useMemo(() => {
        if (shiftConfig?.auto_detect_shift === false) {
            return activeShifts[0];
        }
        return detectDynamicShift(activeShifts);
    }, [activeShifts, shiftConfig?.auto_detect_shift]);

    const isCounterBusy = (c: ShiftGateCounterOption) =>
        Boolean(c.current_session) ||
        ((c.status === 'active' || c.status === 'on_break') &&
            c.current_user_id != null);

    const availableCounters = useMemo(
        () => counters.filter((c) => !isCounterBusy(c)),
        [counters]
    );

    const [selectedCounterId, setSelectedCounterId] = useState<string>(() => {
        const firstFree = counters.find((c) => !isCounterBusy(c));
        return firstFree ? String(firstFree.id) : '';
    });
    const [shiftPeriod, setShiftPeriod] = useState<string>(
        () => detected?.key ?? 'morning'
    );
    const [openingCash, setOpeningCash] = useState<string>(() =>
        String(
            detected?.default_float ??
                shiftConfig?.default_opening_float ??
                0
        )
    );
    const [floatTouched, setFloatTouched] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);

    useEffect(() => {
        if (!selectedCounterId && availableCounters.length > 0) {
            setSelectedCounterId(String(availableCounters[0].id));
        }
    }, [availableCounters, selectedCounterId]);

    useEffect(() => {
        if (!activeShifts.some((s) => s.key === shiftPeriod) && detected) {
            setShiftPeriod(detected.key);
        }
    }, [activeShifts, detected, shiftPeriod]);

    const handleShiftChange = (newKey: string) => {
        setShiftPeriod(newKey);
        if (!floatTouched) {
            const match = activeShifts.find((s) => s.key === newKey);
            if (match) {
                setOpeningCash(
                    String(
                        match.default_float ??
                            shiftConfig?.default_opening_float ??
                            0
                    )
                );
            }
        }
    };

    const serverError =
        localError ||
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
                    setLocalError(
                        typeof firstMsg === 'string' && firstMsg
                            ? firstMsg
                            : t.errors.genericOpenError
                    );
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
        <div className="mb-3 rounded-[2px] border border-amber-300/90 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/20 px-3.5 py-2.5 shadow-2xs">
            {hasNoCounters ? (
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-[2px] bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                            <AlertCircle className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-xs font-bold text-slate-900 dark:text-white mr-2">
                                {t.title}
                            </span>
                            <span className="text-xs font-medium text-amber-900 dark:text-amber-200">
                                {t.noCountersNotice}
                            </span>
                        </div>
                    </div>

                    {canManageCounters && (
                        <Link
                            href={route('counters.index')}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] bg-[#0E5F3F] hover:bg-[#09472E] text-white text-xs font-semibold transition-colors shrink-0"
                        >
                            <Monitor className="h-3.5 w-3.5" />
                            <span>{t.createCounterLink}</span>
                            <ExternalLink className="h-3 w-3" />
                        </Link>
                    )}
                </div>
            ) : (
                <form
                    onSubmit={handleSubmit}
                    className="flex flex-wrap items-center justify-between gap-2.5"
                >
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-[2px] bg-[#0E5F3F] text-white flex items-center justify-center shrink-0">
                            <ShieldCheck className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {t.title}
                            </span>
                            <span className="hidden sm:inline ml-2 text-[11.5px] text-slate-600 dark:text-slate-300">
                                {allBusy
                                    ? t.allCountersOccupiedNotice
                                    : t.subtitle}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            id="shift-gate-counter"
                            value={selectedCounterId}
                            onChange={(e) => {
                                setSelectedCounterId(e.target.value);
                                setLocalError(null);
                            }}
                            required
                            className={`${brtaInputClass} !w-auto min-w-[170px] !h-8 !text-xs font-medium`}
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

                        <select
                            id="shift-gate-period"
                            value={shiftPeriod}
                            onChange={(e) => handleShiftChange(e.target.value)}
                            className={`${brtaInputClass} !w-auto !h-8 !text-xs font-medium`}
                        >
                            {activeShifts.map((s) => (
                                <option key={s.key} value={s.key}>
                                    {s.label_bn} ({s.start_time} – {s.end_time})
                                </option>
                            ))}
                        </select>

                        <div className="flex items-center">
                            <span className="inline-flex items-center justify-center h-8 px-2 border border-r-0 border-[#CCCCCC] dark:border-slate-700 bg-white dark:bg-[#1a2029] text-slate-700 dark:text-slate-200 font-bold text-xs rounded-l-[2px]">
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
                                    setFloatTouched(true);
                                    setOpeningCash(e.target.value);
                                    setLocalError(null);
                                }}
                                placeholder={t.openingCashPlaceholder}
                                required
                                className={`${brtaInputClass} !w-24 !h-8 !text-xs font-bold tabular-nums !rounded-l-none`}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={
                                submitting || allBusy || !selectedCounterId
                            }
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] bg-[#0E5F3F] hover:bg-[#09472E] text-white font-semibold text-xs transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer shrink-0"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    <span>{t.submittingButton}</span>
                                </>
                            ) : (
                                <>
                                    <Play className="h-3 w-3 fill-current" />
                                    <span>{t.submitButton}</span>
                                </>
                            )}
                        </button>

                        {canManageCounters && (
                            <Link
                                href={route('counters.index')}
                                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] text-xs font-semibold text-[#0E5F3F] hover:border-[#0E5F3F]"
                            >
                                <span>{t.createCounterLink}</span>
                                <ExternalLink className="h-3 w-3" />
                            </Link>
                        )}
                    </div>

                    {serverError && (
                        <div
                            role="alert"
                            className="w-full px-2.5 py-1.5 rounded-[2px] border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 flex items-center gap-1.5 text-xs font-medium text-rose-800 dark:text-rose-200"
                        >
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>{serverError}</span>
                        </div>
                    )}
                </form>
            )}
        </div>
    );
}
