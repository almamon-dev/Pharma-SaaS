import React, { useMemo, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    Activity,
    Ban,
    Building2,
    CheckCircle2,
    RotateCcw,
    Sliders,
    Sparkles,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { MetricCard } from '@/Components/cards/MetricCard';
import { Badge } from '@/Components/ui/Badge';
import {
    BrtaField,
    BrtaFormGrid,
    BrtaFormModal,
    brtaInputClass,
} from '@/Components/ui/BrtaForm';
import {
    Column,
    DataTable,
    EmptyState,
    TableActionMenu,
} from '@/Components/tables';

interface CompanyAiRow {
    id: number;
    name: string;
    slug: string;
    plan_name?: string;
    owner_name: string;
    owner_email: string;
    is_enabled: boolean;
    daily_token_limit: number | null;
    weekly_token_limit: number | null;
    monthly_token_limit: number | null;
    today_tokens: number;
    week_tokens: number;
    month_tokens: number;
    today_requests: number;
    week_requests: number;
    note?: string | null;
}

interface AdminAiTokensProps {
    companies: CompanyAiRow[];
    totals: {
        today_tokens: number;
        week_tokens: number;
        month_tokens: number;
        enabled_companies: number;
        disabled_companies: number;
    };
}

function UsageBar({ used, limit }: { used: number; limit: number | null }) {
    const pct = limit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
    const isNear = limit !== null && limit > 0 && pct >= 85;
    const isFull = limit !== null && used >= limit;

    return (
        <div className="space-y-1 min-w-[140px]">
            <div className="flex items-center justify-between text-[11px] tabular-nums">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {used.toLocaleString()}
                </span>
                <span className="text-slate-400">
                    / {limit === null ? '∞' : limit.toLocaleString()}
                </span>
            </div>
            {limit !== null && (
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                        className={`h-full transition-all ${
                            isFull
                                ? 'bg-rose-500'
                                : isNear
                                  ? 'bg-amber-500'
                                  : 'bg-[#0E5F3F]'
                        }`}
                        style={{ width: `${pct}%` }}
                    />
                </div>
            )}
        </div>
    );
}

export default function AdminAiTokens({ companies, totals }: AdminAiTokensProps) {
    const [editing, setEditing] = useState<CompanyAiRow | null>(null);

    const form = useForm<{
        is_enabled: boolean;
        daily_token_limit: string;
        weekly_token_limit: string;
        monthly_token_limit: string;
        note: string;
    }>({
        is_enabled: true,
        daily_token_limit: '50000',
        weekly_token_limit: '250000',
        monthly_token_limit: '1000000',
        note: '',
    });

    const openEdit = (row: CompanyAiRow) => {
        setEditing(row);
        form.setData({
            is_enabled: row.is_enabled,
            daily_token_limit:
                row.daily_token_limit !== null ? String(row.daily_token_limit) : '',
            weekly_token_limit:
                row.weekly_token_limit !== null ? String(row.weekly_token_limit) : '',
            monthly_token_limit:
                row.monthly_token_limit !== null ? String(row.monthly_token_limit) : '',
            note: row.note ?? '',
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing) return;
        form.transform((data) => ({
            is_enabled: data.is_enabled,
            daily_token_limit:
                data.daily_token_limit.trim() === ''
                    ? null
                    : Number(data.daily_token_limit),
            weekly_token_limit:
                data.weekly_token_limit.trim() === ''
                    ? null
                    : Number(data.weekly_token_limit),
            monthly_token_limit:
                data.monthly_token_limit.trim() === ''
                    ? null
                    : Number(data.monthly_token_limit),
            note: data.note,
        }));
        form.put(route('admin.ai_tokens.update', editing.id), {
            preserveScroll: true,
            onSuccess: () => setEditing(null),
        });
    };

    const resetUsage = (row: CompanyAiRow, scope: 'today' | 'week') => {
        router.post(
            route('admin.ai_tokens.reset', row.id),
            { scope },
            { preserveScroll: true },
        );
    };

    const columns: Column<CompanyAiRow>[] = useMemo(
        () => [
            {
                id: 'name',
                label: 'Company / Pharmacy',
                sortable: true,
                render: (row) => (
                    <div>
                        <div className="font-semibold text-[13px] text-slate-900 dark:text-slate-100">
                            {row.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                            {row.owner_name} · <span className="font-mono">{row.slug}</span>
                            {row.plan_name && (
                                <span className="ml-1.5 rounded-[2px] bg-[#EAF5F0] px-1.5 py-0.5 text-[10px] font-semibold text-[#0E5F3F]">
                                    {row.plan_name}
                                </span>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                id: 'is_enabled',
                label: 'AI Access',
                render: (row) =>
                    row.is_enabled ? (
                        <Badge variant="emerald" className="text-[10px]">
                            Enabled
                        </Badge>
                    ) : (
                        <Badge variant="rose" className="text-[10px]">
                            Disabled
                        </Badge>
                    ),
            },
            {
                id: 'today_tokens',
                label: 'Daily Usage / Limit',
                render: (row) => (
                    <UsageBar used={row.today_tokens} limit={row.daily_token_limit} />
                ),
            },
            {
                id: 'week_tokens',
                label: 'Weekly Usage / Limit',
                render: (row) => (
                    <UsageBar used={row.week_tokens} limit={row.weekly_token_limit} />
                ),
            },
            {
                id: 'month_tokens',
                label: 'Monthly Usage / Limit',
                render: (row) => (
                    <UsageBar used={row.month_tokens} limit={row.monthly_token_limit} />
                ),
            },
            {
                id: 'today_requests',
                label: 'Scans (Today / Week)',
                className: 'text-center',
                render: (row) => (
                    <span className="text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {row.today_requests} / {row.week_requests}
                    </span>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout
            title="AI Token Management"
            subtitle="Configure per-company daily, weekly & monthly AI token limits and monitor live usage."
            icon={Sparkles}
        >
            <div className="space-y-4">
                {/* Summary Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <MetricCard
                        title="Tokens Used Today"
                        value={totals.today_tokens.toLocaleString()}
                        icon={Activity}
                    />
                    <MetricCard
                        title="Tokens Used This Week"
                        value={totals.week_tokens.toLocaleString()}
                        icon={Sparkles}
                    />
                    <MetricCard
                        title="AI Enabled Companies"
                        value={String(totals.enabled_companies)}
                        icon={CheckCircle2}
                    />
                    <MetricCard
                        title="AI Disabled Companies"
                        value={String(totals.disabled_companies)}
                        icon={Ban}
                    />
                </div>

                {/* Companies Table */}
                <DataTable
                    data={companies}
                    columns={columns}
                    keyExtractor={(row) => row.id}
                    searchPlaceholder="Search company, owner, or slug..."
                    actions={(row) => (
                        <TableActionMenu
                            items={[
                                {
                                    key: 'limits',
                                    label: 'Set Daily / Weekly Limits',
                                    icon: <Sliders className="h-3.5 w-3.5" />,
                                    onClick: () => openEdit(row),
                                },
                                {
                                    key: 'reset-today',
                                    label: 'Reset Today Usage',
                                    icon: <RotateCcw className="h-3.5 w-3.5" />,
                                    onClick: () => resetUsage(row, 'today'),
                                },
                                {
                                    key: 'reset-week',
                                    label: 'Reset Weekly Usage',
                                    icon: <RotateCcw className="h-3.5 w-3.5" />,
                                    onClick: () => resetUsage(row, 'week'),
                                },
                            ]}
                        />
                    )}
                    emptyState={
                        <EmptyState
                            icon={Building2}
                            title="No companies registered"
                            description="Pharmacy companies will appear here once created."
                        />
                    }
                />
            </div>

            {/* Edit AI Limits Modal */}
            <BrtaFormModal
                open={Boolean(editing)}
                onClose={() => setEditing(null)}
                onSubmit={handleSubmit}
                title={editing ? `AI Token Limits — ${editing.name}` : 'AI Token Limits'}
                subtitle="Set daily, weekly, and monthly AI token limits (leave blank for unlimited)."
                icon={<Sparkles className="h-4 w-4 text-[#0E5F3F]" />}
                maxWidth="xl"
                footerProps={{
                    submitLabel: 'Save Limits',
                    submitting: form.processing,
                    onCancel: () => setEditing(null),
                }}
            >
                <BrtaFormGrid>
                    <BrtaField label="AI Access Status" error={form.errors.is_enabled}>
                        <select
                            className={brtaInputClass}
                            value={form.data.is_enabled ? '1' : '0'}
                            onChange={(e) =>
                                form.setData('is_enabled', e.target.value === '1')
                            }
                        >
                            <option value="1">Enabled (Allowed)</option>
                            <option value="0">Disabled (Blocked)</option>
                        </select>
                    </BrtaField>

                    <BrtaField
                        label="Daily Token Limit"
                        error={form.errors.daily_token_limit}
                        hint="Leave blank for unlimited."
                    >
                        <input
                            type="number"
                            min={0}
                            className={`${brtaInputClass} font-mono`}
                            value={form.data.daily_token_limit}
                            onChange={(e) =>
                                form.setData('daily_token_limit', e.target.value)
                            }
                            placeholder="e.g. 50000"
                        />
                    </BrtaField>

                    <BrtaField
                        label="Weekly Token Limit"
                        error={form.errors.weekly_token_limit}
                        hint="Leave blank for unlimited."
                    >
                        <input
                            type="number"
                            min={0}
                            className={`${brtaInputClass} font-mono`}
                            value={form.data.weekly_token_limit}
                            onChange={(e) =>
                                form.setData('weekly_token_limit', e.target.value)
                            }
                            placeholder="e.g. 250000"
                        />
                    </BrtaField>

                    <BrtaField
                        label="Monthly Token Limit"
                        error={form.errors.monthly_token_limit}
                        hint="Leave blank for unlimited."
                    >
                        <input
                            type="number"
                            min={0}
                            className={`${brtaInputClass} font-mono`}
                            value={form.data.monthly_token_limit}
                            onChange={(e) =>
                                form.setData('monthly_token_limit', e.target.value)
                            }
                            placeholder="e.g. 1000000"
                        />
                    </BrtaField>

                    <BrtaField
                        label="Admin Note"
                        className="md:col-span-2"
                        error={form.errors.note}
                    >
                        <input
                            type="text"
                            className={brtaInputClass}
                            value={form.data.note}
                            onChange={(e) => form.setData('note', e.target.value)}
                            placeholder="Optional note about this company's AI quota"
                        />
                    </BrtaField>
                </BrtaFormGrid>
            </BrtaFormModal>
        </AppLayout>
    );
}
