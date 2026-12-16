import { useEffect, useMemo, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    CheckSquare,
    ClipboardList,
    Clock,
    Contact2,
    DollarSign,
    FilePlus2,
    GitBranch,
    Monitor,
    Package,
    ReceiptText,
    RefreshCw,
    ShoppingCart,
    Target,
    TrendingUp,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/Card';
import { StatusDot } from '@/Components/ui/StatusDot';
import { Button } from '@/Components/ui/Button';
import { MetricCard } from '@/Components/cards/MetricCard';
import { PageLoadingSkeleton } from '@/Components/ui/PageLoadingSkeleton';
import { DataTable, Column, EmptyState } from '@/Components/tables';
import { SharedPageProps } from '@/types';
import { formatCurrency } from '@/lib/format';

interface ExpiringBatchRow {
    id: number;
    batch_number: string;
    medicine_name: string;
    medicine_sku: string;
    unit: string;
    branch_name: string;
    branch_code: string;
    quantity_available: number;
    expiry_date: string;
    days_remaining: number;
}

interface RecentSaleRow {
    id: number;
    invoice_number: string;
    customer_name: string;
    cashier_name: string;
    branch_code?: string | null;
    total_amount: number;
    payment_method: string;
    payment_status: string;
    order_status?: string | null;
    sold_at: string;
}

interface BranchPerfRow {
    id: number;
    name: string;
    code: string;
    city?: string | null;
    today_sales: number;
    total_sales: number;
    total_bills: number;
    open_counters: number;
    total_counters: number;
}

interface TopProductRow {
    id: number;
    name: string;
    generic_name?: string | null;
    sku: string;
    unit_price: number;
    total_qty: number;
    total_revenue: number;
}

interface RoleContext {
    role: 'owner' | 'co_admin' | 'manager' | 'salesman' | string;
    label: string;
    badge: string;
    isOwner: boolean;
    isCoAdmin: boolean;
    isManager: boolean;
    isSalesman: boolean;
}

interface DashboardProps {
    stats: {
        totalMedicines: number;
        totalStockUnits: number;
        inventoryValuation?: number | null;
        expiringSoonCount: number;
        lowStockCount: number;
        todaySalesTotal: number;
        todaySalesCount: number;
        allTimeSalesTotal: number;
        pendingApprovalsCount: number;
        cashDiscrepancyCount: number;
        cashDiscrepancyTotal: number;
        openCountersCount: number;
        totalCountersCount: number;
        waitingQueueCount: number;
        myTodaySalesTotal: number;
        myTodaySalesCount: number;
        salesmanDailyTarget: number;
        targetAchievementPct: number;
        awaitingPaymentCount: number;
        awaitingPaymentTotal: number;
        branchCount: number;
        totalBranchesInCompany: number;
        teamCount: number;
    };
    grossProfitSummary?: {
        totalGrossProfit: number;
        todayGrossProfit: number;
        marginPercent: number;
    } | null;
    branchPerformance?: BranchPerfRow[];
    topSellingProducts?: TopProductRow[];
    expiringBatches?: ExpiringBatchRow[];
    lowStockMedicines?: Array<{
        id: number;
        name: string;
        sku: string;
        unit: string;
        available_stock: number;
        reorder_level: number;
    }>;
    recentSales?: RecentSaleRow[];
    recentAuditLogs?: Array<{
        id: number;
        action: string;
        description: string;
        user_name: string;
        created_at: string;
    }>;
    usage?: {
        tenants?: { used: number; limit: number };
        branches?: { used: number; limit: number };
        users?: { used: number; limit: number };
        medicines?: { used: number; limit: number };
    } | null;
    roleContext?: RoleContext;
}

export default function Dashboard({
    stats,
    grossProfitSummary,
    branchPerformance = [],
    topSellingProducts = [],
    expiringBatches = [],
    lowStockMedicines = [],
    recentSales = [],
    recentAuditLogs = [],
    usage,
    roleContext,
}: DashboardProps) {
    const { props: pageProps } = usePage<SharedPageProps>();
    const { tenant } = pageProps;
    const currency = tenant?.currentTenant?.currency_code ?? 'BDT';
    const isSimpleMode = tenant?.currentTenant?.operation_mode === 'simple';

    const [isBootstrapping, setIsBootstrapping] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        const timer = window.setTimeout(() => setIsBootstrapping(false), 220);
        return () => window.clearTimeout(timer);
    }, []);

    const handleLiveRefresh = () => {
        router.reload({
            only: [
                'stats',
                'grossProfitSummary',
                'branchPerformance',
                'topSellingProducts',
                'expiringBatches',
                'lowStockMedicines',
                'recentSales',
                'recentAuditLogs',
                'usage',
            ],
            onStart: () => setIsRefreshing(true),
            onFinish: () => setIsRefreshing(false),
        });
    };

    const isOwner = Boolean(roleContext?.isOwner);
    const isCoAdmin = Boolean(roleContext?.isCoAdmin);
    const isManager = Boolean(roleContext?.isManager);
    const isSalesman = Boolean(roleContext?.isSalesman);

    const usagePercent = (used: number, limit: number) =>
        limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

    const branchColumns = useMemo<Column<BranchPerfRow>[]>(
        () => [
            {
                id: 'name',
                label: 'Branch',
                sortable: true,
                render: (b) => (
                    <div>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {b.name}
                        </span>
                        <span className="ml-1.5 text-[11px] text-slate-400 tabular-nums">
                            ({b.code})
                        </span>
                    </div>
                ),
            },
            {
                id: 'open_counters',
                label: 'Counters Open',
                sortable: true,
                render: (b) => (
                    <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                        {b.open_counters} / {b.total_counters}
                    </span>
                ),
            },
            {
                id: 'today_sales',
                label: "Today's Sales",
                sortable: true,
                className: 'text-right',
                render: (b) => (
                    <span className="text-xs font-bold tabular-nums text-[#0E5F3F] dark:text-emerald-400">
                        {formatCurrency(b.today_sales, currency)}
                    </span>
                ),
            },
            {
                id: 'total_sales',
                label: 'Total Sales',
                sortable: true,
                className: 'text-right',
                render: (b) => (
                    <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatCurrency(b.total_sales, currency)}
                    </span>
                ),
            },
            {
                id: 'total_bills',
                label: 'Bills',
                sortable: true,
                className: 'text-right',
                render: (b) => (
                    <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                        {b.total_bills}
                    </span>
                ),
            },
        ],
        [currency]
    );

    const topProductsColumns = useMemo<Column<TopProductRow>[]>(
        () => [
            {
                id: 'name',
                label: 'Medicine',
                sortable: true,
                render: (p) => (
                    <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {p.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                            {p.generic_name || p.sku}
                        </div>
                    </div>
                ),
            },
            {
                id: 'unit_price',
                label: 'Unit Price',
                sortable: true,
                className: 'text-right',
                render: (p) => (
                    <span className="tabular-nums text-xs font-medium text-slate-700 dark:text-slate-300">
                        {formatCurrency(p.unit_price, currency)}
                    </span>
                ),
            },
            {
                id: 'total_qty',
                label: 'Units Sold',
                sortable: true,
                className: 'text-right',
                render: (p) => (
                    <span className="tabular-nums text-xs font-bold text-[#0E5F3F] dark:text-emerald-400">
                        {p.total_qty.toLocaleString()}
                    </span>
                ),
            },
            {
                id: 'total_revenue',
                label: 'Sales Value',
                sortable: true,
                className: 'text-right',
                render: (p) => (
                    <span className="tabular-nums text-xs font-bold text-slate-900 dark:text-slate-100">
                        {formatCurrency(p.total_revenue, currency)}
                    </span>
                ),
            },
        ],
        [currency]
    );

    const expiringColumns = useMemo<Column<ExpiringBatchRow>[]>(
        () => [
            {
                id: 'medicine_name',
                label: 'Medicine',
                sortable: true,
                render: (batch) => (
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {batch.medicine_name}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                            {batch.medicine_sku}
                        </span>
                    </div>
                ),
            },
            {
                id: 'batch_number',
                label: 'Batch',
                render: (batch) => (
                    <span className="tabular-nums text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {batch.batch_number}
                    </span>
                ),
            },
            {
                id: 'quantity_available',
                label: 'Qty On Shelf',
                sortable: true,
                className: 'text-right',
                render: (batch) => (
                    <span className="tabular-nums text-xs font-bold text-slate-800 dark:text-slate-200">
                        {batch.quantity_available.toLocaleString()}{' '}
                        <span className="text-[10px] text-slate-400 font-normal">
                            {batch.unit}
                        </span>
                    </span>
                ),
            },
            {
                id: 'expiry_date',
                label: 'Expires',
                sortable: true,
                render: (batch) => {
                    const isUrgent = batch.days_remaining <= 15;
                    const isExpired = batch.days_remaining <= 0;
                    return (
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                            <span
                                className={`tabular-nums text-xs font-semibold ${
                                    isExpired
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : isUrgent
                                          ? 'text-amber-600 dark:text-amber-400'
                                          : 'text-slate-600 dark:text-slate-300'
                                }`}
                            >
                                {batch.expiry_date}
                            </span>
                            <span
                                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-[2px] ${
                                    isExpired
                                        ? 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                                        : isUrgent
                                          ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                }`}
                            >
                                {isExpired ? 'Expired' : `${batch.days_remaining}d`}
                            </span>
                        </div>
                    );
                },
            },
        ],
        []
    );

    const recentSalesColumns = useMemo<Column<RecentSaleRow>[]>(
        () => [
            {
                id: 'invoice_number',
                label: isSalesman ? 'Order #' : 'Invoice / Order',
                render: (sale) => (
                    <div className="flex items-center gap-1.5">
                        <span className="tabular-nums text-xs font-bold text-[#0E5F3F] dark:text-emerald-400">
                            {sale.invoice_number}
                        </span>
                        {sale.branch_code && !isManager && !isSalesman && (
                            <span className="text-[10px] tabular-nums text-slate-400">
                                ({sale.branch_code})
                            </span>
                        )}
                    </div>
                ),
            },
            {
                id: 'customer_name',
                label: 'Customer',
                render: (sale) => (
                    <div className="flex items-center gap-1">
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                            {sale.customer_name}
                        </span>
                        <span className="text-[11px] text-slate-400 truncate max-w-[140px]">
                            · {sale.sold_at}
                        </span>
                    </div>
                ),
            },
            {
                id: 'payment_status',
                label: 'Status',
                sortable: true,
                render: (sale) => {
                    const paid = sale.payment_status === 'paid';
                    return (
                        <span
                            className={`inline-flex px-2 py-0.5 rounded-[2px] text-[11px] font-semibold capitalize ${
                                paid
                                    ? 'bg-[#EAF5F0] text-[#0E5F3F] dark:bg-emerald-950/40 dark:text-emerald-400'
                                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                            }`}
                        >
                            {sale.payment_status.replace('_', ' ')}
                        </span>
                    );
                },
            },
            {
                id: 'total_amount',
                label: 'Amount',
                sortable: true,
                className: 'text-right',
                render: (sale) => (
                    <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatCurrency(sale.total_amount, currency)}
                    </span>
                ),
            },
        ],
        [currency, isManager, isSalesman]
    );

    const pageTitle = isOwner
        ? isSimpleMode
            ? 'Pharmacy Overview'
            : 'Company Overview'
        : isCoAdmin
          ? 'Operations Overview'
          : isManager
            ? 'Branch Overview'
            : 'Sales Home';

    const pageSubtitle = isSimpleMode
        ? `${tenant?.currentTenant?.name ?? 'Pharmacy'} · Single Pharmacy Mode`
        : isOwner
          ? `${tenant?.currentTenant?.name ?? 'Company'} · All ${stats.totalBranchesInCompany} Active Branches`
          : isCoAdmin
            ? `${tenant?.currentTenant?.name ?? 'Workspace'} · ${stats.branchCount} Assigned Branch(es)`
            : `${tenant?.currentTenant?.name ?? 'Workspace'} · ${tenant?.currentBranch?.name ?? 'Assigned Branch'}`;

    const renderHeaderActions = () => {
        if (isSalesman) {
            return (
                <>
                    <Link href={route('crm.customers')}>
                        <button
                            type="button"
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] hover:border-[#0E5F3F] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            <Contact2 className="h-3.5 w-3.5 text-[#0E5F3F]" />
                            Customers & Dues
                        </button>
                    </Link>
                    <Link href={route('sales.orders.my-orders')}>
                        <button
                            type="button"
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] hover:border-[#0E5F3F] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            <ClipboardList className="h-3.5 w-3.5 text-[#0E5F3F]" />
                            My Orders
                        </button>
                    </Link>
                    <Link href={route('sales.orders.create')}>
                        <Button variant="primary" size="sm">
                            <FilePlus2 className="h-3.5 w-3.5" />
                            New Sales Order
                        </Button>
                    </Link>
                </>
            );
        }

        if (isManager) {
            return (
                <>
                    <Link href={route('approvals.index')}>
                        <button
                            type="button"
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] hover:border-[#0E5F3F] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            <CheckSquare className="h-3.5 w-3.5 text-[#0E5F3F]" />
                            Approvals ({stats.pendingApprovalsCount})
                        </button>
                    </Link>
                    <Link href={route('counters.monitoring')}>
                        <Button variant="primary" size="sm">
                            <Monitor className="h-3.5 w-3.5" />
                            Counters Live View
                        </Button>
                    </Link>
                </>
            );
        }

        if (isSimpleMode) {
            return (
                <>
                    <Link href={route('inventory.index')}>
                        <button
                            type="button"
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] hover:border-[#0E5F3F] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            <Package className="h-3.5 w-3.5 text-[#0E5F3F]" />
                            Stock & Inventory
                        </button>
                    </Link>
                    <Link href={route('pos.index')}>
                        <Button variant="primary" size="sm">
                            <ShoppingCart className="h-3.5 w-3.5" />
                            POS Terminal
                        </Button>
                    </Link>
                </>
            );
        }

        return (
            <>
                <Link href={route('approvals.index')}>
                    <button
                        type="button"
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] hover:border-[#0E5F3F] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                        <CheckSquare className="h-3.5 w-3.5 text-[#0E5F3F]" />
                        Approvals ({stats.pendingApprovalsCount})
                    </button>
                </Link>
                <Link href={route('counters.monitoring')}>
                    <Button variant="primary" size="sm">
                        <Monitor className="h-3.5 w-3.5" />
                        Counter Monitoring
                    </Button>
                </Link>
            </>
        );
    };

    return (
        <AppLayout
            title={pageTitle}
            subtitle={pageSubtitle}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleLiveRefresh}
                        disabled={isRefreshing}
                        title="Refresh live dashboard"
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] hover:border-[#0E5F3F] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-60"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 text-[#0E5F3F] ${isRefreshing ? 'animate-spin' : ''}`} />
                        {isRefreshing ? 'Refreshing...' : 'Refresh'}
                    </button>
                    {renderHeaderActions()}
                </div>
            }
        >
            {isBootstrapping || isRefreshing ? (
                <PageLoadingSkeleton />
            ) : (
            <div className="space-y-3">
                {/* 1. SUPER ADMIN (BUSINESS OWNER) KPI ROW */}
                {isOwner && isSimpleMode && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl">
                        <MetricCard
                            title="Total Sales"
                            value={formatCurrency(stats.allTimeSalesTotal, currency)}
                            description={`Today: ${formatCurrency(stats.todaySalesTotal, currency)} (${stats.todaySalesCount} bills)`}
                            icon={DollarSign}
                            className="!bg-[#EEFBF3] dark:!bg-[#0E5F3F]/15 !border-[#D1F5DF] dark:!border-emerald-900/50"
                            colorClass="bg-white/80 dark:bg-[#0E5F3F]/25 text-[#0E5F3F]"
                            onClick={() => router.visit(route('accounting.dashboard'))}
                        />
                        <MetricCard
                            title="Gross Profit Summary"
                            value={formatCurrency(
                                grossProfitSummary?.totalGrossProfit ?? 0,
                                currency
                            )}
                            description={`Margin: ${grossProfitSummary?.marginPercent ?? 0}% · Today: ${formatCurrency(grossProfitSummary?.todayGrossProfit ?? 0, currency)}`}
                            icon={TrendingUp}
                            className="!bg-[#F4F3FF] dark:!bg-indigo-950/25 !border-[#E4E0FF] dark:!border-indigo-900/40"
                            colorClass="bg-white/80 dark:bg-indigo-900/30 text-indigo-600"
                            onClick={() => router.visit(route('accounting.simple-pnl'))}
                        />
                        <MetricCard
                            title="Active Medicines & Stock"
                            value={stats.totalMedicines}
                            description={`${stats.totalStockUnits.toLocaleString()} unit(s) available`}
                            icon={Package}
                            className="!bg-[#F3F6FA] dark:!bg-slate-800/50 !border-[#E2E8F0] dark:!border-slate-700"
                            colorClass="bg-white/80 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200"
                            onClick={() => router.visit(route('inventory.index'))}
                        />
                        <MetricCard
                            title="Low Stock & Expiry"
                            value={stats.lowStockCount}
                            description={`${stats.expiringSoonCount} near-expiry batch(es)`}
                            icon={AlertTriangle}
                            className="!bg-[#FEF9EC] dark:!bg-amber-950/25 !border-[#FBEAC0] dark:!border-amber-900/40"
                            colorClass="bg-white/80 dark:bg-amber-900/30 text-amber-600"
                            valueClassName={
                                stats.lowStockCount > 0 || stats.expiringSoonCount > 0 ? 'text-rose-600' : ''
                            }
                            onClick={() => router.visit(route('inventory.batches'))}
                        />
                    </div>
                )}
                {isOwner && !isSimpleMode && (
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 max-w-5xl">
                        <MetricCard
                            title="Total Company Sales"
                            value={formatCurrency(stats.allTimeSalesTotal, currency)}
                            description={`Today: ${formatCurrency(stats.todaySalesTotal, currency)} (${stats.todaySalesCount} bills)`}
                            icon={DollarSign}
                            colorClass="bg-[#EAF5F0] dark:bg-[#0E5F3F]/15 text-[#0E5F3F]"
                            onClick={() => router.visit(route('accounting.dashboard'))}
                        />
                        <MetricCard
                            title="Gross Profit Summary"
                            value={formatCurrency(
                                grossProfitSummary?.totalGrossProfit ?? 0,
                                currency
                            )}
                            description={`Margin: ${grossProfitSummary?.marginPercent ?? 0}% · Today: ${formatCurrency(grossProfitSummary?.todayGrossProfit ?? 0, currency)}`}
                            icon={TrendingUp}
                            colorClass="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600"
                            onClick={() => router.visit(route('accounting.simple-pnl'))}
                        />
                        <MetricCard
                            title="Active Branches"
                            value={`${stats.totalBranchesInCompany}`}
                            description={`${stats.openCountersCount} / ${stats.totalCountersCount} counters open now`}
                            icon={GitBranch}
                            colorClass="bg-blue-50 dark:bg-blue-500/10 text-blue-600"
                            onClick={() => router.visit(route('branches.index'))}
                        />
                        <MetricCard
                            title="Pending Approvals"
                            value={stats.pendingApprovalsCount}
                            description="Critical discount, return & voucher items"
                            icon={CheckSquare}
                            colorClass="bg-amber-50 dark:bg-amber-500/10 text-amber-600"
                            valueClassName={
                                stats.pendingApprovalsCount > 0 ? 'text-amber-600' : ''
                            }
                            onClick={() => router.visit(route('approvals.index'))}
                        />
                        <MetricCard
                            title="Cash Discrepancy Alerts"
                            value={formatCurrency(stats.cashDiscrepancyTotal, currency)}
                            description={`${stats.cashDiscrepancyCount} shift discrepancy flag(s)`}
                            icon={AlertTriangle}
                            colorClass="bg-rose-50 dark:bg-rose-500/10 text-rose-600"
                            valueClassName={
                                stats.cashDiscrepancyCount > 0 ? 'text-rose-600' : ''
                            }
                            onClick={() => router.visit(route('counters.monitoring'))}
                        />
                    </div>
                )}

                {/* 2. CO-ADMIN (DELEGATED OPERATIONS HEAD) KPI ROW — NO PROFIT OR BILLING */}
                {isCoAdmin && isSimpleMode && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <MetricCard
                            title="Today's Sales"
                            value={formatCurrency(stats.todaySalesTotal, currency)}
                            description={`${stats.todaySalesCount} bills today · Total ${formatCurrency(stats.allTimeSalesTotal, currency)}`}
                            icon={DollarSign}
                            colorClass="bg-[#EAF5F0] dark:bg-[#0E5F3F]/15 text-[#0E5F3F]"
                            onClick={() => router.visit(route('accounting.day-book'))}
                        />
                        <MetricCard
                            title="Active Medicines & Stock"
                            value={stats.totalMedicines}
                            description={`${stats.totalStockUnits.toLocaleString()} unit(s) available`}
                            icon={Package}
                            colorClass="bg-blue-50 dark:bg-blue-500/10 text-blue-600"
                            onClick={() => router.visit(route('inventory.index'))}
                        />
                        <MetricCard
                            title="Stock & Expiry Alerts"
                            value={stats.lowStockCount}
                            description={`${stats.expiringSoonCount} batch(es) nearing expiry`}
                            icon={AlertTriangle}
                            colorClass="bg-rose-50 dark:bg-rose-500/10 text-rose-600"
                            valueClassName={
                                stats.lowStockCount > 0 ? 'text-rose-600' : ''
                            }
                            onClick={() => router.visit(route('inventory.batches'))}
                        />
                    </div>
                )}
                {isCoAdmin && !isSimpleMode && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl">
                        <MetricCard
                            title="Assigned Branches Sales"
                            value={formatCurrency(stats.todaySalesTotal, currency)}
                            description={`${stats.todaySalesCount} bills today · Total ${formatCurrency(stats.allTimeSalesTotal, currency)}`}
                            icon={DollarSign}
                            colorClass="bg-[#EAF5F0] dark:bg-[#0E5F3F]/15 text-[#0E5F3F]"
                            onClick={() => router.visit(route('accounting.day-book'))}
                        />
                        <MetricCard
                            title="Pending Approvals"
                            value={stats.pendingApprovalsCount}
                            description="Discounts, returns & operational vouchers"
                            icon={CheckSquare}
                            colorClass="bg-amber-50 dark:bg-amber-500/10 text-amber-600"
                            valueClassName={
                                stats.pendingApprovalsCount > 0 ? 'text-amber-600' : ''
                            }
                            onClick={() => router.visit(route('approvals.index'))}
                        />
                        <MetricCard
                            title="Live Counters & Queue"
                            value={`${stats.openCountersCount} / ${stats.totalCountersCount}`}
                            description={`${stats.waitingQueueCount} order(s) active in queue`}
                            icon={Monitor}
                            colorClass="bg-blue-50 dark:bg-blue-500/10 text-blue-600"
                            onClick={() => router.visit(route('counters.monitoring'))}
                        />
                        <MetricCard
                            title="Stock & Expiry Alerts"
                            value={stats.lowStockCount}
                            description={`${stats.expiringSoonCount} batch(es) nearing expiry`}
                            icon={Package}
                            colorClass="bg-rose-50 dark:bg-rose-500/10 text-rose-600"
                            valueClassName={
                                stats.lowStockCount > 0 ? 'text-rose-600' : ''
                            }
                            onClick={() => router.visit(route('inventory.index'))}
                        />
                    </div>
                )}

                {/* 3. BRANCH MANAGER KPI ROW — STRICTLY OWN BRANCH */}
                {isManager && (
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 max-w-5xl">
                        <MetricCard
                            title="Branch Sales Today"
                            value={formatCurrency(stats.todaySalesTotal, currency)}
                            description={`Branch total: ${formatCurrency(stats.allTimeSalesTotal, currency)}`}
                            icon={DollarSign}
                            colorClass="bg-[#EAF5F0] dark:bg-[#0E5F3F]/15 text-[#0E5F3F]"
                            onClick={() => router.visit(route('accounting.day-book'))}
                        />
                        <MetricCard
                            title="Total Bills Today"
                            value={stats.todaySalesCount}
                            description={`${stats.waitingQueueCount} order(s) waiting at counters`}
                            icon={ReceiptText}
                            colorClass="bg-blue-50 dark:bg-blue-500/10 text-blue-600"
                            onClick={() => router.visit(route('sales.orders.my-orders'))}
                        />
                        <MetricCard
                            title="Open Counters"
                            value={`${stats.openCountersCount} / ${stats.totalCountersCount}`}
                            description="Active terminals in your branch"
                            icon={Monitor}
                            colorClass="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600"
                            onClick={() => router.visit(route('counters.monitoring'))}
                        />
                        <MetricCard
                            title="Low-Stock Items"
                            value={stats.lowStockCount}
                            description={`${stats.expiringSoonCount} near-expiry batch(es)`}
                            icon={AlertTriangle}
                            colorClass="bg-rose-50 dark:bg-rose-500/10 text-rose-600"
                            valueClassName={
                                stats.lowStockCount > 0 ? 'text-rose-600' : ''
                            }
                            onClick={() => router.visit(route('inventory.index'))}
                        />
                        <MetricCard
                            title="Branch Approvals"
                            value={stats.pendingApprovalsCount}
                            description="Returns, discounts & adjustments"
                            icon={CheckSquare}
                            colorClass="bg-amber-50 dark:bg-amber-500/10 text-amber-600"
                            valueClassName={
                                stats.pendingApprovalsCount > 0 ? 'text-amber-600' : ''
                            }
                            onClick={() => router.visit(route('approvals.index'))}
                        />
                    </div>
                )}

                {/* 6. SALESMAN KPI ROW */}
                {isSalesman && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl">
                        <MetricCard
                            title="My Sales Today"
                            value={formatCurrency(stats.myTodaySalesTotal, currency)}
                            description={`${stats.myTodaySalesCount} order(s) created today`}
                            icon={DollarSign}
                            colorClass="bg-[#EAF5F0] dark:bg-[#0E5F3F]/15 text-[#0E5F3F]"
                            onClick={() => router.visit(route('sales.collections.index'))}
                        />
                        <MetricCard
                            title="Target Achievement"
                            value={`${stats.targetAchievementPct}%`}
                            description={`Daily goal: ${formatCurrency(stats.salesmanDailyTarget, currency)}`}
                            icon={Target}
                            colorClass="bg-blue-50 dark:bg-blue-500/10 text-blue-600"
                            onClick={() => router.visit(route('sales.orders.create'))}
                        />
                        <MetricCard
                            title="Orders Awaiting Payment"
                            value={stats.awaitingPaymentCount}
                            description={`${formatCurrency(stats.awaitingPaymentTotal, currency)} in cashier queue`}
                            icon={Clock}
                            colorClass="bg-amber-50 dark:bg-amber-500/10 text-amber-600"
                            valueClassName={
                                stats.awaitingPaymentCount > 0 ? 'text-amber-600' : ''
                            }
                            onClick={() => router.visit(route('sales.orders.my-orders'))}
                        />
                        <MetricCard
                            title="Top Selling Medicines"
                            value={topSellingProducts.length}
                            description="Fast-moving SKUs in your branch"
                            icon={ShoppingCart}
                            colorClass="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600"
                            onClick={() => router.visit(route('sales.orders.create'))}
                        />
                    </div>
                )}

                    {/* ANALYTICS GRAPHS ROW (3 GRAPHS IN OVERVIEW) */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                        {/* Graph 1: Revenue & Sales Bar Chart */}
                        <div className="rounded-[4px] border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#1e2329] p-4 flex flex-col justify-between">
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                        Sales &amp; Revenue
                                    </h3>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {recentSales.length > 0
                                            ? `Latest ${Math.min(7, recentSales.length)} invoices`
                                            : 'Recent bill trend'}
                                    </p>
                                </div>
                                <span className="inline-flex items-center rounded-[4px] bg-[#EAF5F0] dark:bg-[#0E5F3F]/20 px-2 py-0.5 text-[10.5px] font-bold text-[#0E5F3F] dark:text-emerald-300 tabular-nums">
                                    {formatCurrency(stats.todaySalesTotal, currency)}
                                </span>
                            </div>

                            {(() => {
                                const chartBars = recentSales.slice(0, 7).reverse();
                                const maxAmount = Math.max(
                                    1,
                                    ...chartBars.map((s) => Number(s.total_amount ?? 0))
                                );
                                if (chartBars.length === 0) {
                                    return (
                                        <div className="h-32 flex flex-col items-center justify-center rounded-[4px] border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 text-center px-3">
                                            <TrendingUp className="h-4 w-4 text-slate-400 mb-1" />
                                            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                No sales activity yet
                                            </p>
                                        </div>
                                    );
                                }
                                return (
                                    <div className="h-32 flex items-end gap-2 pt-3 pb-1 px-1 border-b border-slate-100 dark:border-slate-800">
                                        {chartBars.map((sale) => {
                                            const pct = Math.max(
                                                12,
                                                Math.round((Number(sale.total_amount ?? 0) / maxAmount) * 100)
                                            );
                                            return (
                                                <div
                                                    key={sale.id}
                                                    className="flex-1 flex flex-col items-center justify-end gap-1 h-full group"
                                                    title={`${sale.invoice_number}: ${formatCurrency(sale.total_amount, currency)}`}
                                                >
                                                    <div className="w-full flex-1 flex items-end">
                                                        <div
                                                            style={{ height: `${pct}%` }}
                                                            className="w-full rounded-t-[3px] bg-[#0E5F3F]/85 group-hover:bg-[#0E5F3F] transition-all"
                                                        />
                                                    </div>
                                                    <span className="text-[9.5px] font-medium text-slate-400 truncate max-w-full">
                                                        {sale.invoice_number.slice(-4)}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })()}
                        </div>

                        {/* Graph 2: Top Selling Medicines Horizontal Bars */}
                        <div className="rounded-[4px] border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#1e2329] p-4 flex flex-col justify-between">
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                        Top Selling Products
                                    </h3>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        By revenue share
                                    </p>
                                </div>
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                                    Top {Math.min(4, topSellingProducts.length)}
                                </span>
                            </div>

                            {(() => {
                                const topItems = topSellingProducts.slice(0, 4);
                                const maxRev = Math.max(1, ...topItems.map((p) => Number(p.total_revenue ?? 0)));
                                if (topItems.length === 0) {
                                    return (
                                        <div className="h-32 flex flex-col items-center justify-center rounded-[4px] border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 text-center px-3">
                                            <Package className="h-4 w-4 text-slate-400 mb-1" />
                                            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                No product sales yet
                                            </p>
                                        </div>
                                    );
                                }
                                return (
                                    <div className="space-y-2.5">
                                        {topItems.map((prod) => {
                                            const pct = Math.max(8, Math.round((Number(prod.total_revenue ?? 0) / maxRev) * 100));
                                            return (
                                                <div key={prod.id} className="space-y-1">
                                                    <div className="flex items-center justify-between text-[11px]">
                                                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[150px]">
                                                            {prod.name}
                                                        </span>
                                                        <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                                            {formatCurrency(prod.total_revenue, currency)}
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                        <div
                                                            style={{ width: `${pct}%` }}
                                                            className="h-full rounded-full bg-indigo-500"
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })()}
                        </div>

                        {/* Graph 3: Stock & Inventory Health Donut */}
                        <div className="rounded-[4px] border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#1e2329] p-4 flex flex-col justify-between">
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                        Inventory Health
                                    </h3>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Active SKUs vs stock &amp; expiry alerts
                                    </p>
                                </div>
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                                    {stats.totalMedicines} SKUs
                                </span>
                            </div>

                            {(() => {
                                const total = Math.max(1, stats.totalMedicines);
                                const alertTotal = Math.min(total, stats.lowStockCount + stats.expiringSoonCount);
                                const healthyPct = Math.max(0, Math.round(((total - alertTotal) / total) * 100));
                                const strokeDash = `${healthyPct} ${100 - healthyPct}`;
                                return (
                                    <div className="flex items-center gap-4 py-1">
                                        <div className="relative h-24 w-24 shrink-0">
                                            <svg viewBox="0 0 36 36" className="h-24 w-24 -rotate-90">
                                                <circle
                                                    cx="18"
                                                    cy="18"
                                                    r="15.915"
                                                    fill="none"
                                                    stroke="#E2E8F0"
                                                    strokeWidth="3.2"
                                                />
                                                <circle
                                                    cx="18"
                                                    cy="18"
                                                    r="15.915"
                                                    fill="none"
                                                    stroke="#0E5F3F"
                                                    strokeWidth="3.2"
                                                    strokeDasharray={strokeDash}
                                                    strokeLinecap="round"
                                                />
                                            </svg>
                                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                                <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                                                    {stats.totalMedicines > 0 ? `${healthyPct}%` : '—'}
                                                </span>
                                                <span className="text-[9.5px] text-slate-400 font-medium">
                                                    Healthy
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex-1 space-y-2 text-xs">
                                            <div className="flex items-center justify-between">
                                                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                                    <span className="h-2 w-2 rounded-full bg-[#0E5F3F]" />
                                                    Available Units
                                                </span>
                                                <strong className="tabular-nums text-slate-900 dark:text-slate-100">
                                                    {stats.totalStockUnits.toLocaleString()}
                                                </strong>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                                                    Expiring Soon
                                                </span>
                                                <strong className="tabular-nums text-amber-600">
                                                    {stats.expiringSoonCount}
                                                </strong>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                                                    Low Stock
                                                </span>
                                                <strong className="tabular-nums text-rose-600">
                                                    {stats.lowStockCount}
                                                </strong>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                    </div>
                {/* SALESMAN: TOP & RECENT SELLING PRODUCTS */}
                {isSalesman && (
                    <div className="bg-white dark:bg-[#1e2329] rounded-[4px] shadow-none overflow-hidden">
                        <div className="flex items-center justify-between px-3.5 sm:px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#181a20]/50">
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-[2px] bg-[#D5EDE2] dark:bg-[#0E5F3F]/15 text-[#0E5F3F] flex items-center justify-center shrink-0">
                                    <TrendingUp size={15} strokeWidth={2.5} />
                                </div>
                                <h3 className="text-[13px] sm:text-[14px] font-bold text-slate-800 dark:text-slate-200">
                                    Recent & Top-Selling Medicines
                                </h3>
                            </div>
                            <Link
                                href={route('sales.orders.create')}
                                className="text-[11px] sm:text-[12px] font-bold text-[#0E5F3F] hover:underline"
                            >
                                Create New Order
                            </Link>
                        </div>
                        <div className="[&_.border]:border-0 [&_.rounded-\[3px\]]:rounded-none">
                            <DataTable
                                data={topSellingProducts}
                                columns={topProductsColumns}
                                compact={true}
                                selectable={false}
                                hideCheckbox={true}
                                hideToolbar={true}
                                hideViewToggle={true}
                                syncUrlParams={false}
                                emptyState={
                                    <EmptyState
                                        title="No product sales recorded yet"
                                        description="Top-selling medicines will appear here as orders are completed."
                                        icon={Package}
                                    />
                                }
                            />
                        </div>
                    </div>
                )}

                {/* EXPIRING BATCHES + LOW STOCK / PLAN QUOTA */}
                {!isSalesman && (expiringBatches.length > 0 || lowStockMedicines.length > 0) && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                        <div className="lg:col-span-2 bg-white dark:bg-[#1e2329] border border-[#E2E8F0] dark:border-slate-800 rounded-[4px] shadow-none overflow-hidden">
                            <div className="flex items-center justify-between px-3.5 sm:px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#181a20]/50">
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-[2px] bg-[#D5EDE2] dark:bg-[#0E5F3F]/15 text-[#0E5F3F] flex items-center justify-center shrink-0">
                                        <Clock size={15} strokeWidth={2.5} />
                                    </div>
                                    <h3 className="text-[13px] sm:text-[14px] font-bold text-slate-800 dark:text-slate-200">
                                        FEFO Expiring Batches ({expiringBatches.length})
                                    </h3>
                                </div>
                                <Link
                                    href={
                                        isOwner
                                            ? route('catalog.ui')
                                            : route('inventory.batches')
                                    }
                                    className="text-[11px] sm:text-[12px] font-bold text-[#0E5F3F] hover:underline"
                                >
                                    View All
                                </Link>
                            </div>

                            <div className="[&_.border]:border-0 [&_.rounded-\[3px\]]:rounded-none">
                                <DataTable
                                    data={expiringBatches}
                                    columns={expiringColumns}
                                    compact={true}
                                    selectable={false}
                                    hideCheckbox={true}
                                    hideToolbar={true}
                                    hideViewToggle={true}
                                    syncUrlParams={false}
                                    emptyState={
                                        <EmptyState
                                            title="All shelf batches healthy"
                                            description="No batches are expiring within your alert window."
                                            icon={Clock}
                                        />
                                    }
                                />
                            </div>
                        </div>

                        <Card>
                            <CardHeader>
                                <CardTitle>
                                    {isOwner && usage
                                        ? 'Subscription & Low Stock'
                                        : 'Low Stock Alerts'}
                                </CardTitle>
                                {isOwner && usage && (
                                    <StatusDot variant="brand">
                                        {tenant?.currentTenant?.plan?.name ?? 'Growth'}
                                    </StatusDot>
                                )}
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {isOwner &&
                                    usage &&
                                    [
                                        ...(!isSimpleMode
                                            ? [
                                                  {
                                                      label: 'Active Branches',
                                                      used: usage.branches?.used ?? 1,
                                                      limit: usage.branches?.limit ?? 1,
                                                  },
                                              ]
                                            : []),
                                        {
                                            label: 'Team Members',
                                            used: usage.users?.used ?? 1,
                                            limit: usage.users?.limit ?? 5,
                                        },
                                    ].map((quota) => {
                                        const pct = usagePercent(
                                            quota.used,
                                            quota.limit
                                        );
                                        return (
                                            <div key={quota.label}>
                                                <div className="mb-1 flex items-center justify-between text-xs">
                                                    <span className="font-medium text-slate-700 dark:text-slate-300">
                                                        {quota.label}
                                                    </span>
                                                    <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                                                        {quota.used} / {quota.limit}
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full overflow-hidden rounded-[2px] bg-slate-100 dark:bg-slate-800">
                                                    <div
                                                        className="h-full bg-[#0E5F3F] transition-all"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}

                                <div
                                    className={
                                        isOwner && usage
                                            ? 'pt-2 border-t border-slate-100 dark:border-slate-800'
                                            : ''
                                    }
                                >
                                    {lowStockMedicines.length === 0 ? (
                                        <p className="text-xs text-slate-500">
                                            All medicines are above reorder levels.
                                        </p>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {lowStockMedicines.slice(0, 5).map((med) => (
                                                <div
                                                    key={med.id}
                                                    className="flex items-center justify-between rounded-[2px] border border-slate-100 dark:border-slate-800 px-2.5 py-1.5 text-xs"
                                                >
                                                    <span className="font-medium truncate pr-2 text-slate-800 dark:text-slate-200">
                                                        {med.name}
                                                    </span>
                                                    <span className="tabular-nums text-xs font-bold text-rose-600 dark:text-rose-400 shrink-0">
                                                        {med.available_stock} /{' '}
                                                        {med.reorder_level}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* BOTTOM 3-COLUMN PANELS: BRANCHES, RECENT INVOICES & AUDIT LOG */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                    {!isSimpleMode && (isOwner || isCoAdmin) && branchPerformance.length > 0 && (
                        <div className="bg-white dark:bg-[#1e2329] border border-[#E2E8F0] dark:border-slate-800 rounded-[4px] shadow-none overflow-hidden">
                            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#181a20]/50">
                                <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-6 h-6 rounded-[2px] bg-[#D5EDE2] dark:bg-[#0E5F3F]/15 text-[#0E5F3F] flex items-center justify-center shrink-0">
                                        <GitBranch size={13} strokeWidth={2.5} />
                                    </div>
                                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                                        {isOwner
                                            ? `Branches (${branchPerformance.length})`
                                            : `Assigned Branches (${branchPerformance.length})`}
                                    </h3>
                                </div>
                                <Link
                                    href={route('counters.monitoring')}
                                    className="text-[11px] font-bold text-[#0E5F3F] hover:underline shrink-0"
                                >
                                    Monitor
                                </Link>
                            </div>
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {branchPerformance.map((b) => (
                                    <div
                                        key={b.id}
                                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                                {b.name}{' '}
                                                <span className="text-[11px] font-normal text-slate-400 tabular-nums">
                                                    ({b.code})
                                                </span>
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                                                Counters: {b.open_counters}/{b.total_counters} · {b.total_bills} bills
                                            </p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="font-bold text-[#0E5F3F] dark:text-emerald-400 tabular-nums">
                                                {formatCurrency(b.today_sales, currency)}
                                            </p>
                                            <p className="text-[10.5px] text-slate-400 tabular-nums">
                                                Total: {formatCurrency(b.total_sales, currency)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="bg-white dark:bg-[#1e2329] border border-[#E2E8F0] dark:border-slate-800 rounded-[4px] shadow-none overflow-hidden">
                        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#181a20]/50">
                            <div className="flex items-center gap-2 min-w-0">
                                <div className="w-6 h-6 rounded-[2px] bg-[#D5EDE2] dark:bg-[#0E5F3F]/15 text-[#0E5F3F] flex items-center justify-center shrink-0">
                                    <ShoppingCart size={13} strokeWidth={2.5} />
                                </div>
                                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                                    {isSalesman
                                        ? `My Recent Orders (${recentSales.length})`
                                        : `Recent Invoices (${recentSales.length})`}
                                </h3>
                            </div>
                            <Link
                                href={
                                    isSalesman
                                        ? route('sales.orders.my-orders')
                                        : isManager
                                          ? route('sales.orders.my-orders')
                                          : isSimpleMode
                                            ? route('accounting.day-book')
                                            : route('counters.monitoring')
                                }
                                className="text-[11px] font-bold text-[#0E5F3F] hover:underline shrink-0"
                            >
                                See All
                            </Link>
                        </div>

                        <div className="[&_.border]:border-0 [&_.rounded-\[3px\]]:rounded-none">
                            <DataTable
                                data={recentSales}
                                columns={recentSalesColumns}
                                compact={true}
                                selectable={false}
                                hideCheckbox={true}
                                hideToolbar={true}
                                hideViewToggle={true}
                                syncUrlParams={false}
                                emptyState={
                                    <EmptyState
                                        title="No recent orders"
                                        description="Completed sales and orders will appear here."
                                        icon={ShoppingCart}
                                    />
                                }
                            />
                        </div>
                    </div>

                    {recentAuditLogs.length > 0 && !isSalesman && (
                        <div className="bg-white dark:bg-[#1e2329] border border-[#E2E8F0] dark:border-slate-800 rounded-[4px] shadow-none overflow-hidden">
                            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#181a20]/50">
                                <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-6 h-6 rounded-[2px] bg-[#D5EDE2] dark:bg-[#0E5F3F]/15 text-[#0E5F3F] flex items-center justify-center shrink-0">
                                        <Activity size={13} strokeWidth={2.5} />
                                    </div>
                                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                                        {isManager
                                            ? 'Branch Audit Log'
                                            : isCoAdmin
                                              ? 'Operational Audit Log'
                                              : 'Company Audit Log'}
                                    </h3>
                                </div>
                                <Link
                                    href={`${route('team.index')}?tab=activity`}
                                    className="text-[11px] font-bold text-[#0E5F3F] hover:underline shrink-0"
                                >
                                    Full Log
                                </Link>
                            </div>
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {recentAuditLogs.slice(0, 5).map((log) => (
                                    <div
                                        key={log.id}
                                        className="flex items-start justify-between gap-2.5 px-3.5 py-2.5 text-xs"
                                    >
                                        <div className="flex items-start gap-2 min-w-0">
                                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0E5F3F] shrink-0" />
                                            <div className="min-w-0">
                                                <p className="font-medium text-slate-800 dark:text-slate-100 leading-snug line-clamp-2">
                                                    {log.description}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                                                    {log.user_name} · {log.created_at}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="shrink-0 rounded-[3px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                                            {log.action.split('.').pop()?.replace(/_/g, ' ')}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
            )}
        </AppLayout>
    );
}
