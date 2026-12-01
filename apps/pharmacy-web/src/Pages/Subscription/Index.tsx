import { useMemo, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowUpRight,
    Building2,
    CheckCircle2,
    Clock,
    GitBranch,
    Lock,
    Receipt,
    ShieldCheck,
    Sparkles,
    Users,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Card, CardContent } from '@/Components/ui/Card';
import { StatusDot } from '@/Components/ui/StatusDot';
import { Button } from '@/Components/ui/Button';
import { Badge } from '@/Components/ui/Badge';
import { Column, DataTable, EmptyState } from '@/Components/tables';
import {
    CustomQuotationOfferList,
    SubscriberQuotationItem,
} from '@/Components/CustomQuotationOfferList';
import { SharedPageProps, SubscriptionUsage } from '@/types';
import { formatCurrency } from '@/lib/format';

interface SubscriptionHistoryItem {
    id: number;
    transaction_ref: string;
    tenant_name: string;
    plan_name: string;
    plan_key: string;
    billing_cycle: string;
    status: string;
    amount: number;
    payment_method: string;
    starts_at?: string | null;
    ends_at?: string | null;
}

interface LedgerItem {
    id: number;
    event: string;
    tenant_name: string;
    actor_name: string;
    idempotency_key: string;
    created_at?: string | null;
}

interface SubscriptionPageProps {
    subscriptions: SubscriptionHistoryItem[];
    ledgers: LedgerItem[];
    isAdminOwner: boolean;
    usage: SubscriptionUsage;
    quotations?: SubscriberQuotationItem[];
    availableModules?: Array<{ id: number; key: string; name: string }>;
}

function QuotaMeter({
    label,
    used,
    max,
    icon: Icon,
}: {
    label: string;
    used: number;
    max: number;
    icon: React.ComponentType<{ className?: string }>;
}) {
    const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
    const barColor =
        pct >= 90 ? 'bg-rose-500' : pct >= 75 ? 'bg-amber-500' : 'bg-[#0E5F3F]';

    return (
        <div className="rounded-[2px] border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                    <Icon className="h-3.5 w-3.5 text-[#0E5F3F]" />
                    {label}
                </span>
                <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {used}{' '}
                    <span className="font-normal text-slate-400">
                        / {max > 0 ? max : '∞'}
                    </span>
                </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                    className={`h-full transition-all ${barColor}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
}

export default function SubscriptionIndex({
    subscriptions,
    ledgers,
    isAdminOwner,
    usage,
    quotations = [],
    availableModules = [],
}: SubscriptionPageProps) {
    const { subscription, tenant } = usePage<SharedPageProps>().props;
    const tenantFeatures = tenant?.features ?? [];
    const unlockedCount = tenantFeatures.filter((f) => f.is_enabled).length;

    const [activeTab, setActiveTab] = useState<'features' | 'history' | 'ledger'>(
        tenantFeatures.length > 0 ? 'features' : 'history',
    );

    const historyColumns: Column<SubscriptionHistoryItem>[] = useMemo(
        () => [
            {
                id: 'transaction_ref',
                label: 'Reference',
                sortable: true,
                render: (row) => (
                    <span className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200">
                        {row.transaction_ref}
                    </span>
                ),
            },
            {
                id: 'tenant_name',
                label: 'Business / Tenant',
                sortable: true,
                render: (row) => (
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {row.tenant_name}
                    </span>
                ),
            },
            {
                id: 'plan_name',
                label: 'Plan & Method',
                sortable: true,
                render: (row) => (
                    <span className="text-[12px] whitespace-nowrap">
                        <strong className="font-semibold text-slate-900 dark:text-slate-100">
                            {row.plan_name}
                        </strong>
                        <span className="text-slate-400">
                            {' '}
                            · {row.billing_cycle} · {row.payment_method}
                        </span>
                    </span>
                ),
            },
            {
                id: 'amount',
                label: 'Amount',
                sortable: true,
                className: 'text-right',
                render: (row) => (
                    <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatCurrency(row.amount, 'USD')}
                    </span>
                ),
            },
            {
                id: 'ends_at',
                label: 'Valid Period',
                sortable: true,
                render: (row) => (
                    <span className="text-[11px] text-slate-500 tabular-nums">
                        {row.starts_at ?? '-'} → {row.ends_at ?? '-'}
                    </span>
                ),
            },
            {
                id: 'status',
                label: 'Status',
                sortable: true,
                render: (row) => (
                    <StatusDot
                        variant={
                            row.status === 'active'
                                ? 'emerald'
                                : row.status === 'trialing'
                                  ? 'brand'
                                  : 'slate'
                        }
                        className="capitalize"
                    >
                        {row.status}
                    </StatusDot>
                ),
            },
        ],
        [],
    );

    const ledgerColumns: Column<LedgerItem>[] = useMemo(
        () => [
            {
                id: 'event',
                label: 'Ledger Event',
                sortable: true,
                render: (row) => (
                    <span className="font-mono text-xs font-semibold text-[#0E5F3F]">
                        {row.event}
                    </span>
                ),
            },
            {
                id: 'tenant_name',
                label: 'Business / Tenant',
                sortable: true,
                render: (row) => (
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {row.tenant_name}
                    </span>
                ),
            },
            {
                id: 'actor_name',
                label: 'Actor',
                sortable: true,
                render: (row) => (
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                        {row.actor_name}
                    </span>
                ),
            },
            {
                id: 'idempotency_key',
                label: 'Idempotency Key',
                sortable: false,
                render: (row) => (
                    <span className="font-mono text-[10.5px] text-slate-500">
                        {row.idempotency_key}
                    </span>
                ),
            },
            {
                id: 'created_at',
                label: 'Timestamp',
                sortable: true,
                render: (row) => (
                    <span className="text-[11px] text-slate-500 tabular-nums">
                        {row.created_at ?? '-'}
                    </span>
                ),
            },
        ],
        [],
    );

    const planName = subscription?.plan?.name ?? 'No Active Plan';
    const subStatus = subscription?.has_subscription
        ? subscription.status
        : 'inactive';
    const daysLeft = subscription?.days_left ?? 0;

    return (
        <AppLayout
            title="Subscription & Billing"
            subtitle="Plan capacity, feature entitlements, invoices, and commercial ledger."
        >
            <div className="space-y-4">
                {/* Hero Plan & Quota Overview Card */}
                <Card className="border-t-2 border-t-[#0E5F3F]">
                    <CardContent className="p-4 sm:p-5 space-y-4">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] bg-[#EAF5F0] dark:bg-[#0E5F3F]/20 text-[#0E5F3F]">
                                        <Sparkles className="h-4 w-4" />
                                    </span>
                                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                                        {planName}
                                    </h2>
                                    <Badge
                                        variant={
                                            subscription?.is_usable
                                                ? 'emerald'
                                                : 'amber'
                                        }
                                        className="capitalize text-[10.5px]"
                                    >
                                        {subStatus}
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                                    {subscription?.has_subscription ? (
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="h-3.5 w-3.5 text-[#0E5F3F]" />
                                            <strong className="text-slate-700 dark:text-slate-200 tabular-nums">
                                                {daysLeft}
                                            </strong>{' '}
                                            days remaining in current cycle
                                        </span>
                                    ) : (
                                        <span>Select a plan to activate full workspace access.</span>
                                    )}
                                    {tenantFeatures.length > 0 && (
                                        <span>
                                            ·{' '}
                                            <strong className="text-slate-700 dark:text-slate-200">
                                                {unlockedCount}/{tenantFeatures.length}
                                            </strong>{' '}
                                            features active
                                        </span>
                                    )}
                                </div>
                            </div>

                            {isAdminOwner && (
                                <div className="flex items-center gap-2 flex-wrap shrink-0">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => router.visit(route('features.index'))}
                                    >
                                        <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
                                        Feature Matrix
                                    </Button>
                                    <Button
                                        size="sm"
                                        onClick={() => router.visit(route('plans.index'))}
                                    >
                                        Upgrade / Change Plan
                                        <ArrowUpRight className="h-3.5 w-3.5 ml-1.5" />
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* 3 Quota Meters */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                            <QuotaMeter
                                label="Pharmacy Tenants"
                                used={usage.tenants}
                                max={usage.max_tenants}
                                icon={Building2}
                            />
                            <QuotaMeter
                                label="Branches"
                                used={usage.branches}
                                max={usage.max_branches}
                                icon={GitBranch}
                            />
                            <QuotaMeter
                                label="Active Employees"
                                used={usage.employees}
                                max={usage.max_users}
                                icon={Users}
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Custom Quotations from Super Admin */}
                <CustomQuotationOfferList
                    quotations={quotations}
                    isAdminOwner={isAdminOwner}
                    availableModules={availableModules}
                />

                {/* Clean Segmented Tabs */}
                <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
                    {tenantFeatures.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setActiveTab('features')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                                activeTab === 'features'
                                    ? 'bg-[#0E5F3F] text-white'
                                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                            }`}
                        >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Plan Features
                            <span className="text-[10px] opacity-80 tabular-nums">
                                ({unlockedCount}/{tenantFeatures.length})
                            </span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setActiveTab('history')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                            activeTab === 'history'
                                ? 'bg-[#0E5F3F] text-white'
                                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                        }`}
                    >
                        <Receipt className="h-3.5 w-3.5" />
                        Billing History
                        <span className="text-[10px] opacity-80 tabular-nums">
                            ({subscriptions.length})
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('ledger')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer whitespace-nowrap ${
                            activeTab === 'ledger'
                                ? 'bg-[#0E5F3F] text-white'
                                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                        }`}
                    >
                        <Activity className="h-3.5 w-3.5" />
                        Commercial Ledger
                        <span className="text-[10px] opacity-80 tabular-nums">
                            ({ledgers.length})
                        </span>
                    </button>
                </div>

                {/* Tab Content */}
                {activeTab === 'features' && tenantFeatures.length > 0 && (
                    <Card>
                        <CardContent className="p-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {tenantFeatures.map((feat) => (
                                    <div
                                        key={feat.key}
                                        className={`flex items-center justify-between gap-2 rounded-[2px] border px-3 py-2 text-xs ${
                                            feat.is_enabled
                                                ? 'border-emerald-200/80 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20'
                                                : 'border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 opacity-75'
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 truncate">
                                            {feat.is_enabled ? (
                                                <CheckCircle2 className="h-3.5 w-3.5 text-[#0E5F3F] shrink-0" />
                                            ) : (
                                                <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                            )}
                                            <span className="truncate">{feat.name}</span>
                                        </span>
                                        <span
                                            className={`text-[10px] font-bold uppercase shrink-0 ${
                                                feat.is_enabled
                                                    ? 'text-[#0E5F3F] dark:text-emerald-400'
                                                    : 'text-slate-400'
                                            }`}
                                        >
                                            {feat.is_enabled ? 'Active' : 'Locked'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {activeTab === 'history' && (
                    <Card>
                        <CardContent className="p-0">
                            <DataTable<SubscriptionHistoryItem>
                                data={subscriptions}
                                columns={historyColumns}
                                tableId="subscription-history"
                                selectable={false}
                                hideCheckbox
                                hideViewToggle
                                syncUrlParams={false}
                                searchPlaceholder="Search transaction ref, business or plan..."
                                emptyState={
                                    <EmptyState
                                        title="No billing history yet"
                                        description="Transactions will appear here when you activate or renew a subscription."
                                        icon={Receipt}
                                    />
                                }
                            />
                        </CardContent>
                    </Card>
                )}

                {activeTab === 'ledger' && (
                    <Card>
                        <CardContent className="p-0">
                            <DataTable<LedgerItem>
                                data={ledgers}
                                columns={ledgerColumns}
                                tableId="subscription-ledger"
                                selectable={false}
                                hideCheckbox
                                hideViewToggle
                                syncUrlParams={false}
                                searchPlaceholder="Search ledger events..."
                                emptyState={
                                    <EmptyState
                                        title="No ledger entries yet"
                                        description="Audit events for plan activations and upgrades will appear here."
                                        icon={Activity}
                                    />
                                }
                            />
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
