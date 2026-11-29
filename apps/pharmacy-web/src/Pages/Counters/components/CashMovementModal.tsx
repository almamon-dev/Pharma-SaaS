import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowUpRight,
    RotateCcw,
    ShieldCheck,
    Wallet,
} from 'lucide-react';
import {
    BrtaField,
    BrtaFormGrid,
    BrtaFormModal,
    brtaInputClass,
    brtaTextareaClass,
} from '@/Components/ui/BrtaForm';
import { formatCurrency } from '@/lib/format';
import { cashierBn, formatBnCurrency } from '@/i18n/cashierBn';
import { PosCounterData } from '@/Pages/Pos/components/PosShiftModals';

export type CashMovementType = 'cash_in' | 'cash_out' | 'safe_drop' | 'cash_refund';

interface CashMovementModalProps {
    open: boolean;
    counter: PosCounterData;
    currency: string;
    initialType?: CashMovementType;
    onClose: () => void;
    locale?: 'en' | 'bn';
}

const MOVEMENT_OPTIONS: Array<{
    id: CashMovementType;
    label: string;
    subtitle: string;
    sign: 1 | -1;
    icon: typeof ArrowDownLeft;
    badgeClass: string;
    placeholder: string;
}> = [
    {
        id: 'cash_in',
        label: 'Cash In',
        subtitle: 'Float top-up / petty cash',
        sign: 1,
        icon: ArrowDownLeft,
        badgeClass: 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800',
        placeholder: 'e.g. Change float added by branch manager',
    },
    {
        id: 'cash_out',
        label: 'Cash Out',
        subtitle: 'Petty expense / payout',
        sign: -1,
        icon: ArrowUpRight,
        badgeClass: 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800',
        placeholder: 'e.g. Courier delivery charge / water bill',
    },
    {
        id: 'safe_drop',
        label: 'Safe Drop',
        subtitle: 'Move excess cash to vault',
        sign: -1,
        icon: ShieldCheck,
        badgeClass: 'text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800',
        placeholder: 'e.g. Mid-shift safe drop handed to supervisor',
    },
    {
        id: 'cash_refund',
        label: 'Cash Refund',
        subtitle: 'Customer cash return',
        sign: -1,
        icon: RotateCcw,
        badgeClass: 'text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:border-rose-800',
        placeholder: 'e.g. Medicine return refund for INV-00012',
    },
];

export default function CashMovementModal({
    open,
    counter,
    currency,
    initialType = 'cash_in',
    onClose,
    locale = 'en',
}: CashMovementModalProps) {
    const [type, setType] = useState<CashMovementType>(initialType);
    const [amount, setAmount] = useState<string>('');
    const [reason, setReason] = useState<string>('');
    const [referenceNumber, setReferenceNumber] = useState<string>('');
    const [notes, setNotes] = useState<string>('');
    const [submitting, setSubmitting] = useState(false);

    if (!open) return null;

    const isBn = locale === 'bn';
    const cmm = cashierBn.myShift.cashMovementModal;
    const fmt = (val: number) => (isBn ? formatBnCurrency(val, cashierBn.currencySymbol) : formatCurrency(val, currency));

    const localizedOptions = MOVEMENT_OPTIONS.map((opt) =>
        isBn
            ? {
                  ...opt,
                  label: cmm.options[opt.id].label,
                  subtitle: cmm.options[opt.id].subtitle,
                  placeholder: cmm.options[opt.id].placeholder,
              }
            : opt
    );

    const currentExpected = counter.current_session?.system_expected_cash ?? 0;
    const selectedOption = localizedOptions.find((o) => o.id === type) ?? localizedOptions[0];
    const parsedAmount = parseFloat(amount) || 0;
    const projectedExpected = Math.round((currentExpected + selectedOption.sign * parsedAmount) * 100) / 100;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (parsedAmount <= 0 || !reason.trim()) return;

        setSubmitting(true);
        router.post(
            route('counters.cash-movement', counter.id, false),
            {
                type,
                amount: parsedAmount,
                reason: reason.trim(),
                reference_number: referenceNumber.trim() || null,
                notes: notes.trim() || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSubmitting(false);
                    onClose();
                },
                onError: (errs) => {
                    setSubmitting(false);
                    alert(Object.values(errs)[0] || (isBn ? cmm.alertFailed : 'Failed to record cash movement.'));
                },
            }
        );
    };

    return (
        <BrtaFormModal
            open={open}
            onClose={onClose}
            onSubmit={handleSubmit}
            title={isBn ? `${cmm.titlePrefix} ${counter.code}` : `Cash Drawer Movement · ${counter.code}`}
            subtitle={isBn ? cmm.subtitle : 'Cash In, Cash Out, Safe Drop বা Cash Refund রেকর্ড করুন'}
            icon={<Wallet className="h-4 w-4" />}
            maxWidth="2xl"
            footerProps={{
                submitLabel: isBn ? `${cmm.submitPrefix} ${selectedOption.label}` : `Record ${selectedOption.label}`,
                submitting,
                submitDisabled: parsedAmount <= 0 || !reason.trim(),
            }}
        >
            {/* Movement Type Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {localizedOptions.map((opt) => {
                    const Icon = opt.icon;
                    const active = type === opt.id;
                    return (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => setType(opt.id)}
                            className={`flex flex-col items-start min-h-[60px] p-3 rounded-[2px] border text-left transition-all cursor-pointer ${
                                active
                                    ? 'border-[#0E5F3F] bg-[#EAF5F0] dark:bg-[#0E5F3F]/15 ring-1 ring-[#0E5F3F]/30'
                                    : 'border-[#CCCCCC] dark:border-slate-700 bg-white dark:bg-[#181d25] hover:border-slate-400'
                            }`}
                        >
                            <div className="flex items-center gap-1.5 mb-0.5">
                                <Icon
                                    className={`h-4 w-4 ${
                                        active ? 'text-[#0E5F3F]' : 'text-slate-500'
                                    }`}
                                />
                                <span className="text-sm font-bold text-[#222222] dark:text-white">
                                    {opt.label}
                                </span>
                            </div>
                            <span className="text-xs text-slate-600 dark:text-slate-400 leading-tight">
                                {opt.subtitle}
                            </span>
                        </button>
                    );
                })}
            </div>

            <BrtaFormGrid>
                <BrtaField label={isBn ? cmm.amountLabel : `Amount (${currency})`} required>
                    <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        required
                        autoFocus
                        className={`${brtaInputClass} min-h-[44px] font-mono font-bold text-sm`}
                    />
                </BrtaField>

                <BrtaField label={isBn ? cmm.referenceLabel : 'Reference / Receipt #'}>
                    <input
                        type="text"
                        value={referenceNumber}
                        onChange={(e) => setReferenceNumber(e.target.value)}
                        placeholder={isBn ? cmm.referencePlaceholder : 'e.g. INV-00042 / Voucher #12'}
                        className={`${brtaInputClass} min-h-[44px] font-mono text-sm`}
                    />
                </BrtaField>

                <BrtaField
                    label={isBn ? cmm.reasonLabel : 'Reason (কারণ)'}
                    required
                    hint={isBn ? cmm.reasonHint : 'অডিটের জন্য বাধ্যতামূলক'}
                    className="md:col-span-2"
                >
                    <input
                        type="text"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={selectedOption.placeholder}
                        required
                        className={`${brtaInputClass} min-h-[44px] text-sm`}
                    />
                </BrtaField>

                <BrtaField label={isBn ? cmm.notesLabel : 'Additional Notes'} alignTop className="md:col-span-2">
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={2}
                        placeholder={isBn ? cmm.notesPlaceholder : 'Optional remarks...'}
                        className={`${brtaTextareaClass} text-sm`}
                    />
                </BrtaField>
            </BrtaFormGrid>

            {/* Live Drawer Balance Preview */}
            <div className="rounded-[2px] bg-[#F8FAF8] dark:bg-[#12161c] border border-[#CCCCCC] dark:border-slate-700 p-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-700 dark:text-slate-300">
                    <span>{isBn ? cmm.currentExpected : 'Current Expected Cash in Drawer:'}</span>
                    <span className="font-mono font-semibold text-[#222222] dark:text-slate-200">
                        {fmt(currentExpected)}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span className="text-slate-700 dark:text-slate-300">
                        {selectedOption.label} {isBn ? cmm.adjustmentSuffix : 'Adjustment:'}
                    </span>
                    <span
                        className={`font-mono font-bold ${
                            selectedOption.sign > 0 ? 'text-[#0E5F3F]' : 'text-[#C9302C]'
                        }`}
                    >
                        {selectedOption.sign > 0 ? '+' : '−'}
                        {fmt(parsedAmount)}
                    </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#E5E7EB] dark:border-slate-700 font-bold text-[#222222] dark:text-white">
                    <span>{isBn ? cmm.projectedExpected : 'Projected Drawer Cash After Entry:'}</span>
                    <span className="font-mono">{fmt(projectedExpected)}</span>
                </div>
            </div>
        </BrtaFormModal>
    );
}

