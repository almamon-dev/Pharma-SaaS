import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
 Activity,
 AlertTriangle,
 Check,
 Clock,
 Coffee,
 DollarSign,
 Edit2,
 FileText,
 KeyRound,
 Layers,
 LogOut,
 Plus,
 Printer,
 Search,
 Settings2,
 ShieldAlert,
 ShoppingCart,
 Store,
 Trash2,
 User,
 UserCheck,
 Users,
 Wallet,
 X,
 Zap,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/Components/ui/Button';
import { BrtaField, BrtaFormGrid, BrtaFormModal, BrtaOptionItem, BrtaOptionStrip, brtaInputClass } from '@/Components/ui/BrtaForm';
import { MetricCard } from '@/Components/cards/MetricCard';
import { Input } from '@/Components/ui/Input';
import { DataTable, Column, EmptyState, TableActionMenu, TableActionItem, TablePagination } from '@/Components/tables';
import { formatCurrency } from '@/lib/format';
import { SharedPageProps, ShiftManagementConfig } from '@/types';
import {
 CloseShiftModal,
 ForceCloseShiftModal,
 OpenShiftModal,
 PosCounterData,
 TakeBreakModal,
} from '../Pos/components/PosShiftModals';
import CashMovementModal from './components/CashMovementModal';
import ZReportModal from './components/ZReportModal';
import CashierShiftDashboard, { ShiftRecentOrder } from './components/CashierShiftDashboard';
import { ShiftSettingsModal } from './components/ShiftSettingsModal';
import { ShiftGateCard } from '@/Components/cashier/ShiftGateCard';
import {
 cashierBn,
 formatBnCurrency,
 ShiftPeriodKey,
 toBnDigits,
} from '@/i18n/cashierBn';

export interface AssignedCashierData {
 id: number;
 user_id: number;
 user_name?: string;
 shift: string;
 is_primary: boolean;
 is_active: boolean;
}

export interface ExtendedCounterData extends Omit<PosCounterData, 'current_session'> {
 branch_id?: number;
 branch_name?: string | null;
 branch_code?: string | null;
 location?: string | null;
 max_queue_capacity?: number;
 auto_assignment_enabled?: boolean;
 active_queue_count?: number;
 assigned_cashiers?: AssignedCashierData[];
 printer_ip?: string | null;
 terminal_device_id?: string | null;
 is_active?: boolean;
 current_user?: { id: number; name: string } | null;
 current_session?: {
 id: number;
 user_id: number;
 user_name?: string | null;
 shift?: string;
 opened_at?: string | null;
 opened_at_time?: string | null;
 opened_at_display?: string | null;
 opening_float: number;
 opening_denominations?: Record<string, number> | null;
 cash_sales?: number;
 card_sales?: number;
 mobile_sales?: number;
 payment_breakdown?: {
 cash: number;
 card: number;
 bkash: number;
 nagad: number;
 };
 cash_in?: number;
 cash_out_total?: number;
 cash_refunds?: number;
 total_sales_amount: number;
 total_transactions: number;
 system_expected_cash: number;
 } | null;
}

interface RecentSession {
 id: number;
 z_report_number?: string | null;
 is_force_closed?: boolean;
 force_close_reason?: string | null;
 counter_code?: string;
 counter_name?: string;
 user_name?: string;
 status: string;
 shift?: string;
 opened_at?: string;
 closed_at?: string;
 opening_float: number;
 cash_in_total?: number;
 cash_out_total?: number;
 cash_refunds_total?: number;
 closing_cash_counted?: number | null;
 system_expected_cash: number;
 discrepancy?: number | null;
 total_sales_amount: number;
 total_transactions: number;
 notes?: string | null;
}

interface EligibleCashier {
 id: number;
 name: string;
 email?: string;
}

interface CountersIndexProps {
 counters: ExtendedCounterData[];
 recentSessions: RecentSession[];
 recentOrders?: ShiftRecentOrder[];
 eligibleCashiers?: EligibleCashier[];
 shiftSummary?: {
 openShiftsCount: number;
 activeCountersCount: number;
 totalCountersCount: number;
 liveDrawerCashTotal: number;
 activeShiftSalesTotal: number;
 discrepancyAlertsCount: number;
 };
 shiftConfig?: ShiftManagementConfig;
 branches?: Array<{ id: number; name: string; code: string }>;
 selectedBranchId?: string;
 canFilterBranches?: boolean;
 branchName?: string | null;
 currency: string;
 canManageCounters?: boolean;
 canConfigureShifts?: boolean;
 isCashier?: boolean;
}

export default function CountersIndex({
 counters = [],
 recentSessions = [],
 recentOrders = [],
 eligibleCashiers = [],
 shiftSummary,
 shiftConfig,
 branches = [],
 selectedBranchId = 'all',
 canFilterBranches = false,
 branchName,
 currency = 'BDT',
 canManageCounters = true,
 canConfigureShifts = false,
 isCashier = false,
}: CountersIndexProps) {
 const [createModalOpen, setCreateModalOpen] = useState(false);
 const [shiftSettingsOpen, setShiftSettingsOpen] = useState(false);
 const [adminTab, setAdminTab] = useState<'counters' | 'sessions' | 'roster'>('counters');
 const [editingCounter, setEditingCounter] = useState<ExtendedCounterData | null>(null);
 const [assignCashierCounter, setAssignCashierCounter] = useState<ExtendedCounterData | null>(null);

 // Active session modal targets
 const { auth, flash, tenant } = usePage<SharedPageProps>().props;
 const resolvedShiftConfig: ShiftManagementConfig = shiftConfig ?? tenant?.shiftConfig ?? {
 shifts: [
 { key: 'morning', label_en: 'Morning Shift', label_bn: 'সকাল শিফট', start_time: '08:00', end_time: '16:00', default_float: 2000, is_active: true },
 { key: 'evening', label_en: 'Evening Shift', label_bn: 'বিকাল শিফট', start_time: '16:00', end_time: '23:59', default_float: 2000, is_active: true },
 { key: 'night', label_en: 'Night Shift', label_bn: 'রাত শিফট', start_time: '00:00', end_time: '08:00', default_float: 1500, is_active: true },
 ],
 default_opening_float: 2000,
 auto_detect_shift: true,
 discrepancy_alert_threshold: 50,
 require_note_on_discrepancy: true,
 };
 const formatShiftDisplay = (shiftKey?: string | null, bn = false) => {
 const key = (shiftKey || 'morning').toLowerCase();
 const found = resolvedShiftConfig.shifts.find((s) => s.key === key);
 if (found) {
 return bn
 ? `${found.label_bn} (${found.start_time}–${found.end_time})`
 : `${found.label_en} (${found.start_time}–${found.end_time})`;
 }
 return bn ? (cashierBn.myShift.shiftLabels[key as ShiftPeriodKey] ?? key) : key;
 };
 const currentUserId = auth?.user?.id ?? null;
 const [openShiftCounter, setOpenShiftCounter] = useState<PosCounterData | null>(null);
 const [breakCounter, setBreakCounter] = useState<PosCounterData | null>(null);
 const [closeShiftCounter, setCloseShiftCounter] = useState<PosCounterData | null>(null);
 const [forceCloseCounter, setForceCloseCounter] = useState<PosCounterData | null>(null);
 const [cashMovementCounter, setCashMovementCounter] = useState<PosCounterData | null>(null);
 const [zReportSessionId, setZReportSessionId] = useState<number | null>(null);
 const [resumeCounter, setResumeCounter] = useState<PosCounterData | null>(null);
 const [resumePin, setResumePin] = useState('');
 const [resumeError, setResumeError] = useState('');
 const [resumeSubmitting, setResumeSubmitting] = useState(false);

 useEffect(() => {
 if (flash?.lastClosedSessionId) {
 setZReportSessionId(flash.lastClosedSessionId);
 }
 }, [flash?.lastClosedSessionId]);

 const handleDeleteCounter = (counter: ExtendedCounterData) => {
 if (counter.status !== 'closed') {
 alert(`Cannot delete Counter ${counter.code} while a shift is active. Please close the shift first.`);
 return;
 }
 if (confirm(`Are you sure you want to delete Counter ${counter.code} (${counter.name})?`)) {
 router.delete(route('counters.destroy', counter.id));
 }
 };

 const handleDeleteSession = (session: RecentSession) => {
 if (session.status === 'open') {
 alert('Cannot delete an active open shift session. Close it first.');
 return;
 }
 if (confirm(`Delete shift session record for ${session.counter_code || 'Counter'} (${session.opened_at})?`)) {
 router.delete(route('counters.sessions.destroy', session.id));
 }
 };

 // Filters
 const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'on_break' | 'closed'>('all');
 const [searchQuery, setSearchQuery] = useState('');
 const [sessionPage, setSessionPage] = useState(1);
 const [sessionPerPage, setSessionPerPage] = useState(10);

 const sessionTotal = recentSessions.length;
 const sessionTotalPages = Math.max(1, Math.ceil(sessionTotal / sessionPerPage));
 const validSessionPage = Math.min(Math.max(1, sessionPage), sessionTotalPages);
 const sessionStartIdx = (validSessionPage - 1) * sessionPerPage;
 const paginatedSessions = recentSessions.slice(sessionStartIdx, sessionStartIdx + sessionPerPage);

 const filteredCounters = counters.filter((c) => {
 if (statusFilter !== 'all' && c.status !== statusFilter) return false;
 if (searchQuery) {
 const q = searchQuery.toLowerCase();
 return (
 c.code.toLowerCase().includes(q) ||
 c.name.toLowerCase().includes(q) ||
 c.type.toLowerCase().includes(q) ||
 (c.location && c.location.toLowerCase().includes(q)) ||
 (c.current_user_name && c.current_user_name.toLowerCase().includes(q))
 );
 }
 return true;
 });

 const activeCount = counters.filter((c) => c.status === 'active').length;
 const breakCount = counters.filter((c) => c.status === 'on_break').length;
 const closedCount = counters.filter((c) => c.status === 'closed').length;
 const myActiveCounter = counters.find(
 (c) =>
 c.status !== 'closed' &&
 Boolean(c.current_session) &&
 c.current_session?.user_id === currentUserId
 );
 const canOpenPosNow = canManageCounters || (myActiveCounter?.status === 'active');

 const handleResumeService = (e: React.FormEvent) => {
 e.preventDefault();
 if (!resumeCounter || !resumePin) return;

 setResumeSubmitting(true);
 setResumeError('');
 router.post(
 route('counters.resume-service', resumeCounter.id),
 { pin: resumePin },
 {
 onSuccess: () => {
 setResumeSubmitting(false);
 setResumeCounter(null);
 setResumePin('');
 },
 onError: (errs) => {
 setResumeSubmitting(false);
 setResumeError(Object.values(errs)[0] || 'Invalid PIN or password.');
 },
 }
 );
 };

 return (
 <AppLayout
 title={isCashier ? cashierBn.myShift.title : 'Counters & Shifts'}
 subtitle={
 isCashier
 ? myActiveCounter
 ? `${branchName ?? cashierBn.myShift.branchFallback} · ${cashierBn.myShift.subtitleOpenPrefix} ${toBnDigits(myActiveCounter.code)}`
 : `${branchName ?? cashierBn.myShift.branchFallback} · ${cashierBn.myShift.subtitleClosed}`
 : `${branchName ?? 'Branch'} · Counter terminals, cashier shift schedules, & dynamic queues`
 }
 actions={
 <div className="flex flex-wrap items-center gap-2">
 {canFilterBranches && canManageCounters && (
 <select
 value={selectedBranchId}
 onChange={(e) =>
 router.get(
 route('counters.index'),
 { branch_id: e.target.value },
 { preserveState: true, preserveScroll: true }
 )
 }
 className="h-8 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] px-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0E5F3F]"
 >
 <option value="all">All Branches</option>
 {branches.map((b) => (
 <option key={b.id} value={String(b.id)}>
 {b.name} ({b.code})
 </option>
 ))}
 </select>
 )}

 {canConfigureShifts && canManageCounters && (
 <button
 type="button"
 onClick={() => setShiftSettingsOpen(true)}
 className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] hover:border-[#0E5F3F] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
 >
 <Settings2 className="h-3.5 w-3.5 text-[#0E5F3F]"/>
 <span>Shift Schedules & Rules</span>
 </button>
 )}

 {canManageCounters && (
 <Link href={route('counters.monitoring')}>
 <Button
 type="button"
 variant="outline"
 size="sm"
 className="gap-1.5 text-xs font-medium rounded-[2px]"
 >
 <Activity className="h-3.5 w-3.5"/>
 <span>Live Queue Monitor</span>
 </Button>
 </Link>
 )}

 {canManageCounters ? (
 <Button
 type="button"
 variant="primary"
 size="sm"
 onClick={() => setCreateModalOpen(true)}
 className="gap-1.5 text-xs font-medium rounded-[2px]"
 >
 <Plus className="h-3.5 w-3.5"/>
 <span>Add Counter</span>
 </Button>
 ) : canOpenPosNow ? (
 <Link href={route('pos.index', undefined, false)}>
 <Button
 type="button"
 variant="primary"
 size="sm"
 className="min-h-[44px] px-4 gap-1.5 text-sm font-bold rounded-[2px]"
 >
 <ShoppingCart className="h-4 w-4"/>
 <span>{cashierBn.myShift.openPosButton}</span>
 </Button>
 </Link>
 ) : null}
 </div>
 }
 >
 <Head title={isCashier ? cashierBn.myShift.title : 'Counters & Shifts'} />

 <div className="space-y-3.5">
 {/* Admin / Super Admin / Branch Manager KPI Summary Strip & Management Tabs */}
 {canManageCounters && (
 <>
 <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
 <MetricCard
 title="Open Counter Shifts"
 value={`${shiftSummary?.openShiftsCount ?? activeCount} / ${shiftSummary?.totalCountersCount ?? counters.length}`}
 description={`${activeCount} serving · ${breakCount} on break · ${closedCount} closed`}
 icon={Clock}
 colorClass="bg-[#EAF5F0] dark:bg-[#0E5F3F]/15 text-[#0E5F3F]"
 onClick={() => setAdminTab('counters')}
 />
 <MetricCard
 title="Live Drawer Cash"
 value={formatCurrency(shiftSummary?.liveDrawerCashTotal ?? 0, currency)}
 description="Expected cash across active open shifts"
 icon={Wallet}
 colorClass="bg-blue-50 dark:bg-blue-500/10 text-blue-600"
 onClick={() => setAdminTab('counters')}
 />
 <MetricCard
 title="Active Shift Sales"
 value={formatCurrency(shiftSummary?.activeShiftSalesTotal ?? 0, currency)}
 description="Collected during currently open shifts"
 icon={DollarSign}
 colorClass="bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600"
 onClick={() => setAdminTab('sessions')}
 />
 <MetricCard
 title="Discrepancy Alerts"
 value={shiftSummary?.discrepancyAlertsCount ?? 0}
 description={`Variance > ${formatCurrency(resolvedShiftConfig.discrepancy_alert_threshold ?? 50, currency)}`}
 icon={AlertTriangle}
 colorClass="bg-rose-50 dark:bg-rose-500/10 text-rose-600"
 valueClassName={(shiftSummary?.discrepancyAlertsCount ?? 0) > 0 ? 'text-rose-600' : ''}
 onClick={() => setAdminTab('sessions')}
 />
 </div>

 {/* Organized Workspace Tabs */}
 <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-2">
 <div className="flex flex-wrap items-center gap-1.5">
 {[
 { id: 'counters' as const, label: 'Counters & Live Shifts', count: counters.length },
 { id: 'sessions' as const, label: 'Shift History & Z-Reports', count: recentSessions.length },
 { id: 'roster' as const, label: 'Shift Roster & Cashiers', count: counters.reduce((acc, c) => acc + (c.assigned_cashiers?.length ?? 0), 0) },
 ].map((tab) => {
 const isActive = adminTab === tab.id;
 return (
 <button
 key={tab.id}
 type="button"
 onClick={() => setAdminTab(tab.id)}
 className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] text-xs font-semibold transition-colors cursor-pointer ${
 isActive
 ? 'bg-[#0E5F3F] text-white'
 : 'bg-white dark:bg-[#12161c] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#0E5F3F] hover:text-[#0E5F3F]'
 }`}
 >
 <span>{tab.label}</span>
 <span
 className={`px-1.5 py-0.2 rounded-full text-[10.5px] tabular-nums font-bold ${
 isActive ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
 }`}
 >
 {tab.count}
 </span>
 </button>
 );
 })}
 </div>

 {/* Active Shift Schedules Summary Pills */}
 <div className="flex flex-wrap items-center gap-1.5">
 {resolvedShiftConfig.shifts.filter((s) => s.is_active).map((s) => (
 <span
 key={s.key}
 className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-[11px] font-medium text-slate-700 dark:text-slate-300"
 >
 <Clock className="h-3 w-3 text-[#0E5F3F]"/>
 <span>{s.label_en}</span>
 <span className="text-slate-400 tabular-nums">{s.start_time}–{s.end_time}</span>
 </span>
 ))}
 </div>
 </div>
 </>
 )}

 {/* Segmented Control & Search */}
 {canManageCounters && adminTab === 'counters' ? (
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
 <div className="inline-flex items-center gap-1 bg-slate-100/80 dark:bg-[#181d26] p-0.5 rounded-[2px] border border-slate-200/60 dark:border-slate-800/60 overflow-x-auto text-xs">
 <button
 type="button"
 onClick={() => setStatusFilter('all')}
 className={`px-3 py-1.5 rounded-[2px] font-medium transition-colors cursor-pointer ${
 statusFilter === 'all'
 ? 'bg-white dark:bg-[#12161c] text-slate-900 dark:text-white font-semibold border border-slate-200/80 dark:border-slate-700 shadow-none'
 : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
 }`}
 >
 All ({counters.length})
 </button>
 <button
 type="button"
 onClick={() => setStatusFilter('active')}
 className={`px-3 py-1.5 rounded-[2px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
 statusFilter === 'active'
 ? 'bg-white dark:bg-[#12161c] text-emerald-600 dark:text-emerald-400 font-semibold border border-slate-200/80 dark:border-slate-700 shadow-none'
 : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
 }`}
 >
 <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"/>
 <span>Serving ({activeCount})</span>
 </button>
 <button
 type="button"
 onClick={() => setStatusFilter('on_break')}
 className={`px-3 py-1.5 rounded-[2px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
 statusFilter === 'on_break'
 ? 'bg-white dark:bg-[#12161c] text-amber-600 dark:text-amber-400 font-semibold border border-slate-200/80 dark:border-slate-700 shadow-none'
 : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
 }`}
 >
 <span className="w-1.5 h-1.5 rounded-full bg-amber-500"/>
 <span>On Break ({breakCount})</span>
 </button>
 <button
 type="button"
 onClick={() => setStatusFilter('closed')}
 className={`px-3 py-1.5 rounded-[2px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
 statusFilter === 'closed'
 ? 'bg-white dark:bg-[#12161c] text-slate-800 dark:text-slate-200 font-semibold border border-slate-200/80 dark:border-slate-700 shadow-none'
 : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
 }`}
 >
 <span className="w-1.5 h-1.5 rounded-full bg-slate-400"/>
 <span>Closed ({closedCount})</span>
 </button>
 </div>

 <div className="w-full sm:w-64">
 <Input
 placeholder="Filter counter, cashier, zone..."
 value={searchQuery}
 onChange={(e) => setSearchQuery(e.target.value)}
 icon={<Search className="h-3.5 w-3.5 text-slate-400"/>}
 className="h-8 text-xs rounded-[2px]"
 />
 </div>
 </div>
 ) : null}

 {/* Cashier Shift Gate / Active Shift Dashboard OR Admin Counter Stations Grid */}
 {isCashier ? (
 myActiveCounter ? (
 <CashierShiftDashboard
 counter={myActiveCounter}
 recentOrders={recentOrders}
 currency={currency}
 onCashMovement={() => setCashMovementCounter(myActiveCounter)}
 onOpenXReport={(sessionId) => setZReportSessionId(sessionId)}
 onTakeBreak={() => setBreakCounter(myActiveCounter)}
 onResumeShift={() => setResumeCounter(myActiveCounter)}
 onCloseShift={() => setCloseShiftCounter(myActiveCounter)}
 />
 ) : (
 <ShiftGateCard
 counters={counters}
 canManageCounters={canManageCounters}
 />
 )
 ) : adminTab === 'roster' ? (
 <div className="rounded-[2px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161c] overflow-hidden">
 <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#151921] flex items-center justify-between">
 <div>
 <h3 className="text-sm font-bold text-slate-900 dark:text-white">
 Counter & Shift Cashier Roster
 </h3>
 <p className="text-[11px] text-slate-500">
 Dynamic shift assignments configured across {counters.length} counter(s)
 </p>
 </div>
 </div>
 <div className="divide-y divide-slate-100 dark:divide-slate-800">
 {counters.map((c) => (
 <div key={c.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
 <div>
 <div className="flex items-center gap-2">
 <span className="px-1.5 py-0.5 rounded-[2px] bg-slate-100 dark:bg-slate-800 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
 {c.code}
 </span>
 <span className="text-xs font-bold text-slate-900 dark:text-white">
 {c.name}
 </span>
 {c.branch_name && (
 <span className="text-[11px] text-slate-400">
 · {c.branch_name}
 </span>
 )}
 </div>
 <div className="flex flex-wrap gap-1.5 mt-2">
 {(c.assigned_cashiers ?? []).length === 0 ? (
 <span className="text-[11px] text-slate-400">No cashiers locked to shifts (open to branch cashiers)</span>
 ) : (
 (c.assigned_cashiers ?? []).map((ac) => (
 <span
 key={ac.id}
 className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-700 dark:text-slate-200"
 >
 <UserCheck className="h-3 w-3 text-[#0E5F3F]"/>
 <span className="font-semibold">{ac.user_name}</span>
 <span className="text-slate-400">· {formatShiftDisplay(ac.shift, false)}</span>
 </span>
 ))
 )}
 </div>
 </div>
 <button
 type="button"
 onClick={() => setAssignCashierCounter(c)}
 className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[2px] border border-slate-200 dark:border-slate-700 hover:border-[#0E5F3F] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#0E5F3F] cursor-pointer"
 >
 <Users className="h-3.5 w-3.5"/>
 Manage Roster
 </button>
 </div>
 ))}
 </div>
 </div>
 ) : adminTab === 'counters' ? (filteredCounters.length === 0 ? (
 <div className="text-center py-10 rounded-[2px] border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-[#12161c] p-6">
 <Store className="h-8 w-8 mx-auto text-slate-400 mb-2"/>
 <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">No counters found</h4>
 <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs mx-auto">
 No counter terminals match the selected filter.
 </p>
 </div>
 ) : (
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
 {filteredCounters.map((counter) => {
 const session = counter.current_session;
 const isActive = counter.status === 'active';
 const isOnBreak = counter.status === 'on_break';
 const isClosed = counter.status === 'closed';
 const queueCount = counter.active_queue_count ?? 0;
 const maxCapacity = counter.max_queue_capacity ?? 20;
 const isFull = queueCount >= maxCapacity;

 const actionItems: TableActionItem[] = [
 ...(isClosed
 ? [
 {
 key: 'open-shift',
 label: 'Open Shift Float',
 icon: <Plus className="h-3.5 w-3.5 text-[#0E5F3F]"/>,
 onClick: () => setOpenShiftCounter(counter),
 },
 ]
 : isOnBreak
 ? [
 {
 key: 'resume-shift',
 label: 'Resume Shift (PIN)',
 icon: <KeyRound className="h-3.5 w-3.5 text-amber-600"/>,
 onClick: () => setResumeCounter(counter),
 },
 {
 key: 'close-shift',
 label: 'Close Shift',
 icon: <LogOut className="h-3.5 w-3.5 text-rose-600"/>,
 variant: 'danger' as const,
 onClick: () => setCloseShiftCounter(counter),
 },
 ]
 : [
 {
 key: 'cash-movement',
 label: 'Cash In / Out / Refund',
 icon: <Wallet className="h-3.5 w-3.5 text-emerald-600"/>,
 onClick: () => setCashMovementCounter(counter),
 },
 ...(session
 ? [
 {
 key: 'x-report',
 label: 'Live X-Report',
 icon: <FileText className="h-3.5 w-3.5 text-blue-600"/>,
 onClick: () => setZReportSessionId(session.id),
 },
 ]
 : []),
 {
 key: 'take-break',
 label: 'Take Break',
 icon: <Coffee className="h-3.5 w-3.5 text-amber-600"/>,
 onClick: () => setBreakCounter(counter),
 },
 {
 key: 'close-shift',
 label: 'Close Shift',
 icon: <LogOut className="h-3.5 w-3.5 text-rose-600"/>,
 variant: 'danger' as const,
 onClick: () => setCloseShiftCounter(counter),
 },
 ...(canManageCounters
 ? [
 {
 key: 'force-close',
 label: 'Force Close Shift (Admin)',
 icon: <ShieldAlert className="h-3.5 w-3.5 text-rose-600"/>,
 variant: 'danger' as const,
 onClick: () => setForceCloseCounter(counter),
 },
 ]
 : []),
 ]),
 ...(canManageCounters
 ? [
 {
 key: 'assign-cashier',
 label: 'Assign Cashiers & Shifts',
 icon: <Users className="h-3.5 w-3.5 text-blue-600"/>,
 onClick: () => setAssignCashierCounter(counter),
 },
 {
 key: 'edit',
 label: 'Edit Counter',
 icon: <Edit2 className="h-3.5 w-3.5 text-slate-500"/>,
 onClick: () => setEditingCounter(counter),
 },
 {
 key: 'delete',
 label: 'Delete Counter',
 icon: <Trash2 className="h-3.5 w-3.5 text-rose-600"/>,
 variant: 'danger' as const,
 onClick: () => handleDeleteCounter(counter),
 },
 ]
 : []),
 ];

 const isOwnActive =
 !isClosed &&
 (session?.user_id === currentUserId || counter.current_user?.id === currentUserId);

 return (
 <div
 key={counter.id}
 className="rounded-[2px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12161c] flex flex-col justify-between overflow-hidden transition-all shadow-none"
 >
 {/* Card Header */}
 <div className="p-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-[#151921]/50">
 <div className="flex items-start justify-between gap-2">
 <div className="flex items-start gap-2 min-w-0">
 <span className="px-1.5 py-0.5 rounded-[2px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums font-bold text-xs text-slate-800 dark:text-slate-200 shrink-0 mt-0.5">
 {counter.code}
 </span>
 <div className="min-w-0">
 <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug truncate">
 {counter.name}
 </h4>
 <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5 flex-wrap">
 <span className="font-semibold tracking-wider">{counter.type}</span>
 {counter.location && <span>· {counter.location}</span>}
 {counter.zone && <span>· {counter.zone}</span>}
 </div>
 </div>
 </div>

 {/* Auto-Assignment Pill */}
 {counter.auto_assignment_enabled ? (
 <span
 className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] text-[9.5px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 shrink-0"
 title="Automatic order routing enabled"
 >
 <Zap className="h-2.5 w-2.5 text-emerald-600 dark:text-emerald-400"/>
 Auto
 </span>
 ) : (
 <span
 className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] text-[9.5px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700 shrink-0"
 title="Manual assignment only"
 >
 Manual
 </span>
 )}
 </div>
 </div>

 {/* Card Content */}
 <div className="p-3 text-xs flex-1 flex flex-col justify-between space-y-2.5">
 {/* Active Queue Bar */}
 <div className="space-y-1">
 <div className="flex items-center justify-between text-[11px]">
 <span className="text-slate-500 font-medium">Active Queue</span>
 <span
 className={`tabular-nums font-bold ${
 isFull
 ? 'text-rose-600 dark:text-rose-400'
 : queueCount > 0
 ? 'text-[#0E5F3F]'
 : 'text-slate-600 dark:text-slate-400'
 }`}
 >
 {queueCount} / {maxCapacity} {isFull && '(Full)'}
 </span>
 </div>
 <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
 <div
 className={`h-full transition-all duration-300 ${
 isFull
 ? 'bg-rose-500'
 : queueCount / maxCapacity > 0.7
 ? 'bg-amber-500'
 : 'bg-[#0E5F3F]'
 }`}
 style={{ width: `${Math.min(100, (queueCount / maxCapacity) * 100)}%` }}
 />
 </div>
 </div>

 {session ? (
 <div className="space-y-1.5 py-1 text-[11.5px] border-t border-slate-100 dark:border-slate-800/80 pt-2">
 <div className="flex justify-between items-center text-slate-500 dark:text-slate-400">
 <span>Active Shift:</span>
 <span className="font-semibold tracking-wider text-[10px] px-1.5 py-0.5 rounded-[2px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
 {session.shift || 'Morning'}
 </span>
 </div>
 <div className="flex justify-between items-center text-slate-500 dark:text-slate-400">
 <span>Drawer Cash:</span>
 <span className="tabular-nums font-bold text-slate-900 dark:text-white">
 {formatCurrency(session.system_expected_cash, currency)}
 </span>
 </div>
 <div className="flex justify-between items-center text-slate-500 dark:text-slate-400">
 <span>Shift Sales:</span>
 <span className="tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
 {formatCurrency(session.total_sales_amount, currency)} ({session.total_transactions})
 </span>
 </div>
 </div>
 ) : (
 <div className="py-4 text-center text-xs text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800/80 pt-2">
 Ready for cashier shift
 </div>
 )}

 {/* Assigned Staff Mini-Chips */}
 {counter.assigned_cashiers && counter.assigned_cashiers.length > 0 && (
 <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
 <span className="text-[10px] text-slate-400 font-semibold block mb-1">
 Assigned Cashiers ({counter.assigned_cashiers.length}):
 </span>
 <div className="flex flex-wrap gap-1">
 {counter.assigned_cashiers.map((ac) => (
 <span
 key={ac.id}
 className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-[2px] border ${
 ac.is_primary
 ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900'
 : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
 }`}
 >
 <span>{ac.user_name || 'Staff'}</span>
 <span className="opacity-70 text-[9px]">({ac.shift[0]})</span>
 </span>
 ))}
 </div>
 </div>
 )}

 {/* Card Footer: Active Cashier & Status Menu */}
 <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
 <div className="flex items-center justify-between text-[11.5px] text-slate-600 dark:text-slate-400 gap-2">
 <div className="flex items-center gap-1.5 text-slate-500 min-w-0">
 <User className="h-3 w-3 text-slate-400 shrink-0"/>
 <span className="text-[11px] text-slate-500">Active:</span>
 <span className="font-semibold text-slate-900 dark:text-white truncate">
 {counter.current_user?.name || counter.current_user_name || (counter.status !== 'closed' ? 'Serving' : 'None')}
 </span>
 </div>

 <div className="flex items-center gap-1.5 shrink-0">
 <span
 className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] text-[10px] font-semibold border ${
 isActive
 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/80'
 : isOnBreak
 ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/80 animate-pulse'
 : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border-slate-200/80 dark:border-slate-700'
 }`}
 >
 <span
 className={`w-1.5 h-1.5 rounded-full ${
 isActive
 ? 'bg-emerald-500'
 : isOnBreak
 ? 'bg-amber-500'
 : 'bg-slate-400'
 }`}
 />
 {isActive ? 'Open' : isOnBreak ? 'Break' : 'Closed'}
 </span>

 <TableActionMenu items={actionItems} label={`${counter.code} actions`} />
 </div>
 </div>

 {session && !isClosed && (
 <div className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
 Since {session.opened_at_time || '—'} · Float{' '}
 <strong className="tabular-nums text-slate-700 dark:text-slate-200">
 {formatCurrency(session.opening_float, currency)}
 </strong>{' '}
 · Sales{' '}
 <strong className="tabular-nums text-emerald-600 dark:text-emerald-400">
 {formatCurrency(session.total_sales_amount, currency)}
 </strong>
 </div>
 )}

 {/* Primary Card Action Buttons */}
 {isClosed ? (
 <Button
 type="button"
 variant="primary"
 size="sm"
 disabled={!!myActiveCounter}
 onClick={() => setOpenShiftCounter(counter)}
 className="w-full justify-center text-xs rounded-[2px]"
 >
 {myActiveCounter ? 'Shift Active Elsewhere' : 'Open Shift'}
 </Button>
 ) : isActive ? (
 <div className="grid grid-cols-2 gap-2">
 {isOwnActive || canManageCounters ? (
 <Link href={route('pos.index', undefined, false)} className="w-full">
 <Button
 type="button"
 variant="primary"
 size="sm"
 className="w-full justify-center text-[11px] rounded-[2px]"
 >
 Open POS Terminal
 </Button>
 </Link>
 ) : (
 <Button
 type="button"
 variant="outline"
 size="sm"
 disabled
 className="w-full justify-center text-[11px] rounded-[2px]"
 >
 Locked
 </Button>
 )}
 <Button
 type="button"
 variant="outline"
 size="sm"
 onClick={() =>
 canManageCounters && !isOwnActive
 ? setForceCloseCounter(counter)
 : setCloseShiftCounter(counter)
 }
 className="w-full justify-center text-[11px] rounded-[2px]"
 >
 {canManageCounters && !isOwnActive ? 'Force Close' : 'Close Shift'}
 </Button>
 </div>
 ) : (
 <div className="grid grid-cols-2 gap-2">
 <Button
 type="button"
 variant="primary"
 size="sm"
 onClick={() => setResumeCounter(counter)}
 className="w-full justify-center bg-amber-600 hover:bg-amber-700 border-amber-700 text-[11px] rounded-[2px]"
 >
 Resume Shift
 </Button>
 <Button
 type="button"
 variant="outline"
 size="sm"
 onClick={() =>
 canManageCounters && !isOwnActive
 ? setForceCloseCounter(counter)
 : setCloseShiftCounter(counter)
 }
 className="w-full justify-center text-[11px] rounded-[2px]"
 >
 {canManageCounters && !isOwnActive ? 'Force Close' : 'Close Shift'}
 </Button>
 </div>
 )}
 </div>
 </div>
 </div>
 );
 })}
 </div>
 )) : null}

 {/* Shift History & Z-Report Audit Log (always shown to Cashier, or in 'sessions' / 'counters' tab for Admin) */}
 {(isCashier || adminTab === 'sessions') && (
 <div className="rounded-[2px] border border-[#D5DBD3] dark:border-slate-800 bg-white dark:bg-[#12161c] overflow-hidden mt-4">
 <div className="px-4 py-3 border-b border-[#E2E6E1] dark:border-slate-800 flex items-center justify-between bg-[#F5F7F4] dark:bg-[#151921]">
 <div className="flex items-center gap-2">
 <Layers className="h-4 w-4 text-[#0E5F3F] dark:text-emerald-400"/>
 <h3 className="text-base font-bold text-[#0E5F3F] dark:text-emerald-400">
 {isCashier ? cashierBn.myShift.history.title : 'Shift Sessions & Z-Report Audit Log'}
 </h3>
 <span className="tabular-nums text-xs px-2 py-0.5 rounded-[2px] bg-white dark:bg-slate-800 border border-[#D5DBD3] dark:border-slate-700 font-semibold text-[#333333] dark:text-slate-300">
 {isCashier
 ? `${toBnDigits(recentSessions.length)} ${cashierBn.myShift.history.recordsSuffix}`
 : `${recentSessions.length} ${recentSessions.length === 1 ? 'record' : 'records'}`}
 </span>
 </div>
 </div>

 <DataTable
 tableId="counters-recent-sessions-table"
 data={paginatedSessions}
 columns={[
 {
 id: 'counter_name',
 label: isCashier ? cashierBn.myShift.history.columns.counter : 'Counter',
 render: (s) => (
 <div className="font-sans font-bold text-slate-900 dark:text-white text-sm">
 <div>
 <span className="px-1.5 py-0.5 rounded-[2px] bg-slate-100 dark:bg-slate-800 font-mono text-xs mr-1.5 text-slate-700 dark:text-slate-300">
 {isCashier ? toBnDigits(s.counter_code || '') : s.counter_code}
 </span>
 {s.counter_name}
 </div>
 {s.z_report_number && (
 <div className="flex items-center gap-1.5 mt-0.5">
 <span className="text-xs font-mono text-[#0E5F3F]">
 {isCashier ? toBnDigits(s.z_report_number) : s.z_report_number}
 </span>
 {s.is_force_closed && (
 <span
 className="px-1.5 py-0.5 rounded-[2px] text-[11px] font-sans font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
 title={s.force_close_reason || (isCashier ? cashierBn.myShift.history.forceClosed : 'Force closed by supervisor')}
 >
 {isCashier ? cashierBn.myShift.history.forceClosed : 'Force Closed'}
 </span>
 )}
 </div>
 )}
 </div>
 ),
 },
 {
 id: 'user_name',
 label: isCashier ? cashierBn.myShift.history.columns.cashier : 'Cashier',
 render: (s) => (
 <span className="text-sm text-slate-800 dark:text-slate-200">
 {s.user_name || (isCashier ? cashierBn.myShift.dashboard.cashierRole : 'Staff')}
 </span>
 ),
 },
 {
 id: 'shift',
 label: isCashier ? cashierBn.myShift.history.columns.shift : 'Shift',
 render: (s) => (
 <span className="capitalize text-sm text-slate-700 dark:text-slate-300">
 {formatShiftDisplay(s.shift, isCashier)}
 </span>
 ),
 },
 {
 id: 'opened_at',
 label: isCashier ? cashierBn.myShift.history.columns.timing : 'Timing',
 render: (s) => (
 <div className="text-slate-700 dark:text-slate-300 font-mono text-sm">
 <div>{isCashier ? toBnDigits(s.opened_at || '—') : s.opened_at}</div>
 {s.closed_at && (
 <div className="text-xs text-slate-600 dark:text-slate-400">
 {isCashier ? `${cashierBn.myShift.history.closedPrefix} ${toBnDigits(s.closed_at)}` : `Closed: ${s.closed_at}`}
 </div>
 )}
 </div>
 ),
 },
 {
 id: 'opening_float',
 label: isCashier ? cashierBn.myShift.history.columns.openingFloat : 'Opening Float',
 className: 'text-right',
 render: (s) => (
 <span className="font-mono text-sm text-slate-800 dark:text-slate-200 whitespace-nowrap">
 {isCashier ? formatBnCurrency(s.opening_float) : formatCurrency(s.opening_float, currency)}
 </span>
 ),
 },
 {
 id: 'total_sales_amount',
 label: isCashier ? cashierBn.myShift.history.columns.sales : 'Sales',
 className: 'text-right',
 render: (s) => (
 <span className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
 {isCashier
 ? `${formatBnCurrency(s.total_sales_amount)} (${toBnDigits(s.total_transactions)})`
 : `${formatCurrency(s.total_sales_amount, currency)} (${s.total_transactions})`}
 </span>
 ),
 },
 {
 id: 'closing_cash_counted',
 label: isCashier ? cashierBn.myShift.history.columns.countedCash : 'Counted Cash',
 className: 'text-right',
 render: (s) => (
 <span className="font-mono font-semibold text-sm text-slate-900 dark:text-white whitespace-nowrap">
 {s.closing_cash_counted !== null && s.closing_cash_counted !== undefined
 ? (isCashier ? formatBnCurrency(s.closing_cash_counted) : formatCurrency(s.closing_cash_counted, currency))
 : (isCashier ? cashierBn.myShift.history.inProgress : 'In Progress')}
 </span>
 ),
 },
 {
 id: 'discrepancy',
 label: isCashier ? cashierBn.myShift.history.columns.discrepancy : 'Discrepancy',
 className: 'text-right',
 render: (s) =>
 s.discrepancy !== null && s.discrepancy !== undefined ? (
 <span
 className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-[2px] font-mono font-bold text-xs whitespace-nowrap ${
 s.discrepancy === 0
 ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
 : (s.discrepancy ?? 0) > 0
 ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
 : 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40'
 }`}
 >
 {s.discrepancy === 0 ? (
 <>
 <Check className="h-3.5 w-3.5"/>
 <span>{isCashier ? cashierBn.myShift.history.matchedZero : '0.00'}</span>
 </>
 ) : (s.discrepancy ?? 0) > 0 ? (
 `+${isCashier ? formatBnCurrency(s.discrepancy) : formatCurrency(s.discrepancy, currency)}`
 ) : (
 isCashier ? formatBnCurrency(s.discrepancy) : formatCurrency(s.discrepancy, currency)
 )}
 </span>
 ) : (
 <span className="text-slate-500">—</span>
 ),
 },
 {
 id: 'status',
 label: isCashier ? cashierBn.myShift.history.columns.status : 'Status',
 className: 'text-center',
 render: (s) => (
 <span
 className={`px-2 py-0.5 rounded-[2px] text-xs font-bold capitalize ${
 s.status === 'open'
 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
 : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
 }`}
 >
 {isCashier
 ? s.status === 'open'
 ? cashierBn.myShift.history.statusOpen
 : cashierBn.myShift.history.statusClosed
 : s.status}
 </span>
 ),
 },
 ] as Column<any>[]}
 keyExtractor={(s) => s.id}
 hideToolbar
 hidePagination
 hideCheckbox
 syncUrlParams={false}
 actions={(s) => (
 <div className="inline-flex items-center justify-end gap-1">
 <button
 type="button"
 onClick={() => setZReportSessionId(s.id)}
 className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-[2px] text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-[#0E5F3F] hover:text-white transition-colors cursor-pointer"
 title={s.status === 'closed' ? 'View & Print Z-Report' : 'View Live X-Report'}
 >
 <Printer className="h-3.5 w-3.5"/>
 <span>
 {s.status === 'closed'
 ? (isCashier ? cashierBn.myShift.history.zReportButton : 'Z-Report')
 : (isCashier ? cashierBn.myShift.history.xReportButton : 'X-Report')}
 </span>
 </button>
 {canManageCounters && s.status === 'closed' && (
 <button
 type="button"
 onClick={() => handleDeleteSession(s)}
 className="p-1 rounded-[2px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
 title="Delete shift record"
 >
 <Trash2 className="h-3.5 w-3.5"/>
 </button>
 )}
 </div>
 )}
 actionsColumnClassName="w-[145px] min-w-[145px]"
 emptyState={<EmptyState title={isCashier ? cashierBn.myShift.history.emptyTitle : 'No shift sessions recorded yet.'} />}
 />
 {sessionTotal > 0 && (
 <TablePagination
 total={sessionTotal}
 fromIdx={sessionStartIdx + 1}
 toIdx={Math.min(sessionStartIdx + sessionPerPage, sessionTotal)}
 perPage={sessionPerPage}
 currentPage={validSessionPage}
 totalPages={sessionTotalPages}
 onPerPageChange={(val) => {
 setSessionPerPage(val);
 setSessionPage(1);
 }}
 onPrevPage={() => setSessionPage((p) => Math.max(1, p - 1))}
 onNextPage={() => setSessionPage((p) => Math.min(sessionTotalPages, p + 1))}
 hasPrev={validSessionPage > 1}
 hasNext={validSessionPage < sessionTotalPages}
 variant="table"
 />
 )}
 </div>
 )}
 </div>

 {/* Super Admin Dynamic Shift Schedules & Rules Modal */}
 {canConfigureShifts && shiftSettingsOpen && (
 <ShiftSettingsModal
 open={shiftSettingsOpen}
 config={resolvedShiftConfig}
 currency={currency}
 onClose={() => setShiftSettingsOpen(false)}
 />
 )}

 {/* Create / Edit Counter Modal */}
 {(createModalOpen || editingCounter) && (
 <CounterFormModal
 open={createModalOpen || !!editingCounter}
 counter={editingCounter}
 onClose={() => {
 setCreateModalOpen(false);
 setEditingCounter(null);
 }}
 />
 )}

 {/* Assign Cashier & Shift Modal */}
 {assignCashierCounter && (
 <AssignCashierModal
 open={!!assignCashierCounter}
 counter={assignCashierCounter}
 eligibleCashiers={eligibleCashiers}
 shifts={resolvedShiftConfig.shifts.filter((s) => s.is_active)}
 onClose={() => setAssignCashierCounter(null)}
 />
 )}

 {/* Shift Operations Modals */}
 {openShiftCounter && (
 <OpenShiftModal
 open={!!openShiftCounter}
 counters={counters}
 initialCounter={openShiftCounter}
 currency={currency}
 onClose={() => setOpenShiftCounter(null)}
 />
 )}

 {breakCounter && (
 <TakeBreakModal
 open={!!breakCounter}
 counter={breakCounter}
 locale={isCashier ? 'bn' : 'en'}
 onClose={() => setBreakCounter(null)}
 />
 )}

 {closeShiftCounter && (
 <CloseShiftModal
 open={!!closeShiftCounter}
 counter={closeShiftCounter}
 currency={currency}
 locale={isCashier ? 'bn' : 'en'}
 onClose={() => setCloseShiftCounter(null)}
 />
 )}

 {forceCloseCounter && (
 <ForceCloseShiftModal
 open={!!forceCloseCounter}
 counter={forceCloseCounter}
 currency={currency}
 onClose={() => setForceCloseCounter(null)}
 />
 )}

 {cashMovementCounter && (
 <CashMovementModal
 open={!!cashMovementCounter}
 counter={cashMovementCounter}
 currency={currency}
 locale={isCashier ? 'bn' : 'en'}
 onClose={() => setCashMovementCounter(null)}
 />
 )}

 <ZReportModal
 sessionId={zReportSessionId}
 locale={isCashier ? 'bn' : 'en'}
 onClose={() => setZReportSessionId(null)}
 />

 {/* Resume Service PIN Modal */}
 {resumeCounter && (
 <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
 <div className="w-full max-w-sm rounded-[4px] bg-white dark:bg-[#151921] border border-slate-200 dark:border-slate-800 shadow-2xl p-4">
 <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-3">
 <h3 className="text-sm font-bold text-slate-900 dark:text-white">
 {isCashier
 ? `${cashierBn.myShift.resumeModal.titlePrefix} ${toBnDigits(resumeCounter.code)}`
 : `Unlock Counter · ${resumeCounter.code}`}
 </h3>
 <button
 type="button"
 onClick={() => setResumeCounter(null)}
 className="p-1.5 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
 >
 <X className="h-4 w-4"/>
 </button>
 </div>

 <form onSubmit={handleResumeService} className="space-y-3">
 <p className="text-sm text-slate-700 dark:text-slate-300">
 {isCashier
 ? `${cashierBn.myShift.resumeModal.descriptionPrefix} (${resumeCounter.current_break_reason ?? ''})${cashierBn.myShift.resumeModal.descriptionSuffix}`
 : `Counter is on break (${resumeCounter.current_break_reason}). Enter Cashier 4-digit PIN to unlock.`}
 </p>

 <input
 type="password"
 placeholder={isCashier ? cashierBn.myShift.resumeModal.pinPlaceholder : 'Enter Cashier PIN'}
 autoFocus
 value={resumePin}
 onChange={(e) => setResumePin(e.target.value)}
 className="w-full min-h-[44px] rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] px-3 py-2 text-center text-base font-bold tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#0E5F3F]"
 />

 {resumeError && (
 <p className="text-sm text-rose-600 font-medium">{resumeError}</p>
 )}

 <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
 <Button type="button" variant="outline" size="sm" onClick={() => setResumeCounter(null)} className="min-h-[44px] px-4 text-sm rounded-[2px]">
 {isCashier ? cashierBn.myShift.resumeModal.cancel : 'Cancel'}
 </Button>
 <Button
 type="submit"
 variant="primary"
 size="sm"
 disabled={resumeSubmitting || !resumePin}
 className="min-h-[44px] px-4 text-sm bg-[#0E5F3F] hover:bg-[#09432B] border border-[#0E5F3F] text-white rounded-[2px]"
 >
 {resumeSubmitting
 ? (isCashier ? cashierBn.myShift.resumeModal.submitting : 'Unlocking...')
 : (isCashier ? cashierBn.myShift.resumeModal.submit : 'Unlock Terminal')}
 </Button>
 </div>
 </form>
 </div>
 </div>
 )}
 </AppLayout>
 );
}

function CounterFormModal({
 open,
 counter,
 onClose,
}: {
 open: boolean;
 counter: ExtendedCounterData | null;
 onClose: () => void;
}) {
 const isEdit = !!counter;
 const [code, setCode] = useState(counter?.code || '');
 const [name, setName] = useState(counter?.name || 'Main Cashier Counter');
 const [type, setType] = useState(counter?.type || 'opd');
 const [location, setLocation] = useState(counter?.location || '');
 const [zone, setZone] = useState(counter?.zone || 'Ground Floor Area A');
 const [maxQueueCapacity, setMaxQueueCapacity] = useState<number>(counter?.max_queue_capacity ?? 20);
 const [autoAssignmentEnabled, setAutoAssignmentEnabled] = useState<boolean>(counter?.auto_assignment_enabled ?? true);
 const [submitting, setSubmitting] = useState(false);

 if (!open) return null;

 const handleSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 setSubmitting(true);

 const url = isEdit ? route('counters.update', counter.id) : route('counters.store');
 const method = isEdit ? 'put' : 'post';

 router[method](
 url,
 {
 code: code ? code.trim() : undefined,
 name: name.trim(),
 type,
 location: location.trim() || undefined,
 zone: zone.trim() || 'General',
 max_queue_capacity: Number(maxQueueCapacity),
 auto_assignment_enabled: Boolean(autoAssignmentEnabled),
 },
 {
 onSuccess: () => {
 setSubmitting(false);
 onClose();
 },
 onError: (errs) => {
 setSubmitting(false);
 alert(Object.values(errs)[0] || 'Failed to save counter.');
 },
 }
 );
 };

 return (
 <BrtaFormModal
 open={open}
 onClose={onClose}
 onSubmit={handleSubmit}
 title={isEdit ? `Edit Counter · ${counter.code}` : 'Add New Pharmacy Counter'}
 maxWidth="3xl"
 footerProps={{
 cancelLabel: 'Cancel',
 submitLabel: isEdit ? 'Update Counter' : 'Create Counter',
 submitting,
 extraButtons: isEdit ? (
 <Button
 type="button"
 variant="destructive"
 size="sm"
 onClick={() => {
 if (counter.status !== 'closed') {
 alert(`Cannot delete Counter ${counter.code} while a shift is active. Please close the shift first.`);
 return;
 }
 if (confirm(`Are you sure you want to delete Counter ${counter.code} (${counter.name})?`)) {
 router.delete(route('counters.destroy', counter.id), {
 onSuccess: () => onClose(),
 });
 }
 }}
 >
 <Trash2 className="h-3.5 w-3.5 mr-1"/>
 Delete
 </Button>
 ) : undefined,
 }}
 >
 <BrtaFormGrid>
 <BrtaField label="Counter Code" hint="Leave blank to auto-generate (e.g. C-01).">
 <input
 type="text"
 value={code}
 onChange={(e) => setCode(e.target.value.toUpperCase())}
 placeholder="Auto (e.g. C-01)"
 className={`${brtaInputClass} font-mono font-bold`}
 />
 </BrtaField>
 <BrtaField label="Counter Name" required>
 <input
 type="text"
 value={name}
 onChange={(e) => setName(e.target.value)}
 placeholder="e.g. OPD Dispensing Counter"
 required
 className={brtaInputClass}
 />
 </BrtaField>
 <BrtaField label="Counter Type" required>
 <select
 value={type}
 onChange={(e) => setType(e.target.value)}
 className={brtaInputClass}
 >
 <option value="opd">OPD Dispensing</option>
 <option value="ipd">IPD / Inpatient</option>
 <option value="express">Express Counter</option>
 <option value="general">General Retail</option>
 <option value="billing">Billing Only</option>
 <option value="emergency">Emergency 24/7</option>
 </select>
 </BrtaField>
 <BrtaField label="Max Queue" required>
 <input
 type="number"
 min={1}
 max={100}
 value={maxQueueCapacity}
 onChange={(e) => setMaxQueueCapacity(Number(e.target.value))}
 required
 className={`${brtaInputClass} font-mono`}
 />
 </BrtaField>
 <BrtaField label="Counter Location">
 <input
 type="text"
 value={location}
 onChange={(e) => setLocation(e.target.value)}
 placeholder="e.g. Ground Floor Main Hall"
 className={brtaInputClass}
 />
 </BrtaField>
 <BrtaField label="Zone / Area">
 <input
 type="text"
 value={zone}
 onChange={(e) => setZone(e.target.value)}
 placeholder="e.g. Zone A"
 className={brtaInputClass}
 />
 </BrtaField>
 </BrtaFormGrid>

 <BrtaField label="Auto-Routing">
 <BrtaOptionStrip>
 <BrtaOptionItem>
 <input
 type="checkbox"
 checked={autoAssignmentEnabled}
 onChange={(e) => setAutoAssignmentEnabled(e.target.checked)}
 className="accent-[#337AB7]"
 />
 <span>Enable Dynamic Automatic Round-Robin Order Assignment</span>
 </BrtaOptionItem>
 </BrtaOptionStrip>
 </BrtaField>
 </BrtaFormModal>
 );
}

function AssignCashierModal({
 open,
 counter,
 eligibleCashiers,
 shifts,
 onClose,
}: {
 open: boolean;
 counter: ExtendedCounterData;
 eligibleCashiers: EligibleCashier[];
 shifts: Array<{ key: string; label_en: string; label_bn: string; start_time: string; end_time: string }>;
 onClose: () => void;
}) {
 const [selectedUserId, setSelectedUserId] = useState<number | ''>(
 eligibleCashiers[0]?.id ?? ''
 );
 const [shift, setShift] = useState<string>(() => shifts[0]?.key ?? 'morning');
 const [isPrimary, setIsPrimary] = useState(false);
 const [submitting, setSubmitting] = useState(false);

 if (!open) return null;

 const assignedCashiers = counter.assigned_cashiers || [];

 const handleAssign = (e: React.FormEvent) => {
 e.preventDefault();
 if (!selectedUserId) return;

 setSubmitting(true);
 router.post(
 route('counters.assign-cashier', counter.id),
 {
 user_id: Number(selectedUserId),
 shift,
 is_primary: isPrimary,
 },
 {
 onSuccess: () => {
 setSubmitting(false);
 },
 onError: (errs) => {
 setSubmitting(false);
 alert(Object.values(errs)[0] || 'Failed to assign cashier.');
 },
 }
 );
 };

 const handleUnassign = (userId: number, userName?: string) => {
 if (confirm(`Remove cashier ${userName || 'this user'} from Counter ${counter.code}?`)) {
 router.delete(route('counters.unassign-cashier', { counter: counter.id, cashier: userId }));
 }
 };

 return (
 <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
 <div className="w-full max-w-lg rounded-[4px] bg-white dark:bg-[#151921] border border-slate-200 dark:border-slate-800 shadow-2xl p-4">
 <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-3">
 <div>
 <h3 className="text-xs font-bold text-slate-900 dark:text-white">
 Assign Cashiers & Shifts · {counter.code}
 </h3>
 <p className="text-[11px] text-slate-500">
 {counter.name} {counter.location && `(${counter.location})`}
 </p>
 </div>
 <button type="button"onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600">
 <X className="h-4 w-4"/>
 </button>
 </div>

 {/* Form to add cashier */}
 <form onSubmit={handleAssign} className="space-y-3 pb-3 border-b border-slate-100 dark:border-slate-800">
 <div className="grid grid-cols-2 gap-2">
 <div>
 <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
 Select Cashier <span className="text-rose-500">*</span>
 </label>
 <select
 value={selectedUserId}
 onChange={(e) => setSelectedUserId(Number(e.target.value))}
 required
 className="w-full rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#0E5F3F]"
 >
 <option value=""disabled>Choose employee...</option>
 {eligibleCashiers.map((c) => (
 <option key={c.id} value={c.id}>
 {c.name} {c.email ? `(${c.email})` : ''}
 </option>
 ))}
 </select>
 </div>

 <div>
 <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
 Shift Schedule <span className="text-rose-500">*</span>
 </label>
 <select
 value={shift}
 onChange={(e) => setShift(e.target.value)}
 className="w-full rounded-[2px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#12161c] px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#0E5F3F]"
 >
 {shifts.map((s) => (
 <option key={s.key} value={s.key}>
 {s.label_en} ({s.start_time} – {s.end_time})
 </option>
 ))}
 <option value="any">Flexible / All Shifts</option>
 </select>
 </div>
 </div>

 <div className="flex items-center justify-between">
 <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
 <input
 type="checkbox"
 checked={isPrimary}
 onChange={(e) => setIsPrimary(e.target.checked)}
 className="h-4 w-4 rounded-[2px] text-[#0E5F3F] focus:ring-[#0E5F3F] border-slate-300 dark:border-slate-600"
 />
 <span>Set as primary cashier for this counter</span>
 </label>

 <Button
 type="submit"
 variant="primary"
 size="sm"
 disabled={submitting || !selectedUserId}
 className="bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] hover:bg-[#e03d15] text-white rounded-[2px]"
 >
 <Plus className="h-3.5 w-3.5 mr-1"/>
 {submitting ? 'Assigning...' : 'Assign to Counter'}
 </Button>
 </div>
 </form>

 {/* Assigned Cashiers List */}
 <div className="mt-3">
 <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center justify-between">
 <span>Currently Assigned Cashiers</span>
 <span className="text-[10px] text-slate-400 font-normal">
 {assignedCashiers.length} assigned
 </span>
 </h4>

 {assignedCashiers.length === 0 ? (
 <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-[2px]">
 No cashiers assigned yet. Any available cashier with credentials can open shift on this counter.
 </div>
 ) : (
 <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-[2px] overflow-hidden">
 {assignedCashiers.map((ac) => (
 <div key={ac.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40">
 <div className="flex items-center gap-2">
 <div className="w-7 h-7 rounded-[2px] bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400">
 <UserCheck className="h-4 w-4 text-[#0E5F3F]"/>
 </div>
 <div>
 <div className="flex items-center gap-1.5">
 <span className="text-xs font-bold text-slate-900 dark:text-white">
 {ac.user_name || 'Staff User'}
 </span>
 {ac.is_primary && (
 <span className="text-[9px] px-1.5 py-0.2 rounded-[2px] bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 font-bold">
 Primary
 </span>
 )}
 </div>
 <span className="text-[10px] text-slate-500 capitalize">
 Shift: {ac.shift}
 </span>
 </div>
 </div>

 <button
 type="button"
 onClick={() => handleUnassign(ac.user_id, ac.user_name)}
 className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
 title="Remove assignment"
 >
 <Trash2 className="h-3.5 w-3.5"/>
 </button>
 </div>
 ))}
 </div>
 )}
 </div>

 <div className="flex justify-end pt-3 mt-3 border-t border-slate-200 dark:border-slate-800">
 <Button type="button"variant="outline"size="sm"onClick={onClose} className="rounded-[2px]">
 Done
 </Button>
 </div>
 </div>
 </div>
 );
}
