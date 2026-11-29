import React, { useMemo, useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    ChevronDown,
    ChevronRight,
    RotateCcw,
    Search,
    ShieldCheck,
    Sliders,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Badge } from '@/Components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import { BrtaFormModal, BrtaField, BrtaFormGrid, brtaInputClass } from '@/Components/ui/BrtaForm';

interface FeatureOverride {
    bool_value: boolean | null;
    limit_value: number | null;
    level_value: string | null;
    expires_at: string | null;
    note: string | null;
    created_by: string | null;
    is_expired: boolean;
}

interface FeatureItem {
    key: string;
    type: 'boolean' | 'limit' | 'level';
    group_name: string;
    description: string;
    override: FeatureOverride | null;
}

interface TenantAccessProps {
    tenant: {
        id: number;
        name: string;
        slug: string;
        owner: string | null;
    };
    features: Record<string, FeatureItem[]>;
}

// ─── Override Edit Modal ─────────────────────────────────────
function OverrideModal({
    feature,
    tenantId,
    onClose,
}: {
    feature: FeatureItem;
    tenantId: number;
    onClose: () => void;
}) {
    const existing = feature.override;

    const form = useForm<{
        feature_key: string;
        bool_value: boolean;
        limit_value: string;
        level_value: string;
        expires_at: string;
        note: string;
    }>({
        feature_key: feature.key,
        bool_value: existing?.bool_value != null ? Boolean(existing.bool_value) : true,
        limit_value: existing?.limit_value != null ? String(existing.limit_value) : '',
        level_value: existing?.level_value ?? '',
        expires_at: existing?.expires_at ?? '',
        note: existing?.note ?? '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(route('admin.tenants.access.set', tenantId), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <BrtaFormModal
            title={`Override: ${feature.key}`}
            subtitle={feature.description}
            open
            onClose={onClose}
            onSubmit={handleSubmit}
            maxWidth="lg"
            footerProps={{
                submitLabel: 'Save Override',
                submitting: form.processing,
                onCancel: onClose,
            }}
        >
            <BrtaFormGrid>
                {feature.type === 'boolean' && (
                    <BrtaField label="Access Status" error={form.errors.bool_value}>
                        <select
                            className={brtaInputClass}
                            value={form.data.bool_value ? '1' : '0'}
                            onChange={(e) => form.setData('bool_value', e.target.value === '1')}
                        >
                            <option value="1">Enabled (Allow)</option>
                            <option value="0">Disabled (Block)</option>
                        </select>
                    </BrtaField>
                )}

                {feature.type === 'limit' && (
                    <BrtaField
                        label="Limit Value (0 = block, blank = unlimited)"
                        error={form.errors.limit_value}
                    >
                        <input
                            type="number"
                            min={0}
                            className={brtaInputClass}
                            value={form.data.limit_value}
                            onChange={(e) => form.setData('limit_value', e.target.value)}
                            placeholder="e.g. 5 (leave blank for unlimited)"
                        />
                    </BrtaField>
                )}

                {feature.type === 'level' && (
                    <BrtaField label="Access Level" error={form.errors.level_value}>
                        <input
                            type="text"
                            className={brtaInputClass}
                            value={form.data.level_value}
                            onChange={(e) => form.setData('level_value', e.target.value)}
                            placeholder="e.g. basic, detailed, advanced, full"
                        />
                    </BrtaField>
                )}

                <BrtaField label="Expires At (optional)" error={form.errors.expires_at}>
                    <input
                        type="date"
                        className={brtaInputClass}
                        value={form.data.expires_at}
                        onChange={(e) => form.setData('expires_at', e.target.value)}
                    />
                </BrtaField>

                <BrtaField label="Note / Reason" className="md:col-span-2" error={form.errors.note}>
                    <input
                        type="text"
                        className={brtaInputClass}
                        value={form.data.note}
                        onChange={(e) => form.setData('note', e.target.value)}
                        placeholder="Why is this override being applied?"
                    />
                </BrtaField>
            </BrtaFormGrid>
        </BrtaFormModal>
    );
}

// ─── Single Feature Row ───────────────────────────────────────
function FeatureRow({ feature, tenantId }: { feature: FeatureItem; tenantId: number }) {
    const [editing, setEditing] = useState(false);
    const ov = feature.override;

    const removeOverride = () => {
        router.delete(route('admin.tenants.access.remove', tenantId), {
            data: { feature_key: feature.key },
            preserveScroll: true,
        });
    };

    const quickSetBoolean = (allow: boolean) => {
        router.post(
            route('admin.tenants.access.set', tenantId),
            {
                feature_key: feature.key,
                bool_value: allow,
                note: allow ? 'Quick enabled by Super Admin' : 'Quick blocked by Super Admin',
            },
            { preserveScroll: true },
        );
    };

    const getOverrideBadge = () => {
        if (!ov) {
            return (
                <Badge variant="neutral" className="text-[10px]">
                    Plan Default
                </Badge>
            );
        }
        if (ov.is_expired) {
            return (
                <Badge variant="rose" className="text-[10px]">
                    Expired
                </Badge>
            );
        }
        if (feature.type === 'boolean') {
            return ov.bool_value ? (
                <Badge variant="emerald" className="text-[10px]">
                    Enabled
                </Badge>
            ) : (
                <Badge variant="rose" className="text-[10px]">
                    Disabled
                </Badge>
            );
        }
        if (feature.type === 'limit') {
            const val = ov.limit_value;
            return (
                <Badge variant="sky" className="text-[10px]">
                    {val === null ? 'Unlimited' : `Limit: ${val}`}
                </Badge>
            );
        }
        if (feature.type === 'level') {
            return (
                <Badge variant="amber" className="text-[10px]">
                    Level: {ov.level_value}
                </Badge>
            );
        }
        return null;
    };

    const typePillClass =
        feature.type === 'boolean'
            ? 'text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40'
            : feature.type === 'limit'
              ? 'text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40'
              : 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40';

    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
            <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                    <code className="text-[12px] font-semibold text-slate-800 dark:text-slate-100 font-mono">
                        {feature.key}
                    </code>
                    <span
                        className={`text-[9px] px-1.5 py-0 rounded-[2px] font-mono border uppercase tracking-wide ${typePillClass}`}
                    >
                        {feature.type}
                    </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    {feature.description}
                </p>
                {ov && (ov.note || (ov.expires_at && !ov.is_expired)) && (
                    <div className="flex items-center gap-2 pt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                        {ov.note && <span className="italic">Note: {ov.note}</span>}
                        {ov.expires_at && !ov.is_expired && (
                            <span className="tabular-nums">Expires: {ov.expires_at}</span>
                        )}
                    </div>
                )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
                {getOverrideBadge()}

                {feature.type === 'boolean' && (
                    ov && !ov.is_expired && ov.bool_value === false ? (
                        <button
                            type="button"
                            onClick={() => quickSetBoolean(true)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-[2px] border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors"
                            title="Allow this feature for this tenant"
                        >
                            Allow
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => quickSetBoolean(false)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-[2px] border border-rose-200 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors"
                            title="Block / Turn off this feature for this tenant"
                        >
                            Block
                        </button>
                    )
                )}

                <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-[2px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#0E5F3F] hover:text-[#0E5F3F] transition-colors"
                >
                    <Sliders className="w-3 h-3" />
                    {ov ? 'Edit' : 'Override'}
                </button>

                {ov && (
                    <button
                        type="button"
                        onClick={removeOverride}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-[2px] border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors"
                        title="Remove override — reverts to plan default"
                    >
                        <RotateCcw className="w-3 h-3" />
                        Reset
                    </button>
                )}
            </div>

            {editing && (
                <OverrideModal feature={feature} tenantId={tenantId} onClose={() => setEditing(false)} />
            )}
        </div>
    );
}

// ─── Group Card ────────────────────────────────────────────────
function FeatureGroup({
    groupName,
    features,
    tenantId,
    isOpen,
    onToggle,
}: {
    groupName: string;
    features: FeatureItem[];
    tenantId: number;
    isOpen: boolean;
    onToggle: () => void;
}) {
    const overrideCount = features.filter((f) => f.override && !f.override.is_expired).length;

    return (
        <Card className="overflow-hidden">
            <CardHeader
                className="cursor-pointer select-none bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100/70 dark:hover:bg-slate-800 transition-colors py-2.5 px-3.5"
                onClick={onToggle}
            >
                <div className="flex items-center gap-2">
                    {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <CardTitle className="text-[13px]">{groupName}</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                    {overrideCount > 0 && (
                        <Badge variant="amber" className="text-[10px]">
                            {overrideCount} override{overrideCount > 1 ? 's' : ''}
                        </Badge>
                    )}
                    <span className="text-[11px] text-slate-400 tabular-nums">
                        {features.length} feature{features.length > 1 ? 's' : ''}
                    </span>
                </div>
            </CardHeader>

            {isOpen && (
                <CardContent className="p-0 divide-y divide-slate-100 dark:divide-slate-800">
                    {features.map((f) => (
                        <FeatureRow key={f.key} feature={f} tenantId={tenantId} />
                    ))}
                </CardContent>
            )}
        </Card>
    );
}

// ─── Main Page ─────────────────────────────────────────────────
export default function TenantAccess({ tenant, features }: TenantAccessProps) {
    const [search, setSearch] = useState('');
    const [onlyOverridden, setOnlyOverridden] = useState(false);
    const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

    const allGroups = useMemo(() => Object.entries(features), [features]);

    const totalFeatures = useMemo(
        () => allGroups.reduce((acc, [, fs]) => acc + fs.length, 0),
        [allGroups],
    );

    const totalOverrides = useMemo(
        () =>
            allGroups
                .flatMap(([, fs]) => fs)
                .filter((f) => f.override && !f.override.is_expired).length,
        [allGroups],
    );

    const filteredGroups = useMemo(() => {
        const q = search.trim().toLowerCase();
        return allGroups
            .map(([groupName, fs]) => {
                const filtered = fs.filter((f) => {
                    if (onlyOverridden && (!f.override || f.override.is_expired)) {
                        return false;
                    }
                    if (!q) return true;
                    return (
                        f.key.toLowerCase().includes(q) ||
                        f.description.toLowerCase().includes(q) ||
                        groupName.toLowerCase().includes(q)
                    );
                });
                return [groupName, filtered] as [string, FeatureItem[]];
            })
            .filter(([, fs]) => fs.length > 0);
    }, [allGroups, search, onlyOverridden]);

    const toggleGroup = (name: string) => {
        setCollapsedGroups((prev) => ({ ...prev, [name]: !prev[name] }));
    };

    return (
        <AppLayout title={`Feature Access — ${tenant.name}`}>
            <div className="space-y-3">
                {/* Single Minimal Header + Search/Filter Bar */}
                <Card>
                    <CardContent className="p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <Link
                                href={route('admin.tenants')}
                                className="inline-flex items-center justify-center w-7 h-7 rounded-[2px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#0E5F3F] hover:text-[#0E5F3F] transition-colors shrink-0"
                                title="Back to Tenant Registry"
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                            </Link>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <ShieldCheck className="w-3.5 h-3.5 text-[#0E5F3F] shrink-0" />
                                    <h1 className="text-[14px] font-bold text-slate-900 dark:text-slate-100 truncate">
                                        {tenant.name}
                                    </h1>
                                    <span className="text-[10px] font-mono text-slate-400">
                                        ({tenant.slug})
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Owner: {tenant.owner ?? '—'} · {totalOverrides > 0 ? `${totalOverrides} active override${totalOverrides > 1 ? 's' : ''}` : 'Using plan defaults'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                            <div className="relative flex-1 sm:w-64">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search features..."
                                    className="w-full h-7 pl-8 pr-2.5 text-xs rounded-[2px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0E5F3F]"
                                />
                            </div>

                            <div className="inline-flex rounded-[2px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setOnlyOverridden(false)}
                                    className={`px-2.5 py-1 text-[11px] font-medium rounded-[1px] transition-colors ${
                                        !onlyOverridden
                                            ? 'bg-white dark:bg-slate-700 text-[#0E5F3F] dark:text-emerald-300 shadow-xs'
                                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
                                    }`}
                                >
                                    All ({totalFeatures})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setOnlyOverridden(true)}
                                    className={`px-2.5 py-1 text-[11px] font-medium rounded-[1px] transition-colors ${
                                        onlyOverridden
                                            ? 'bg-white dark:bg-slate-700 text-[#0E5F3F] dark:text-emerald-300 shadow-xs'
                                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
                                    }`}
                                >
                                    Overridden ({totalOverrides})
                                </button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Feature Groups Grid */}
                {filteredGroups.length === 0 ? (
                    <Card>
                        <CardContent className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                            No features match your current filter.
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start">
                        {filteredGroups.map(([groupName, fs]) => (
                            <FeatureGroup
                                key={groupName}
                                groupName={groupName}
                                features={fs}
                                tenantId={tenant.id}
                                isOpen={!collapsedGroups[groupName]}
                                onToggle={() => toggleGroup(groupName)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
