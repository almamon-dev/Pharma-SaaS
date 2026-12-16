import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Building2,
    Check,
    CreditCard,
    GitBranch,
    Package,
    Sparkles,
    Users,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/Components/ui/Button';
import {
    CustomQuotationOfferList,
    SubscriberQuotationItem,
} from '@/Components/CustomQuotationOfferList';
import { PlanSummary, SharedPageProps, SubscriptionUsage } from '@/types';
import { formatCurrency, formatQuotaLimit } from '@/lib/format';

interface PlansIndexProps {
    plans: PlanSummary[];
    businessName: string;
    isAdminOwner: boolean;
    usage: SubscriptionUsage;
    selectedPlanKey?: string | null;
    quotations?: SubscriberQuotationItem[];
    availableModules?: Array<{ id: number; key: string; name: string }>;
}

export default function PlansIndex({
    plans,
    businessName,
    isAdminOwner,
    usage,
    selectedPlanKey,
    quotations = [],
    availableModules = [],
}: PlansIndexProps) {
    const { subscription, tenant } = usePage<SharedPageProps>().props;
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(
        subscription?.billing_cycle === 'annual' ? 'annual' : 'monthly'
    );
    const paymentMethod = subscription?.has_subscription ? 'card' : 'trial';
    const [submittingKey, setSubmittingKey] = useState<string | null>(null);

    const activePlanKey = subscription?.plan?.key ?? '';
    const maxFreeMonths =
        plans.length > 0
            ? Math.max(...plans.map((p) => Number(p.yearly_free_months ?? 0)))
            : 2;

    const handleSelectPlan = (planKey: string) => {
        setSubmittingKey(planKey);
        router.post(
            route('subscription.store'),
            {
                plan_key: planKey,
                billing_cycle: billingCycle,
                payment_method: paymentMethod,
            },
            {
                preserveScroll: true,
                onFinish: () => setSubmittingKey(null),
            }
        );
    };

    return (
        <AppLayout
            title="Plans & Billing"
            subtitle={`Transparent pricing for ${businessName}. Upgrade, switch, or start your 14-day free trial anytime.`}
            actions={
                subscription?.has_subscription ? (
                    <Link href={route('subscription.index')}>
                        <Button variant="outline" size="md">
                            <CreditCard className="h-3.5 w-3.5" />
                            Billing & Invoices
                        </Button>
                    </Link>
                ) : null
            }
        >
            <div className="w-full space-y-3 pb-4">
                {/* Stripe-style Top Summary + Segmented Billing Toggle */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-[4px] border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#1e2329] px-4 py-2.5 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700">
                            <Building2 className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                    {businessName}
                                </span>
                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                        subscription?.is_usable
                                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60'
                                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                                    }`}
                                >
                                    <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                            subscription?.is_usable
                                                ? 'bg-emerald-500'
                                                : 'bg-amber-500'
                                        }`}
                                    />
                                    {subscription?.is_usable
                                        ? `${subscription.plan?.name} · ${subscription.status}`
                                        : 'Select a plan to activate'}
                                </span>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                                {tenant?.currentTenant?.domain ? (
                                    <>
                                        <span className="font-medium text-slate-700 dark:text-slate-300">
                                            {tenant.currentTenant.domain}
                                        </span>
                                        {' · '}
                                    </>
                                ) : null}
                                {usage.tenants} tenant · {usage.branches} branch ·{' '}
                                {usage.employees} staff
                            </p>
                        </div>
                    </div>

                    {/* Segmented Pill Toggle */}
                    <div className="inline-flex shrink-0 items-center rounded-full bg-slate-100 dark:bg-slate-800/80 p-1 border border-slate-200/80 dark:border-slate-700 self-start md:self-center">
                        <button
                            type="button"
                            onClick={() => setBillingCycle('monthly')}
                            className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                                billingCycle === 'monthly'
                                    ? 'bg-white dark:bg-[#1e2329] text-slate-900 dark:text-white shadow-xs'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                            }`}
                        >
                            Monthly
                        </button>
                        <button
                            type="button"
                            onClick={() => setBillingCycle('annual')}
                            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                                billingCycle === 'annual'
                                    ? 'bg-white dark:bg-[#1e2329] text-slate-900 dark:text-white shadow-xs'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                            }`}
                        >
                            <span>Annual</span>
                            {maxFreeMonths > 0 && (
                                <span className="rounded-full bg-[#EAF5F0] dark:bg-[#0E5F3F]/30 text-[#0E5F3F] dark:text-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                                    Save {maxFreeMonths}m
                                </span>
                            )}
                        </button>
                    </div>
                </div>

                {/* Custom Quotations */}
                <CustomQuotationOfferList
                    quotations={quotations}
                    isAdminOwner={isAdminOwner}
                    availableModules={availableModules}
                />

                {/* Stripe-style 3-Column Pricing Cards */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
                    {plans.map((plan) => {
                        const isCurrent =
                            activePlanKey === plan.key &&
                            Boolean(subscription?.is_usable);
                        const unitPrice =
                            billingCycle === 'annual'
                                ? Number(plan.annual_price ?? 0)
                                : Number(plan.monthly_price ?? 0);
                        const discountPercent = Math.max(
                            0,
                            Math.min(95, Number(plan.discount_percent ?? 0))
                        );
                        const effectiveUnitPrice =
                            discountPercent > 0
                                ? Math.round(
                                      unitPrice * (1 - discountPercent / 100) * 100
                                  ) / 100
                                : unitPrice;
                        const planFreeMonths = Number(
                            plan.yearly_free_months ?? 0
                        );
                        const exceedsCurrentUsage =
                            usage.tenants > plan.max_pharmacies ||
                            usage.branches > plan.max_branches;
                        const isSelectedFromUrl = Boolean(
                            selectedPlanKey && selectedPlanKey === plan.key
                        );
                        const isHighlighted =
                            isCurrent || isSelectedFromUrl || Boolean(plan.is_popular);

                        return (
                            <div
                                key={plan.key}
                                className={`relative rounded-[4px] bg-white dark:bg-[#1e2329] p-4 sm:p-5 flex flex-col justify-between transition-all ${
                                    isHighlighted
                                        ? 'border-2 border-[#0E5F3F] shadow-[0_12px_32px_rgba(14,95,63,0.08)]'
                                        : 'border border-slate-200/90 dark:border-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700'
                                }`}
                            >
                                <div>
                                    {/* Card Title + Badge */}
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                                                {plan.name}
                                            </h3>
                                            {plan.name_bn && (
                                                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                                                    {plan.name_bn}
                                                </p>
                                            )}
                                        </div>

                                        {isCurrent ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-semibold shrink-0">
                                                Current Plan
                                            </span>
                                        ) : isSelectedFromUrl ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#0E5F3F] text-white px-2.5 py-0.5 text-[11px] font-semibold shrink-0">
                                                Selected
                                            </span>
                                        ) : plan.is_popular ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5F0] dark:bg-[#0E5F3F]/30 text-[#0E5F3F] dark:text-emerald-300 px-2.5 py-0.5 text-[11px] font-semibold shrink-0">
                                                <Sparkles className="h-3 w-3" />
                                                Recommended
                                            </span>
                                        ) : null}
                                    </div>

                                    {plan.description && (
                                        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-snug min-h-[28px]">
                                            {plan.description}
                                        </p>
                                    )}

                                    {/* Price Block */}
                                    <div className="mt-3">
                                        <div className="flex flex-wrap items-baseline gap-2">
                                            <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                                                {paymentMethod === 'trial'
                                                    ? '৳0'
                                                    : formatCurrency(
                                                          effectiveUnitPrice,
                                                          plan.currency_code ?? 'BDT'
                                                      )}
                                            </span>
                                            {paymentMethod !== 'trial' &&
                                                discountPercent > 0 && (
                                                    <span className="text-sm text-slate-400 line-through tabular-nums">
                                                        {formatCurrency(
                                                            unitPrice,
                                                            plan.currency_code ??
                                                                'BDT'
                                                        )}
                                                    </span>
                                                )}
                                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                                {paymentMethod === 'trial'
                                                    ? `/ ${plan.trial_days ?? 14} days`
                                                    : `/ ${billingCycle === 'annual' ? 'year' : 'month'}`}
                                            </span>
                                        </div>

                                        <div className="mt-1.5 min-h-[20px] flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                            {paymentMethod === 'trial' && (
                                                <span>
                                                    Then{' '}
                                                    {formatCurrency(
                                                        effectiveUnitPrice,
                                                        plan.currency_code ?? 'BDT'
                                                    )}
                                                    /
                                                    {billingCycle === 'annual'
                                                        ? 'yr'
                                                        : 'mo'}
                                                </span>
                                            )}
                                            {discountPercent > 0 && (
                                                <span className="rounded-full bg-[#EAF5F0] dark:bg-[#0E5F3F]/30 text-[#0E5F3F] dark:text-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                                                    {discountPercent}% OFF
                                                </span>
                                            )}
                                            {billingCycle === 'annual' &&
                                                planFreeMonths > 0 && (
                                                    <span className="rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[10px] font-bold">
                                                        {planFreeMonths} months free
                                                    </span>
                                                )}
                                        </div>
                                    </div>

                                    {/* Stripe-style Primary CTA Right Under Price */}
                                    <div className="mt-3">
                                        {exceedsCurrentUsage && (
                                            <p className="mb-2 text-[11px] font-semibold text-amber-600">
                                                Your current usage exceeds this
                                                tier quota.
                                            </p>
                                        )}
                                        {isAdminOwner ? (
                                            <button
                                                type="button"
                                                disabled={
                                                    exceedsCurrentUsage ||
                                                    submittingKey === plan.key
                                                }
                                                onClick={() =>
                                                    handleSelectPlan(plan.key)
                                                }
                                                className={`w-full h-9 rounded-[4px] px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                                    isCurrent
                                                        ? 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50'
                                                        : isHighlighted
                                                          ? 'bg-[#0E5F3F] hover:bg-[#09472E] text-white shadow-xs'
                                                          : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 shadow-xs'
                                                }`}
                                            >
                                                <span>
                                                    {submittingKey === plan.key
                                                        ? 'Activating...'
                                                        : isCurrent
                                                          ? 'Renew / Switch Billing'
                                                          : paymentMethod === 'trial'
                                                            ? `Start ${plan.trial_days ?? 14}-Day Free Trial`
                                                            : `Get ${plan.name}`}
                                                </span>
                                                <ArrowRight className="h-3.5 w-3.5" />
                                            </button>
                                        ) : (
                                            <p className="text-center text-xs text-slate-400 py-2">
                                                Only Business Owners can change
                                                plans.
                                            </p>
                                        )}
                                    </div>

                                    {/* Divider + Quotas */}
                                    <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                                            Plan Limits & Features
                                        </p>

                                        <div className="grid grid-cols-2 gap-2 mb-3 text-xs text-slate-700 dark:text-slate-300">
                                            <div className="flex items-center gap-2">
                                                <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                                <span>
                                                    <strong className="text-slate-900 dark:text-white">
                                                        {formatQuotaLimit(
                                                            plan.max_pharmacies
                                                        )}
                                                    </strong>{' '}
                                                    Tenants
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <GitBranch className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                                <span>
                                                    <strong className="text-slate-900 dark:text-white">
                                                        {formatQuotaLimit(
                                                            plan.max_branches
                                                        )}
                                                    </strong>{' '}
                                                    Branches
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                                <span>
                                                    <strong className="text-slate-900 dark:text-white">
                                                        {formatQuotaLimit(
                                                            plan.max_users
                                                        )}
                                                    </strong>{' '}
                                                    Staff
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Package className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                                <span>
                                                    <strong className="text-slate-900 dark:text-white">
                                                        {plan.max_medicines.toLocaleString()}
                                                    </strong>{' '}
                                                    SKUs
                                                </span>
                                            </div>
                                        </div>

                                        <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                                            {(plan.features ?? []).map((feat) => (
                                                <li
                                                    key={feat}
                                                    className="flex items-start gap-2.5"
                                                >
                                                    <Check className="h-3.5 w-3.5 text-[#0E5F3F] dark:text-emerald-400 shrink-0 mt-0.5" />
                                                    <span>{feat}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                {(plan.modules ?? []).length > 0 && (
                                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                                        <p className="text-[11px] text-slate-400 leading-relaxed">
                                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                                                Modules:{' '}
                                            </span>
                                            {(plan.modules ?? [])
                                                .map((mod) => mod.name)
                                                .join(' · ')}
                                        </p>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </AppLayout>
    );
}
