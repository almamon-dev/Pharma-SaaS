import { useCallback, useEffect, useState } from 'react';
import {
 AlertTriangle,
 CheckCircle2,
 FileText,
 Loader2,
 Printer,
 Receipt,
 X,
} from 'lucide-react';
import { Button } from '@/Components/ui/Button';
import { formatCurrency } from '@/lib/format';
import { cashierBn, formatBnCurrency, toBnDigits } from '@/i18n/cashierBn';

export interface ZReportPayload {
 report_type: 'Z-REPORT' | 'X-REPORT (LIVE)';
 z_report_number: string;
 session_id: number;
 status: 'open' | 'closed';
 is_force_closed?: boolean;
 force_close_reason?: string | null;
 generated_at: string;
 tenant: { name: string; currency: string };
 branch: { name?: string | null; address?: string | null; phone?: string | null };
 counter: { id?: number | null; code?: string | null; name?: string | null; zone?: string | null };
 shift: string;
 cashier: { id: number; name: string };
 closed_by?: { id: number; name: string } | null;
 opened_at?: string | null;
 closed_at?: string | null;
 duration_minutes: number;
 totals: {
 total_transactions: number;
 total_sales: number;
 cash_sales: number;
 card_sales: number;
 mobile_sales: number;
 total_collected: number;
 };
 drawer: {
 opening_float: number;
 cash_sales: number;
 cash_in: number;
 cash_out_only: number;
 safe_drop: number;
 cash_out_total: number;
 cash_refunds: number;
 expected_cash: number;
 counted_cash?: number | null;
 discrepancy: number;
 discrepancy_status: 'open' | 'matched' | 'surplus' | 'shortage';
 };
 denominations?: Record<string, number> | null;
 breaks: Array<{
 id: number;
 break_type: string;
 started_at?: string | null;
 ended_at?: string | null;
 duration_minutes?: number | null;
 notes?: string | null;
 }>;
 total_break_minutes: number;
 movements: Array<{
 id: number;
 type: string;
 amount: number;
 amount_formatted: string;
 reason: string;
 reference_number?: string | null;
 user_name?: string | null;
 occurred_at?: string | null;
 }>;
 notes?: string | null;
}

interface ZReportModalProps {
 sessionId: number | null;
 onClose: () => void;
 locale?: 'en' | 'bn';
}

const BDT_NOTES = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];

export default function ZReportModal({ sessionId, onClose, locale = 'en' }: ZReportModalProps) {
 const isBn = locale === 'bn';
 const zr = cashierBn.myShift.zReportModal;
 const [report, setReport] = useState<ZReportPayload | null>(null);
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState<string | null>(null);
 const [printFormat, setPrintFormat] = useState<'thermal' | 'a4'>('a4');

 useEffect(() => {
 if (!sessionId) {
 setReport(null);
 return;
 }

 let cancelled = false;
 setLoading(true);
 setError(null);

 fetch(route('counters.sessions.z-report', sessionId, false), {
 headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
 })
 .then(async (res) => {
 if (!res.ok) {
 throw new Error(isBn ? zr.loadError : 'Unable to load shift report.');
 }
 return res.json();
 })
 .then((data: ZReportPayload) => {
 if (!cancelled) {
 setReport(data);
 setLoading(false);
 }
 })
 .catch((err) => {
 if (!cancelled) {
 setError(err?.message || (isBn ? zr.loadError : 'Failed to load Z-Report.'));
 setLoading(false);
 }
 });

 return () => {
 cancelled = true;
 };
 }, [sessionId, isBn, zr.loadError]);

 const handlePrint = useCallback(() => {
 if (!report) return;
 const content = document.getElementById('z-report-printable-body');
 if (!content) {
 window.print();
 return;
 }

 let iframe = document.getElementById('z-report-print-frame') as HTMLIFrameElement | null;
 if (!iframe) {
 iframe = document.createElement('iframe');
 iframe.id = 'z-report-print-frame';
 iframe.setAttribute(
 'style',
 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;pointer-events:none;'
 );
 document.body.appendChild(iframe);
 }

 const pri = iframe.contentWindow;
 if (!pri) {
 window.print();
 return;
 }

 const existingStyles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
 .map((el) => el.outerHTML)
 .join('\n');

 const isThermal = printFormat === 'thermal';
 const doc = pri.document;
 doc.open();
 doc.write(`
 <!DOCTYPE html>
 <html>
 <head>
 <meta charset="utf-8">
 <title>${report.report_type} - ${report.z_report_number}</title>
 ${existingStyles}
 <style>
 @page {
 size: ${isThermal ? '80mm auto' : 'A4 portrait'};
 margin: ${isThermal ? '2mm' : '12mm'};
 }
 * {
 box-sizing: border-box;
 -webkit-print-color-adjust: exact !important;
 print-color-adjust: exact !important;
 }
 html, body {
 background: #ffffff !important;
 color: #0f172a !important;
 margin: 0 !important;
 padding: 0 !important;
 font-family: ${isThermal ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : "'Lato', 'Helvetica Neue', Helvetica, Arial, 'SolaimanLipi', 'Noto Sans Bengali', sans-serif"};
 font-size: ${isThermal ? '10.5px' : '12px'};
 }
 #print-root {
 width: 100%;
 max-width: ${isThermal ? '74mm' : '186mm'};
 margin: 0 auto;
 }
 </style>
 </head>
 <body>
 <div id="print-root">${content.innerHTML}</div>
 </body>
 </html>
 `);
 doc.close();

 setTimeout(() => {
 pri.focus();
 pri.print();
 }, 250);
 }, [report, printFormat]);

 if (!sessionId) return null;

 const currency = report?.tenant?.currency || 'BDT';
 const isClosed = report?.status === 'closed';
 const fmtMoney = (val: number) => (isBn ? formatBnCurrency(val, cashierBn.currencySymbol) : formatCurrency(val, currency));
 const fmtDigits = (val: string | number) => (isBn ? toBnDigits(val) : String(val));

 const formatDuration = (mins: number) => {
 const hrs = Math.floor(mins / 60);
 const rem = mins % 60;
 if (isBn) {
 if (hrs <= 0) return `${toBnDigits(rem)} ${zr.minsUnit}`;
 return `${toBnDigits(hrs)} ${zr.hoursUnit} ${toBnDigits(rem)} ${zr.minsUnit}`;
 }
 if (hrs <= 0) return `${rem} min`;
 return `${hrs}h ${rem}m`;
 };

 const usedDenominations = report?.denominations
 ? BDT_NOTES.filter((note) => Number(report.denominations?.[String(note)] ?? 0) > 0)
 : [];

 return (
 <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
 <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-[4px] bg-white dark:bg-[#151921] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
 {/* Modal Top Bar */}
 <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#12161c] shrink-0">
 <div className="flex items-center gap-2">
 <div className="w-8 h-8 rounded-[2px] bg-[#0E5F3F]/10 text-[#0E5F3F] flex items-center justify-center">
 <FileText className="h-4 w-4"/>
 </div>
 <div>
 <h3 className="text-sm font-bold text-slate-900 dark:text-white">
 {report
 ? `${isBn ? (isClosed ? zr.reportTypeZ : zr.reportTypeX) : report.report_type} · ${fmtDigits(report.z_report_number)}`
 : isBn ? zr.defaultTitle : 'Shift Reconciliation Report'}
 </h3>
 <p className="text-xs text-slate-600 dark:text-slate-300">
 {isClosed
 ? isBn ? zr.closedSubtitle : 'Immutable end-of-shift cash drawer & Z-Report audit record'
 : isBn ? zr.openSubtitle : 'Live mid-shift X-Report preview (shift still open)'}
 </p>
 </div>
 </div>

 <div className="flex items-center gap-2">
 <div className="inline-flex rounded-[2px] border border-slate-200 dark:border-slate-700 overflow-hidden text-xs font-semibold">
 <button
 type="button"
 onClick={() => setPrintFormat('a4')}
 className={`px-2.5 py-1.5 cursor-pointer transition-colors ${
 printFormat === 'a4'
 ? 'bg-[#0E5F3F] text-white'
 : 'bg-white dark:bg-[#12161c] text-slate-600 dark:text-slate-300'
 }`}
 >
 {isBn ? zr.a4Button : 'A4 Official'}
 </button>
 <button
 type="button"
 onClick={() => setPrintFormat('thermal')}
 className={`px-2.5 py-1.5 cursor-pointer transition-colors ${
 printFormat === 'thermal'
 ? 'bg-[#0E5F3F] text-white'
 : 'bg-white dark:bg-[#12161c] text-slate-600 dark:text-slate-300'
 }`}
 >
 {isBn ? zr.thermalButton : '80mm Thermal'}
 </button>
 </div>

 <Button
 type="button"
 variant="primary"
 size="sm"
 onClick={handlePrint}
 disabled={!report}
 className="min-h-[40px] gap-1.5 bg-[#0E5F3F] hover:bg-[#09432B] border border-[#0E5F3F] text-white text-xs font-semibold"
 >
 <Printer className="h-3.5 w-3.5"/>
 <span>{isBn ? zr.printButton : 'Print'}</span>
 </Button>

 <button
 type="button"
 onClick={onClose}
 className="p-2 rounded-[2px] text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
 >
 <X className="h-4 w-4"/>
 </button>
 </div>
 </div>

 {/* Body */}
 <div className="flex-1 overflow-y-auto p-5 bg-slate-100/60 dark:bg-[#0e1117]">
 {loading && (
 <div className="py-16 flex flex-col items-center justify-center text-slate-600 gap-2">
 <Loader2 className="h-6 w-6 animate-spin text-[#0E5F3F]"/>
 <span className="text-sm font-medium">{isBn ? zr.loadingTitle : 'Loading shift reconciliation report...'}</span>
 </div>
 )}

 {error && (
 <div className="p-4 rounded-[2px] bg-rose-50 border border-rose-200 text-rose-700 text-sm">
 {error}
 </div>
 )}

 {report && !loading && (
 <div
 id="z-report-printable-body"
 className={`mx-auto bg-white text-slate-900 border border-slate-200 rounded-[2px] p-5 space-y-4 ${
 printFormat === 'thermal' ? 'max-w-[320px] font-mono text-[11px]' : 'max-w-full text-xs'
 }`}
 >
 {/* Header */}
 <div className="text-center border-b border-dashed border-slate-300 pb-3">
 <div className="text-base font-black tracking-tight text-slate-900">
 {report.tenant.name}
 </div>
 {report.branch.name && (
 <div className="text-xs font-semibold text-slate-700">
 {report.branch.name}
 </div>
 )}
 {(report.branch.address || report.branch.phone) && (
 <div className="text-[11px] text-slate-600">
 {[report.branch.address, report.branch.phone].filter(Boolean).join(' • ')}
 </div>
 )}
 <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] bg-slate-900 text-white text-[11px] font-bold tracking-wider">
 <Receipt className="h-3 w-3"/>
 <span>
 {isBn ? (isClosed ? zr.reportTypeZ : zr.reportTypeX) : report.report_type} · {fmtDigits(report.z_report_number)}
 </span>
 </div>
 </div>

 {/* Metadata Grid */}
 <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs border-b border-slate-200 pb-3">
 <div className="flex justify-between gap-2">
 <span className="text-slate-600">{isBn ? zr.counterLabel : 'Counter:'}</span>
 <span className="font-bold text-slate-900">
 {fmtDigits(report.counter.code || '')} ({report.counter.name})
 </span>
 </div>
 <div className="flex justify-between gap-2">
 <span className="text-slate-600">{isBn ? zr.shiftLabel : 'Shift:'}</span>
 <span className="font-bold capitalize text-slate-900">
 {isBn
 ? (cashierBn.myShift.shiftLabels[report.shift.toLowerCase() as keyof typeof cashierBn.myShift.shiftLabels] ?? report.shift)
 : report.shift}
 </span>
 </div>
 <div className="flex justify-between gap-2">
 <span className="text-slate-600">{isBn ? zr.cashierLabel : 'Cashier:'}</span>
 <span className="font-bold text-slate-900">{report.cashier.name}</span>
 </div>
 <div className="flex justify-between gap-2">
 <span className="text-slate-600">{isBn ? zr.durationLabel : 'Duration:'}</span>
 <span className="font-semibold text-slate-900">
 {formatDuration(report.duration_minutes)}
 </span>
 </div>
 <div className="flex justify-between gap-2">
 <span className="text-slate-600">{isBn ? zr.openedLabel : 'Opened:'}</span>
 <span className="font-mono text-slate-800">{report.opened_at ? fmtDigits(report.opened_at) : '—'}</span>
 </div>
 <div className="flex justify-between gap-2">
 <span className="text-slate-600">{isBn ? zr.closedLabel : 'Closed:'}</span>
 <span className="font-mono text-slate-800">
 {report.closed_at ? fmtDigits(report.closed_at) : isBn ? zr.inProgress : 'In Progress'}
 </span>
 </div>
 {report.closed_by && report.closed_by.id !== report.cashier.id && (
 <div className="col-span-2 flex justify-between gap-2 text-amber-700 font-semibold">
 <span>
 {isBn
 ? (report.is_force_closed ? zr.forceClosedBy : zr.closedBy)
 : (report.is_force_closed ? 'Force Closed By (Supervisor):' : 'Closed By (Supervisor):')}
 </span>
 <span>{report.closed_by.name}</span>
 </div>
 )}
 {report.is_force_closed && report.force_close_reason && (
 <div className="col-span-2 px-2.5 py-1.5 rounded-[2px] bg-rose-50 border border-rose-200 text-rose-700 text-xs">
 <strong>{isBn ? zr.forceCloseReason : 'Force Close Reason:'}</strong> {report.force_close_reason}
 </div>
 )}
 </div>

 {/* Section 1: Sales & Payment Channels */}
 <div className="space-y-1.5 border-b border-slate-200 pb-3">
 <div className="text-xs font-bold tracking-wider text-slate-600">
 {isBn
 ? `${zr.sectionSalesPrefix} (${toBnDigits(report.totals.total_transactions)} ${zr.billsSuffix})`
 : `1. Sales & Payment Channels (${report.totals.total_transactions} Bills)`}
 </div>
 <div className="space-y-1">
 <div className="flex justify-between">
 <span className="text-slate-700">{isBn ? zr.cashSales : 'Cash Sales (Net of Change)'}</span>
 <span className="font-mono font-semibold">
 {fmtMoney(report.totals.cash_sales)}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-slate-700">{isBn ? zr.cardSales : 'Card Payments (POS Terminal)'}</span>
 <span className="font-mono font-semibold">
 {fmtMoney(report.totals.card_sales)}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-slate-700">{isBn ? zr.mobileSales : 'Mobile Banking (bKash / Nagad / Rocket)'}</span>
 <span className="font-mono font-semibold">
 {fmtMoney(report.totals.mobile_sales)}
 </span>
 </div>
 <div className="flex justify-between pt-1.5 border-t border-slate-200 font-bold text-slate-900">
 <span>{isBn ? zr.totalSales : 'Total Shift Sales'}</span>
 <span className="font-mono">
 {fmtMoney(report.totals.total_sales)}
 </span>
 </div>
 </div>
 </div>

 {/* Section 2: Cash Drawer Reconciliation */}
 <div className="space-y-1.5 border-b border-slate-200 pb-3">
 <div className="text-xs font-bold tracking-wider text-slate-600">
 {isBn ? zr.sectionDrawer : '2. Cash Drawer Reconciliation'}
 </div>
 <div className="space-y-1">
 <div className="flex justify-between">
 <span className="text-slate-700">{isBn ? zr.openingFloat : 'Opening Cash Float'}</span>
 <span className="font-mono font-semibold">
 {fmtMoney(report.drawer.opening_float)}
 </span>
 </div>
 <div className="flex justify-between text-emerald-700">
 <span>{isBn ? zr.cashReceived : '(+) Cash Payments Received'}</span>
 <span className="font-mono font-semibold">
 +{fmtMoney(report.drawer.cash_sales)}
 </span>
 </div>
 <div className="flex justify-between text-emerald-700">
 <span>{isBn ? zr.cashIn : '(+) Cash In (Float Top-up)'}</span>
 <span className="font-mono font-semibold">
 +{fmtMoney(report.drawer.cash_in)}
 </span>
 </div>
 <div className="flex justify-between text-amber-700">
 <span>{isBn ? zr.cashOut : '(−) Cash Out / Petty Expenses'}</span>
 <span className="font-mono font-semibold">
 −{fmtMoney(report.drawer.cash_out_only)}
 </span>
 </div>
 <div className="flex justify-between text-blue-700">
 <span>{isBn ? zr.safeDrops : '(−) Safe Drops to Vault'}</span>
 <span className="font-mono font-semibold">
 −{fmtMoney(report.drawer.safe_drop)}
 </span>
 </div>
 <div className="flex justify-between text-rose-700">
 <span>{isBn ? zr.cashRefunds : '(−) Cash Refunds Paid Out'}</span>
 <span className="font-mono font-semibold">
 −{fmtMoney(report.drawer.cash_refunds)}
 </span>
 </div>
 <div className="flex justify-between pt-1.5 border-t border-slate-300 font-bold text-slate-900 text-xs">
 <span>{isBn ? zr.expectedCash : 'System Expected Cash in Drawer'}</span>
 <span className="font-mono">
 {fmtMoney(report.drawer.expected_cash)}
 </span>
 </div>
 {isClosed && (
 <>
 <div className="flex justify-between font-bold text-slate-900">
 <span>{isBn ? zr.countedCash : 'Physical Cash Counted'}</span>
 <span className="font-mono">
 {fmtMoney(report.drawer.counted_cash ?? 0)}
 </span>
 </div>
 <div
 className={`mt-2 px-3 py-2 rounded-[2px] border flex items-center justify-between font-bold ${
 report.drawer.discrepancy_status === 'matched'
 ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
 : report.drawer.discrepancy_status === 'surplus'
 ? 'bg-blue-50 border-blue-200 text-blue-800'
 : 'bg-rose-50 border-rose-200 text-rose-800'
 }`}
 >
 <div className="flex items-center gap-1.5">
 {report.drawer.discrepancy_status === 'matched' ? (
 <CheckCircle2 className="h-4 w-4"/>
 ) : (
 <AlertTriangle className="h-4 w-4"/>
 )}
 <span>
 {report.drawer.discrepancy_status === 'matched'
 ? isBn ? zr.balanced : 'Drawer Balanced (100% Matched)'
 : report.drawer.discrepancy_status === 'surplus'
 ? isBn ? zr.surplus : 'Cash Surplus (Over)'
 : isBn ? zr.shortage : 'Cash Shortage (Short)'}
 </span>
 </div>
 <span className="font-mono">
 {report.drawer.discrepancy > 0
 ? `+${fmtMoney(report.drawer.discrepancy)}`
 : fmtMoney(report.drawer.discrepancy)}
 </span>
 </div>
 </>
 )}
 </div>
 </div>

 {/* Section 3: BDT Denominations (if provided) */}
 {usedDenominations.length > 0 && (
 <div className="space-y-1.5 border-b border-slate-200 pb-3">
 <div className="text-xs font-bold tracking-wider text-slate-600">
 {isBn ? zr.sectionNotes : '3. Physical Cash Denomination Breakdown'}
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
 {usedDenominations.map((note) => {
 const qty = Number(report.denominations?.[String(note)] ?? 0);
 return (
 <div
 key={note}
 className="flex justify-between px-2 py-1 rounded-[2px] bg-slate-50 border border-slate-200 font-mono"
 >
 <span>
 ৳{fmtDigits(note)} × {fmtDigits(qty)}
 </span>
 <span className="font-bold">৳{fmtDigits((note * qty).toLocaleString())}</span>
 </div>
 );
 })}
 </div>
 </div>
 )}

 {/* Section 4: Cash Movements Log (if any) */}
 {report.movements.length > 0 && (
 <div className="space-y-1.5 border-b border-slate-200 pb-3">
 <div className="text-xs font-bold tracking-wider text-slate-600">
 {isBn
 ? `${zr.sectionMovements} (${toBnDigits(report.movements.length)})`
 : `Cash Drawer Movements (${report.movements.length})`}
 </div>
 <div className="space-y-1">
 {report.movements.map((m) => (
 <div key={m.id} className="flex justify-between gap-2 text-xs">
 <div className="truncate">
 <span className="font-bold text-[10px] px-1 py-0.2 rounded-[2px] bg-slate-100 mr-1.5">
 {m.type.replace('_', ' ')}
 </span>
 <span className="text-slate-700">{m.reason}</span>
 {m.occurred_at && (
 <span className="text-slate-500 ml-1">({fmtDigits(m.occurred_at)})</span>
 )}
 </div>
 <span className="font-mono font-semibold shrink-0">
 {m.type === 'cash_in' ? '+' : '−'}
 {fmtMoney(m.amount)}
 </span>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Breaks & Notes */}
 {(report.breaks.length > 0 || report.notes) && (
 <div className="space-y-1 text-xs border-b border-slate-200 pb-3">
 {report.breaks.length > 0 && (
 <div className="flex justify-between text-slate-700">
 <span>
 {isBn
 ? `${zr.breaksTaken} (${toBnDigits(report.breaks.length)})`
 : `Breaks Taken (${report.breaks.length})`}
 </span>
 <span className="font-mono font-semibold">
 {isBn
 ? `${toBnDigits(report.total_break_minutes)} ${zr.minsUnit}`
 : `${report.total_break_minutes} mins total`}
 </span>
 </div>
 )}
 {report.notes && (
 <div className="text-slate-700 italic">
 <span className="font-semibold not-italic text-slate-800">
 {isBn ? `${zr.closingNote} ` : 'Closing Note: '}
 </span>
 {report.notes}
 </div>
 )}
 </div>
 )}

 {/* Audit Signatures */}
 <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs text-slate-600">
 <div>
 <div className="border-t border-slate-400 pt-1 font-semibold text-slate-800">
 {isBn ? zr.cashierSignature : 'Cashier Signature'}
 </div>
 <div>{report.cashier.name}</div>
 </div>
 <div>
 <div className="border-t border-slate-400 pt-1 font-semibold text-slate-800">
 {isBn ? zr.managerSignature : 'Manager / Auditor Signature'}
 </div>
 <div>{report.closed_by?.name || (isBn ? zr.verifiedBy : 'Verified By')}</div>
 </div>
 </div>

 <div className="text-center text-[11px] text-slate-500 pt-2">
 {isBn
 ? `${zr.footerGenerated} ${fmtDigits(report.generated_at)}`
 : `Generated on ${report.generated_at} · PharmaCore Audit System`}
 </div>
 </div>
 )}
 </div>
 </div>
 </div>
 );
}
