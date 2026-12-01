import React, { useMemo, useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import {
    Activity,
    Copy,
    CreditCard,
    Edit,
    FileText,
    Plus,
    Power,
    RotateCcw,
    Sparkles,
    Trash2,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { StatusDot } from '@/Components/ui/StatusDot';
import { Button } from '@/Components/ui/Button';
import {
    BrtaField,
    BrtaFormGrid,
    BrtaFormModal,
    BrtaOptionItem,
    BrtaOptionStrip,
    brtaInputClass,
    brtaTextareaClass,
} from '@/Components/ui/BrtaForm';
import {
    DataTable,
    Column,
    EmptyState,
    TableActionMenu,
} from '@/Components/tables';
import { PlanModuleSummary, PlanSummary } from '@/types';
import { formatCurrency } from '@/lib/format';

interface AdminPlanRow extends PlanSummary {
    id: number;
    active_subscribers_count?: number;
}

interface AdminTenantOption {
    id: number;
    name: string;
    domain: string;
    owner?: { id: number; name: string; email: string } | null;
}

interface AdminQuotationRow {
    id: number;
    quotation_number: string;
    title: string;
    billing_cycle: 'monthly' | 'annual';
    base_price: string | number;
    discount_percent: string | number;
    yearly_free_months: number;
    final_price: string | number;
    currency_code: string;
    valid_until?: string | null;
    status: string;
    prospect_name?: string | null;
    prospect_email?: string | null;
    prospect_phone?: string | null;
    max_branches?: number | null;
    max_users?: number | null;
    requested_module_keys?: string[] | null;
    notes?: string | null;
    tenant?: { id: number; name: string; domain: string } | null;
    plan?: { id: number; name: string; key: string } | null;
    subscriber?: { id: number; name: string; email: string } | null;
}

interface AdminAiTokenCompany {
    id: number;
    name: string;
    slug: string;
    plan_name: string;
    owner_name: string;
    is_enabled: boolean;
    daily_token_limit: number | null;
    weekly_token_limit: number | null;
    monthly_token_limit: number | null;
    today_tokens: number;
    week_tokens: number;
    month_tokens: number;
    today_requests: number;
    week_requests: number;
}

interface AdminPlansProps {
    plans: AdminPlanRow[];
    modules: PlanModuleSummary[];
    tenants?: AdminTenantOption[];
    quotations?: AdminQuotationRow[];
    aiTokenCompanies?: AdminAiTokenCompany[];
    aiTokenTotals?: {
        today_tokens: number;
        week_tokens: number;
        month_tokens: number;
        enabled_companies: number;
        disabled_companies: number;
    };
}

const featureCategories = [
    { id: 'dispensing', value: 'dispensing', name: 'POS & Dispensing' },
    { id: 'inventory', value: 'inventory', name: 'Inventory & Batches' },
    { id: 'branches', value: 'branches', name: 'Branches & Locations' },
    { id: 'crm', value: 'crm', name: 'CRM & Patients' },
    { id: 'team', value: 'team', name: 'Team & RBAC' },
    { id: 'analytics', value: 'analytics', name: 'Reports & Analytics' },
    { id: 'compliance', value: 'compliance', name: 'Compliance & Audit' },
    { id: 'operations', value: 'operations', name: 'General Operations' },
];

export default function AdminPlans({
    plans,
    modules = [],
    tenants = [],
    quotations = [],
    aiTokenCompanies = [],
    aiTokenTotals = {
        today_tokens: 0,
        week_tokens: 0,
        month_tokens: 0,
        enabled_companies: 0,
        disabled_companies: 0,
    },
}: AdminPlansProps) {
    const [activeSectionTab, setActiveSectionTab] = useState<'plans' | 'quotations' | 'tokens'>('plans');
    const [showModal, setShowModal] = useState(false);
    const [showQuotationModal, setShowQuotationModal] = useState(false);
    const [showQuickFeature, setShowQuickFeature] = useState(false);
    const [editingPlan, setEditingPlan] = useState<AdminPlanRow | null>(null);
    const [modalLangTab, setModalLangTab] = useState<'en' | 'bn'>('en');

    const form = useForm<{
        name: string;
        name_bn: string;
        description: string;
        description_bn: string;
        monthly_price: string;
        annual_price: string;
        discount_percent: string;
        yearly_free_months: string;
        trial_days: string;
        max_pharmacies: string;
        max_branches: string;
        max_users: string;
        max_medicines: string;
        ai_daily_token_limit: string;
        ai_weekly_token_limit: string;
        ai_monthly_token_limit: string;
        features_text: string;
        features_bn_text: string;
        module_ids: number[];
        is_popular: boolean;
    }>({
        name: '',
        name_bn: '',
        description: '',
        description_bn: '',
        monthly_price: '499',
        annual_price: '4990',
        discount_percent: '0',
        yearly_free_months: '2',
        trial_days: '14',
        max_pharmacies: '1',
        max_branches: '1',
        max_users: '5',
        max_medicines: '1500',
        ai_daily_token_limit: '25000',
        ai_weekly_token_limit: '125000',
        ai_monthly_token_limit: '500000',
        features_text: '',
        features_bn_text: '',
        module_ids: [],
        is_popular: false,
    });

    const quickFeatureForm = useForm({
        name: '',
        description: '',
        category: 'operations',
        is_core: false,
    });

    const quotationForm = useForm({
        quotation_id: '',
        recipient_type: (tenants.length > 0 ? 'tenant' : 'prospect') as 'tenant' | 'prospect',
        tenant_id: tenants[0]?.id ? String(tenants[0].id) : '',
        prospect_name: '',
        prospect_email: '',
        prospect_phone: '',
        saas_plan_id: plans[0]?.id ? String(plans[0].id) : '',
        title: plans[0] ? `${plans[0].name} Custom Offer` : 'Custom Subscription Offer',
        billing_cycle: 'annual' as 'monthly' | 'annual',
        base_price: String(plans[0]?.annual_price ?? 4990),
        discount_percent: String(plans[0]?.discount_percent ?? 10),
        yearly_free_months: String(plans[0]?.yearly_free_months ?? 2),
        final_price: String(
            Math.round(
                Number(plans[0]?.annual_price ?? 4990) *
                    (1 - Number(plans[0]?.discount_percent ?? 10) / 100)
            )
        ),
        valid_until: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        notes: '',
    });

    const [copiedQuoteNo, setCopiedQuoteNo] = useState<string | null>(null);

    const openQuotationModal = () => {
        const defaultPlan = plans[0];
        const base = Number(defaultPlan?.annual_price ?? 4990);
        const disc = Number(defaultPlan?.discount_percent ?? 10);
        quotationForm.setData({
            quotation_id: '',
            recipient_type: tenants.length > 0 ? 'tenant' : 'prospect',
            tenant_id: tenants[0]?.id ? String(tenants[0].id) : '',
            prospect_name: '',
            prospect_email: '',
            prospect_phone: '',
            saas_plan_id: defaultPlan?.id ? String(defaultPlan.id) : '',
            title: defaultPlan ? `${defaultPlan.name} Custom Offer` : 'Custom Subscription Offer',
            billing_cycle: 'annual',
            base_price: String(base),
            discount_percent: String(disc),
            yearly_free_months: String(defaultPlan?.yearly_free_months ?? 2),
            final_price: String(Math.round(base * (1 - disc / 100))),
            valid_until: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
            notes: '',
        });
        setShowQuotationModal(true);
    };

    const openPrepareQuote = (q: AdminQuotationRow) => {
        const defaultPlan = plans.find((p) => p.id === q.plan?.id) ?? plans[0];
        const base = Number(
            q.billing_cycle === 'annual'
                ? defaultPlan?.annual_price ?? 4990
                : defaultPlan?.monthly_price ?? 499
        );
        const disc = Number(defaultPlan?.discount_percent ?? 10);
        quotationForm.setData({
            quotation_id: String(q.id),
            recipient_type: q.tenant ? 'tenant' : 'prospect',
            tenant_id: q.tenant?.id ? String(q.tenant.id) : '',
            prospect_name: q.prospect_name ?? '',
            prospect_email: q.prospect_email ?? q.subscriber?.email ?? '',
            prospect_phone: q.prospect_phone ?? '',
            saas_plan_id: defaultPlan?.id ? String(defaultPlan.id) : '',
            title: q.title,
            billing_cycle: q.billing_cycle,
            base_price: String(base),
            discount_percent: String(disc),
            yearly_free_months: String(defaultPlan?.yearly_free_months ?? 2),
            final_price: String(Math.round(base * (1 - disc / 100))),
            valid_until: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
            notes: q.notes ?? '',
        });
        setShowQuotationModal(true);
    };

    const handleQuotationSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        quotationForm.post(route('admin.quotations.store'), {
            preserveScroll: true,
            onSuccess: () => setShowQuotationModal(false),
        });
    };

    const openCreate = () => {
        setEditingPlan(null);
        setShowQuickFeature(false);
        setModalLangTab('en');
        form.setData({
            name: '',
            name_bn: '',
            description: '',
            description_bn: '',
            monthly_price: '499',
            annual_price: '4990',
            discount_percent: '0',
            yearly_free_months: '2',
            trial_days: '14',
            max_pharmacies: '1',
            max_branches: '1',
            max_users: '5',
            max_medicines: '1500',
            ai_daily_token_limit: '25000',
            ai_weekly_token_limit: '125000',
            ai_monthly_token_limit: '500000',
            features_text: '',
            features_bn_text: '',
            module_ids: modules
                .filter((m) => m.is_active !== false && !m.is_core)
                .map((m) => m.id),
            is_popular: false,
        });
        setShowModal(true);
    };

    const openEdit = (plan: AdminPlanRow) => {
        setEditingPlan(plan);
        setShowQuickFeature(false);
        setModalLangTab('en');
        form.setData({
            name: plan.name,
            name_bn: plan.name_bn ?? '',
            description: plan.description ?? '',
            description_bn: plan.description_bn ?? '',
            monthly_price: String(plan.monthly_price ?? 0),
            annual_price: String(plan.annual_price ?? 0),
            discount_percent: String(plan.discount_percent ?? 0),
            yearly_free_months: String(plan.yearly_free_months ?? 2),
            trial_days: String(plan.trial_days ?? 14),
            max_pharmacies: String(plan.max_pharmacies),
            max_branches: String(plan.max_branches),
            max_users: String(plan.max_users),
            max_medicines: String(plan.max_medicines),
            ai_daily_token_limit: String(plan.ai_daily_token_limit ?? 50000),
            ai_weekly_token_limit: String(plan.ai_weekly_token_limit ?? 250000),
            ai_monthly_token_limit: String(plan.ai_monthly_token_limit ?? 1000000),
            features_text: (plan.features ?? []).join('\n'),
            features_bn_text: (plan.features_bn ?? []).join('\n'),
            module_ids: (plan.modules ?? []).map((m) => m.id),
            is_popular: Boolean(plan.is_popular),
        });
        setShowModal(true);
    };

    const toggleModuleId = (moduleId: number) => {
        const current = form.data.module_ids;
        if (current.includes(moduleId)) {
            form.setData(
                'module_ids',
                current.filter((id) => id !== moduleId)
            );
        } else {
            form.setData('module_ids', [...current, moduleId]);
        }
    };

    const handleQuickFeatureCreate = (e: React.FormEvent) => {
        e.preventDefault();
        quickFeatureForm.post(route('admin.features.store'), {
            preserveState: true,
            preserveScroll: true,
            onSuccess: () => {
                quickFeatureForm.reset();
                setShowQuickFeature(false);
            },
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingPlan) {
            form.put(route('admin.plans.update', editingPlan.id), {
                onSuccess: () => setShowModal(false),
            });
        } else {
            form.post(route('admin.plans.store'), {
                onSuccess: () => setShowModal(false),
            });
        }
    };

    const togglePlan = (plan: AdminPlanRow) => {
        router.patch(
            route('admin.plans.toggle', plan.id),
            {},
            { preserveScroll: true }
        );
    };

    const columns: Column<AdminPlanRow>[] = useMemo(
        () => [
            {
                id: 'name',
                label: 'Plan',
                sortable: true,
                render: (row) => (
                    <div
                        className="flex flex-col gap-0.5"
                        title={row.description ?? ''}
                    >
                        <div className="flex items-center gap-2 whitespace-nowrap">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {row.name}
                            </span>
                            {row.is_popular && (
                                <StatusDot variant="brand">Popular</StatusDot>
                            )}
                        </div>
                        {row.name_bn && (
                            <span className="text-[11px] font-medium text-[#0E5F3F] dark:text-[#ff7450]">
                                {row.name_bn}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                id: 'monthly_price',
                label: 'Pricing',
                sortable: true,
                render: (row) => {
                    const currency = row.currency_code ?? 'BDT';
                    const discount = Number(row.discount_percent ?? 0);
                    const freeMonths = Number(row.yearly_free_months ?? 0);
                    const monthly = Number(row.monthly_price ?? 0);
                    const effectiveMonthly =
                        discount > 0 ? Math.round(monthly * (1 - discount / 100)) : monthly;

                    return (
                        <div className="flex flex-col gap-0.5 text-[12px] whitespace-nowrap">
                            <div>
                                <strong className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {formatCurrency(effectiveMonthly, currency)}/mo
                                </strong>
                                {discount > 0 && (
                                    <span className="ml-1.5 text-[11px] text-slate-400 line-through tabular-nums">
                                        {formatCurrency(monthly, currency)}
                                    </span>
                                )}
                                <span className="text-[11px] text-slate-400">
                                    {' '}
                                    · {formatCurrency(row.annual_price ?? 0, currency)}/yr ·{' '}
                                    {row.trial_days ?? 14}d
                                </span>
                            </div>
                            {(discount > 0 || freeMonths > 0) && (
                                <div className="flex items-center gap-1.5 text-[10.5px]">
                                    {discount > 0 && (
                                        <span className="rounded-[2px] bg-emerald-50 px-1.5 py-0.5 font-semibold text-[#0E5F3F] border border-[#0E5F3F]/20">
                                            {discount}% OFF
                                        </span>
                                    )}
                                    {freeMonths > 0 && (
                                        <span className="rounded-[2px] bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-700 border border-amber-200">
                                            {freeMonths}m Free Yearly
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                },
            },
            {
                id: 'max_pharmacies',
                label: 'Quotas (Tenants · Branches · Staff)',
                render: (row) => (
                    <span className="text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        <strong className="text-slate-900 dark:text-slate-100">
                            {row.max_pharmacies >= 999
                                ? 'Unlimited'
                                : row.max_pharmacies}
                        </strong>{' '}
                        tenants ·{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                            {row.max_branches >= 999
                                ? 'Unlimited'
                                : row.max_branches}
                        </strong>{' '}
                        branches ·{' '}
                        <strong className="text-slate-900 dark:text-slate-100">
                            {row.max_users}
                        </strong>{' '}
                        staff ·{' '}
                        <strong className="text-[#0E5F3F]">
                            {Math.round((row.ai_monthly_token_limit ?? 1000000) / 1000)}K
                        </strong>{' '}
                        AI/mo
                    </span>
                ),
            },
            {
                id: 'modules',
                label: 'Features',
                render: (row) => {
                    const names = (row.modules ?? [])
                        .map((mod) => mod.name)
                        .join(', ');
                    return names ? (
                        <span
                            className="block max-w-[220px] truncate text-[12px] text-slate-600 dark:text-slate-300"
                            title={names}
                        >
                            {names}
                        </span>
                    ) : (
                        <span className="text-[11px] text-slate-400">
                            Core only
                        </span>
                    );
                },
            },
            {
                id: 'active_subscribers_count',
                label: 'Subscribers',
                sortable: true,
                className: 'text-right',
                render: (row) => (
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                        {row.active_subscribers_count ?? 0}
                    </span>
                ),
            },
            {
                id: 'is_active',
                label: 'Status',
                render: (row) => (
                    <StatusDot variant={row.is_active ? 'emerald' : 'slate'}>
                        {row.is_active ? 'Active' : 'Disabled'}
                    </StatusDot>
                ),
            },
        ],
        []
    );

    return (
        <AppLayout
            title="SaaS Subscription Plans"
            subtitle="Super Admin — define pricing tiers, quotas, and attach platform features so Pharmacy Owners receive feature-wise access."
            actions={
                <div className="flex items-center gap-2">
                    <Link href={route('admin.features')}>
                        <Button size="md" variant="outline">
                            <Sparkles className="h-3.5 w-3.5" />
                            Add / Manage Features
                        </Button>
                    </Link>
                    <Button size="md" variant="outline" onClick={openQuotationModal}>
                        <FileText className="h-3.5 w-3.5" />
                        Send Custom Quotation
                    </Button>
                    <Button size="md" variant="primary" onClick={openCreate}>
                        <Plus className="h-3.5 w-3.5" />
                        Create Plan
                    </Button>
                </div>
            }
        >
            {/* Section Tabs */}
            <div className="mb-4 flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
                <button
                    type="button"
                    onClick={() => setActiveSectionTab('plans')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                        activeSectionTab === 'plans'
                            ? 'bg-[#0E5F3F] text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                >
                    <CreditCard className="h-3.5 w-3.5" />
                    Plans &amp; AI Quotas ({plans.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveSectionTab('quotations')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                        activeSectionTab === 'quotations'
                            ? 'bg-[#0E5F3F] text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                >
                    <FileText className="h-3.5 w-3.5" />
                    Custom Quotations ({quotations.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveSectionTab('tokens')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                        activeSectionTab === 'tokens'
                            ? 'bg-[#0E5F3F] text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                >
                    <Activity className="h-3.5 w-3.5" />
                    AI Token Usage ({aiTokenCompanies.length})
                </button>
            </div>

            {activeSectionTab === 'plans' && (
                <DataTable<AdminPlanRow>
                    data={plans}
                    columns={columns}
                    tableId="admin-plans-table"
                    selectable={false}
                    hideCheckbox
                    syncUrlParams={false}
                    searchPlaceholder="Search plan name..."
                    actions={(row) => (
                        <TableActionMenu
                            items={[
                                {
                                    key: 'edit',
                                    label: 'Edit & Assign Features',
                                    icon: <Edit className="h-3.5 w-3.5" />,
                                    onClick: () => openEdit(row),
                                },
                                {
                                    key: 'toggle',
                                    label: row.is_active
                                        ? 'Disable Plan'
                                        : 'Enable Plan',
                                    icon: <Power className="h-3.5 w-3.5" />,
                                    variant: row.is_active ? 'danger' : 'brand',
                                    onClick: () => togglePlan(row),
                                },
                            ]}
                        />
                    )}
                    emptyState={
                        <EmptyState
                            title="No subscription plans configured"
                            icon={CreditCard}
                        />
                    }
                />
            )}

            <BrtaFormModal
                open={showModal}
                onClose={() => setShowModal(false)}
                onSubmit={handleSubmit}
                title={
                    editingPlan
                        ? `Edit Plan & Features: ${editingPlan.name}`
                        : 'Create New SaaS Plan'
                }
                subtitle="Configure bilingual plan identity, pricing, quotas, and module privileges"
                icon={<CreditCard className="h-4 w-4" />}
                maxWidth="5xl"
                footerProps={{
                    submitLabel: editingPlan ? 'Save Plan & Sync Access' : 'Create Plan',
                    submitting: form.processing,
                }}
            >
                {/* Bilingual Plan Information Header/Tabs */}
                <div className="rounded-[2px] border border-[#CCCCCC] dark:border-slate-700 bg-[#F8FAF8] dark:bg-slate-900/40 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-slate-800 pb-2.5">
                        <div>
                            <p className="text-[13px] font-bold text-[#222222] dark:text-slate-100">
                                Plan Content & Identity (দ্বিভাষিক / Bilingual)
                            </p>
                            <p className="text-[11px] text-[#666666] dark:text-slate-400">
                                Manage plan title, description and feature bullet highlights in English and বাংলা.
                            </p>
                        </div>
                        <div className="inline-flex rounded-[2px] border border-[#CCCCCC] dark:border-slate-700 bg-white dark:bg-[#181d25] p-0.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => setModalLangTab('en')}
                                className={`px-3 py-1 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer ${
                                    modalLangTab === 'en'
                                        ? 'bg-[#0E5F3F] text-white'
                                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                                }`}
                            >
                                English
                            </button>
                            <button
                                type="button"
                                onClick={() => setModalLangTab('bn')}
                                className={`px-3 py-1 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer ${
                                    modalLangTab === 'bn'
                                        ? 'bg-[#0E5F3F] text-white'
                                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                                }`}
                            >
                                বাংলা (Bengali)
                            </button>
                        </div>
                    </div>

                    {modalLangTab === 'en' ? (
                        <BrtaFormGrid>
                            <BrtaField label="Plan Name (EN)" required error={form.errors.name}>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Starter Dispensary"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    className={brtaInputClass}
                                />
                            </BrtaField>
                            <BrtaField label="Description (EN)">
                                <input
                                    type="text"
                                    placeholder="Brief overview of who this plan is for..."
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                    className={brtaInputClass}
                                />
                            </BrtaField>
                        </BrtaFormGrid>
                    ) : (
                        <BrtaFormGrid>
                            <BrtaField label="প্ল্যানের নাম (বাংলা)" error={form.errors.name_bn}>
                                <input
                                    type="text"
                                    placeholder="যেমন: স্টার্টার ডিসপেনসারি"
                                    value={form.data.name_bn}
                                    onChange={(e) => form.setData('name_bn', e.target.value)}
                                    className={brtaInputClass}
                                />
                            </BrtaField>
                            <BrtaField label="প্ল্যানের বিবরণ (বাংলা)" error={form.errors.description_bn}>
                                <input
                                    type="text"
                                    placeholder="যেমন: একক ফার্মেসি ব্যবসা ও শাখার জন্য প্রয়োজনীয় পিওএস ও ইনভেন্টরি..."
                                    value={form.data.description_bn}
                                    onChange={(e) => form.setData('description_bn', e.target.value)}
                                    className={brtaInputClass}
                                />
                            </BrtaField>
                        </BrtaFormGrid>
                    )}
                </div>

                <BrtaFormGrid>
                    <BrtaField label="Monthly Price (৳)" required error={form.errors.monthly_price}>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            value={form.data.monthly_price}
                            onChange={(e) => form.setData('monthly_price', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Annual Price (৳)" required error={form.errors.annual_price}>
                        <div className="flex items-center gap-1.5">
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                required
                                value={form.data.annual_price}
                                onChange={(e) => form.setData('annual_price', e.target.value)}
                                className={`${brtaInputClass} font-mono`}
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    const m = parseFloat(form.data.monthly_price || '0') || 0;
                                    const fm = Math.max(0, Math.min(6, parseInt(form.data.yearly_free_months || '0', 10) || 0));
                                    form.setData('annual_price', String(Math.round(m * (12 - fm))));
                                }}
                                title="Calculate Annual = Monthly × (12 − Free Months)"
                                className="h-[34px] shrink-0 rounded-[2px] border border-[#0E5F3F]/30 bg-[#EAF5F0] px-2 text-[11px] font-semibold text-[#0E5F3F] hover:bg-[#d8ede3] cursor-pointer"
                            >
                                Auto
                            </button>
                        </div>
                    </BrtaField>
                    <BrtaField label="Discount (%)" error={form.errors.discount_percent}>
                        <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="95"
                            value={form.data.discount_percent}
                            onChange={(e) => form.setData('discount_percent', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Yearly Free Months" error={form.errors.yearly_free_months}>
                        <input
                            type="number"
                            min="0"
                            max="6"
                            value={form.data.yearly_free_months}
                            onChange={(e) => form.setData('yearly_free_months', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Trial Days" required>
                        <input
                            type="number"
                            min="0"
                            max="90"
                            required
                            value={form.data.trial_days}
                            onChange={(e) => form.setData('trial_days', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Max Tenants" required>
                        <input
                            type="number"
                            min="1"
                            required
                            value={form.data.max_pharmacies}
                            onChange={(e) => form.setData('max_pharmacies', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Max Branches" required>
                        <input
                            type="number"
                            min="1"
                            required
                            value={form.data.max_branches}
                            onChange={(e) => form.setData('max_branches', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Max Staff" required>
                        <input
                            type="number"
                            min="1"
                            required
                            value={form.data.max_users}
                            onChange={(e) => form.setData('max_users', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Max SKUs" required>
                        <input
                            type="number"
                            min="50"
                            required
                            value={form.data.max_medicines}
                            onChange={(e) => form.setData('max_medicines', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="AI Daily Token Limit" error={form.errors.ai_daily_token_limit}>
                        <input
                            type="number"
                            min="0"
                            step="1000"
                            value={form.data.ai_daily_token_limit}
                            onChange={(e) => form.setData('ai_daily_token_limit', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="AI Weekly Token Limit" error={form.errors.ai_weekly_token_limit}>
                        <input
                            type="number"
                            min="0"
                            step="5000"
                            value={form.data.ai_weekly_token_limit}
                            onChange={(e) => form.setData('ai_weekly_token_limit', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="AI Monthly Token Limit" error={form.errors.ai_monthly_token_limit}>
                        <input
                            type="number"
                            min="0"
                            step="10000"
                            value={form.data.ai_monthly_token_limit}
                            onChange={(e) => form.setData('ai_monthly_token_limit', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Plan Badge">
                        <BrtaOptionStrip>
                            <BrtaOptionItem>
                                <input
                                    type="checkbox"
                                    checked={form.data.is_popular}
                                    onChange={(e) => form.setData('is_popular', e.target.checked)}
                                    className="rounded-[2px] border-slate-300 text-[#0E5F3F]"
                                />
                                <span>Highlight as Popular Plan</span>
                            </BrtaOptionItem>
                        </BrtaOptionStrip>
                    </BrtaField>
                </BrtaFormGrid>

                {/* Plan Feature Assignment Section */}
                <div className="rounded-[2px] border border-[#CCCCCC] dark:border-slate-700 p-3.5 space-y-2.5 bg-[#F8FAF8] dark:bg-slate-900/30">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <p className="text-[12.5px] font-bold text-[#222222] dark:text-slate-100">
                                Feature-Wise Access Included in Plan
                            </p>
                            <p className="text-[11px] text-[#666666] dark:text-slate-400">
                                Select which platform modules & features Pharmacy Owners unlock on this plan.
                            </p>
                        </div>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setShowQuickFeature((prev) => !prev)}
                        >
                            <Plus className="h-3 w-3" />
                            {showQuickFeature ? 'Close Quick Add' : 'Add New Feature'}
                        </Button>
                    </div>

                    {showQuickFeature && (
                        <div className="rounded-[2px] border border-[#0E5F3F]/30 bg-white dark:bg-[#181d25] p-3.5 space-y-3">
                            <p className="text-xs font-bold text-[#0E5F3F]">
                                Quick Add New Platform Feature
                            </p>
                            <BrtaFormGrid>
                                <BrtaField label="Feature Name" error={quickFeatureForm.errors.name}>
                                    <input
                                        type="text"
                                        placeholder="e.g. Expiry Analytics"
                                        value={quickFeatureForm.data.name}
                                        onChange={(e) => quickFeatureForm.setData('name', e.target.value)}
                                        className={brtaInputClass}
                                    />
                                </BrtaField>
                                <BrtaField label="Category">
                                    <select
                                        value={quickFeatureForm.data.category}
                                        onChange={(e) =>
                                            quickFeatureForm.setData('category', String(e.target.value))
                                        }
                                        className={brtaInputClass}
                                    >
                                        {featureCategories.map((cat) => (
                                            <option key={cat.value} value={cat.value}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </select>
                                </BrtaField>
                                <BrtaField label="Description" className="md:col-span-2">
                                    <input
                                        type="text"
                                        placeholder="What does this feature enable?"
                                        value={quickFeatureForm.data.description}
                                        onChange={(e) =>
                                            quickFeatureForm.setData('description', e.target.value)
                                        }
                                        className={brtaInputClass}
                                    />
                                </BrtaField>
                            </BrtaFormGrid>
                            <div className="flex items-center justify-end">
                                <button
                                    type="button"
                                    disabled={quickFeatureForm.processing}
                                    onClick={handleQuickFeatureCreate}
                                    className="inline-flex items-center gap-1.5 h-[32px] px-3.5 text-[12.5px] font-semibold rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white disabled:opacity-50 cursor-pointer"
                                >
                                    {quickFeatureForm.processing ? 'Saving...' : 'Save New Feature to Catalog'}
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {modules
                            .filter((m) => m.is_active !== false)
                            .map((mod) => {
                                const isCore = Boolean(mod.is_core);
                                const checked = isCore || form.data.module_ids.includes(mod.id);
                                return (
                                    <label
                                        key={mod.id}
                                        className={`flex items-start gap-2 rounded-[2px] border p-2.5 transition-colors ${
                                            isCore
                                                ? 'border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 cursor-default'
                                                : checked
                                                  ? 'border-[#0E5F3F] bg-[#EAF5F0] dark:bg-[#0E5F3F]/10 cursor-pointer'
                                                  : 'border-[#CCCCCC] dark:border-slate-700 bg-white dark:bg-[#181d25] cursor-pointer'
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            disabled={isCore}
                                            onChange={() => !isCore && toggleModuleId(mod.id)}
                                            className="mt-0.5 rounded-[2px] border-slate-300 text-[#0E5F3F] focus:ring-[#0E5F3F]"
                                        />
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <p className="text-xs font-semibold text-[#222222] dark:text-slate-100">
                                                    {mod.name}
                                                </p>
                                                {isCore && (
                                                    <span className="text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                                                        Core
                                                    </span>
                                                )}
                                            </div>
                                            {mod.description && (
                                                <p className="text-[10.5px] text-slate-400 line-clamp-2">
                                                    {mod.description}
                                                </p>
                                            )}
                                        </div>
                                    </label>
                                );
                            })}
                    </div>
                </div>

                <BrtaField
                    label={
                        modalLangTab === 'en'
                            ? 'Plan Bullets (EN)'
                            : 'মূল সুবিধাসমূহ (বাংলা)'
                    }
                    alignTop
                    hint={
                        modalLangTab === 'en'
                            ? '1 bullet per line (English)'
                            : 'প্রতি লাইনে ১টি বুলেট (বাংলা)'
                    }
                >
                    {modalLangTab === 'en' ? (
                        <textarea
                            rows={3}
                            placeholder="1 Business Tenant & Head Office Branch&#10;Up to 5 Employee Accounts&#10;Batch & Expiry Date Tracking (FEFO)"
                            value={form.data.features_text}
                            onChange={(e) => form.setData('features_text', e.target.value)}
                            className={brtaTextareaClass}
                        />
                    ) : (
                        <textarea
                            rows={3}
                            placeholder="১টি ফার্মেসি ব্যবসা এবং হেড অফিস শাখা&#10;সর্বোচ্চ ৫ জন কর্মী অ্যাকাউন্ট&#10;ব্যাচ ও মেয়াদোত্তীর্ণ ট্র্যাকিং (FEFO)"
                            value={form.data.features_bn_text}
                            onChange={(e) => form.setData('features_bn_text', e.target.value)}
                            className={brtaTextareaClass}
                        />
                    )}
                </BrtaField>
            </BrtaFormModal>

            {/* Custom Quotations Table */}
            {activeSectionTab === 'quotations' && (
            <div className="rounded-[3px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2329] p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            Sent Custom Quotations
                        </h3>
                        <p className="text-xs text-slate-500">
                            Quotations appear directly in the Business Owner&apos;s Subscription &amp; Plans portal.
                        </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={openQuotationModal}>
                        <FileText className="h-3.5 w-3.5" />
                        New Quotation
                    </Button>
                </div>

                {quotations.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-[2px]">
                        No custom quotations sent yet.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                                    <th className="py-2 pr-3">Quote #</th>
                                    <th className="py-2 pr-3">Business</th>
                                    <th className="py-2 pr-3">Title / Plan</th>
                                    <th className="py-2 pr-3">Quoted Price</th>
                                    <th className="py-2 pr-3">Status</th>
                                    <th className="py-2 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {quotations.map((q) => (
                                    <tr key={q.id}>
                                        <td className="py-2 pr-3 font-mono font-bold text-[#0E5F3F]">
                                            {q.quotation_number}
                                        </td>
                                        <td className="py-2 pr-3">
                                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                                                {q.tenant?.name ?? q.prospect_name ?? 'Prospect Customer'}
                                            </div>
                                            <div className="text-[11px] text-slate-500">
                                                {q.subscriber?.email ?? q.prospect_email ?? '—'}
                                                {!q.tenant && (
                                                    <span className="ml-1.5 rounded-[2px] bg-slate-100 px-1 py-0.5 text-[10px] font-medium text-slate-600">
                                                        Pre-Registration
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="py-2 pr-3">
                                            <div className="font-medium text-slate-800 dark:text-slate-200">
                                                {q.title}
                                            </div>
                                            <div className="text-[11px] text-slate-500">
                                                {q.plan?.name ?? 'Custom'} · {q.billing_cycle}
                                                {(q.max_branches || q.max_users) && (
                                                    <span>
                                                        {' '}· {q.max_branches ?? 1} br · {q.max_users ?? 5} staff
                                                    </span>
                                                )}
                                            </div>
                                            {q.requested_module_keys && q.requested_module_keys.length > 0 && (
                                                <div className="mt-1 flex flex-wrap gap-1">
                                                    {q.requested_module_keys.map((key) => (
                                                        <span
                                                            key={key}
                                                            className="rounded-[2px] bg-[#EAF5F0] px-1.5 py-0.5 text-[10px] font-medium text-[#0E5F3F]"
                                                        >
                                                            {modules.find((m) => m.key === key)?.name ?? key}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-2 pr-3 tabular-nums">
                                            {q.status === 'requested' ? (
                                                <span className="text-[11px] font-medium text-amber-700">
                                                    Awaiting Quote
                                                </span>
                                            ) : (
                                                <>
                                                    <span className="font-bold text-slate-900 dark:text-slate-100">
                                                        {formatCurrency(q.final_price, q.currency_code || 'BDT')}
                                                    </span>
                                                    {Number(q.discount_percent) > 0 && (
                                                        <span className="ml-1.5 text-[10px] font-semibold text-[#0E5F3F]">
                                                            ({q.discount_percent}% OFF)
                                                        </span>
                                                    )}
                                                </>
                                            )}
                                        </td>
                                        <td className="py-2 pr-3">
                                            <StatusDot
                                                variant={
                                                    q.status === 'accepted'
                                                        ? 'emerald'
                                                        : q.status === 'declined'
                                                          ? 'rose'
                                                          : 'amber'
                                                }
                                            >
                                                {q.status}
                                            </StatusDot>
                                        </td>
                                        <td className="py-2 text-right whitespace-nowrap space-x-2">
                                            {q.status === 'requested' && (
                                                <button
                                                    type="button"
                                                    onClick={() => openPrepareQuote(q)}
                                                    className="inline-flex items-center gap-1 rounded-[2px] bg-[#0E5F3F] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#0b4b32] cursor-pointer"
                                                >
                                                    Prepare &amp; Send Quote
                                                </button>
                                            )}
                                            {q.status === 'sent' && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const url = `${window.location.origin.replace('//admin.', '//')}/register?quotation=${encodeURIComponent(q.quotation_number)}`;
                                                        navigator.clipboard?.writeText(url);
                                                        setCopiedQuoteNo(q.quotation_number);
                                                        setTimeout(() => setCopiedQuoteNo(null), 2000);
                                                    }}
                                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0E5F3F] hover:underline cursor-pointer"
                                                >
                                                    <Copy className="h-3 w-3" />
                                                    {copiedQuoteNo === q.quotation_number ? 'Copied!' : 'Copy Offer Link'}
                                                </button>
                                            )}
                                            {q.status !== 'accepted' && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.delete(route('admin.quotations.destroy', q.id), {
                                                            preserveScroll: true,
                                                        })
                                                    }
                                                    className="inline-flex items-center gap-1 text-[11px] text-rose-600 hover:underline cursor-pointer"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    Remove
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            )}

            {/* Plan-Based AI Token Usage Monitoring */}
            {activeSectionTab === 'tokens' && (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="rounded-[3px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2329] p-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Today&apos;s AI Tokens
                            </p>
                            <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                                {aiTokenTotals.today_tokens.toLocaleString()}
                            </p>
                        </div>
                        <div className="rounded-[3px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2329] p-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                This Week
                            </p>
                            <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                                {aiTokenTotals.week_tokens.toLocaleString()}
                            </p>
                        </div>
                        <div className="rounded-[3px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2329] p-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                This Month
                            </p>
                            <p className="mt-1 text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                                {aiTokenTotals.month_tokens.toLocaleString()}
                            </p>
                        </div>
                        <div className="rounded-[3px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2329] p-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                AI Enabled Companies
                            </p>
                            <p className="mt-1 text-xl font-extrabold text-[#0E5F3F] tabular-nums">
                                {aiTokenTotals.enabled_companies}
                            </p>
                        </div>
                    </div>

                    <div className="rounded-[3px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1e2329] p-4">
                        <div className="flex items-center justify-between gap-2 mb-3">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                    AI Token Usage by Subscription Plan
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Token limits are inherited automatically from each company&apos;s active Subscription Plan.
                                </p>
                            </div>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setActiveSectionTab('plans')}
                            >
                                Edit Plan Limits
                            </Button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                                        <th className="py-2 pr-3">Company</th>
                                        <th className="py-2 pr-3">Plan</th>
                                        <th className="py-2 pr-3">Daily Used / Limit</th>
                                        <th className="py-2 pr-3">Weekly Used / Limit</th>
                                        <th className="py-2 pr-3">Monthly Used / Limit</th>
                                        <th className="py-2 text-right">Reset</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {aiTokenCompanies.map((c) => (
                                        <tr key={c.id}>
                                            <td className="py-2.5 pr-3">
                                                <div className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {c.name}
                                                </div>
                                                <div className="text-[11px] text-slate-500">
                                                    {c.owner_name} · <span className="font-mono">{c.slug}</span>
                                                </div>
                                            </td>
                                            <td className="py-2.5 pr-3">
                                                <span className="rounded-[2px] bg-[#EAF5F0] px-2 py-0.5 text-[11px] font-semibold text-[#0E5F3F]">
                                                    {c.plan_name}
                                                </span>
                                            </td>
                                            <td className="py-2.5 pr-3 tabular-nums">
                                                <strong>{c.today_tokens.toLocaleString()}</strong> /{' '}
                                                <span className="text-slate-500">
                                                    {c.daily_token_limit?.toLocaleString() ?? '∞'}
                                                </span>
                                            </td>
                                            <td className="py-2.5 pr-3 tabular-nums">
                                                <strong>{c.week_tokens.toLocaleString()}</strong> /{' '}
                                                <span className="text-slate-500">
                                                    {c.weekly_token_limit?.toLocaleString() ?? '∞'}
                                                </span>
                                            </td>
                                            <td className="py-2.5 pr-3 tabular-nums">
                                                <strong>{c.month_tokens.toLocaleString()}</strong> /{' '}
                                                <span className="text-slate-500">
                                                    {c.monthly_token_limit?.toLocaleString() ?? '∞'}
                                                </span>
                                            </td>
                                            <td className="py-2.5 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.post(
                                                            route('admin.ai_tokens.reset', c.id),
                                                            { scope: 'today' },
                                                            { preserveScroll: true }
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-[2px] border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                                                >
                                                    <RotateCcw className="h-3 w-3" />
                                                    Reset Today
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            <BrtaFormModal
                open={showQuotationModal}
                onClose={() => setShowQuotationModal(false)}
                onSubmit={handleQuotationSubmit}
                maxWidth="5xl"
                title="Send Custom Subscription Quotation"
                subtitle="Send a custom price, discount & yearly free-month offer directly to a Business Owner"
                footerProps={{
                    submitLabel: 'Send Quotation',
                    submitting: quotationForm.processing,
                }}
            >
                {quotationForm.data.quotation_id ? (
                    <div className="mb-3 rounded-[2px] border border-[#0E5F3F]/30 bg-[#EAF5F0] px-3 py-2 text-xs text-[#0E5F3F]">
                        Preparing price &amp; discount offer for customer request:{' '}
                        <strong>{quotationForm.data.prospect_name || quotationForm.data.title}</strong> (
                        {quotationForm.data.prospect_email})
                    </div>
                ) : (
                <>
                <div className="mb-3 flex items-center gap-2 rounded-[2px] border border-slate-200 bg-slate-50 p-1">
                    <button
                        type="button"
                        onClick={() => quotationForm.setData('recipient_type', 'tenant')}
                        className={`flex-1 rounded-[2px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            quotationForm.data.recipient_type === 'tenant'
                                ? 'bg-[#0E5F3F] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        Existing Business / Tenant
                    </button>
                    <button
                        type="button"
                        onClick={() => quotationForm.setData('recipient_type', 'prospect')}
                        className={`flex-1 rounded-[2px] px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            quotationForm.data.recipient_type === 'prospect'
                                ? 'bg-[#0E5F3F] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        New Customer (No Tenant Yet)
                    </button>
                </div>

                {quotationForm.data.recipient_type === 'prospect' && !quotationForm.data.quotation_id && (
                    <BrtaFormGrid>
                        <BrtaField label="Customer / Pharmacy Name" required error={quotationForm.errors.prospect_name}>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Rahmania Pharmacy"
                                value={quotationForm.data.prospect_name}
                                onChange={(e) => quotationForm.setData('prospect_name', e.target.value)}
                                className={brtaInputClass}
                            />
                        </BrtaField>
                        <BrtaField label="Customer Email" required error={quotationForm.errors.prospect_email}>
                            <input
                                type="email"
                                required
                                placeholder="owner@pharmacy.com"
                                value={quotationForm.data.prospect_email}
                                onChange={(e) => quotationForm.setData('prospect_email', e.target.value)}
                                className={brtaInputClass}
                            />
                        </BrtaField>
                        <BrtaField label="Phone (Optional)" error={quotationForm.errors.prospect_phone}>
                            <input
                                type="text"
                                placeholder="+880 17..."
                                value={quotationForm.data.prospect_phone}
                                onChange={(e) => quotationForm.setData('prospect_phone', e.target.value)}
                                className={brtaInputClass}
                            />
                        </BrtaField>
                    </BrtaFormGrid>
                )}
                </>
                )}

                <BrtaFormGrid>
                    {quotationForm.data.recipient_type === 'tenant' && !quotationForm.data.quotation_id && (
                        <BrtaField label="Business Tenant" required error={quotationForm.errors.tenant_id}>
                            <select
                                required
                                value={quotationForm.data.tenant_id}
                                onChange={(e) => quotationForm.setData('tenant_id', e.target.value)}
                                className={brtaInputClass}
                            >
                                <option value="">Select a pharmacy business...</option>
                                {tenants.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name} ({t.owner?.email ?? t.domain})
                                    </option>
                                ))}
                            </select>
                        </BrtaField>
                    )}
                    <BrtaField label="Reference Plan" error={quotationForm.errors.saas_plan_id}>
                        <select
                            value={quotationForm.data.saas_plan_id}
                            onChange={(e) => {
                                const pid = e.target.value;
                                const p = plans.find((x) => String(x.id) === pid);
                                const cycle = quotationForm.data.billing_cycle;
                                const base = p
                                    ? Number(cycle === 'annual' ? p.annual_price ?? 0 : p.monthly_price ?? 0)
                                    : Number(quotationForm.data.base_price || 0);
                                const disc = p ? Number(p.discount_percent ?? 0) : Number(quotationForm.data.discount_percent || 0);
                                quotationForm.setData({
                                    ...quotationForm.data,
                                    saas_plan_id: pid,
                                    title: p ? `${p.name} Custom Offer` : quotationForm.data.title,
                                    base_price: String(base),
                                    discount_percent: String(disc),
                                    yearly_free_months: String(p?.yearly_free_months ?? quotationForm.data.yearly_free_months),
                                    final_price: String(Math.round(base * (1 - disc / 100))),
                                });
                            }}
                            className={brtaInputClass}
                        >
                            <option value="">Custom (no template)</option>
                            {plans.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    </BrtaField>
                </BrtaFormGrid>

                <BrtaFormGrid>
                    <BrtaField label="Quotation Title" required error={quotationForm.errors.title}>
                        <input
                            type="text"
                            required
                            value={quotationForm.data.title}
                            onChange={(e) => quotationForm.setData('title', e.target.value)}
                            className={brtaInputClass}
                        />
                    </BrtaField>
                    <BrtaField label="Billing Cycle" required error={quotationForm.errors.billing_cycle}>
                        <select
                            value={quotationForm.data.billing_cycle}
                            onChange={(e) => {
                                const cycle = e.target.value as 'monthly' | 'annual';
                                const p = plans.find((x) => String(x.id) === quotationForm.data.saas_plan_id);
                                const base = p
                                    ? Number(cycle === 'annual' ? p.annual_price ?? 0 : p.monthly_price ?? 0)
                                    : Number(quotationForm.data.base_price || 0);
                                const disc = Number(quotationForm.data.discount_percent || 0);
                                quotationForm.setData({
                                    ...quotationForm.data,
                                    billing_cycle: cycle,
                                    base_price: String(base),
                                    final_price: String(Math.round(base * (1 - disc / 100))),
                                });
                            }}
                            className={brtaInputClass}
                        >
                            <option value="monthly">Monthly</option>
                            <option value="annual">Annual (Yearly)</option>
                        </select>
                    </BrtaField>
                </BrtaFormGrid>

                <BrtaFormGrid>
                    <BrtaField label="Base Price (৳)" required error={quotationForm.errors.base_price}>
                        <input
                            type="number"
                            min="0"
                            step="1"
                            required
                            value={quotationForm.data.base_price}
                            onChange={(e) => {
                                const base = parseFloat(e.target.value || '0') || 0;
                                const disc = parseFloat(quotationForm.data.discount_percent || '0') || 0;
                                quotationForm.setData({
                                    ...quotationForm.data,
                                    base_price: e.target.value,
                                    final_price: String(Math.round(base * (1 - disc / 100))),
                                });
                            }}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Discount (%)" error={quotationForm.errors.discount_percent}>
                        <input
                            type="number"
                            min="0"
                            max="95"
                            step="0.5"
                            value={quotationForm.data.discount_percent}
                            onChange={(e) => {
                                const disc = parseFloat(e.target.value || '0') || 0;
                                const base = parseFloat(quotationForm.data.base_price || '0') || 0;
                                quotationForm.setData({
                                    ...quotationForm.data,
                                    discount_percent: e.target.value,
                                    final_price: String(Math.round(base * (1 - disc / 100))),
                                });
                            }}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Yearly Free Months" error={quotationForm.errors.yearly_free_months}>
                        <input
                            type="number"
                            min="0"
                            max="6"
                            value={quotationForm.data.yearly_free_months}
                            onChange={(e) => quotationForm.setData('yearly_free_months', e.target.value)}
                            className={`${brtaInputClass} font-mono`}
                        />
                    </BrtaField>
                    <BrtaField label="Final Quoted Price (৳)" required error={quotationForm.errors.final_price}>
                        <input
                            type="number"
                            min="0"
                            step="1"
                            required
                            value={quotationForm.data.final_price}
                            onChange={(e) => quotationForm.setData('final_price', e.target.value)}
                            className={`${brtaInputClass} font-mono font-bold`}
                        />
                    </BrtaField>
                </BrtaFormGrid>

                <BrtaFormGrid>
                    <BrtaField label="Valid Until" error={quotationForm.errors.valid_until}>
                        <input
                            type="date"
                            value={quotationForm.data.valid_until}
                            onChange={(e) => quotationForm.setData('valid_until', e.target.value)}
                            className={brtaInputClass}
                        />
                    </BrtaField>
                    <BrtaField label="Notes / Terms for Business Owner" error={quotationForm.errors.notes}>
                        <input
                            type="text"
                            placeholder="e.g. Eid special 20% discount + 2 months free on annual billing"
                            value={quotationForm.data.notes}
                            onChange={(e) => quotationForm.setData('notes', e.target.value)}
                            className={brtaInputClass}
                        />
                    </BrtaField>
                </BrtaFormGrid>
            </BrtaFormModal>
        </AppLayout>
    );
}
