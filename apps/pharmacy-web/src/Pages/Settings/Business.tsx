import React, { useState } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';
import {
    Building2,
    CheckCircle2,
    ExternalLink,
    Globe,
    Save,
    Settings,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import { StatusDot } from '@/Components/ui/StatusDot';
import { Button } from '@/Components/ui/Button';
import { Input } from '@/Components/ui/Input';
import { Select } from '@/Components/ui/Select';
import { Textarea } from '@/Components/ui/Textarea';
import { BrtaField, BrtaFormFooter, BrtaFormGrid, brtaInputClass, brtaTextareaClass } from '@/Components/ui/BrtaForm';
import { CurrentTenant, PlanSummary, SharedPageProps } from '@/types';
import { formatCurrency } from '@/lib/format';

interface BusinessSettingsProps {
    business: CurrentTenant & {
        active_subscription?: {
            status?: string;
            plan?: PlanSummary | null;
        } | null;
    };
    plans: PlanSummary[];
}

const currencyOptions = [
    { id: 'BDT', value: 'BDT', name: 'BDT (৳)' },
    { id: 'USD', value: 'USD', name: 'USD ($)' },
    { id: 'EUR', value: 'EUR', name: 'EUR (€)' },
    { id: 'GBP', value: 'GBP', name: 'GBP (£)' },
];

const timezoneOptions = [
    { id: 'Asia/Dhaka', value: 'Asia/Dhaka', name: 'Asia/Dhaka (UTC+6)' },
    { id: 'UTC', value: 'UTC', name: 'UTC (Coordinated Universal Time)' },
    {
        id: 'Asia/Singapore',
        value: 'Asia/Singapore',
        name: 'Asia/Singapore (UTC+8)',
    },
    { id: 'Europe/London', value: 'Europe/London', name: 'Europe/London' },
    {
        id: 'America/New_York',
        value: 'America/New_York',
        name: 'America/New_York',
    },
];

export default function BusinessSettings({
    business,
    plans,
}: BusinessSettingsProps) {
    const { tenant } = usePage<SharedPageProps>().props;
    const activePlan =
        business.active_subscription?.plan ?? tenant?.currentTenant?.plan;

    const { data, setData, put, processing, errors } = useForm({
        name: business.name ?? '',
        license_number: business.license_number ?? '',
        tax_id: business.tax_id ?? '',
        email: business.email ?? '',
        phone: business.phone ?? '',
        address: business.address ?? '',
        city: business.city ?? '',
        currency_code: business.currency_code ?? 'BDT',
        timezone: business.timezone ?? 'Asia/Dhaka',
        low_stock_alert_days: String(
            (business.settings?.low_stock_alert_days as number | undefined) ??
                30
        ),
        operation_mode:
            (business.settings?.operation_mode as 'standard' | 'simple' | undefined) ??
            'standard',
    });

    const [activeTab, setActiveTab] = useState<'organization' | 'operations' | 'subscription'>('organization');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put(route('settings.business.update'), { preserveScroll: true });
    };

    return (
        <AppLayout
            title="Business Tenant Settings"
            subtitle={`Configure legal profile, FEFO threshold, and currency for ${business.name}`}
        >
            <div className="space-y-4 w-full">
                {/* Clean Underline Tabs */}
                <div className="flex flex-wrap items-center gap-6 border-b border-[#E2E8F0] dark:border-slate-800" role="tablist">
                    {[
                        { id: 'organization' as const, label: 'Organization & Legal', icon: Building2 },
                        { id: 'operations' as const, label: 'Operations & Preferences', icon: Settings },
                        { id: 'subscription' as const, label: 'Subscription & Plan', icon: ShieldCheck },
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveTab(tab.id)}
                                className={`inline-flex items-center gap-1.5 pb-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap -mb-px ${
                                    isActive
                                        ? 'border-[#0E5F3F] text-[#0E5F3F] dark:border-emerald-400 dark:text-emerald-400'
                                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {activeTab !== 'subscription' ? (
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Settings className="h-4 w-4 text-[#0E5F3F]" />
                                <CardTitle>
                                    {activeTab === 'organization'
                                        ? 'Organization & Compliance'
                                        : 'Operations & Preferences'}
                                </CardTitle>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-xs">
                                {business.domain && (
                                    <a
                                        href={business.domain_url ?? '#'}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 tabular-nums text-[#0E5F3F] hover:underline"
                                    >
                                        <Globe className="h-3 w-3" />
                                        {business.domain}
                                        <ExternalLink className="h-3 w-3" />
                                    </a>
                                )}
                                <span className="tabular-nums text-slate-500">
                                    {business.slug}
                                </span>
                            </div>
                        </CardHeader>

                        <CardContent className="p-0">
                            <form onSubmit={handleSubmit}>
                                <div className="p-5 space-y-4">
                                    {activeTab === 'organization' && (
                                        <>
                                            <BrtaFormGrid>
                                                <BrtaField label="Business Name" required error={errors.name}>
                                                    <input
                                                        required
                                                        value={data.name}
                                                        onChange={(e) => setData('name', e.target.value)}
                                                        className={brtaInputClass}
                                                    />
                                                </BrtaField>
                                                <BrtaField label="Drug License No." error={errors.license_number}>
                                                    <input
                                                        value={data.license_number}
                                                        onChange={(e) => setData('license_number', e.target.value)}
                                                        className={brtaInputClass}
                                                    />
                                                </BrtaField>
                                                <BrtaField label="Tax / VAT ID" error={errors.tax_id}>
                                                    <input
                                                        value={data.tax_id}
                                                        onChange={(e) => setData('tax_id', e.target.value)}
                                                        className={brtaInputClass}
                                                    />
                                                </BrtaField>
                                                <BrtaField label="Work Email" error={errors.email}>
                                                    <input
                                                        type="email"
                                                        value={data.email}
                                                        onChange={(e) => setData('email', e.target.value)}
                                                        className={brtaInputClass}
                                                    />
                                                </BrtaField>
                                                <BrtaField label="Support Phone" error={errors.phone}>
                                                    <input
                                                        value={data.phone}
                                                        onChange={(e) => setData('phone', e.target.value)}
                                                        className={brtaInputClass}
                                                    />
                                                </BrtaField>
                                                <BrtaField label="City" error={errors.city}>
                                                    <input
                                                        value={data.city}
                                                        onChange={(e) => setData('city', e.target.value)}
                                                        className={brtaInputClass}
                                                    />
                                                </BrtaField>
                                            </BrtaFormGrid>
                                            <BrtaField label="Registered Address" alignTop error={errors.address}>
                                                <textarea
                                                    rows={2}
                                                    value={data.address}
                                                    onChange={(e) => setData('address', e.target.value)}
                                                    className={brtaTextareaClass}
                                                />
                                            </BrtaField>
                                        </>
                                    )}

                                    {activeTab === 'operations' && (
                                        <BrtaFormGrid>
                                            <BrtaField label="Currency" required error={errors.currency_code}>
                                                <Select
                                                    required
                                                    value={data.currency_code}
                                                    options={currencyOptions}
                                                    onChange={(e) => setData('currency_code', String(e.target.value))}
                                                />
                                            </BrtaField>
                                            <BrtaField label="Timezone" required error={errors.timezone}>
                                                <Select
                                                    required
                                                    value={data.timezone}
                                                    options={timezoneOptions}
                                                    onChange={(e) => setData('timezone', String(e.target.value))}
                                                />
                                            </BrtaField>
                                            <BrtaField label="FEFO Alert (Days)" required error={errors.low_stock_alert_days}>
                                                <input
                                                    type="number"
                                                    min={7}
                                                    max={180}
                                                    required
                                                    value={data.low_stock_alert_days}
                                                    onChange={(e) => setData('low_stock_alert_days', e.target.value)}
                                                    className={`${brtaInputClass} font-mono`}
                                                />
                                            </BrtaField>
                                            <BrtaField
                                                label="Business Scale & Mode"
                                                error={errors.operation_mode}
                                                hint="Switching to Large unlocks Counters, Shifts, Approvals, Branches & Role Matrix in the sidebar."
                                            >
                                                <div className="flex items-center gap-2">
                                                    <Select
                                                        value={data.operation_mode}
                                                        options={[
                                                            {
                                                                id: 'simple',
                                                                value: 'simple',
                                                                name: 'Small Business (Simple Direct Billing)',
                                                            },
                                                            {
                                                                id: 'standard',
                                                                value: 'standard',
                                                                name: 'Large / Team Business (Full Operations)',
                                                            },
                                                        ]}
                                                        onChange={(e) =>
                                                            setData(
                                                                'operation_mode',
                                                                (e.target.value === 'simple'
                                                                    ? 'simple'
                                                                    : 'standard') as 'standard' | 'simple'
                                                            )
                                                        }
                                                    />
                                                    <Link
                                                        href={route('onboarding.show')}
                                                        className="h-9 px-2.5 shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold rounded-[2px] border border-[#0E5F3F]/30 bg-[#EAF5F0] text-[#0E5F3F] hover:bg-[#0E5F3F] hover:text-white transition-colors cursor-pointer"
                                                        title="Open Guided Setup Wizard"
                                                    >
                                                        <Sparkles className="w-3.5 h-3.5" />
                                                        Wizard
                                                    </Link>
                                                </div>
                                            </BrtaField>
                                        </BrtaFormGrid>
                                    )}
                                </div>

                                {tenant?.canManageOrganization && (
                                    <BrtaFormFooter
                                        submitLabel="Save Business Settings"
                                        submitting={processing}
                                    />
                                )}
                            </form>
                        </CardContent>
                    </Card>
                ) : (
                    <Card>
                        <CardHeader>
                            <CardTitle>Active Subscription</CardTitle>
                            <span className="text-xs font-bold text-[#0E5F3F]">
                                {activePlan?.name ?? 'Growth'}
                            </span>
                        </CardHeader>
                        <CardContent className="space-y-3 text-xs">
                            <div className="rounded-[2px] border border-[#0E5F3F]/25 bg-[#EAF5F0]/70 dark:bg-[#0E5F3F]/10 p-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-900 dark:text-slate-100">
                                        Tenant Status
                                    </span>
                                    <StatusDot
                                        variant={
                                            business.status === 'active'
                                                ? 'emerald'
                                                : 'brand'
                                        }
                                        className="capitalize"
                                    >
                                        {business.status}
                                    </StatusDot>
                                </div>
                                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                                    UUID:{' '}
                                    <span className="tabular-nums">
                                        {business.uuid}
                                    </span>
                                </p>
                            </div>

                            <div className="space-y-2 pt-1">
                                {plans.map((plan) => {
                                    const isCurrent =
                                        plan.key === activePlan?.key;
                                    return (
                                        <div
                                            key={plan.key}
                                            className={`rounded-[2px] border p-3 transition-colors ${
                                                isCurrent
                                                    ? 'border-[#0E5F3F] bg-[#EAF5F0] dark:bg-[#0E5F3F]/5'
                                                    : 'border-slate-200 dark:border-slate-800'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-slate-900 dark:text-slate-100">
                                                    {plan.name}
                                                </span>
                                                <span className="font-bold text-slate-900 dark:text-slate-100">
                                                    {formatCurrency(
                                                        plan.monthly_price ?? 0,
                                                        'USD'
                                                    )}
                                                    /mo
                                                </span>
                                            </div>
                                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                                                {isCurrent && (
                                                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0E5F3F]" />
                                                )}
                                                <span>
                                                    {plan.max_pharmacies}{' '}
                                                    tenants · {plan.max_branches}{' '}
                                                    branches · {plan.max_users}{' '}
                                                    staff ·{' '}
                                                    {plan.max_medicines.toLocaleString()}{' '}
                                                    SKUs
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}

