import { FormEvent, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { CheckCircle2, FileText, Plus, X, XCircle } from 'lucide-react';
import { Card, CardContent } from '@/Components/ui/Card';
import { Button } from '@/Components/ui/Button';
import { Badge } from '@/Components/ui/Badge';
import { formatCurrency } from '@/lib/format';

export interface SubscriberQuotationItem {
    id: number;
    quotation_number: string;
    tenant_name: string;
    plan_name: string;
    title: string;
    billing_cycle: 'monthly' | 'annual';
    base_price: number;
    discount_percent: number;
    yearly_free_months: number;
    final_price: number;
    currency_code: string;
    max_pharmacies?: number | null;
    max_branches?: number | null;
    max_users?: number | null;
    max_medicines?: number | null;
    requested_module_keys?: string[];
    valid_until?: string | null;
    is_expired?: boolean;
    notes?: string | null;
    status: 'requested' | 'sent' | 'accepted' | 'declined' | 'expired';
    created_at?: string | null;
}

interface ModuleOption {
    id: number;
    key: string;
    name: string;
}

interface CustomQuotationOfferListProps {
    quotations: SubscriberQuotationItem[];
    isAdminOwner: boolean;
    availableModules?: ModuleOption[];
}

export function CustomQuotationOfferList({
    quotations,
    isAdminOwner,
    availableModules = [],
}: CustomQuotationOfferListProps) {
    const [busyId, setBusyId] = useState<number | null>(null);
    const [showRequestForm, setShowRequestForm] = useState(false);

    const requestForm = useForm({
        title: '',
        billing_cycle: 'annual' as 'monthly' | 'annual',
        max_branches: '2',
        max_users: '10',
        requested_module_keys: availableModules.slice(0, 4).map((m) => m.key),
        notes: '',
    });

    const toggleModuleKey = (key: string) => {
        const current = requestForm.data.requested_module_keys;
        if (current.includes(key)) {
            requestForm.setData(
                'requested_module_keys',
                current.filter((k) => k !== key)
            );
        } else {
            requestForm.setData('requested_module_keys', [...current, key]);
        }
    };

    const handleRequestSubmit = (e: FormEvent) => {
        e.preventDefault();
        requestForm.post(route('subscription.quotations.request'), {
            preserveScroll: true,
            onSuccess: () => {
                setShowRequestForm(false);
                requestForm.reset('title', 'notes');
            },
        });
    };

    if ((!quotations || quotations.length === 0) && !isAdminOwner) {
        return null;
    }

    const handleAccept = (id: number) => {
        setBusyId(id);
        router.post(
            route('subscription.quotations.accept', id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyId(null),
            }
        );
    };

    const handleDecline = (id: number) => {
        setBusyId(id);
        router.post(
            route('subscription.quotations.decline', id),
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyId(null),
            }
        );
    };

    return (
        <Card className="mb-5 border-[#0E5F3F]/30">
            <CardContent className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-[#0E5F3F]" />
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                Custom Subscription Quotations
                            </h3>
                            <p className="text-[11px] text-slate-500">
                                Need specific features or custom pricing? Request a tailored quote or accept an offer below.
                            </p>
                        </div>
                    </div>

                    {isAdminOwner && (
                        <Button
                            size="sm"
                            variant={showRequestForm ? 'outline' : 'primary'}
                            onClick={() => setShowRequestForm((prev) => !prev)}
                        >
                            {showRequestForm ? (
                                <>
                                    <X className="h-3.5 w-3.5" />
                                    Close
                                </>
                            ) : (
                                <>
                                    <Plus className="h-3.5 w-3.5" />
                                    Request Custom Quote
                                </>
                            )}
                        </Button>
                    )}
                </div>

                {showRequestForm && isAdminOwner && (
                    <form
                        onSubmit={handleRequestSubmit}
                        className="rounded-[3px] border border-[#0E5F3F]/30 bg-[#EAF5F0]/30 dark:bg-slate-900/50 p-4 space-y-3"
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="sm:col-span-2">
                                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                    Request Title (Optional)
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. Need Multi-Branch + AI Scanner + Accounting"
                                    value={requestForm.data.title}
                                    onChange={(e) => requestForm.setData('title', e.target.value)}
                                    className="w-full h-9 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                    Billing Cycle
                                </label>
                                <select
                                    value={requestForm.data.billing_cycle}
                                    onChange={(e) =>
                                        requestForm.setData('billing_cycle', e.target.value as 'monthly' | 'annual')
                                    }
                                    className="w-full h-9 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
                                >
                                    <option value="annual">Annual (Yearly)</option>
                                    <option value="monthly">Monthly</option>
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                        Branches
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={requestForm.data.max_branches}
                                        onChange={(e) => requestForm.setData('max_branches', e.target.value)}
                                        className="w-full h-9 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                        Staff
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={requestForm.data.max_users}
                                        onChange={(e) => requestForm.setData('max_users', e.target.value)}
                                        className="w-full h-9 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-mono"
                                    />
                                </div>
                            </div>
                        </div>

                        {availableModules.length > 0 && (
                            <div>
                                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Select Required Features / Modules *
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {availableModules.map((mod) => {
                                        const checked = requestForm.data.requested_module_keys.includes(mod.key);
                                        return (
                                            <button
                                                key={mod.key}
                                                type="button"
                                                onClick={() => toggleModuleKey(mod.key)}
                                                className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                                    checked
                                                        ? 'border-[#0E5F3F] bg-[#0E5F3F] text-white'
                                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-[#0E5F3F]/50'
                                                }`}
                                            >
                                                {checked ? '✓ ' : '+ '}
                                                {mod.name}
                                            </button>
                                        );
                                    })}
                                </div>
                                {requestForm.errors.requested_module_keys && (
                                    <p className="mt-1 text-[11px] text-rose-600">
                                        {requestForm.errors.requested_module_keys}
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                            <div className="flex-1">
                                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                    Additional Notes / Requirements
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. We have 3 outlets in Dhaka and need custom wholesale billing + AI scan."
                                    value={requestForm.data.notes}
                                    onChange={(e) => requestForm.setData('notes', e.target.value)}
                                    className="w-full h-9 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs"
                                />
                            </div>
                            <Button type="submit" size="sm" variant="primary" disabled={requestForm.processing}>
                                {requestForm.processing ? 'Sending...' : 'Submit Quote Request'}
                            </Button>
                        </div>
                    </form>
                )}

                {quotations.length > 0 && (
                    <div className="space-y-2.5">
                        {quotations.map((q) => {
                            const isSent = q.status === 'sent' && !q.is_expired;
                            const isRequested = q.status === 'requested';
                            const statusVariant =
                                q.status === 'accepted'
                                    ? 'emerald'
                                    : q.status === 'declined' || q.is_expired
                                      ? 'rose'
                                      : 'amber';

                            return (
                                <div
                                    key={q.id}
                                    className={`rounded-[3px] border p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                                        isSent
                                            ? 'border-[#0E5F3F]/40 bg-[#EAF5F0]/40 dark:bg-[#0E5F3F]/10'
                                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30'
                                    }`}
                                >
                                    <div className="space-y-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-[11px] font-bold text-[#0E5F3F]">
                                                {q.quotation_number}
                                            </span>
                                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                                {q.title}
                                            </span>
                                            <Badge variant={statusVariant}>
                                                {q.is_expired
                                                    ? 'expired'
                                                    : isRequested
                                                      ? 'pending admin quote'
                                                      : q.status}
                                            </Badge>
                                            <span className="text-[11px] text-slate-500">
                                                · {q.tenant_name} · {q.plan_name} ({q.billing_cycle})
                                            </span>
                                        </div>

                                        {!isRequested && (
                                            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                                                <span className="font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                                                    {formatCurrency(q.final_price, q.currency_code)}
                                                    <span className="font-normal text-slate-500">
                                                        /{q.billing_cycle === 'annual' ? 'yr' : 'mo'}
                                                    </span>
                                                </span>
                                                {q.base_price > q.final_price && (
                                                    <span className="text-[11px] text-slate-400 line-through tabular-nums">
                                                        {formatCurrency(q.base_price, q.currency_code)}
                                                    </span>
                                                )}
                                                {q.discount_percent > 0 && (
                                                    <span className="rounded-[2px] bg-[#EAF5F0] px-1.5 py-0.5 text-[10px] font-bold text-[#0E5F3F] border border-[#0E5F3F]/25">
                                                        {q.discount_percent}% OFF
                                                    </span>
                                                )}
                                                {q.billing_cycle === 'annual' && q.yearly_free_months > 0 && (
                                                    <span className="rounded-[2px] bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                                                        {q.yearly_free_months}m Free
                                                    </span>
                                                )}
                                                {q.valid_until && (
                                                    <span className="text-[11px] text-slate-500">
                                                        Valid until {q.valid_until}
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                        {q.requested_module_keys && q.requested_module_keys.length > 0 && (
                                            <div className="flex flex-wrap gap-1 pt-0.5">
                                                {q.requested_module_keys.map((key) => (
                                                    <span
                                                        key={key}
                                                        className="rounded-[2px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300"
                                                    >
                                                        {availableModules.find((m) => m.key === key)?.name ?? key}
                                                    </span>
                                                ))}
                                            </div>
                                        )}

                                        {q.notes && (
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                                {q.notes}
                                            </p>
                                        )}
                                    </div>

                                    {isSent && isAdminOwner && (
                                        <div className="flex items-center gap-2 shrink-0">
                                            <Button
                                                size="sm"
                                                variant="primary"
                                                disabled={busyId === q.id}
                                                onClick={() => handleAccept(q.id)}
                                            >
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                {busyId === q.id ? 'Activating...' : 'Accept & Activate'}
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={busyId === q.id}
                                                onClick={() => handleDecline(q.id)}
                                            >
                                                <XCircle className="h-3.5 w-3.5" />
                                                Decline
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
