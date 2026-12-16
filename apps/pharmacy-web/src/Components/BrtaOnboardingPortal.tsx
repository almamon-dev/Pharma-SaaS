import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Building2,
    Check,
    ChevronLeft,
    ChevronRight,
    Save,
    Store,
} from 'lucide-react';
import { BrandLogo } from '@/Components/BrandLogo';

interface BrtaOnboardingPortalProps {
    tenantName?: string;
    ownerName?: string;
    initialMode?: 'standard' | 'simple';
    initialLicenseNumber?: string | null;
    initialCity?: string | null;
    initialAlertDays?: string;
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

const ROLE_OPTIONS = [
    {
        slug: 'co_admin',
        label: 'Admin (Co-Admin)',
        desc: 'অপারেশন হেড — স্টাফ, ইনভেন্টরি ও ডেইলি অপারেশন পরিচালনা',
    },
    {
        slug: 'manager',
        label: 'Branch Manager',
        desc: 'ব্রাঞ্চ পরিচালনা, ডিসকাউন্ট/রিটার্ন অ্যাপ্রুভাল ও রিপোর্ট',
    },
    {
        slug: 'pharmacist',
        label: 'Pharmacist',
        desc: 'প্রেসক্রিপশন ভেরিফিকেশন, মেডিসিন ক্যাটালগ ও ব্যাচ কন্ট্রোল',
    },
    {
        slug: 'salesman',
        label: 'Salesman',
        desc: 'কাস্টমার অর্ডার তৈরি ও সেলস কিউতে পাঠানো',
    },
    {
        slug: 'cashier',
        label: 'Cashier',
        desc: 'ক্যাশ কাউন্টার, শিফট ওপেন/ক্লোজ, পেমেন্ট ও রসিদ প্রিন্ট',
    },
] as const;

const SMALL_DEFAULT_ROLES = ['co_admin'];
const LARGE_DEFAULT_ROLES = ['co_admin', 'manager', 'pharmacist', 'salesman', 'cashier'];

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
    '১। Small / Solo Pharmacy মোড সিলেক্ট করলে Subscription Owner এবং Admin সরাসরি POS থেকে বিল করতে পারবেন — কোনো দৈনিক কাউন্টার শিফট ওপেন করা বা ম্যানেজার অ্যাপ্রুভালের প্রয়োজন হবে না।',
    '২। Large / Team Pharmacy মোড সিলেক্ট করলে Branch Manager, Pharmacist, Salesman ও Cashier রোল, কাউন্টার কিউ, শিফট রিকনসিলিয়েশন এবং মাল্টি-ব্রাঞ্চ কন্ট্রোল সক্রিয় হবে।',
    '৩। ফার্মেসির বৈধ DGDA / Drug License নম্বর ও শহরের নাম প্রস্তুত রাখুন, যা ইনভয়েস ও থার্মাল রসিদে প্রিন্ট হবে।',
    '৪। FEFO (First-Expired, First-Out) অ্যালার্ট দিন সেট করলে মেয়াদোত্তীর্ণ হওয়ার আগেই স্টক সতর্কবার্তা পাবেন।',
    '৫। এখানে নির্বাচিত সব সেটিংস ও পজ করা স্টাফ রোল পরবর্তীতে যেকোনো সময় Business Settings বা Role & Permissions থেকে পরিবর্তন করা যাবে।',
];

const STEPS = [
    { step: 1, label: 'ব্যবসার ধরন' },
    { step: 2, label: 'স্টাফ রোল' },
    { step: 3, label: 'ফার্মেসির তথ্য' },
    { step: 4, label: 'ওয়ার্কফ্লো ও সাবমিট' },
];

export const BrtaOnboardingPortal: React.FC<BrtaOnboardingPortalProps> = ({
    tenantName = 'Pharmacy Workspace',
    ownerName,
    initialMode = 'standard',
    initialLicenseNumber = '',
    initialCity = '',
    initialAlertDays = '30',
}) => {
    // step 0 = Prerequisites (Screenshot 1), steps 1..3 = Stepper Form (Screenshot 2)
    const [step, setStep] = useState<number>(0);
    const [businessSize, setBusinessSize] = useState<'small' | 'large'>(
        initialMode === 'simple' ? 'small' : 'large',
    );
    const [licenseNumber, setLicenseNumber] = useState(initialLicenseNumber ?? '');
    const [city, setCity] = useState(initialCity ?? '');
    const [alertDays, setAlertDays] = useState(initialAlertDays ?? '');
    const [selectedFeatures, setSelectedFeatures] = useState<string[]>(
        initialMode === 'simple' ? SMALL_DEFAULTS : LARGE_DEFAULTS,
    );
    const [selectedRoles, setSelectedRoles] = useState<string[]>(
        initialMode === 'simple' ? SMALL_DEFAULT_ROLES : LARGE_DEFAULT_ROLES,
    );
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const handleSelectSize = (size: 'small' | 'large') => {
        setBusinessSize(size);
        setSelectedFeatures(size === 'small' ? SMALL_DEFAULTS : LARGE_DEFAULTS);
        setSelectedRoles(size === 'small' ? SMALL_DEFAULT_ROLES : LARGE_DEFAULT_ROLES);
    };

    const toggleFeature = (key: string) => {
        setSelectedFeatures((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        );
    };

    const toggleRole = (slug: string) => {
        setSelectedRoles((prev) =>
            prev.includes(slug) ? prev.filter((r) => r !== slug) : [...prev, slug],
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (step < 4) {
            setStep((s) => s + 1);
            return;
        }
        setSubmitting(true);
        setSubmitError(null);
        const safeAlertDays = Math.min(180, Math.max(7, Number(alertDays) || 30));
        router.post(
            '/onboarding/setup',
            {
                business_size: businessSize,
                active_roles: selectedRoles,
                features: selectedFeatures,
                license_number: licenseNumber || null,
                city: city || null,
                low_stock_alert_days: safeAlertDays,
            },
            {
                preserveScroll: true,
                onError: (errors) => {
                    const messages = Object.values(errors).flat().filter(Boolean);
                    setSubmitError(
                        messages.length > 0
                            ? messages.join(' ')
                            : 'Failed to save workspace setup. Please check your inputs.',
                    );
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const handleSkip = () => {
        setSubmitting(true);
        setSubmitError(null);
        router.post(
            '/onboarding/setup',
            { skip: true },
            {
                preserveScroll: true,
                onError: (errors) => {
                    const messages = Object.values(errors).flat().filter(Boolean);
                    setSubmitError(
                        messages.length > 0
                            ? messages.join(' ')
                            : 'Failed to skip workspace setup. Please try again.',
                    );
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    return (
        <div className="min-h-screen bg-[#F3F4F6] text-slate-800 flex flex-col">
            {/* Top BRTA-Style Portal Header Bar */}
            <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                        <BrandLogo size="sm" />
                        <span className="text-xl sm:text-2xl font-normal text-[#0E5F3F] tracking-tight">
                            ফার্মেসি সেবা বাতায়ন
                        </span>
                    </div>
                    <div className="text-right text-xs leading-snug">
                        <div className="font-semibold text-[#7E3AF2]">
                            {tenantName}
                        </div>
                        <div className="text-slate-500">
                            {ownerName ? `Owner: ${ownerName}` : 'Workspace Setup Portal'}
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Portal Container */}
            <main className="flex-1 px-4 sm:px-8 py-5">
                <div className="max-w-6xl mx-auto">
                    {step === 0 ? (
                        /* Screen 0: Prerequisites (Screenshot 1) */
                        <div className="bg-white rounded-[4px] p-5 shadow-none space-y-4">
                            <div className="border-b border-slate-200 pb-2">
                                <h1 className="text-[14px] font-semibold text-slate-700">
                                    ফার্মেসি ওয়ার্কস্পেস সেটআপের পূর্বশর্ত
                                </h1>
                            </div>

                            <div className="space-y-2 text-[13px] text-slate-700 leading-relaxed pl-2">
                                {PREREQUISITES.map((line, idx) => (
                                    <p key={idx}>{line}</p>
                                ))}
                            </div>

                            <div className="flex items-center justify-between pt-3">
                                <button
                                    type="button"
                                    onClick={handleSkip}
                                    disabled={submitting}
                                    className="text-xs text-slate-500 hover:text-slate-700 underline cursor-pointer"
                                >
                                    এখন স্কিপ করুন (Skip)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-[2px] bg-[#20B486] hover:bg-[#199970] text-white shadow-2xs cursor-pointer transition-colors"
                                >
                                    <Check className="w-3.5 h-3.5" />
                                    আমি সম্মত
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* Screen 1..3: Multi-Step Form (Screenshot 2) */
                        <div className="space-y-3">
                            <h1 className="text-[18px] font-normal text-[#0E5F3F]">
                                ফার্মেসি ওয়ার্কস্পেস কনফিগারেশন
                            </h1>

                            <form
                                onSubmit={handleSubmit}
                                className="bg-white rounded-[4px] p-5 sm:p-6 shadow-none space-y-5"
                            >
                                {/* Horizontal Numbered Stepper */}
                                <div className="max-w-3xl mx-auto pt-1 pb-2">
                                    <div className="flex items-center justify-between">
                                        {STEPS.map((s, idx) => {
                                            const isActive = step === s.step;
                                            const isDone = step > s.step;
                                            return (
                                                <React.Fragment key={s.step}>
                                                    <button
                                                        type="button"
                                                        onClick={() => setStep(s.step)}
                                                        className="flex flex-col items-center gap-1.5 cursor-pointer"
                                                    >
                                                        <span
                                                            className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                                                                isActive
                                                                    ? 'bg-[#2C3E50] text-white'
                                                                    : isDone
                                                                      ? 'bg-[#0E5F3F] text-white'
                                                                      : 'bg-[#CBD5E1] text-white'
                                                            }`}
                                                        >
                                                            {s.step}
                                                        </span>
                                                        <span
                                                            className={`text-[12px] whitespace-nowrap ${
                                                                isActive
                                                                    ? 'text-slate-800 font-semibold'
                                                                    : 'text-slate-500'
                                                            }`}
                                                        >
                                                            {s.label}
                                                        </span>
                                                    </button>
                                                    {idx < STEPS.length - 1 && (
                                                        <div
                                                            className={`flex-1 h-[2px] mx-3 -mt-5 ${
                                                                step > s.step
                                                                    ? 'bg-[#0E5F3F]'
                                                                    : 'bg-[#CBD5E1]'
                                                            }`}
                                                        />
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Inner Bordered Panel */}
                                <div className="border border-slate-200 rounded-[2px] p-4 sm:p-5 space-y-4">
                                    <div className="border-b border-[#BCE8F1] pb-2 flex items-center justify-between">
                                        <h2 className="text-[14px] font-semibold text-[#0E5F3F]">
                                            {step === 1 && '১. আপনার ফার্মেসির ধরন কোনটি? (Business Scale)'}
                                            {step === 2 && '২. কোন কোন ফার্মেসি রোল চালু (Active) থাকবে?'}
                                            {step === 3 && '৩. ফার্মেসির প্রাথমিক তথ্য (Pharmacy Profile)'}
                                            {step === 4 && '৪. কোন কোন ওয়ার্কফ্লো চালু রাখতে চান?'}
                                        </h2>
                                        {step === 2 && (
                                            <span className="text-[11px] text-[#0E5F3F] font-semibold">
                                                {selectedRoles.length} / {ROLE_OPTIONS.length} Active (+ Owner)
                                            </span>
                                        )}
                                        {step === 4 && (
                                            <span className="text-[11px] text-[#0E5F3F] font-semibold">
                                                {selectedFeatures.length} Selected
                                            </span>
                                        )}
                                    </div>

                                    {step === 1 && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <button
                                                type="button"
                                                onClick={() => handleSelectSize('small')}
                                                className={`p-4 rounded-[2px] border text-left transition-all cursor-pointer ${
                                                    businessSize === 'small'
                                                        ? 'border-[#0E5F3F] bg-[#EAF5F0]/70 ring-1 ring-[#0E5F3F]'
                                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                                                        <Store className="w-4 h-4 text-[#0E5F3F]" />
                                                        Small / Solo Pharmacy
                                                    </span>
                                                    {businessSize === 'small' && (
                                                        <Check className="w-4 h-4 text-[#0E5F3F]" />
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-600 leading-relaxed">
                                                    ছোট দোকান (১–২ জন): Owner ও Admin সরাসরি POS বিলিং, স্টক ও হিসাব পরিচালনা করবেন। শিফট/কাউন্টার লক থাকবে না এবং অতিরিক্ত স্টাফ রোল পজ থাকবে।
                                                </p>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleSelectSize('large')}
                                                className={`p-4 rounded-[2px] border text-left transition-all cursor-pointer ${
                                                    businessSize === 'large'
                                                        ? 'border-[#0E5F3F] bg-[#EAF5F0]/70 ring-1 ring-[#0E5F3F]'
                                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                                                        <Building2 className="w-4 h-4 text-[#0E5F3F]" />
                                                        Large / Team Pharmacy
                                                    </span>
                                                    {businessSize === 'large' && (
                                                        <Check className="w-4 h-4 text-[#0E5F3F]" />
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-600 leading-relaxed">
                                                    বড় / চেইন ফার্মেসি: আলাদা Cashier, Salesman, Pharmacist ও Branch Manager রোল, কাউন্টার শিফট, অ্যাপ্রুভাল এবং মাল্টি-ব্রাঞ্চ সুবিধা চালু থাকবে।
                                                </p>
                                            </button>
                                        </div>
                                    )}

                                    {step === 2 && (
                                        <div className="space-y-2.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="text-xs text-slate-500">
                                                    {businessSize === 'small'
                                                        ? 'Small Pharmacy-এর জন্য শুধু Admin (Co-Admin) চালু রাখা Recommended — বাকিগুলো Paused থাকবে।'
                                                        : 'Large / Team Pharmacy-এর জন্য সব স্টাফ রোল চালু রাখা Recommended।'}
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedRoles(
                                                            businessSize === 'small'
                                                                ? SMALL_DEFAULT_ROLES
                                                                : LARGE_DEFAULT_ROLES,
                                                        )
                                                    }
                                                    className="text-[11px] font-semibold text-[#0E5F3F] hover:underline cursor-pointer shrink-0"
                                                >
                                                    Reset to Recommended
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                                {ROLE_OPTIONS.map((roleOpt) => {
                                                    const checked = selectedRoles.includes(roleOpt.slug);
                                                    const isRecommended = (
                                                        businessSize === 'small'
                                                            ? SMALL_DEFAULT_ROLES
                                                            : LARGE_DEFAULT_ROLES
                                                    ).includes(roleOpt.slug);
                                                    return (
                                                        <label
                                                            key={roleOpt.slug}
                                                            className={`flex items-start gap-2.5 p-3 rounded-[2px] border cursor-pointer transition-colors ${
                                                                checked
                                                                    ? 'border-[#0E5F3F]/50 bg-[#EAF5F0]/60'
                                                                    : 'border-slate-200 bg-slate-50/50 opacity-75'
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => toggleRole(roleOpt.slug)}
                                                                className="mt-0.5 h-3.5 w-3.5 rounded-[2px] border-slate-300 text-[#0E5F3F] focus:ring-[#0E5F3F]"
                                                            />
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center justify-between gap-1.5">
                                                                    <span className="text-xs font-semibold text-slate-800 truncate">
                                                                        {roleOpt.label}
                                                                    </span>
                                                                    {isRecommended && (
                                                                        <span className="inline-flex items-center justify-center h-[18px] px-1.5 text-[9.5px] font-bold leading-none rounded-[2px] bg-[#0E5F3F] text-white shrink-0">
                                                                            Recommended
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="text-[11px] text-slate-500 leading-tight mt-0.5">
                                                                    {roleOpt.desc}
                                                                </div>
                                                            </div>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {step === 3 && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3.5 py-2">
                                            <div className="flex items-center gap-3">
                                                <label className="w-40 text-right text-xs font-bold text-slate-700 shrink-0">
                                                    ব্যবসার ধরন
                                                </label>
                                                <input
                                                    type="text"
                                                    readOnly
                                                    value={
                                                        businessSize === 'small'
                                                            ? 'Small / Solo Pharmacy'
                                                            : 'Large / Team Pharmacy'
                                                    }
                                                    className="flex-1 h-8 px-2.5 text-xs bg-[#EEEEEE] border border-slate-300 rounded-[2px] text-slate-700"
                                                />
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <label className="w-40 text-right text-xs font-bold text-slate-700 shrink-0">
                                                    DGDA লাইসেন্স নম্বর
                                                </label>
                                                <input
                                                    type="text"
                                                    value={licenseNumber}
                                                    onChange={(e) => setLicenseNumber(e.target.value)}
                                                    placeholder="e.g. DC-12345"
                                                    className="flex-1 h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-[2px] text-slate-800 focus:outline-none focus:border-[#0E5F3F]"
                                                />
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <label className="w-40 text-right text-xs font-bold text-slate-700 shrink-0">
                                                    শহর / এলাকা
                                                </label>
                                                <input
                                                    type="text"
                                                    value={city}
                                                    onChange={(e) => setCity(e.target.value)}
                                                    placeholder="e.g. Dhaka"
                                                    className="flex-1 h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-[2px] text-slate-800 focus:outline-none focus:border-[#0E5F3F]"
                                                />
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <label className="w-40 text-right text-xs font-bold text-slate-700 shrink-0">
                                                    FEFO অ্যালার্ট (দিন)
                                                </label>
                                                <input
                                                    type="number"
                                                    min={7}
                                                    max={180}
                                                    value={alertDays}
                                                    onChange={(e) => setAlertDays(e.target.value)}
                                                    placeholder="e.g. 30"
                                                    className="flex-1 h-8 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-[2px] text-slate-800 focus:outline-none focus:border-[#0E5F3F]"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {step === 4 && (
                                        <div className="space-y-2.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="text-xs text-slate-500">
                                                    {businessSize === 'small'
                                                        ? 'Small Pharmacy-এর জন্য Direct POS, Due Ledger এবং FEFO Expiry Recommended।'
                                                        : 'Large / Team Pharmacy-এর জন্য সব ওয়ার্কফ্লো চালু রাখা Recommended।'}
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedFeatures(
                                                            businessSize === 'small'
                                                                ? SMALL_DEFAULTS
                                                                : LARGE_DEFAULTS,
                                                        )
                                                    }
                                                    className="text-[11px] font-semibold text-[#0E5F3F] hover:underline cursor-pointer shrink-0"
                                                >
                                                    Reset to Recommended
                                                </button>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                {WORKFLOW_OPTIONS.map((opt) => {
                                                    const checked = selectedFeatures.includes(opt.key);
                                                    const isRecommended = (
                                                        businessSize === 'small'
                                                            ? SMALL_DEFAULTS
                                                            : LARGE_DEFAULTS
                                                    ).includes(opt.key);
                                                    return (
                                                        <label
                                                            key={opt.key}
                                                            className={`flex items-start gap-2.5 p-2.5 rounded-[2px] border cursor-pointer transition-colors ${
                                                                checked
                                                                    ? 'border-[#0E5F3F]/40 bg-[#EAF5F0]/50'
                                                                    : 'border-slate-200 bg-slate-50/40'
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => toggleFeature(opt.key)}
                                                                className="mt-0.5 h-3.5 w-3.5 rounded-[2px] border-slate-300 text-[#0E5F3F] focus:ring-[#0E5F3F]"
                                                            />
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center justify-between gap-1.5">
                                                                    <span className="text-xs font-semibold text-slate-800 truncate">
                                                                        {opt.label}
                                                                    </span>
                                                                    {isRecommended && (
                                                                        <span className="inline-flex items-center justify-center h-[18px] px-1.5 text-[9.5px] font-bold leading-none rounded-[2px] bg-[#0E5F3F] text-white shrink-0">
                                                                            Recommended
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="text-[11px] text-slate-500 leading-tight mt-0.5">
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

                                {submitError && (
                                    <div className="rounded-[2px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                                        {submitError}
                                    </div>
                                )}

                                {/* BRTA Footer Buttons */}
                                <div className="flex items-center justify-between pt-1">
                                    <button
                                        type="button"
                                        onClick={handleSkip}
                                        disabled={submitting}
                                        className="text-xs text-slate-500 hover:text-slate-700 underline cursor-pointer"
                                    >
                                        Skip Setup
                                    </button>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setStep((s) => Math.max(0, s - 1))}
                                            className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded-[2px] bg-[#6EA3D0] hover:bg-[#337AB7] text-white cursor-pointer transition-colors"
                                        >
                                            <ChevronLeft className="w-3.5 h-3.5" />
                                            Previous
                                        </button>

                                        {step < 4 ? (
                                            <button
                                                type="button"
                                                onClick={() => setStep((s) => Math.min(4, s + 1))}
                                                className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] text-white cursor-pointer transition-colors"
                                            >
                                                Next
                                                <ChevronRight className="w-3.5 h-3.5" />
                                            </button>
                                        ) : (
                                            <button
                                                type="submit"
                                                disabled={submitting}
                                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-[2px] bg-[#0E5F3F] hover:bg-[#09472E] disabled:opacity-60 disabled:cursor-not-allowed text-white cursor-pointer transition-colors"
                                            >
                                                <Save className="w-3.5 h-3.5" />
                                                {submitting ? 'Saving...' : 'Submit'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

