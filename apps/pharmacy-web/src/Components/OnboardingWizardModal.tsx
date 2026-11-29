import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Building2,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Save,
    Sparkles,
    Store,
    X,
} from 'lucide-react';
import { BrtaField, BrtaFormGrid, brtaInputClass } from '@/Components/ui/BrtaForm';

interface OnboardingWizardModalProps {
    open: boolean;
    tenantName?: string;
    initialMode?: 'standard' | 'simple';
    initialLicenseNumber?: string | null;
    initialCity?: string | null;
    onClose?: () => void;
}

const WORKFLOW_OPTIONS = [
    {
        key: 'pos',
        label: 'Direct POS Billing & Receipts',
        desc: 'Quick medicine search, barcode checkout, and thermal receipts.',
    },
    {
        key: 'counters',
        label: 'Cash Counters & Daily Shifts',
        desc: 'Open/close register shifts, cash reconciliation, and counter queues.',
    },
    {
        key: 'credit_ledger',
        label: 'Customer Due & Supplier Ledger',
        desc: 'Track credit sales, customer dues, and supplier payables.',
    },
    {
        key: 'approvals',
        label: 'Discount & Return Approvals',
        desc: 'Require manager approval for high discounts or invoice returns.',
    },
    {
        key: 'batch_expiry',
        label: 'Batch & FEFO Expiry Tracking',
        desc: 'Track medicine batches, expiry alerts, and FEFO stock deduction.',
    },
    {
        key: 'multi_branch',
        label: 'Multi-Branch Operations',
        desc: 'Manage multiple pharmacy branches, stock transfers, and branch scopes.',
    },
] as const;

const SMALL_DEFAULTS = ['pos', 'credit_ledger', 'batch_expiry'];
const LARGE_DEFAULTS = [
    'pos',
    'counters',
    'credit_ledger',
    'approvals',
    'batch_expiry',
    'multi_branch',
];

const PREREQUISITES = [
    'Small / Solo Pharmacy Mode lets the Subscription Owner & Admin bill directly at POS without opening daily counter shifts or waiting for manager approvals.',
    'Large / Team Pharmacy Mode activates dedicated staff roles (Branch Manager, Pharmacist, Salesman, Cashier), counter queues, shift reconciliation, and multi-branch controls.',
    'Keep your DGDA Drug License Number and City ready to print compliant pharmacy invoices and thermal receipts.',
    'FEFO (First-Expired, First-Out) alert days notify you in advance before medicine batches expire so you can clear or return stock on time.',
    'Selected workflows and paused staff roles can be changed anytime later from Business Settings or Role & Permissions without losing any data.',
];

const STEPS = [
    { step: 1, label: 'Business Scale' },
    { step: 2, label: 'Pharmacy Profile' },
    { step: 3, label: 'Workflows & Confirm' },
];

export const OnboardingWizardModal: React.FC<OnboardingWizardModalProps> = ({
    open,
    tenantName,
    initialMode = 'standard',
    initialLicenseNumber = '',
    initialCity = '',
    onClose,
}) => {
    // step 0 = Prerequisites / Instructions screen; steps 1..3 = Wizard stepper
    const [step, setStep] = useState<number>(0);
    const [businessSize, setBusinessSize] = useState<'small' | 'large'>(
        initialMode === 'simple' ? 'small' : 'large',
    );
    const [licenseNumber, setLicenseNumber] = useState(initialLicenseNumber ?? '');
    const [city, setCity] = useState(initialCity ?? '');
    const [alertDays, setAlertDays] = useState('30');
    const [selectedFeatures, setSelectedFeatures] = useState<string[]>(
        initialMode === 'simple' ? SMALL_DEFAULTS : LARGE_DEFAULTS,
    );
    const [submitting, setSubmitting] = useState(false);

    if (!open) return null;

    const handleSelectSize = (size: 'small' | 'large') => {
        setBusinessSize(size);
        setSelectedFeatures(size === 'small' ? SMALL_DEFAULTS : LARGE_DEFAULTS);
    };

    const toggleFeature = (key: string) => {
        setSelectedFeatures((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (step < 3) {
            setStep((s) => s + 1);
            return;
        }
        setSubmitting(true);
        router.post(
            route('onboarding.setup'),
            {
                business_size: businessSize,
                features: selectedFeatures,
                license_number: licenseNumber || null,
                city: city || null,
                low_stock_alert_days: Number(alertDays) || 30,
            },
            {
                preserveScroll: true,
                onFinish: () => setSubmitting(false),
                onSuccess: () => onClose?.(),
            },
        );
    };

    const handleSkip = () => {
        setSubmitting(true);
        router.post(
            route('onboarding.setup'),
            { skip: true },
            {
                preserveScroll: true,
                onFinish: () => setSubmitting(false),
                onSuccess: () => onClose?.(),
            },
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-3xl bg-white dark:bg-[#151921] border border-[#D5DBD3] dark:border-slate-700 rounded-[2px] shadow-xl overflow-hidden">
                {/* Top Header */}
                <div className="flex items-center justify-between px-5 py-3 border-b border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAF8] dark:bg-[#181d25]">
                    <div className="flex items-center gap-2 min-w-0">
                        <Sparkles className="h-4 w-4 text-[#0E5F3F] shrink-0" />
                        <div className="min-w-0">
                            <h2 className="text-[14px] font-bold text-[#0E5F3F] dark:text-emerald-400 truncate">
                                Pharmacy Workspace Setup{tenantName ? ` — ${tenantName}` : ''}
                            </h2>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {step === 0
                                    ? 'Prerequisites & setup guide before configuring your pharmacy'
                                    : 'Follow the steps below to configure your pharmacy operations'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose ?? handleSkip}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        title="Skip / Close"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Step 0: Prerequisites / Guidelines (BRTA Style) */}
                {step === 0 ? (
                    <div className="p-5 space-y-4">
                        <div className="border border-[#D5DBD3] dark:border-slate-700 rounded-[2px] bg-[#FAFBF9] dark:bg-slate-900/40 p-4">
                            <div className="text-[12.5px] font-bold text-[#0E5F3F] dark:text-emerald-400 border-b border-slate-200 dark:border-slate-800 pb-2 mb-3">
                                Workspace Setup Prerequisites &amp; Guidelines
                            </div>
                            <ol className="space-y-2 text-[12px] text-slate-700 dark:text-slate-300 leading-relaxed">
                                {PREREQUISITES.map((line, i) => (
                                    <li key={i} className="flex items-start gap-2">
                                        <span className="font-bold text-[#0E5F3F] dark:text-emerald-400 shrink-0 tabular-nums">
                                            {i + 1}.
                                        </span>
                                        <span>{line}</span>
                                    </li>
                                ))}
                            </ol>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                            <button
                                type="button"
                                onClick={onClose ?? handleSkip}
                                disabled={submitting}
                                className="text-[11.5px] text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 underline cursor-pointer"
                            >
                                Skip for now
                            </button>
                            <button
                                type="button"
                                onClick={() => setStep(1)}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-[12px] font-semibold rounded-[2px] bg-[#198754] hover:bg-[#157347] text-white shadow-xs cursor-pointer transition-colors"
                            >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                I Understand &amp; Continue
                            </button>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        {/* Horizontal Numbered Stepper (BRTA Style) */}
                        <div className="px-6 py-3.5 border-b border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#151921]">
                            <div className="flex items-center justify-between max-w-xl mx-auto">
                                {STEPS.map((s, idx) => {
                                    const isActive = step === s.step;
                                    const isDone = step > s.step;
                                    return (
                                        <React.Fragment key={s.step}>
                                            <button
                                                type="button"
                                                onClick={() => setStep(s.step)}
                                                className="flex flex-col items-center gap-1 group cursor-pointer"
                                            >
                                                <span
                                                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                                                        isActive
                                                            ? 'bg-[#2C3E50] text-white ring-2 ring-[#2C3E50]/20'
                                                            : isDone
                                                              ? 'bg-[#0E5F3F] text-white'
                                                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                                                    }`}
                                                >
                                                    {isDone ? <Check className="w-3.5 h-3.5" /> : s.step}
                                                </span>
                                                <span
                                                    className={`text-[11px] font-medium whitespace-nowrap ${
                                                        isActive
                                                            ? 'text-slate-900 dark:text-slate-100 font-bold'
                                                            : 'text-slate-500 dark:text-slate-400'
                                                    }`}
                                                >
                                                    {s.label}
                                                </span>
                                            </button>
                                            {idx < STEPS.length - 1 && (
                                                <div
                                                    className={`flex-1 h-0.5 mx-2 -mt-4 ${
                                                        step > s.step
                                                            ? 'bg-[#0E5F3F]'
                                                            : 'bg-slate-200 dark:bg-slate-700'
                                                    }`}
                                                />
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Step Body */}
                        <div className="p-5 min-h-[240px]">
                            {step === 1 && (
                                <div className="space-y-3">
                                    <div className="text-[12.5px] font-bold text-[#0E5F3F] dark:text-emerald-400 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                                        Step 1: Select Your Pharmacy Business Scale
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => handleSelectSize('small')}
                                            className={`p-3.5 rounded-[2px] border text-left transition-all cursor-pointer ${
                                                businessSize === 'small'
                                                    ? 'border-[#0E5F3F] bg-[#EAF5F0]/70 dark:bg-emerald-950/30 ring-1 ring-[#0E5F3F]'
                                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between mb-1.5">
                                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                                                    <Store className="w-4 h-4 text-[#0E5F3F]" />
                                                    Small / Solo Pharmacy
                                                </span>
                                                {businessSize === 'small' && (
                                                    <Check className="w-4 h-4 text-[#0E5F3F]" />
                                                )}
                                            </div>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                                Owner &amp; Admin handle billing, inventory, and accounts directly. Clean sidebar, no counter/shift locks, and unused staff roles stay paused.
                                            </p>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleSelectSize('large')}
                                            className={`p-3.5 rounded-[2px] border text-left transition-all cursor-pointer ${
                                                businessSize === 'large'
                                                    ? 'border-[#0E5F3F] bg-[#EAF5F0]/70 dark:bg-emerald-950/30 ring-1 ring-[#0E5F3F]'
                                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between mb-1.5">
                                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
                                                    <Building2 className="w-4 h-4 text-[#0E5F3F]" />
                                                    Large / Team Pharmacy
                                                </span>
                                                {businessSize === 'large' && (
                                                    <Check className="w-4 h-4 text-[#0E5F3F]" />
                                                )}
                                            </div>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                                Full team operations with Cashier, Salesman, Pharmacist &amp; Branch Manager roles, counter shifts, approvals, and multi-branch controls.
                                            </p>
                                        </button>
                                    </div>
                                </div>
                            )}

                            {step === 2 && (
                                <div className="space-y-3">
                                    <div className="text-[12.5px] font-bold text-[#0E5F3F] dark:text-emerald-400 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                                        Step 2: Pharmacy Compliance &amp; Expiry Details
                                    </div>
                                    <BrtaFormGrid>
                                        <BrtaField label="DGDA / Drug License No.">
                                            <input
                                                type="text"
                                                value={licenseNumber}
                                                onChange={(e) => setLicenseNumber(e.target.value)}
                                                placeholder="e.g. DC-12345"
                                                className={brtaInputClass}
                                            />
                                        </BrtaField>
                                        <BrtaField label="City / Area">
                                            <input
                                                type="text"
                                                value={city}
                                                onChange={(e) => setCity(e.target.value)}
                                                placeholder="e.g. Dhaka"
                                                className={brtaInputClass}
                                            />
                                        </BrtaField>
                                        <BrtaField
                                            label="FEFO Expiry Alert (Days)"
                                            hint="Days before expiry to flag stock alerts (7–180)."
                                        >
                                            <input
                                                type="number"
                                                min={7}
                                                max={180}
                                                value={alertDays}
                                                onChange={(e) => setAlertDays(e.target.value)}
                                                className={`${brtaInputClass} font-mono`}
                                            />
                                        </BrtaField>
                                    </BrtaFormGrid>
                                </div>
                            )}

                            {step === 3 && (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                                        <span className="text-[12.5px] font-bold text-[#0E5F3F] dark:text-emerald-400">
                                            Step 3: Select Active Workflows &amp; Submit
                                        </span>
                                        <span className="text-[11px] text-slate-500">
                                            Mode:{' '}
                                            <strong className="text-[#0E5F3F]">
                                                {businessSize === 'small' ? 'Small / Solo' : 'Large / Team'}
                                            </strong>{' '}
                                            ({selectedFeatures.length} selected)
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                        {WORKFLOW_OPTIONS.map((opt) => {
                                            const checked = selectedFeatures.includes(opt.key);
                                            return (
                                                <label
                                                    key={opt.key}
                                                    className={`flex items-start gap-2 p-2 rounded-[2px] border cursor-pointer transition-colors ${
                                                        checked
                                                            ? 'border-[#0E5F3F]/40 bg-[#EAF5F0]/40 dark:bg-emerald-950/20'
                                                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/30'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => toggleFeature(opt.key)}
                                                        className="mt-0.5 h-3.5 w-3.5 rounded-[2px] border-slate-300 text-[#0E5F3F] focus:ring-[#0E5F3F]"
                                                    />
                                                    <div className="min-w-0">
                                                        <div className="text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">
                                                            {opt.label}
                                                        </div>
                                                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-tight">
                                                            {opt.desc}
                                                        </div>
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* BRTA Action Footer: < Previous | Next > | Submit */}
                        <div className="px-5 py-3 border-t border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAF8] dark:bg-[#181d25] flex items-center justify-between">
                            <button
                                type="button"
                                onClick={onClose ?? handleSkip}
                                disabled={submitting}
                                className="text-[11px] text-slate-500 hover:text-slate-700 dark:text-slate-400 underline cursor-pointer"
                            >
                                Skip Setup
                            </button>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-semibold rounded-[2px] bg-[#337AB7] hover:bg-[#286090] text-white cursor-pointer transition-colors"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                    Previous
                                </button>

                                {step < 3 && (
                                    <button
                                        type="button"
                                        onClick={() => setStep((s) => Math.min(3, s + 1))}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-semibold rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] text-white cursor-pointer transition-colors"
                                    >
                                        Next
                                        <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                )}

                                <button
                                    type="submit"
                                    disabled={step < 3 || submitting}
                                    className="inline-flex items-center gap-1 px-3.5 py-1.5 text-[12px] font-semibold rounded-[2px] bg-[#5BC0DE] hover:bg-[#31B0D5] disabled:opacity-50 disabled:cursor-not-allowed text-white cursor-pointer transition-colors"
                                >
                                    <Save className="w-3.5 h-3.5" />
                                    {submitting ? 'Saving...' : 'Submit'}
                                </button>
                            </div>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};
