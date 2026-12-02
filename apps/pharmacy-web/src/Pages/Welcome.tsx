import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
 ArrowRight,
 BookOpen,
 Building2,
 Check,
 ChevronDown,
 Clock,
 FileScan,
 Languages,
 Layers,
 ShieldCheck,
 ShoppingCart,
 Sparkles,
 Truck,
 UserCog,
 Users,
 Wallet,
 X,
} from 'lucide-react';
import { SharedPageProps } from '@/types';

interface PlanModule {
 id: number;
 key: string;
 name: string;
}

function RevealSection({
 children,
 delay = 0,
}: {
 children: ReactNode;
 delay?: number;
}) {
 const ref = useRef<HTMLDivElement | null>(null);
 const [visible, setVisible] = useState(false);

 useEffect(() => {
  const el = ref.current;
  if (!el) return;

  if (
   typeof window !== 'undefined' &&
   window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
   setVisible(true);
   return;
  }

  const observer = new IntersectionObserver(
   (entries) => {
    for (const entry of entries) {
     if (entry.isIntersecting) {
      setVisible(true);
      observer.unobserve(entry.target);
     }
    }
   },
   { threshold: 0.04, rootMargin: '0px 0px -24px 0px' }
  );

  observer.observe(el);
  return () => observer.disconnect();
 }, []);

 return (
  <div
   ref={ref}
   style={{
    transitionDelay: `${delay}ms`,
    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
   }}
   className={`transition-all duration-[850ms] will-change-transform ${
    visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-5 scale-[0.99]'
   }`}
  >
   {children}
  </div>
 );
}

interface PlanSummary {
 id: number;
 key: string;
 name: string;
 name_bn?: string | null;
 description?: string | null;
 description_bn?: string | null;
 monthly_price?: number | string | null;
 annual_price?: number | string | null;
 discount_percent?: number | string | null;
 yearly_free_months?: number | null;
 price_monthly?: number | string | null;
 price_yearly?: number | string | null;
 max_branches?: number;
 max_users?: number;
 max_medicines?: number;
 features?: string[] | null;
 features_bn?: string[] | null;
 modules?: PlanModule[];
 badge?: string | null;
}

interface WelcomeProps {
 plans?: PlanSummary[];
 demoRoles?: any[];
 availableModules?: Array<{ id: number; key: string; name: string }>;
}

interface RoleDemoItem {
 id: string;
 roleKey: string;
 titleBn: string;
 titleEn: string;
 subtitleBn: string;
 subtitleEn: string;
 descriptionBn?: string | null;
 descriptionEn?: string | null;
 email: string;
 tagsBn: string[];
 tagsEn: string[];
 canDoBn: string[];
 canDoEn: string[];
 cannotDoBn: string[];
 cannotDoEn: string[];
}

const roleDemoItems: RoleDemoItem[] = [
 {
 id: 'owner',
 roleKey: 'admin',
 titleBn: 'মালিক / অ্যাডমিন',
 titleEn: 'Owner / Admin',
 subtitleBn: 'সব শাখা ও রিপোর্ট',
 subtitleEn: 'All branches & reports',
 email: 'admin@pharmacore.test',
 tagsBn: ['ড্যাশবোর্ড', 'শাখা ব্যবস্থাপনা', 'কর্মী ও রোল', 'রিপোর্ট', 'সাবস্ক্রিপশন'],
 tagsEn: ['Dashboard', 'Branch Management', 'Staff & Roles', 'Reports', 'Subscription'],
 canDoBn: [
 'সব শাখার বিক্রি এক পর্দায় দেখুন',
 'নতুন কর্মী ও রোল বানান',
 'মুনাফা ও স্টকের রিপোর্ট খুলুন',
 ],
 canDoEn: [
 'Monitor multi-branch revenue on one screen',
 'Create staff members and assign custom roles',
 'Inspect gross profit and dead stock reports',
 ],
 cannotDoBn: [
 'অন্য ব্যবসার ডেটা দেখা যায় না',
 'বিলিং তথ্য ডেমোতে লুকানো',
 ],
 cannotDoEn: [
 'Other subscriber tenant data is isolated',
 'Billing & payment gateway keys hidden in demo',
 ],
 },
 {
 id: 'pharmacist',
 roleKey: 'pharmacist',
 titleBn: 'ফার্মাসিস্ট',
 titleEn: 'Pharmacist',
 subtitleBn: 'প্রেসক্রিপশন ও ডিসপেনসিং',
 subtitleEn: 'Prescriptions & dispensing',
 email: 'pharmacist@pharmacore.test',
 tagsBn: ['প্রেসক্রিপশন ভেরিফিকেশন', 'FEFO স্টক', 'ওষুধ ডিসপেনসিং', 'অ্যালার্জি চেক'],
 tagsEn: ['Prescription Verification', 'FEFO Stock', 'Medicine Dispensing', 'Allergy Alerts'],
 canDoBn: [
 'কাউন্টারে প্রেসক্রিপশন-অনলি ওষুধ অনুমোদন',
 'রোগীর অ্যালার্জি ও ড্রাগ রিয়েকশন যাচাই',
 'ব্যাচ মেয়াদ ও FEFO অগ্রাধিকার পর্যবেক্ষণ',
 ],
 canDoEn: [
 'Approve and dispense prescription-only drugs',
 'Verify patient allergy notes and contraindications',
 'Track nearest expiry batches with FEFO priority',
 ],
 cannotDoBn: [
 'পাইকারি ক্রয়মূল্য বা মার্জিন দেখতে পারবে না',
 'সিস্টেম সেটিং ও ব্রাঞ্চ কনফিগারেশন বন্ধ',
 ],
 cannotDoEn: [
 'Wholesale COGS purchase cost is concealed',
 'Business settings and branch setup are locked',
 ],
 },
 {
 id: 'cashier',
 roleKey: 'cashier',
 titleBn: 'ক্যাশিয়ার',
 titleEn: 'Cashier',
 subtitleBn: 'দ্রুত বিক্রি ও বিল',
 subtitleEn: 'Fast counter & billing',
 email: 'cashier@pharmacore.test',
 tagsBn: ['দ্রুত POS টার্মিনাল', 'বারকোড স্ক্যান', 'ক্যাশ ও ওয়ালেট', 'রসিদ প্রিন্ট'],
 tagsEn: ['Fast POS Terminal', 'Barcode Scan', 'Cash & Mobile Wallet', 'Receipt Print'],
 canDoBn: [
 'বারকোড স্ক্যান করে সেকেন্ডে বিল তৈরি',
 'ক্যাশ, কার্ড ও বিকাশ/নগদ পেমেন্ট কালেকশন',
 'রেজিস্টার্ড ও ওয়াক-ইন গ্রাহক বিলিং',
 ],
 canDoEn: [
 'Sub-second barcode scan & instant checkout',
 'Collect Cash, Card, bKash & Nagad payments',
 'Serve walk-in and loyalty CRM customers',
 ],
 cannotDoBn: [
 'ইনভয়েস মুছে ফেলা বা রিফান্ড সরাসরি বন্ধ',
 'স্টক সমন্বয় ও ব্যাকডেটেড ডিসকাউন্ট ব্লক',
 ],
 cannotDoEn: [
 'Cannot delete sales invoices or issue unapproved refunds',
 'Stock adjustments and bulk price changes blocked',
 ],
 },
 {
 id: 'salesman',
 roleKey: 'salesman',
 titleBn: 'সেলসম্যান',
 titleEn: 'Salesman',
 subtitleBn: 'সেলস অর্ডার ও ট্র্যাকিং',
 subtitleEn: 'Sales orders & tracking',
 email: 'salesman@pharmacore.test',
 tagsBn: ['সেলস অর্ডার', 'ওষুধ সার্চ', 'প্রেসক্রিপশন আপলোড', 'অর্ডার ট্র্যাকিং'],
 tagsEn: ['Sales Orders', 'Medicine Search', 'Prescription Upload', 'Order Tracking'],
 canDoBn: [
 'গ্রাহকের জন্য দ্রুত সেলস অর্ডার তৈরি',
 'বারকোড স্ক্যান ও প্রেসক্রিপশন আপলোড',
 'কাউন্টার অ্যাসাইনমেন্ট ও অর্ডারের লাইভ ট্র্যাকিং',
 ],
 canDoEn: [
 'Create sales orders for customers instantly',
 'Scan barcodes and upload prescriptions',
 'Track automatic counter routing in real time',
 ],
 cannotDoBn: [
 'ক্যাশ ড্রয়ার বা পেমেন্ট কালেকশন বন্ধ',
 'স্টক সমন্বয় ও পাইকারি ক্রয়মূল্য লকড',
 ],
 cannotDoEn: [
 'Direct cash collection & drawer register locked',
 'Stock adjustments and cost pricing concealed',
 ],
 },
 {
 id: 'manager',
 roleKey: 'manager',
 titleBn: 'ব্রাঞ্চ ম্যানেজার',
 titleEn: 'Branch Manager',
 subtitleBn: 'শাখা নিয়ন্ত্রণ ও ইনভেন্টরি',
 subtitleEn: 'Branch control & inventory',
 email: 'manager@pharmacore.test',
 tagsBn: ['শাখা ড্যাশবোর্ড', 'ইনভেন্টরি রিস্টক', 'স্টক মুভমেন্ট', 'দৈনিক রিপোর্ট'],
 tagsEn: ['Branch Dashboard', 'Inventory Restock', 'Stock Movements', 'Daily Ledger'],
 canDoBn: [
 'শাখার দৈনিক বিক্রি ও ক্যাশ ড্রয়ার মিলানো',
 'নতুন ব্যাচ স্টক-ইন ও সরবরাহকারী চালান এন্ট্রি',
 'মেয়াদোত্তীর্ণ ও ড্যামেজ ওষুধ নিষ্পত্তির আবেদন',
 ],
 canDoEn: [
 'Reconcile daily counter cash and branch register',
 'Record purchase shipments and restock batches',
 'Initiate damaged and near-expiry returns to vendor',
 ],
 cannotDoBn: [
 'অন্য শাখার গোপনীয় ক্যাশ লেজার দেখা যায় না',
 'প্ল্যাটফর্মের সাবস্ক্রিপশন পরিবর্তন বন্ধ',
 ],
 cannotDoEn: [
 'Cannot view cash balances of other branches',
 'Cannot alter master SaaS subscription plan',
 ],
 },
 {
 id: 'co_admin',
 roleKey: 'co_admin',
 titleBn: 'অ্যাডমিন (অপারেশনস হেড)',
 titleEn: 'Admin (Co-Admin)',
 subtitleBn: 'অ্যাসাইন করা ব্রাঞ্চ ও কাউন্টার মনিটরিং',
 subtitleEn: 'Assigned branches & counter ops',
 email: 'coadmin@pharmacore.test',
 tagsBn: ['ড্যাশবোর্ড', 'ব্রাঞ্চ', 'অ্যাপ্রুভাল', 'স্টাফ ও রোল', 'কাউন্টার মনিটরিং', 'অডিট লগ'],
 tagsEn: ['Dashboard', 'Branches', 'Approvals', 'Staff & Roles', 'Counter Monitoring', 'Audit Log'],
 canDoBn: [
 'অ্যাসাইন করা ব্রাঞ্চগুলোর সেলস ও লাইভ কাউন্টার মনিটরিং',
 'ডিসকাউন্ট, রিটার্ন ও ভাউচার অ্যাপ্রুভাল নিষ্পত্তি',
 'নিচের লেভেলের স্টাফ ম্যানেজমেন্ট ও অপারেশনাল রিপোর্ট',
 ],
 canDoEn: [
 'Monitor assigned branch sales performance & live counters',
 'Decide pending discount, return, and voucher approvals',
 'Manage staff accounts and view sales & stock reports',
 ],
 cannotDoBn: [
 'গ্রস প্রফিট (COGS) বা P&L রিপোর্ট দেখা যায় না',
 'সাবস্ক্রিপশন ও বিলিং পরিবর্তন বন্ধ',
 ],
 cannotDoEn: [
 'Gross profit margins, COGS, and P&L are concealed',
 'Subscription plans and billing settings are locked',
 ],
 },
];

interface DefaultPlanItem {
 key: string;
 titleBn: string;
 titleEn: string;
 descBn: string;
 descEn: string;
 priceMonthly: number;
 priceYearlyMonthly: number;
 priceYearlyTotal: number;
 isPopular?: boolean;
 featuresBn: string[];
 featuresEn: string[];
}

const defaultPlanItems: DefaultPlanItem[] = [
 {
 key: 'starter',
 titleBn: 'স্টার্টার ডিসপেনসারি',
 titleEn: 'Starter Dispensary',
 descBn: 'একক ফার্মেসি ও এক শাখার জন্য পিওএস, সিআরএম ও ইনভেন্টরি।',
 descEn: 'Single pharmacy dispensary for rapid counter POS, CRM, and batch inventory.',
 priceMonthly: 499,
 priceYearlyMonthly: 416,
 priceYearlyTotal: 4990,
 featuresBn: [
 '১টি ফার্মেসি আউটলেট',
 'সর্বোচ্চ ৩ জন কর্মী',
 'সর্বোচ্চ ১,০০০ ওষুধ ও ব্যাচ',
 'গ্রাহক সিআরএম ও অ্যালার্জি প্রোফাইল',
 'দৈনিক সেলস ও ইনভয়েস',
 ],
 featuresEn: [
 '1 Pharmacy Branch',
 'Up to 3 Staff Accounts',
 '1,000 SKUs & Batches',
 'Patient CRM & Allergy Warnings',
 'Daily Sales & Invoice Printing',
 ],
 },
 {
 key: 'growth',
 titleBn: 'গ্রোথ চেইন',
 titleEn: 'Growth Chain',
 descBn: 'মাল্টি-রোল RBAC ও সরবরাহকারী অটোমেশনসহ একাধিক শাখা পরিচালনা।',
 descEn: 'Multi-branch chain management with granular RBAC and supplier automation.',
 priceMonthly: 1199,
 priceYearlyMonthly: 999,
 priceYearlyTotal: 11990,
 isPopular: true,
 featuresBn: [
 '৫টি ফার্মেসি শাখা ও আউটলেট',
 'সর্বোচ্চ ১৫ জন কর্মী ও ক্যাশিয়ার',
 '১০,০০০ ওষুধ ও স্বয়ংক্রিয় FEFO',
 'আন্তঃশাখা স্টক স্থানান্তর',
 'কাস্টম রোল ও কর্মী নিয়োগ',
 'সরবরাহকারী ডিরেক্টরি ও কমপ্লায়েন্স অডিট',
 ],
 featuresEn: [
 'Up to 5 Outlets',
 '15 Staff Accounts',
 '10,000 SKUs & Automated FEFO',
 'Inter-Branch Stock Transfers',
 'Custom Permission Matrices',
 'Supplier Ledger & Audits',
 ],
 },
 {
 key: 'enterprise',
 titleBn: 'এন্টারপ্রাইজ হসপিটাল',
 titleEn: 'Enterprise Hospital',
 descBn: 'ডেডিকেটেড কমপ্লায়েন্স কন্ট্রোলসহ সীমাহীন ব্যবসা ও শাখা।',
 descEn: 'Unlimited business tenants, hospital dispensing compliance, and audit exports.',
 priceMonthly: 2499,
 priceYearlyMonthly: 2083,
 priceYearlyTotal: 24990,
 featuresBn: [
 'সীমাহীন ফার্মেসি ব্যবসা ও শাখা',
 'সীমাহীন কর্মী ও কাউন্টার টার্মিনাল',
 'সীমাহীন ওষুধ, ব্যাচ ও মুভমেন্ট লগ',
 '২৪/৭ অগ্রাধিকার সাপোর্ট',
 'লেজার এক্সপোর্ট ও এন্টারপ্রাইজ অডিট',
 ],
 featuresEn: [
 'Unlimited Branches & Tenants',
 'Unlimited Staff & Terminals',
 'Unlimited SKUs & Batch Logs',
 '24/7 Priority SLA Support',
 'Full Ledger Export & Audit',
 ],
 },
];

export default function Welcome({ plans = [], demoRoles = [], availableModules = [] }: WelcomeProps) {
 const { auth, tenancy, flash } = usePage<SharedPageProps>().props;
 const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
 const [activeRoleId, setActiveRoleId] = useState<string>('owner');
 const [lang, setLang] = useState<'bn' | 'en'>('bn');
 const [heroTab, setHeroTab] = useState<'demo' | 'trial'>('demo');
 const [isEnteringDemo, setIsEnteringDemo] = useState(false);
 const [signInModalOpen, setSignInModalOpen] = useState(false);
 const [workspaceInput, setWorkspaceInput] = useState('demo');
 const [workspaceError, setWorkspaceError] = useState<string | null>(null);
 const [isLookingUpWorkspace, setIsLookingUpWorkspace] = useState(false);
 const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
 const [quoteModalOpen, setQuoteModalOpen] = useState(false);
 const quoteForm = useForm({
 prospect_name: '',
 prospect_email: '',
 prospect_phone: '',
 billing_cycle: 'annual' as 'monthly' | 'annual',
 max_branches: '2',
 max_users: '10',
 requested_module_keys: availableModules.slice(0, 4).map((m) => m.key),
 notes: '',
 });

 const toggleQuoteModule = (key: string) => {
 const current = quoteForm.data.requested_module_keys;
 if (current.includes(key)) {
 quoteForm.setData(
 'requested_module_keys',
 current.filter((k) => k !== key)
 );
 } else {
 quoteForm.setData('requested_module_keys', [...current, key]);
 }
 };

 const handleQuoteRequestSubmit = (e: FormEvent) => {
 e.preventDefault();
 quoteForm.post(route('welcome.quotation_request'), {
 preserveScroll: true,
 onSuccess: () => {
 setQuoteModalOpen(false);
 quoteForm.reset('prospect_name', 'prospect_email', 'prospect_phone', 'notes');
 },
 });
 };

 const openWorkspaceSignIn = (defaultSubdomain = 'demo') => {
 setWorkspaceInput(defaultSubdomain);
 setWorkspaceError(null);
 setSignInModalOpen(true);
 };

 const handleWorkspaceSignIn = async (e: FormEvent) => {
 e.preventDefault();
 const trimmed = workspaceInput.trim();
 if (!trimmed) {
 setWorkspaceError(
 lang === 'bn'
 ? 'আপনার ওয়ার্কস্পেস সাবডোমেইন লিখুন (যেমন: demo বা greenlife-pharmacy)।'
 : 'Enter your workspace subdomain (e.g. demo or greenlife-pharmacy).'
 );
 return;
 }

 setIsLookingUpWorkspace(true);
 setWorkspaceError(null);
 try {
 const lookupUrl = `${route('workspace.lookup')}?subdomain=${encodeURIComponent(trimmed)}`;
 const response = await fetch(lookupUrl, {
 headers: { Accept: 'application/json' },
 });
 const payload = await response.json().catch(() => ({}));
 if (!response.ok || !payload?.url) {
 setWorkspaceError(
 payload?.message ||
 (lang === 'bn'
 ? 'এই সাবডোমেইনের কোনো সক্রিয় ফার্মেসি ওয়ার্কস্পেস পাওয়া যায়নি।'
 : 'No active pharmacy workspace found for this subdomain.')
 );
 return;
 }
 window.location.href = payload.url;
 } catch {
 setWorkspaceError(
 lang === 'bn'
 ? 'ওয়ার্কস্পেস যাচাই করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
 : 'Could not reach workspace lookup. Please try again.'
 );
 } finally {
 setIsLookingUpWorkspace(false);
 }
 };

 const displayRoles: RoleDemoItem[] = (demoRoles && demoRoles.length > 0)
 ? demoRoles.map((r: any) => ({
 id: r.role_id,
 roleKey: r.role_key,
 titleBn: r.title_bn || r.title_en,
 titleEn: r.title_en,
 subtitleBn: r.subtitle_bn || r.subtitle_en,
 subtitleEn: r.subtitle_en,
 descriptionBn: r.description_bn || r.description_en,
 descriptionEn: r.description_en,
 email: r.email,
 tagsBn: r.tags_bn || r.tags_en || [],
 tagsEn: r.tags_en || [],
 canDoBn: r.features_bn || r.features_en || [],
 canDoEn: r.features_en || [],
 cannotDoBn: r.restrictions_bn || r.restrictions_en || [],
 cannotDoEn: r.restrictions_en || [],
 }))
 : roleDemoItems;

 const activeRole = displayRoles.find((r) => r.id === activeRoleId) || displayRoles[0];

 useEffect(() => {
 // Reset loading state on mount and when returning from bfcache (browser back/forward)
 setIsEnteringDemo(false);
 const handlePageShow = () => {
 setIsEnteringDemo(false);
 };
 window.addEventListener('pageshow', handlePageShow);
 return () => window.removeEventListener('pageshow', handlePageShow);
 }, []);

 const enterDemo = (email: string, roleKey?: string) => {
 setIsEnteringDemo(true);
 // Safety timeout: automatically reset spinner if navigation takes longer than 4s or fails
 setTimeout(() => setIsEnteringDemo(false), 4000);

 const currentHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
 const isIpOrLocal = currentHost === 'localhost' || currentHost === '127.0.0.1' || /^(\d{1,3}\.){3}\d{1,3}$/.test(currentHost);

 const selectedRole = roleKey || activeRoleId;

 if (selectedRole === 'superadmin' || selectedRole === 'super_admin') {
 setIsEnteringDemo(false);
 openWorkspaceSignIn('admin');
 return;
 }

 let targetUrl: string;

 if (isIpOrLocal) {
 targetUrl = `/demo/enter?role=${encodeURIComponent(selectedRole)}&email=${encodeURIComponent(email)}`;
 } else {
 const scheme = tenancy?.scheme || (typeof window !== 'undefined' ? window.location.protocol.replace(':', '') : 'http');
 const portSuffix = tenancy?.portSuffix || (typeof window !== 'undefined' && window.location.port ? `:${window.location.port}` : '');
 const baseDomain = tenancy?.baseDomain || currentHost;
 const targetHost = `demo.${baseDomain}`;

 targetUrl = `${scheme}://${targetHost}${portSuffix}/demo/enter?role=${encodeURIComponent(selectedRole)}&email=${encodeURIComponent(email)}`;
 }

 window.location.href = targetUrl;
 };

 const isBn = lang === 'bn';

 useEffect(() => {
  document.documentElement.classList.add('scroll-smooth');

  if (
   typeof window === 'undefined' ||
   window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
   return () => document.documentElement.classList.remove('scroll-smooth');
  }

  let currentY = window.scrollY;
  let targetY = window.scrollY;
  let rafId: number | null = null;
  let isAnimating = false;

  const maxScroll = () =>
   Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  const step = () => {
   const diff = targetY - currentY;
   if (Math.abs(diff) < 0.6) {
    currentY = targetY;
    window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
    isAnimating = false;
    rafId = null;
    return;
   }
   currentY += diff * 0.12;
   window.scrollTo({ top: currentY, behavior: 'instant' as ScrollBehavior });
   rafId = window.requestAnimationFrame(step);
  };

  const onWheel = (e: WheelEvent) => {
   if (signInModalOpen || quoteModalOpen || e.ctrlKey || e.metaKey) return;
   const target = e.target as HTMLElement | null;
   if (target?.closest('[role="dialog"], textarea, select')) return;

   e.preventDefault();
   if (!isAnimating) {
    currentY = window.scrollY;
    targetY = window.scrollY;
   }
   targetY = Math.max(0, Math.min(maxScroll(), targetY + e.deltaY));
   if (!isAnimating) {
    isAnimating = true;
    rafId = window.requestAnimationFrame(step);
   }
  };

  const onNativeScroll = () => {
   if (!isAnimating) {
    currentY = window.scrollY;
    targetY = window.scrollY;
   }
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onNativeScroll, { passive: true });

  return () => {
   document.documentElement.classList.remove('scroll-smooth');
   window.removeEventListener('wheel', onWheel);
   window.removeEventListener('scroll', onNativeScroll);
   if (rafId !== null) window.cancelAnimationFrame(rafId);
  };
 }, [signInModalOpen, quoteModalOpen]);

 return (
 <div className="min-h-screen bg-[#F6F9F7] text-slate-800 font-sans selection:bg-[#0E5F3F] selection:text-white overflow-x-clip">
 <Head title={isBn ? 'PharmaCore - ডেমো ও ফ্রি ট্রায়াল' : 'PharmaCore - Demo & Free Trial'} />

 {/* Top Amber Demo & Free Trial Notification Banner */}
 <div className="bg-[#EAF5F0] border-b border-[#0E5F3F]/20 text-[#0E5F3F] text-center text-xs py-1.5 px-4 font-medium flex items-center justify-center gap-2">
 <span>
 {isBn
 ? '🎉 নতুন গ্রাহকদের জন্য ১৪ দিনের ফ্রি ট্রায়াল চালু আছে | ১ ক্লিকে ডেমো দেখুন অথবা আপনার ফার্মেসির ট্রায়াল শুরু করুন'
 : '🎉 14-Day Free Trial available for all pharmacies | Explore instant demo or launch your free trial with zero card requirement'}
 </span>
 </div>

 {/* Main Header / Navigation */}
 <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3">
 <div className="max-w-7xl mx-auto flex items-center justify-between">
 <Link href="/"className="flex items-center gap-2.5">
 <div className="w-8 h-8 rounded-[2px] bg-[#0E5F3F] flex items-center justify-center text-white font-bold text-lg shadow-sm">
 +
 </div>
 <span className="text-lg font-bold text-slate-900 tracking-tight">
 PharmaCore
 </span>
 </Link>

 <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
 <a href="#features" className="hover:text-[#0E5F3F] transition-colors">
 {isBn ? 'ফিচারসমূহ' : 'Features'}
 </a>
 <a href="#roles" className="hover:text-[#0E5F3F] transition-colors">
 {isBn ? 'রোল ডেমো' : 'Role Demo'}
 </a>
 <a href="#plans" className="hover:text-[#0E5F3F] transition-colors">
 {isBn ? 'প্রাইসিং' : 'Pricing'}
 </a>
 <a href="#faq" className="hover:text-[#0E5F3F] transition-colors">
 {isBn ? 'প্রশ্নোত্তর' : 'FAQ'}
 </a>
 </nav>

 <div className="flex items-center gap-2.5">
 {/* Language Switcher */}
 <button
 type="button"
 onClick={() => setLang(isBn ? 'en' : 'bn')}
 className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[2px] text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white shadow-xs border border-slate-200 transition-colors cursor-pointer"
 >
 <Languages className="h-3.5 w-3.5 text-[#0E5F3F]"/>
 <span>{isBn ? 'English' : 'বাংলা'}</span>
 </button>

 {auth?.user ? (
 <Link
 href={auth.user.is_super_admin ? route('admin.dashboard') : route('dashboard')}
 className="h-8 px-3.5 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white text-xs font-bold inline-flex items-center transition-colors shadow-sm"
 >
 {isBn ? 'ড্যাশবোর্ড' : 'Dashboard'}
 </Link>
 ) : (
 <>
 <button
 type="button"
 onClick={() => enterDemo('admin@pharmacore.test', 'admin')}
 className="h-8 px-3 rounded-[2px] bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
 >
 <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"/>
 <span>{isBn ? 'ডেমো দেখুন' : 'Live Demo'}</span>
 </button>
 <button
 type="button"
 onClick={() => openWorkspaceSignIn('demo')}
 className="h-8 px-2.5 rounded-[2px] text-slate-600 hover:text-slate-900 text-xs font-semibold inline-flex items-center transition-colors cursor-pointer"
 >
 {isBn ? 'সাইন ইন' : 'Sign In'}
 </button>
 <Link
 href={route('register')}
 className="h-8 px-3.5 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white text-xs font-bold inline-flex items-center transition-colors shadow-sm"
 >
 {isBn ? '১৪ দিন ফ্রি ট্রায়াল' : '14-Day Free Trial'}
 </Link>
 </>
 )}
 </div>
 </div>
 </header>

 {/* Hero Section: Two Options - Instant Demo & 14-Day Free Trial */}
 <div className="bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(14,95,63,0.08),transparent)]">
 <section className="px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-14 lg:pb-20 max-w-7xl mx-auto">
 <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
 {/* Left Hero Pitch */}
 <div className="lg:col-span-7">
 <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[#0E5F3F] text-[11px] font-bold tracking-wider mb-3">
 <span className="w-1.5 h-1.5 rounded-full bg-[#0E5F3F] animate-ping"/>
 <span>{isBn ? 'স্মার্ট ফার্মেসি ক্লাউড ম্যানেজমেন্ট ও পিওএস' : 'SMART PHARMACY CLOUD SAAS'}</span>
 </div>
 <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 leading-tight mb-4 tracking-tight">
 {isBn ? (
 <>দুটো সহজ উপায়ে শুরু করুন:<br /><span className="text-[#0E5F3F]">লাইভ ডেমো</span> অথবা <span className="text-emerald-400">ফ্রি ট্রায়াল</span></>
 ) : (
 <>Start in Two Easy Ways:<br /><span className="text-[#0E5F3F]">Live Demo</span> or <span className="text-emerald-400">Free Trial</span></>
 )}
 </h1>
 <p className="text-slate-500 text-sm sm:text-base leading-relaxed mb-6 max-w-xl">
 {isBn
 ? 'কোনো রেজিস্ট্রেশন ছাড়াই ১ ক্লিকে নমুনা ডেটা দিয়ে পুরো সিস্টেম ঘুরে দেখুন, অথবা আপনার নিজস্ব ফার্মেসির জন্য শুরু করুন ১৪ দিনের ফ্রি ট্রায়াল (৳০, কোনো কার্ড লাগবে না)।'
 : 'Explore the full system in 1-click with pre-loaded sample data, or start a 14-day free trial for your own pharmacy workspace (৳0, no credit card required).'}
 </p>

 <div className="flex flex-wrap items-center gap-3 mb-6">
 <Link
 href={route('register')}
 className="h-11 px-5 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-lg cursor-pointer"
 >
 <span>🚀</span>
 <span>{isBn ? '১৪ দিনের ফ্রি ট্রায়াল শুরু' : 'Start 14-Day Free Trial'}</span>
 </Link>
 <button
 type="button"
 disabled={isEnteringDemo}
 onClick={() => enterDemo('admin@pharmacore.test', 'admin')}
 className="h-11 px-5 rounded-[2px] bg-white shadow-xs hover:bg-white text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
 >
 <span>⚡</span>
 <span>{isBn ? 'ইনস্ট্যান্ট ডেমো খুলুন' : 'Open Instant Demo'}</span>
 </button>
 <a
 href="#compare"
 className="h-11 px-4 rounded-[2px] text-slate-500 hover:text-slate-900 text-xs sm:text-sm font-medium inline-flex items-center justify-center transition-colors"
 >
 {isBn ? 'পার্থক্য দেখুন ↓' : 'Compare Options ↓'}
 </a>
 </div>

 {/* Trust Points */}
 <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500">
 <span className="inline-flex items-center gap-1.5">
 <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"/>
 {isBn ? 'কার্ড লাগবে না' : 'No credit card required'}
 </span>
 <span className="inline-flex items-center gap-1.5">
 <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"/>
 {isBn ? '১৪ দিন সম্পূর্ণ ফ্রি' : '14 days 100% free'}
 </span>
 <span className="inline-flex items-center gap-1.5">
 <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"/>
 {isBn ? '১ ক্লিকে ডেমো টেস্ট' : '1-click instant demo'}
 </span>
 </div>
 </div>

 {/* Right Hero Interactive 2-Option Card */}
 <div className="lg:col-span-5">
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/10 shadow-[0_4px_20px_-4px_rgba(14,95,63,0.08)] p-5 sm:p-6 relative overflow-hidden">
 <div className="absolute top-0 right-0 w-32 h-32 bg-[#0E5F3F]/5 rounded-full blur-2xl pointer-events-none"/>

 {/* Two Options Segmented Switcher */}
 <div className="w-full grid grid-cols-2 p-1.5 rounded-[2px] bg-slate-100 border border-slate-200 mb-5 gap-1.5">
 <button
 type="button"
 onClick={() => setHeroTab('demo')}
 className={`py-2 px-3 rounded-[2px] text-xs font-bold transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 select-none ${
 heroTab === 'demo'
 ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
 : 'text-slate-500 hover:text-slate-700 hover:bg-white/60 border border-transparent'
 }`}
 >
 <span>⚡</span>
 <span className="truncate">{isBn ? 'অপশন ১: লাইভ ডেমো' : 'Option 1: Live Demo'}</span>
 </button>
 <button
 type="button"
 onClick={() => setHeroTab('trial')}
 className={`py-2 px-3 rounded-[2px] text-xs font-bold transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 select-none ${
 heroTab === 'trial'
 ? 'bg-[#0E5F3F] text-white shadow-xs border border-[#0E5F3F]'
 : 'text-slate-500 hover:text-slate-700 hover:bg-white/60 border border-transparent'
 }`}
 >
 <span>🚀</span>
 <span className="truncate">{isBn ? 'অপশন ২: ফ্রি ট্রায়াল' : 'Option 2: Free Trial'}</span>
 </button>
 </div>

 {heroTab === 'demo' ? (
 <div>
 <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center justify-between">
 <span>{isBn ? 'ডেমো অ্যাকাউন্টে ঢুকুন' : 'Access Demo Account'}</span>
 <span className="text-[11px] font-semibold text-[#0E5F3F] bg-[#EAF5F0] border border-[#0E5F3F]/25 px-2 py-0.5 rounded-[2px]">
 {isBn ? 'নমুনা ডেটা লাইভ' : 'Sample Data Live'}
 </span>
 </h2>

 <div className="divide-y divide-slate-200 text-xs mb-5">
 <div className="py-2.5 flex items-center justify-between">
 <span className="text-slate-500 font-medium">{isBn ? 'ডেমো ব্যবসা' : 'Demo Business'}</span>
 <span className="text-slate-900 font-semibold tabular-nums">{isBn ? 'সিটি কেয়ার ফার্মেসি (নমুনা)' : 'City Care Pharmacy (Demo)'}</span>
 </div>
 <div className="py-2.5 flex items-center justify-between">
 <span className="text-slate-500 font-medium">{isBn ? 'শাখা' : 'Branches'}</span>
 <span className="text-slate-900 font-semibold">{isBn ? '৩টি শাখা' : '3 Outlets'}</span>
 </div>
 <div className="py-2.5 flex items-center justify-between">
 <span className="text-slate-500 font-medium">{isBn ? 'নমুনা ওষুধ' : 'Sample Medicines'}</span>
 <span className="text-slate-900 font-semibold">{isBn ? '৫০০+ SKUs' : '500+ SKUs'}</span>
 </div>
 <div className="py-2.5 flex items-center justify-between">
 <span className="text-slate-500 font-medium">{isBn ? 'নমুনা রোগী' : 'Sample Patients'}</span>
 <span className="text-slate-900 font-semibold">{isBn ? '১২০ জন' : '120 Patients'}</span>
 </div>
 </div>

 <button
 type="button"
 disabled={isEnteringDemo}
 onClick={() => enterDemo('admin@pharmacore.test', 'admin')}
 className="w-full h-10 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white font-bold text-xs sm:text-sm flex items-center justify-center transition-colors shadow-lg cursor-pointer disabled:opacity-75"
 >
 {isEnteringDemo ? (
 <span className="inline-flex items-center gap-2">
 <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
 {isBn ? 'ড্যাশবোর্ড লোড হচ্ছে...' : 'Loading Dashboard...'}
 </span>
 ) : (
 isBn ? 'ডেমো ড্যাশবোর্ড খুলুন' : 'Open Demo Dashboard'
 )}
 </button>

 <p className="text-center text-[11px] text-slate-500 mt-2.5">
 {isBn
 ? 'লগইন তথ্য নিজে থেকে পূরণ হয়ে যাবে। কিছু টাইপ করতে হবে না।'
 : 'Login credentials autofilled instantly. No typing required.'}
 </p>
 </div>
 ) : (
 <div>
 <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center justify-between">
 <span>{isBn ? 'আপনার নিজস্ব ফার্মেসি সেটআপ' : 'Your Own Pharmacy Setup'}</span>
 <span className="text-[11px] font-semibold text-[#0E5F3F] bg-[#0E5F3F]/10 border border-[#0E5F3F]/30 px-2 py-0.5 rounded-[2px]">
 {isBn ? '১৪ দিন ফ্রি' : '14 Days Free'}
 </span>
 </h2>

 <div className="divide-y divide-slate-800/80 text-xs mb-5">
 <div className="py-2.5 flex items-center justify-between">
 <span className="text-slate-500 font-medium">{isBn ? 'নিজস্ব সাবডোমেন' : 'Custom Subdomain'}</span>
 <span className="text-emerald-400 font-semibold tabular-nums">{isBn ? 'yourshop.domain' : 'yourshop.domain'}</span>
 </div>
 <div className="py-2.5 flex items-center justify-between">
 <span className="text-slate-500 font-medium">{isBn ? 'আসল স্টক ও ইনভেন্টরি' : 'Real Stock & SKUs'}</span>
 <span className="text-slate-900 font-semibold">{isBn ? 'আপনার দোকানের আসল ওষুধ' : 'Your Real Medicine Catalog'}</span>
 </div>
 <div className="py-2.5 flex items-center justify-between">
 <span className="text-slate-500 font-medium">{isBn ? 'পিওএস ও প্রিন্টার' : 'POS & Printing'}</span>
 <span className="text-slate-900 font-semibold">{isBn ? 'আসল থার্মাল রসিদ ও ক্যাশ' : 'Real Invoices & Thermal Print'}</span>
 </div>
 <div className="py-2.5 flex items-center justify-between">
 <span className="text-slate-500 font-medium">{isBn ? 'ট্রায়াল খরচ' : 'Trial Cost'}</span>
 <span className="text-[#0E5F3F] font-bold tabular-nums">{isBn ? '৳০' : '৳0'} ({isBn ? 'কোনো কার্ড লাগবে না' : 'No card required'})</span>
 </div>
 </div>

 <Link
 href={route('register')}
 className="w-full h-10 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white font-bold text-xs sm:text-sm flex items-center justify-center transition-colors shadow-none cursor-pointer"
 >
 {isBn ? 'আপনার ফার্মেসির ফ্রি ট্রায়াল শুরু করুন' : 'Start Your Pharmacy Free Trial'}
 </Link>

 <p className="text-center text-[11px] text-slate-500 mt-2.5">
 {isBn
 ? 'আজকে ৳০ চার্জ। ১৪ দিন পর পছন্দ হলে সাবস্ক্রিপশন নিতে পারবেন।'
 : '৳0 today. Subscribe only if you love it after 14 days.'}
 </p>
 </div>
 )}
 </div>
 </div>
 </div>
 </section>
 </div>

 {/* Section: Key Metrics & Bangladesh Readiness Strip */}
 <RevealSection>
 <section className="px-4 sm:px-6 lg:px-8 pb-12 max-w-7xl mx-auto">
 <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
 {[
 {
 statBn: '৩৩,৭২০+',
 statEn: '33,720+',
 labelBn: 'বাংলাদেশি ওষুধের ডেটাবেজ (DGDA)',
 labelEn: 'BD Medicine Database (DGDA)',
 },
 {
 statBn: 'স্বয়ংক্রিয় FEFO',
 statEn: 'Auto FEFO',
 labelBn: 'আগে মেয়াদ শেষ হলে আগে বিক্রি',
 labelEn: 'Earliest-Expiry-First Stock Deduction',
 },
 {
 statBn: 'স্মল + লার্জ মোড',
 statEn: 'Dual Mode POS',
 labelBn: '১ কাউন্টার বা সেলসম্যান-ক্যাশিয়ার ফ্লো',
 labelEn: 'Single Counter or Salesman → Cashier',
 },
 {
 statBn: '১০০% ক্লাউড',
 statEn: '100% Cloud',
 labelBn: 'রিয়েল-টাইম ব্রাঞ্চ সিঙ্ক ও ব্যাকআপ',
 labelEn: 'Real-Time Branch Sync & Backups',
 },
 ].map((item, idx) => (
 <div
 key={idx}
 className="rounded-[10px] bg-white p-4 ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:ring-[#0E5F3F]/25"
 >
 <div className="text-lg sm:text-xl font-extrabold text-[#0E5F3F] tabular-nums">
 {isBn ? item.statBn : item.statEn}
 </div>
 <div className="mt-1 text-xs font-medium text-slate-600">
 {isBn ? item.labelBn : item.labelEn}
 </div>
 </div>
 ))}
 </div>
 </section>
 </RevealSection>

 {/* Step 1: Role-Based Explorer Section */}
 <RevealSection delay={50}>
 <section id="roles"className="px-4 sm:px-6 lg:px-8 py-10 sm:py-12 border-t border-slate-200 max-w-7xl mx-auto scroll-mt-14">
 <div className="mb-5 sm:mb-6">
 <span className="text-[#0E5F3F] text-[11px] font-bold tracking-wider block mb-0.5">
 {isBn ? 'ধাপ ১' : 'Step 1'}
 </span>
 <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mb-1">
 {isBn ? 'কোন রোল হিসেবে দেখবেন?' : 'Which Role Do You Want to Explore As?'}
 </h2>
 <p className="text-slate-500 text-xs">
 {isBn
 ? 'প্রতিটি রোলের মেনু ও পারমিশন আলাদা। বাঁদিকে একটি রোল বেছে নিন।'
 : 'Every role has isolated menus, actions, and permissions. Pick a role on the left.'}
 </p>
 </div>

 <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
 {/* Left Vertical Role Selector */}
 <div className="lg:col-span-4 xl:col-span-4 space-y-1.5">
 {displayRoles.map((item) => {
 const isSelected = item.id === activeRoleId;
 return (
 <button
 key={item.id}
 type="button"
 onClick={() => setActiveRoleId(item.id)}
 className={`w-full text-left px-3.5 py-2.5 rounded-[8px] transition-all cursor-pointer ${
 isSelected
 ? 'bg-[#EAF5F0] shadow-none ring-1 ring-[#0E5F3F]/35'
 : 'bg-white/90 ring-1 ring-slate-900/[0.06] hover:bg-white hover:ring-[#0E5F3F]/20'
 }`}
 >
 <div className="flex items-center justify-between">
 <span className={`text-xs font-bold ${isSelected ? 'text-[#0E5F3F]' : 'text-slate-800'}`}>
 {isBn ? item.titleBn : item.titleEn}
 </span>
 {isSelected && (
 <span className="w-1.5 h-1.5 rounded-full bg-[#0E5F3F] animate-pulse"/>
 )}
 </div>
 <div className="text-[11px] text-slate-500 mt-0.5 truncate">
 {isBn ? item.subtitleBn : item.subtitleEn}
 </div>
 </button>
 );
 })}
 </div>

 {/* Right Role Detail Card (Compact & Modern) */}
 <div className="lg:col-span-8 xl:col-span-8">
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] p-4 sm:p-5 relative overflow-hidden">
 {/* Ambient Glow */}
 <div className="absolute top-0 right-0 w-60 h-60 bg-[#0E5F3F]/5 rounded-full blur-3xl pointer-events-none"/>

 {/* Card Header */}
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
 <div className="flex items-center gap-2.5">
 <div className="w-8 h-8 rounded-[2px] bg-[#0E5F3F]/10 border border-[#0E5F3F]/20 flex items-center justify-center text-[#0E5F3F] shrink-0">
 <UserCog className="h-4 w-4"/>
 </div>
 <div>
 <div className="flex flex-wrap items-center gap-1.5">
 <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
 {isBn
 ? `${activeRole.titleBn} হিসেবে ডেমো`
 : `Demo as ${activeRole.titleEn}`}
 </h3>
 <span className="px-1.5 py-0.2 rounded-[2px] text-[10px] tabular-nums text-slate-600 bg-slate-100 border border-slate-200">
 {activeRole.roleKey}
 </span>
 </div>
 <p className="text-[11px] font-medium text-[#0E5F3F]">
 {isBn ? activeRole.subtitleBn : activeRole.subtitleEn}
 </p>
 </div>
 </div>

 <div className="flex items-center gap-2 text-[10px] shrink-0">
 <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF5F0] text-[#0E5F3F] border border-[#0E5F3F]/25 font-medium">
 <span className="w-1.5 h-1.5 rounded-full bg-[#0E5F3F] animate-pulse"/>
 <span>{isBn ? 'লাইভ স্যান্ডবক্স' : 'Live Sandbox'}</span>
 </span>
 <span className="text-slate-500 tabular-nums hidden sm:inline">
 {activeRole.email}
 </span>
 </div>
 </div>

 {/* Description (clean text paragraph) */}
 {(activeRole.descriptionBn || activeRole.descriptionEn) && (
 <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
 {isBn
 ? (activeRole.descriptionBn || activeRole.descriptionEn)
 : (activeRole.descriptionEn || activeRole.descriptionBn)}
 </p>
 )}

 {/* Tags / Module Badges */}
 <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
 {(isBn ? activeRole.tagsBn : activeRole.tagsEn).map((tag, idx) => (
 <span
 key={idx}
 className="rounded-[2px] px-2 py-0.5 text-[10px] font-semibold bg-white shadow-xs border border-slate-200 text-slate-700"
 >
 {tag}
 </span>
 ))}
 </div>

 {/* Can Do vs Cannot Do (2-Column Sleek Lists) */}
 <div className="mt-3.5 pt-3.5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
 {/* Can Do Column */}
 <div className="space-y-1.5">
 <span className="text-[11px] font-bold text-[#0E5F3F] tracking-wider block">
 {isBn ? 'যা যা করতে পারবেন' : 'WHAT YOU CAN DO'}
 </span>
 <ul className="space-y-1">
 {(isBn ? activeRole.canDoBn : activeRole.canDoEn).map((point, idx) => (
 <li
 key={idx}
 className="flex items-start gap-1.5 text-xs text-slate-600 leading-snug"
 >
 <span className="text-[#0E5F3F] font-bold shrink-0 mt-0.5">•</span>
 <span>{point}</span>
 </li>
 ))}
 </ul>
 </div>

 {/* Restrictions Column */}
 <div className="space-y-1.5">
 <span className="text-[11px] font-bold text-[#0E5F3F] tracking-wider block">
 {isBn ? 'সীমাবদ্ধতা / নিরাপদ অ্যাক্সেস' : 'WHAT IS HIDDEN / RESTRICTED'}
 </span>
 <ul className="space-y-1">
 {(isBn ? activeRole.cannotDoBn : activeRole.cannotDoEn).map((point, idx) => (
 <li
 key={idx}
 className="flex items-start gap-1.5 text-xs text-slate-500 leading-snug"
 >
 <span className="text-amber-500 font-bold shrink-0 mt-0.5">•</span>
 <span>{point}</span>
 </li>
 ))}
 </ul>
 </div>
 </div>

 {/* Bottom Action Footer */}
 <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
 <p className="text-[11px] text-slate-500">
 {isBn
 ? '💡 লগইন তথ্য স্বয়ংক্রিয়ভাবে পূরণ হয়ে সরাসরি ড্যাশবোর্ড চালু হবে।'
 : 'Login credentials filled automatically.'}
 </p>

 <button
 type="button"
 disabled={isEnteringDemo}
 onClick={() => enterDemo(activeRole.email, activeRole.roleKey)}
 className="h-9 px-5 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors shadow-md cursor-pointer disabled:opacity-75 shrink-0"
 >
 {isEnteringDemo ? (
 <span className="inline-flex items-center gap-1.5">
 <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
 {isBn ? 'ঢুকছে...' : 'Entering...'}
 </span>
 ) : (
 <>
 <span>🚀</span>
 <span>
 {isBn
 ? `${activeRole.titleBn} হিসেবে ডেমোতে ঢুকুন`
 : `Enter Demo as ${activeRole.titleEn}`}
 </span>
 </>
 )}
 </button>
 </div>
 </div>
 </div>
 </div>
 </section>
 </RevealSection>

 {/* Section:"আসল সিস্টেমের মতোই সব ফিচার"*/}
 <RevealSection delay={50}>
 <section className="px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-200 max-w-7xl mx-auto">
 <div className="mb-8">
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'ডেমোতে যা আছে' : 'Inside the Demo'}
 </span>
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
 {isBn ? 'আসল সিস্টেমের মতোই সব ফিচার' : 'Every Feature Works Just Like the Real System'}
 </h2>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
 {/* Card 1 */}
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-5">
 <div className="w-6 h-6 rounded-[2px] bg-[#0E5F3F] text-white font-bold text-xs flex items-center justify-center mb-3">
 {isBn ? '১' : '1'}
 </div>
 <h3 className="text-sm font-bold text-slate-900 mb-2">
 {isBn ? 'নমুনা তথ্য আগে থেকে ভরা' : 'Pre-Populated Sample Data'}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed">
 {isBn
 ? 'ওষুধ, ব্যাচ, মেয়াদ, রোগী ও গত ৩০ দিনের বিক্রি তৈরি করা আছে। ফাঁকা পর্দা দেখবেন না।'
 : 'Medicines, batches, expiries, patients, and last 30 days sales are fully populated. No empty screens.'}
 </p>
 </div>

 {/* Card 2 */}
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-5">
 <div className="w-6 h-6 rounded-[2px] bg-[#0E5F3F] text-white font-bold text-xs flex items-center justify-center mb-3">
 {isBn ? '২' : '2'}
 </div>
 <h3 className="text-sm font-bold text-slate-900 mb-2">
 {isBn ? 'সব কাজ করে দেখা যায়' : 'Everything Can Be Tested Live'}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed">
 {isBn
 ? 'বিল বানান, ওষুধ যোগ করুন, রিটার্ন করুন, রিপোর্ট খুলুন। যা করবেন তা সত্যিই কাজ করবে।'
 : 'Generate invoices, add medicines, process sales returns, export reports. Everything executes for real.'}
 </p>
 </div>

 {/* Card 3 */}
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-5">
 <div className="w-6 h-6 rounded-[2px] bg-[#0E5F3F] text-white font-bold text-xs flex items-center justify-center mb-3">
 {isBn ? '৩' : '3'}
 </div>
 <h3 className="text-sm font-bold text-slate-900 mb-2">
 {isBn ? 'আসল তথ্য নিরাপদ' : 'Production Data is Completely Safe'}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed">
 {isBn
 ? 'ডেমো আলাদা ডেটা স্পেসে চলে। এখানে কিছু বদলালে কোনো আসল ব্যবসার তথ্যে প্রভাব পড়ে না।'
 : 'The demo operates in an isolated workspace sandbox. Testing never affects any real subscriber data.'}
 </p>
 </div>
 </div>
 </section>


 </RevealSection>

 {/* Section:"৫ মিনিটে যা যা চেষ্টা করবেন"(Guided Tour) */}
 <RevealSection delay={50}>
 <section id="tour"className="px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-200 max-w-7xl mx-auto scroll-mt-14">
 <div className="mb-8">
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'গাইডেড ট্যুর' : 'Guided Tour'}
 </span>
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
 {isBn ? '৫ মিনিটে যা যা চেষ্টা করবেন' : 'What to Try in 5 Minutes'}
 </h2>
 <p className="text-slate-500 text-xs sm:text-sm">
 {isBn
 ? 'ডেমোর ভেতরে এই চারটি কাজ ধাপে ধাপে দেখানো হবে।'
 : 'These four core operational workflows are highlighted step by step in the demo.'}
 </p>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
 {/* Step 1 */}
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-5">
 <div className="w-7 h-7 rounded-full bg-[#0E5F3F] text-white font-bold text-xs flex items-center justify-center mb-3">
 {isBn ? '১' : '1'}
 </div>
 <h3 className="text-sm font-bold text-slate-900 mb-1.5">
 {isBn ? 'বিল বানান' : 'Create an Invoice'}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed">
 {isBn
 ? 'পিওএসে ওষুধ স্ক্যান করুন। FEFO অনুযায়ী পুরোনো ব্যাচ নিজে বাছাই হবে।'
 : 'Scan barcode at POS counter. Earliest expiring batch is deducted automatically by FEFO.'}
 </p>
 </div>

 {/* Step 2 */}
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-5">
 <div className="w-7 h-7 rounded-full bg-[#0E5F3F] text-white font-bold text-xs flex items-center justify-center mb-3">
 {isBn ? '২' : '2'}
 </div>
 <h3 className="text-sm font-bold text-slate-900 mb-1.5">
 {isBn ? 'অ্যালার্জি সতর্কতা দেখুন' : 'See Allergy Warning'}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed">
 {isBn
 ? 'অ্যালার্জি আছে এমন রোগী বেছে নিন। ভুল ওষুধ যোগ করলে সতর্কতা আসবে।'
 : 'Select a customer with allergy records. The system flashes instant clinical warnings on conflict.'}
 </p>
 </div>

 {/* Step 3 */}
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-5">
 <div className="w-7 h-7 rounded-full bg-[#0E5F3F] text-white font-bold text-xs flex items-center justify-center mb-3">
 {isBn ? '৩' : '3'}
 </div>
 <h3 className="text-sm font-bold text-slate-900 mb-1.5">
 {isBn ? 'মেয়াদ ও স্টক দেখুন' : 'Expiry & Stock Alerts'}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed">
 {isBn
 ? 'মেয়াদ শেষের কাছাকাছি ব্যাচ ও কম স্টকের তালিকা খুলুন।'
 : 'Filter medicines by 30/60/90 days near-expiry alerts and minimum reorder stock levels.'}
 </p>
 </div>

 {/* Step 4 */}
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-5">
 <div className="w-7 h-7 rounded-full bg-[#0E5F3F] text-white font-bold text-xs flex items-center justify-center mb-3">
 {isBn ? '৪' : '4'}
 </div>
 <h3 className="text-sm font-bold text-slate-900 mb-1.5">
 {isBn ? 'রিপোর্ট খুলুন' : 'Open Sales & Ledger Reports'}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed">
 {isBn
 ? 'শাখাভিত্তিক বিক্রি ও লাভের রিপোর্ট দেখুন এবং এক্সপোর্ট করুন।'
 : 'Review branch-wise daily revenue, gross profit margin, customer dues, and cash drawers.'}
 </p>
 </div>
 </div>

 {/* Two-Option Comparison Section */}
 <div id="compare"className="mt-14 scroll-mt-14">
 <div className="text-center max-w-2xl mx-auto mb-8">
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'সিদ্ধান্ত নিন' : 'Choose Your Pathway'}
 </span>
 <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mb-2">
 {isBn ? 'দুইটি অপশনের মধ্যে কোনটি আপনার জন্য সঠিক?' : 'Which Option is Right for You?'}
 </h3>
 <p className="text-slate-500 text-xs sm:text-sm">
 {isBn
 ? 'সফটওয়্যার শুধু পরীক্ষা করতে চান নাকি দোকানে সরাসরি চালাতে চান—দুটোর জন্যই প্রস্তুত।'
 : 'Whether you want to test drive features or deploy immediately to your real pharmacy counters.'}
 </p>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
 {/* Option 1: Live Demo */}
 <div className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] p-6 flex flex-col justify-between">
 <div>
 <div className="flex items-center justify-between mb-4">
 <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
 ⚡ {isBn ? 'অপশন ১: লাইভ ডেমো' : 'Option 1: Live Demo'}
 </span>
 <span className="text-xs text-slate-500 font-medium">
 {isBn ? '১০ সেকেন্ড এক্সেস' : '10s Instant Access'}
 </span>
 </div>

 <h4 className="text-base font-bold text-slate-900 mb-2">
 {isBn ? 'সফটওয়্যার ঘুরে দেখা ও পরখ করা' : 'Explore & Test Drive All Features'}
 </h4>
 <p className="text-xs text-slate-500 mb-5 leading-relaxed">
 {isBn
 ? 'কোনো অ্যাকাউন্ট বা ইমেইল ছাড়াই আগে থেকে ভরা নমুনা তথ্য দিয়ে পুরো সিস্টেম নিজের হাতে চালিয়ে দেখুন।'
 : 'Sub-second access to fully loaded sample multi-branch data without creating an account.'}
 </p>

 <ul className="space-y-2.5 text-xs text-slate-600 mb-6">
 <li className="flex items-start gap-2">
 <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5"/>
 <span>{isBn ? 'কোনো সাইনআপ বা ইমেইল লাগবে না' : 'Zero signup, no email or password needed'}</span>
 </li>
 <li className="flex items-start gap-2">
 <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5"/>
 <span>{isBn ? '৫০০+ নমুনা ওষুধ, ৩টি শাখা ও ১২০ রোগী প্রস্তুত' : '500+ sample medicines, 3 branches & 120 patients pre-loaded'}</span>
 </li>
 <li className="flex items-start gap-2">
 <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5"/>
 <span>{isBn ? 'মালিক, ফার্মাসিস্ট, ক্যাশিয়ার সব রোল টেস্ট করুন' : 'Test Owner, Pharmacist, Cashier & Manager roles'}</span>
 </li>
 <li className="flex items-start gap-2 text-slate-500">
 <span className="text-slate-500 font-bold">•</span>
 <span>{isBn ? 'পাবলিক এনভায়রনমেন্ট, প্রতি ২৪ ঘণ্টায় রিসেট হয়' : 'Public shared sandbox, auto-resets every 24 hours'}</span>
 </li>
 </ul>
 </div>

 <button
 type="button"
 disabled={isEnteringDemo}
 onClick={() => enterDemo('admin@pharmacore.test', 'admin')}
 className="w-full h-10 rounded-[2px] bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold text-xs flex items-center justify-center transition-colors cursor-pointer disabled:opacity-75"
 >
 {isEnteringDemo ? (
 <span className="inline-flex items-center gap-2">
 <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>
 {isBn ? 'ড্যাশবোর্ড লোড হচ্ছে...' : 'Loading...'}
 </span>
 ) : (
 isBn ? '⚡ ডেমো ড্যাশবোর্ডে ঢুকুন' : '⚡ Enter Demo Dashboard'
 )}
 </button>
 </div>

 {/* Option 2: 14-Day Free Trial */}
 <div className="rounded-[10px] ring-2 ring-[#0E5F3F] bg-white shadow-[0_8px_24px_-8px_rgba(14,95,63,0.14)] p-6 flex flex-col justify-between relative">
 <div className="absolute -top-3 right-6 px-2.5 py-0.5 rounded-full bg-[#0E5F3F] text-white text-[10px] font-bold tracking-wider shadow-xs">
 {isBn ? 'প্রস্তাবিত' : 'Recommended'}
 </div>

 <div>
 <div className="flex items-center justify-between mb-4">
 <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0E5F3F]/10 text-[#0E5F3F] text-xs font-bold border border-[#0E5F3F]/30">
 🚀 {isBn ? 'অপশন ২: ১৪ দিনের ফ্রি ট্রায়াল' : 'Option 2: 14-Day Free Trial'}
 </span>
 <span className="text-xs font-bold text-[#0E5F3F] tabular-nums">
 {isBn ? '৳০ / ১৪ দিন' : '৳0 / 14 days'}
 </span>
 </div>

 <h4 className="text-base font-bold text-slate-900 mb-2">
 {isBn ? 'নিজের ফার্মেসিতে বাস্তবে চালানো' : 'Run Your Real Pharmacy Operations'}
 </h4>
 <p className="text-xs text-slate-500 mb-5 leading-relaxed">
 {isBn
 ? 'আপনার নিজস্ব ফার্মেসির প্রাইভেট ওয়ার্কস্পেস খুলুন, আসল ওষুধ ও কর্মচারী অ্যাড করে দোকানে লাইভ বিক্রি শুরু করুন।'
 : 'Create your private isolated workspace, import your real medicine batches and start billing customers at your counters.'}
 </p>

 <ul className="space-y-2.5 text-xs text-slate-600 mb-6">
 <li className="flex items-start gap-2">
 <Check className="h-3.5 w-3.5 text-[#0E5F3F] shrink-0 mt-0.5"/>
 <span>{isBn ? 'আপনার নিজস্ব ব্র্যান্ডেড সাবডোমেন' : 'Your own custom isolated pharmacy domain'}</span>
 </li>
 <li className="flex items-start gap-2">
 <Check className="h-3.5 w-3.5 text-[#0E5F3F] shrink-0 mt-0.5"/>
 <span>{isBn ? 'আপনার দোকানের আসল ওষুধ, ব্যাচ ও দাম এন্ট্রি' : 'Import and manage your real stock, costs & retail prices'}</span>
 </li>
 <li className="flex items-start gap-2">
 <Check className="h-3.5 w-3.5 text-[#0E5F3F] shrink-0 mt-0.5"/>
 <span>{isBn ? 'আসল কাস্টমার স্লিপ প্রিন্টিং ও দৈনিক ক্যাশ ক্লোজিং' : 'Print real POS receipts and track daily counter drawer cash'}</span>
 </li>
 <li className="flex items-start gap-2">
 <Check className="h-3.5 w-3.5 text-[#0E5F3F] shrink-0 mt-0.5"/>
 <span>{isBn ? '১৪ দিন সম্পূর্ণ ফ্রি — কোনো ক্রেডিট কার্ড লাগবে না' : '14 days full access — zero credit card required'}</span>
 </li>
 </ul>
 </div>

 <Link
 href={route('register')}
 className="w-full h-10 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white font-bold text-xs flex items-center justify-center transition-colors shadow-lg cursor-pointer"
 >
 {isBn ? '🚀 ১৪ দিনের ফ্রি ট্রায়াল শুরু করুন' : '🚀 Start 14-Day Free Trial'}
 </Link>
 </div>
 </div>
 </div>
 </section>
 </RevealSection>

 {/* Plans & Pricing Section */}
 <RevealSection delay={50}>
 <section id="plans"className="px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-200 max-w-7xl mx-auto scroll-mt-14">
 <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
 <div>
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'সাবস্ক্রিপশন প্ল্যান' : 'Subscription Plans'}
 </span>
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
 {isBn ? 'ডেমো ভালো লাগলে নিজের প্ল্যান বেছে নিন' : 'Liked the Demo? Choose Your Own Plan'}
 </h2>
 <p className="text-slate-500 text-xs sm:text-sm">
 {isBn
 ? 'প্রতিটি প্ল্যানে ১৪ দিনের ফ্রি ট্রায়াল। যেকোনো সময় আপগ্রেড করা যাবে।'
 : '14-day free trial on all plans. Upgrade or cancel anytime.'}
 </p>
 </div>

 {/* Monthly / Yearly Toggle */}
 {(() => {
 const maxFreeMonths = plans.length > 0
 ? Math.max(...plans.map((p) => Number(p.yearly_free_months ?? 0)))
 : 2;
 const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
 const toBnNum = (n: number) => String(n).replace(/\d/g, (d) => bnDigits[Number(d)] ?? d);

 return (
 <div className="inline-flex rounded-[2px] border border-slate-200 bg-white shadow-xs p-1 self-start md:self-auto">
 <button
 type="button"
 onClick={() => setBillingCycle('monthly')}
 className={`px-3.5 py-1.5 rounded-[2px] text-xs font-bold transition-all cursor-pointer ${
 billingCycle === 'monthly'
 ? 'bg-[#0E5F3F] text-white shadow-sm'
 : 'text-slate-500 hover:text-slate-900'
 }`}
 >
 {isBn ? 'মাসিক' : 'Monthly'}
 </button>
 <button
 type="button"
 onClick={() => setBillingCycle('yearly')}
 className={`px-3.5 py-1.5 rounded-[2px] text-xs font-bold transition-all cursor-pointer ${
 billingCycle === 'yearly'
 ? 'bg-[#0E5F3F] text-white shadow-sm'
 : 'text-slate-500 hover:text-slate-900'
 }`}
 >
 {isBn
 ? (maxFreeMonths > 0 ? `বার্ষিক (${toBnNum(maxFreeMonths)} মাস ফ্রি)` : 'বার্ষিক')
 : (maxFreeMonths > 0 ? `Yearly (${maxFreeMonths} Months Free)` : 'Yearly')}
 </button>
 </div>
 );
 })()}
 </div>

 {/* 3 Pricing Cards Grid */}
 <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
 {defaultPlanItems.map((planItem) => {
 const dynamicPlan = plans.find((p) => p.key === planItem.key);
 let price = planItem.priceMonthly;
 if (billingCycle === 'monthly') {
 const rawMonthly = dynamicPlan?.monthly_price ?? dynamicPlan?.price_monthly;
 if (rawMonthly != null) {
 const parsed = parseFloat(String(rawMonthly));
 if (!isNaN(parsed) && parsed > 0) price = parsed;
 }
 } else {
 const rawAnnual = dynamicPlan?.annual_price ?? dynamicPlan?.price_yearly;
 if (rawAnnual != null) {
 const parsed = parseFloat(String(rawAnnual));
 if (!isNaN(parsed) && parsed > 0) {
 price = Math.round((parsed / 12) * 100) / 100;
 } else {
 price = planItem.priceYearlyMonthly;
 }
 } else {
 price = planItem.priceYearlyMonthly;
 }
 }

 const discountPercent = Math.max(0, Math.min(95, Number(dynamicPlan?.discount_percent ?? 0)));
 const finalPrice = discountPercent > 0 ? Math.round(price * (1 - discountPercent / 100)) : price;
 const planFreeMonths = Number(dynamicPlan?.yearly_free_months ?? 2);
 const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
 const toBnNum = (n: number) => String(n).replace(/\d/g, (d) => bnDigits[Number(d)] ?? d);

 return (
 <div
 key={planItem.key}
 className={`rounded-[10px] bg-white p-6 flex flex-col justify-between ${
 planItem.isPopular
 ? 'ring-2 ring-[#0E5F3F] shadow-[0_8px_24px_-8px_rgba(14,95,63,0.14)] relative'
 : 'ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)]'
 }`}
 >
 {planItem.isPopular && (
 <div className="absolute -top-3 left-6 px-2.5 py-0.5 rounded-full bg-[#0E5F3F] text-white text-[10px] font-bold tracking-wider flex items-center gap-1 shadow-sm">
 <span className="w-1.5 h-1.5 rounded-full bg-white"/>
 {isBn ? 'জনপ্রিয়' : 'Most Popular'}
 </div>
 )}

 <div>
 <h3 className={`text-base font-bold text-slate-900 mb-2 ${planItem.isPopular ? 'mt-1' : ''}`}>
 {isBn
 ? (dynamicPlan?.name_bn || dynamicPlan?.name || planItem.titleBn)
 : (dynamicPlan?.name || planItem.titleEn)}
 </h3>
 <p className="text-xs text-slate-500 min-h-[36px] mb-4 leading-relaxed">
 {isBn
 ? (dynamicPlan?.description_bn || dynamicPlan?.description || planItem.descBn)
 : (dynamicPlan?.description || planItem.descEn)}
 </p>

 <div className="mb-6">
 <div className="flex flex-wrap items-baseline gap-2">
 <div className="text-3xl font-extrabold text-slate-900 tabular-nums">
 ৳{Math.round(finalPrice).toLocaleString('en-US')}
 <span className="text-xs font-normal text-slate-500">
 {' '}/ {isBn ? 'মাস' : 'month'}
 </span>
 </div>
 {discountPercent > 0 && (
 <>
 <span className="text-sm text-slate-400 line-through tabular-nums">
 ৳{Math.round(price).toLocaleString('en-US')}
 </span>
 <span className="rounded-[2px] bg-[#EAF5F0] px-1.5 py-0.5 text-[10px] font-bold text-[#0E5F3F] border border-[#0E5F3F]/25">
 {isBn ? `${toBnNum(discountPercent)}% ছাড়` : `${discountPercent}% OFF`}
 </span>
 </>
 )}
 </div>
 {billingCycle === 'yearly' && (
 <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#0E5F3F] font-medium mt-1 tabular-nums">
 <span>৳{Math.round(finalPrice * 12).toLocaleString('en-US')} {isBn ? '/ বার্ষিক বিল' : 'billed annually'}</span>
 {planFreeMonths > 0 && (
 <span className="rounded-[2px] bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
 {isBn ? `${toBnNum(planFreeMonths)} মাস ফ্রি` : `${planFreeMonths} Months Free`}
 </span>
 )}
 </div>
 )}
 </div>

 <ul className="space-y-2.5 text-xs text-slate-600 mb-8 border-t border-slate-200 pt-5">
 {(isBn ? planItem.featuresBn : planItem.featuresEn).map((feat, fIdx) => (
 <li key={fIdx} className="flex items-center gap-2">
 <Check className="h-3.5 w-3.5 text-[#0E5F3F] shrink-0"/>
 <span>{feat}</span>
 </li>
 ))}
 </ul>
 </div>

 <Link
 href={`${route('register')}?plan=${planItem.key}`}
 className={`w-full h-10 rounded-[2px] text-xs font-bold flex items-center justify-center transition-colors ${
 planItem.isPopular
 ? 'bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white shadow-lg'
 : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
 }`}
 >
 {isBn
 ? `${planItem.titleBn} ট্রায়াল শুরু`
 : `Start ${planItem.titleEn} Trial`}
 </Link>
 </div>
 );
 })}
 </div>
 </section>


 </RevealSection>

 {/* Section: Core Platform Modules (#features) */}
 <RevealSection delay={50}>
 <section id="features" className="px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-200 max-w-7xl mx-auto scroll-mt-14">
 <div className="max-w-2xl mb-10">
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'সম্পূর্ণ ফার্মেসি সল্যুশন' : 'Complete Pharmacy Suite'}
 </span>
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
 {isBn ? 'একটি সফটওয়্যারে ফার্মেসির প্রতিটি কাজ' : 'Every Pharmacy Workflow in One Unified Platform'}
 </h2>
 <p className="text-slate-500 text-xs sm:text-sm">
 {isBn
 ? 'কাউন্টার বিলিং থেকে শুরু করে ব্যাচ মেয়াদ, AI প্রেসক্রিপশন স্ক্যান, ক্যাশ ড্রয়ার ও ডাবল-এন্ট্রি অ্যাকাউন্টিং—সবকিছু একসাথে।'
 : 'From high-speed POS counter billing to FEFO expiry control, AI prescription scanning, cash drawers, and accounting.'}
 </p>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
 {[
 {
 icon: ShoppingCart,
 titleBn: 'স্মার্ট POS ও বারকোড বিলিং',
 titleEn: 'Smart POS & Barcode Billing',
 descBn: 'বক্স ও পিস কনভার্শন, র‍্যাংকড সার্চ, ডিসকাউন্ট লিমিট ও থার্মাল ডুয়াল ইনভয়েস।',
 descEn: 'Box/piece unit conversion, fast ranked search, discount caps, and dual thermal receipts.',
 },
 {
 icon: Clock,
 titleBn: 'FEFO ব্যাচ ও মেয়াদ নিয়ন্ত্রণ',
 titleEn: 'FEFO Batch & Expiry Guard',
 descBn: '৩০/৬০/৯০ দিনের মেয়াদ অ্যালার্ট, অটো-ব্যাচ সিলেকশন এবং আন্তঃশাখা স্টক ট্রান্সফার।',
 descEn: '30/60/90-day near-expiry alerts, automatic earliest-batch selection, and stock transfers.',
 },
 {
 icon: FileScan,
 titleBn: 'AI প্রেসক্রিপশন স্ক্যানার',
 titleEn: 'AI Prescription Scanner',
 descBn: 'ক্যামেরা বা PDF থেকে প্রেসক্রিপশন স্ক্যান করে সরাসরি POS কার্টে ওষুধ যোগ করুন।',
 descEn: 'Scan paper or PDF prescriptions with AI and populate your POS cart automatically.',
 },
 {
 icon: Wallet,
 titleBn: 'ক্যাশ কাউন্টার ও শিফট ক্লোজ',
 titleEn: 'Cash Counter & Shift Handover',
 descBn: 'মাল্টি-কাউন্টার ড্রয়ার ক্যাশ, নোট গণনা ও শিফট রিকনসিলিয়েশন রিপোর্ট।',
 descEn: 'Multi-counter drawer tracking, denomination count, and end-of-shift reconciliation.',
 },
 {
 icon: Users,
 titleBn: 'রোগী CRM, বাকি ও অ্যালার্জি',
 titleEn: 'Patient CRM, Dues & Allergies',
 descBn: 'রোগীর অ্যালার্জি কনফ্লিক্ট অ্যালার্ট, বাকি খাতা (Due) ও লয়্যালটি পয়েন্ট।',
 descEn: 'Instant clinical allergy conflict alerts, customer due ledger, and loyalty points.',
 },
 {
 icon: Truck,
 titleBn: 'সাপ্লায়ার ও পারচেজ (PO/GRN)',
 titleEn: 'Suppliers & Purchase Orders',
 descBn: 'ক্রয় অর্ডার, GRN, সাপ্লায়ার পেমেন্ট লেজার এবং মেয়াদোত্তীর্ণ রিটার্ন ট্র্যাকিং।',
 descEn: 'Purchase orders, goods received notes, supplier ledgers, and expiry return workflows.',
 },
 {
 icon: BookOpen,
 titleBn: 'সিম্পল ও ডাবল-এন্ট্রি অ্যাকাউন্টিং',
 titleEn: 'Simple & Double-Entry Accounting',
 descBn: 'ক্যাশ বুক, ব্যাংক বুক, প্রফিট-লস ও অটো-পোস্টেড ভাউচারসহ পূর্ণাঙ্গ হিসাব।',
 descEn: 'Cash book, bank book, P&L, balance sheet, and automated journal voucher posting.',
 },
 {
 icon: ShieldCheck,
 titleBn: 'টিম RBAC ও অ্যাটেনডেন্স',
 titleEn: 'Team RBAC & Attendance',
 descBn: 'রোল-ভিত্তিক পারমিশন, ব্রাঞ্চ স্কোপিং, স্টাফ শিফট এবং অ্যাক্টিভিটি অডিট লগ।',
 descEn: 'Granular role permissions, branch scoping, staff shifts, and full audit trails.',
 },
 ].map((mod, idx) => {
 const Icon = mod.icon;
 return (
 <div
 key={idx}
 className="rounded-[10px] bg-white p-5 ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:ring-[#0E5F3F]/25"
 >
 <div className="w-9 h-9 rounded-[3px] bg-[#EAF5F0] border border-[#0E5F3F]/20 flex items-center justify-center text-[#0E5F3F] mb-3.5">
 <Icon className="h-4 w-4" />
 </div>
 <h3 className="text-sm font-bold text-slate-900 mb-1.5">
 {isBn ? mod.titleBn : mod.titleEn}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed">
 {isBn ? mod.descBn : mod.descEn}
 </p>
 </div>
 );
 })}
 </div>

 {/* Small vs Large Pharmacy Mode Strip */}
 <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
 <div className="rounded-[10px] bg-white p-6 ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
 <div className="flex items-center gap-2 mb-2">
 <Layers className="h-4 w-4 text-[#0E5F3F]" />
 <span className="text-xs font-bold uppercase tracking-wider text-[#0E5F3F]">
 {isBn ? 'ছোট / সিঙ্গেল কাউন্টার ফার্মেসি' : 'Small / Single-Counter Pharmacy'}
 </span>
 </div>
 <h3 className="text-base font-bold text-slate-900 mb-2">
 {isBn ? 'দ্রুত ডাইরেক্ট চেকআউট ও সহজ হিসাব' : 'Fast Direct Checkout & Zero Clutter'}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed mb-3">
 {isBn
 ? 'অপ্রয়োজনীয় জটিল মেনু ছাড়াই ১ ক্লিকে বিক্রি, স্টক দেখা ও দৈনিক লাভ-ক্ষতি হিসাব।'
 : 'Sell in 1 click, track expiry batches, and check daily profit without enterprise complexity.'}
 </p>
 <div className="flex flex-wrap gap-2 text-[11px] font-medium text-slate-700">
 <span className="rounded-[2px] bg-slate-100 px-2 py-1">{isBn ? 'ডাইরেক্ট বিলিং' : 'Instant POS Billing'}</span>
 <span className="rounded-[2px] bg-slate-100 px-2 py-1">{isBn ? 'সিম্পল ক্যাশ বুক' : 'Simple Cash Book'}</span>
 <span className="rounded-[2px] bg-slate-100 px-2 py-1">{isBn ? 'মেয়াদ অ্যালার্ট' : 'Expiry Alerts'}</span>
 </div>
 </div>

 <div className="rounded-[10px] bg-white p-6 ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
 <div className="flex items-center gap-2 mb-2">
 <Sparkles className="h-4 w-4 text-[#0E5F3F]" />
 <span className="text-xs font-bold uppercase tracking-wider text-[#0E5F3F]">
 {isBn ? 'বড় / মাল্টি-ব্রাঞ্চ ফার্মেসি চেইন' : 'Large / Multi-Branch Pharmacy Chain'}
 </span>
 </div>
 <h3 className="text-base font-bold text-slate-900 mb-2">
 {isBn ? 'সেলসম্যান → ক্যাশিয়ার কিউ ও পূর্ণাঙ্গ কন্ট্রোল' : 'Salesman → Cashier Queue & Full Governance'}
 </h3>
 <p className="text-xs text-slate-500 leading-relaxed mb-3">
 {isBn
 ? 'সেলসম্যান বিল তৈরি করে ক্যাশিয়ার কাউন্টারে পাঠাবে, ক্যাশিয়ার পেমেন্ট নিয়ে রসিদ দেবে—সাথে শিফট ও ব্রাঞ্চ কন্ট্রোল।'
 : 'Salesmen send orders to the Cashier Queue, cashiers settle drawers & slips, plus branch stock sync & RBAC.'}
 </p>
 <div className="flex flex-wrap gap-2 text-[11px] font-medium text-slate-700">
 <span className="rounded-[2px] bg-[#EAF5F0] text-[#0E5F3F] px-2 py-1">{isBn ? 'ক্যাশিয়ার কিউ' : 'Cashier Queue'}</span>
 <span className="rounded-[2px] bg-[#EAF5F0] text-[#0E5F3F] px-2 py-1">{isBn ? 'মাল্টি-ব্রাঞ্চ সিঙ্ক' : 'Multi-Branch Sync'}</span>
 <span className="rounded-[2px] bg-[#EAF5F0] text-[#0E5F3F] px-2 py-1">{isBn ? 'ডাবল-এন্ট্রি লেজার' : 'Double-Entry Ledger'}</span>
 </div>
 </div>
 </div>
 </section>


 </RevealSection>

 {/* Section: Trusted by Bangladesh Pharmacies */}
 <RevealSection delay={50}>
 <section className="px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 max-w-7xl mx-auto">
 <div className="text-center max-w-2xl mx-auto mb-8">
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'ফার্মেসি মালিকদের অভিজ্ঞতা' : 'Customer Stories'}
 </span>
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
 {isBn ? 'বাংলাদেশের ফার্মেসিগুলো যেভাবে PharmaCore ব্যবহার করছে' : 'Built for Real Pharmacies Across Bangladesh'}
 </h2>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
 {[
 {
 quoteBn: '“আগে মেয়াদোত্তীর্ণ ওষুধের কারণে প্রতি মাসে লস হতো। এখন FEFO সিস্টেম ও ৩০ দিনের অ্যালার্টে একদম সময়মতো স্টক ক্লিয়ার করতে পারি।”',
 quoteEn: '“We used to lose money on expired batches every month. With FEFO and 30-day alerts, we clear near-expiry stock on time.”',
 nameBn: 'মো. রাশেদুল ইসলাম',
 nameEn: 'Md. Rashedul Islam',
 storeBn: 'সিটি কেয়ার ফার্মেসি · বনানী, ঢাকা',
 storeEn: 'City Care Pharmacy · Banani, Dhaka',
 },
 {
 quoteBn: '“আমাদের বড় ফার্মেসিতে সেলসম্যান ও ক্যাশিয়ার আলাদা। সেলসম্যান শুধু বিল পাঠায় আর ক্যাশিয়ার টাকা বুঝে নেয়—হিসাব একদম স্বচ্ছ।”',
 quoteEn: '“In our large pharmacy, salesmen send bills straight to the Cashier Queue while cashiers settle payments—zero drawer mismatch.”',
 nameBn: 'ডা. তানভীর আহমেদ',
 nameEn: 'Dr. Tanvir Ahmed',
 storeBn: 'মেডিসেফ প্লাস · জিইসি, চট্টগ্রাম',
 storeEn: 'MediSafe Plus · GEC, Chattogram',
 },
 {
 quoteBn: '“৩৩ হাজারের বেশি বাংলাদেশি ওষুধ আগে থেকেই লোড থাকায় দোকান সেটআপ করতে ১ ঘণ্টাও লাগেনি।”',
 quoteEn: '“With 33,720+ Bangladeshi medicines pre-loaded, setting up our pharmacy catalog took less than an hour.”',
 nameBn: 'ফারহানা আক্তার',
 nameEn: 'Farhana Akter',
 storeBn: 'গ্রিনলাইফ ফার্মা · জিন্দাবাজার, সিলেট',
 storeEn: 'GreenLife Pharma · Zindabazar, Sylhet',
 },
 ].map((t, idx) => (
 <div
 key={idx}
 className="rounded-[10px] bg-white p-5 ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_3px_rgba(15,23,42,0.03)] flex flex-col justify-between"
 >
 <p className="text-xs text-slate-600 leading-relaxed mb-4">
 {isBn ? t.quoteBn : t.quoteEn}
 </p>
 <div className="border-t border-slate-100 pt-3">
 <div className="text-xs font-bold text-slate-900">
 {isBn ? t.nameBn : t.nameEn}
 </div>
 <div className="text-[11px] text-[#0E5F3F] font-medium">
 {isBn ? t.storeBn : t.storeEn}
 </div>
 </div>
 </div>
 ))}
 </div>
 </section>


 </RevealSection>

 {/* Section: FAQ (#faq) */}
 <RevealSection delay={50}>
 <section id="faq" className="px-4 sm:px-6 lg:px-8 py-14 border-t border-slate-200 max-w-4xl mx-auto scroll-mt-14">
 <div className="text-center mb-8">
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'সাধারণ জিজ্ঞাসা' : 'FAQ'}
 </span>
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
 {isBn ? 'প্রায়শই জিজ্ঞাসিত প্রশ্ন' : 'Frequently Asked Questions'}
 </h2>
 </div>

 <div className="space-y-3">
 {[
 {
 qBn: '১৪ দিনের ফ্রি ট্রায়ালের জন্য কি কোনো কার্ড বা অগ্রিম টাকা লাগবে?',
 qEn: 'Do I need a credit card or upfront payment for the 14-day free trial?',
 aBn: 'না, কোনো কার্ড বা অগ্রিম পেমেন্ট লাগবে না। আপনার ফার্মেসির নাম দিয়ে রেজিস্ট্রেশন করলেই ১৪ দিনের জন্য সব ফিচার আনলক হয়ে যাবে।',
 aEn: 'No card or upfront payment is needed. Register your pharmacy workspace and unlock full access for 14 days immediately.',
 },
 {
 qBn: 'বাংলাদেশের ওষুধের তালিকা কি আমাকে হাতে এন্ট্রি করতে হবে?',
 qEn: 'Do I have to manually enter all Bangladeshi medicines?',
 aBn: 'না। আমাদের সিস্টেমে ৩৩,৭২০+ বাংলাদেশি ব্র্যান্ড ও জেনেরিক ওষুধ আগে থেকেই যুক্ত করা যায়—আপনি শুধু স্টক ও ব্যাচ যোগ করলেই চলবে।',
 aEn: 'No. Over 33,720+ Bangladeshi brand and generic medicines are ready to import—you only add your stock quantities and batches.',
 },
 {
 qBn: 'ছোট ফার্মেসি থেকে বড় চেইন হলে কি সফটওয়্যার বদলাতে হবে?',
 qEn: 'If my pharmacy grows from 1 counter to a multi-branch chain, do I need to switch software?',
 aBn: 'একদমই না। অনবোর্ডিং বা সেটিংস থেকে যেকোনো সময় Small Business মোড থেকে Large Business (ক্যাশিয়ার কিউ, মাল্টি-ব্রাঞ্চ, পূর্ণাঙ্গ অ্যাকাউন্টিং) মোডে যেতে পারবেন।',
 aEn: 'Not at all. You can switch seamlessly between Small Pharmacy mode and Large Business mode (Cashier Queue, Multi-Branch, full accounting) anytime.',
 },
 {
 qBn: 'পেমেন্ট কীভাবে করা যাবে এবং কাস্টম কোটেশন পাওয়া যাবে কি?',
 qEn: 'What payment methods are supported and can we get a custom quotation?',
 aBn: 'বিকাশ (bKash), ব্যাংক ট্রান্সফার ও কার্ডের মাধ্যমে পেমেন্ট করা যায়। বড় চেইন বা হাসপাতালের জন্য কাস্টম ডিসকাউন্টসহ কোটেশন আপনার সাবস্ক্রিপশন প্যানেলেই পাঠানো হয়।',
 aEn: 'We support bKash, Bank Transfer, and Card payments. For chains and hospitals, custom discounted quotations are sent directly to your Subscription portal.',
 },
 ].map((item, idx) => {
 const isOpen = openFaqIndex === idx;
 return (
 <div
 key={idx}
 className="rounded-[10px] bg-white ring-1 ring-[#0E5F3F]/[0.08] shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden"
 >
 <button
 type="button"
 onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
 className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 transition-colors"
 >
 <span className="text-xs sm:text-sm font-bold text-slate-900">
 {isBn ? item.qBn : item.qEn}
 </span>
 <ChevronDown
 className={`h-4 w-4 text-slate-500 shrink-0 transition-transform duration-300 ease-out ${
 isOpen ? 'rotate-180 text-[#0E5F3F]' : ''
 }`}
 />
 </button>
 <div
 className={`grid transition-all duration-300 ease-out ${
 isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
 }`}
 >
 <div className="overflow-hidden">
 <div className="px-5 pb-4 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100">
 {isBn ? item.aBn : item.aEn}
 </div>
 </div>
 </div>
 </div>
 );
 })}
 </div>
 </section>


 </RevealSection>

 {/* Bottom Call to Action Card Banner */}
 <RevealSection delay={50}>
 <section className="px-4 sm:px-6 lg:px-8 py-14 max-w-7xl mx-auto">
 <div className="rounded-[12px] bg-gradient-to-br from-white via-[#F9FCFA] to-[#EAF5F0]/70 ring-1 ring-[#0E5F3F]/15 p-8 sm:p-12 text-center shadow-[0_4px_20px_-6px_rgba(14,95,63,0.1)] relative overflow-hidden">
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
 {isBn ? 'ডেমো দেখা শেষ? এবার নিজের ফার্মেসি চালু করুন' : 'Finished Exploring? Launch Your Real Pharmacy Today'}
 </h2>
 <p className="text-slate-500 text-xs sm:text-sm mb-6">
 {isBn ? '১৪ দিনের ফ্রি ট্রায়াল। কোনো কার্ড লাগবে না।' : '14-day free trial. No credit card required.'}
 </p>

 <div className="flex flex-wrap items-center justify-center gap-3">
 <Link
 href={route('register')}
 className="h-11 px-6 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
 >
 <span>🚀</span>
 <span>{isBn ? 'ব্যবসা নিবন্ধন ও ফ্রি ট্রায়াল' : 'Register Business & Start Free Trial'}</span>
 </Link>
 <button
 type="button"
 disabled={isEnteringDemo}
 onClick={() => enterDemo('admin@pharmacore.test', 'admin')}
 className="h-11 px-6 rounded-[2px] bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer disabled:opacity-75"
 >
 <span>⚡</span>
 <span>{isBn ? 'ইনস্ট্যান্ট ডেমো খুলুন' : 'Open Instant Demo'}</span>
 </button>
 <button
 type="button"
 onClick={() => setQuoteModalOpen(true)}
 className="h-11 px-6 rounded-[2px] bg-[#EAF5F0] hover:bg-[#dceee5] text-[#0E5F3F] border border-[#0E5F3F]/30 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
 >
 <span>📝</span>
 <span>{isBn ? 'কাস্টম কোটেশন চান' : 'Request Custom Quote'}</span>
 </button>
 </div>
 </div>
 </section>
 </RevealSection>

 {/* Footer */}
 <footer className="border-t border-slate-200 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
 <div>
 {isBn
 ? '© ২০২৬ PharmaCore SaaS | ডেমো পরিবেশের সব তথ্য নমুনা।'
 : '© 2026 PharmaCore SaaS | All demo environment data is sample.'}
 </div>
 <div className="flex items-center gap-4 text-xs font-medium">
 <a href="#roles"className="hover:text-slate-700 transition-colors">
 {isBn ? 'রোল ডেমো' : 'Role Demo'}
 </a>
 <a href="#tour"className="hover:text-slate-700 transition-colors">
 {isBn ? 'গাইডেড ট্যুর' : 'Guided Tour'}
 </a>
 <a href="#plans"className="hover:text-slate-700 transition-colors">
 {isBn ? 'প্ল্যান ও দাম' : 'Plans & Pricing'}
 </a>
 <button
 type="button"
 onClick={() => openWorkspaceSignIn('demo')}
 className="hover:text-slate-700 transition-colors cursor-pointer"
 >
 {isBn ? 'সাইন ইন' : 'Sign In'}
 </button>
 </div>
 </footer>

 {signInModalOpen && (
 <div
 className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs"
 role="dialog"
 aria-modal="true"
 aria-labelledby="workspace-signin-title"
 >
 <div className="w-full max-w-md rounded-[5px] border border-slate-200 bg-white p-6 shadow-lg">
 <div className="flex items-start justify-between gap-3 mb-4">
 <div className="flex items-center gap-2.5">
 <div className="flex h-9 w-9 items-center justify-center rounded-[2px] bg-[#0E5F3F] text-white">
 <Building2 className="h-4 w-4" />
 </div>
 <div>
 <h3 id="workspace-signin-title" className="text-base font-bold text-slate-900">
 {isBn ? 'আপনার ওয়ার্কস্পেসে সাইন ইন করুন' : 'Sign In to Your Workspace'}
 </h3>
 <p className="text-[11px] text-slate-500">
 {isBn
 ? 'প্রতিটি ফার্মেসির আলাদা সাবডোমেইন পোর্টাল আছে'
 : 'Each pharmacy uses its dedicated workspace subdomain'}
 </p>
 </div>
 </div>
 <button
 type="button"
 onClick={() => setSignInModalOpen(false)}
 className="rounded-[2px] p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
 aria-label="Close modal"
 >
 <X className="h-4 w-4" />
 </button>
 </div>

 <form onSubmit={handleWorkspaceSignIn} className="space-y-4">
 <div>
 <label className="block text-xs font-semibold text-slate-600 mb-1.5">
 {isBn ? 'ওয়ার্কস্পেস সাবডোমেইন' : 'Workspace Subdomain'}
 </label>
 <div className="flex items-center rounded-[2px] border border-slate-200 bg-slate-50 focus-within:border-emerald-500">
 <input
 type="text"
 value={workspaceInput}
 onChange={(e) => setWorkspaceInput(e.target.value)}
 placeholder="demo"
 autoFocus
 className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
 />
 <span className="border-l border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600 select-none">
 .localhost
 </span>
 </div>
 <div className="mt-2 flex flex-wrap items-center gap-1.5">
 <span className="text-[11px] text-slate-500">
 {isBn ? 'দ্রুত বাছাই:' : 'Quick select:'}
 </span>
 {[
 { key: 'demo', label: 'demo.localhost' },
 { key: 'greenlife-pharmacy', label: 'greenlife-pharmacy.localhost' },
 ].map((item) => (
 <button
 key={item.key}
 type="button"
 onClick={() => {
 setWorkspaceInput(item.key);
 setWorkspaceError(null);
 }}
 className={`rounded-[2px] border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
 workspaceInput.trim().toLowerCase() === item.key
 ? 'border-[#0E5F3F] bg-[#EAF5F0] text-[#0E5F3F]'
 : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900'
 }`}
 >
 {item.label}
 </button>
 ))}
 </div>
 </div>

 {workspaceError && (
 <div className="rounded-[2px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
 {workspaceError}
 </div>
 )}

 <div className="flex items-center justify-end gap-2 pt-1">
 <button
 type="button"
 onClick={() => setSignInModalOpen(false)}
 className="h-9 rounded-[2px] border border-slate-200 px-3.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
 >
 {isBn ? 'বাতিল' : 'Cancel'}
 </button>
 <button
 type="submit"
 disabled={isLookingUpWorkspace}
 className="h-9 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] px-4 text-xs font-bold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-70"
 >
 <span>{isLookingUpWorkspace ? (isBn ? 'খোঁজা হচ্ছে...' : 'Finding...') : (isBn ? 'লগইন পেজে যান' : 'Continue to Sign In')}</span>
 <ArrowRight className="h-3.5 w-3.5" />
 </button>
 </div>
 </form>
 </div>
 </div>
 )}

 {/* Flash Success Toast on Landing Page */}
 {flash?.success && (
 <div className="fixed bottom-4 right-4 z-50 max-w-md rounded-[4px] border border-[#0E5F3F]/30 bg-white px-4 py-3 text-xs font-semibold text-[#0E5F3F] shadow-lg">
 ✓ {flash.success}
 </div>
 )}

 {/* Request Custom Quote Modal */}
 {quoteModalOpen && (
 <div
 className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-xs overflow-y-auto"
 role="dialog"
 aria-modal="true"
 >
 <div className="w-full max-w-2xl rounded-[5px] border border-slate-200 bg-white p-6 shadow-xl">
 <div className="flex items-start justify-between gap-3 mb-4">
 <div>
 <h3 className="text-base font-bold text-slate-900">
 {isBn ? 'কাস্টম ফিচারসহ কোটেশন রিকোয়েস্ট করুন' : 'Request a Custom Quotation'}
 </h3>
 <p className="text-xs text-slate-500">
 {isBn
 ? 'আপনার কোন কোন ফিচার প্রয়োজন তা সিলেক্ট করুন—আমাদের টিম কাস্টম ডিসকাউন্টসহ অফার পাঠাবে।'
 : 'Pick the exact features and capacity you need—we will send you a tailored offer.'}
 </p>
 </div>
 <button
 type="button"
 onClick={() => setQuoteModalOpen(false)}
 className="rounded-[2px] p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
 >
 <X className="h-4 w-4" />
 </button>
 </div>

 <form onSubmit={handleQuoteRequestSubmit} className="space-y-4">
 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
 <div>
 <label className="block text-xs font-semibold text-slate-700 mb-1">
 {isBn ? 'ফার্মেসি / আপনার নাম *' : 'Pharmacy / Your Name *'}
 </label>
 <input
 type="text"
 required
 value={quoteForm.data.prospect_name}
 onChange={(e) => quoteForm.setData('prospect_name', e.target.value)}
 placeholder={isBn ? 'যেমন: গ্রিনলাইফ ফার্মেসি' : 'e.g. GreenLife Pharmacy'}
 className="w-full h-9 rounded-[2px] border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#0E5F3F] focus:outline-none"
 />
 </div>
 <div>
 <label className="block text-xs font-semibold text-slate-700 mb-1">
 {isBn ? 'ইমেইল *' : 'Email *'}
 </label>
 <input
 type="email"
 required
 value={quoteForm.data.prospect_email}
 onChange={(e) => quoteForm.setData('prospect_email', e.target.value)}
 placeholder="owner@pharmacy.com"
 className="w-full h-9 rounded-[2px] border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#0E5F3F] focus:outline-none"
 />
 </div>
 <div>
 <label className="block text-xs font-semibold text-slate-700 mb-1">
 {isBn ? 'মোবাইল নম্বর' : 'Phone'}
 </label>
 <input
 type="text"
 value={quoteForm.data.prospect_phone}
 onChange={(e) => quoteForm.setData('prospect_phone', e.target.value)}
 placeholder="+880 17..."
 className="w-full h-9 rounded-[2px] border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#0E5F3F] focus:outline-none"
 />
 </div>
 </div>

 <div className="grid grid-cols-3 gap-3">
 <div>
 <label className="block text-xs font-semibold text-slate-700 mb-1">
 {isBn ? 'বিলিং সাইকেল' : 'Billing Cycle'}
 </label>
 <select
 value={quoteForm.data.billing_cycle}
 onChange={(e) => quoteForm.setData('billing_cycle', e.target.value as 'monthly' | 'annual')}
 className="w-full h-9 rounded-[2px] border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-[#0E5F3F] focus:outline-none"
 >
 <option value="annual">{isBn ? 'বার্ষিক (Yearly)' : 'Annual (Yearly)'}</option>
 <option value="monthly">{isBn ? 'মাসিক (Monthly)' : 'Monthly'}</option>
 </select>
 </div>
 <div>
 <label className="block text-xs font-semibold text-slate-700 mb-1">
 {isBn ? 'কতগুলো শাখা' : 'Branches'}
 </label>
 <input
 type="number"
 min="1"
 value={quoteForm.data.max_branches}
 onChange={(e) => quoteForm.setData('max_branches', e.target.value)}
 className="w-full h-9 rounded-[2px] border border-slate-200 bg-slate-50 px-3 text-xs font-mono text-slate-900 focus:border-[#0E5F3F] focus:outline-none"
 />
 </div>
 <div>
 <label className="block text-xs font-semibold text-slate-700 mb-1">
 {isBn ? 'কর্মী সংখ্যা' : 'Staff Seats'}
 </label>
 <input
 type="number"
 min="1"
 value={quoteForm.data.max_users}
 onChange={(e) => quoteForm.setData('max_users', e.target.value)}
 className="w-full h-9 rounded-[2px] border border-slate-200 bg-slate-50 px-3 text-xs font-mono text-slate-900 focus:border-[#0E5F3F] focus:outline-none"
 />
 </div>
 </div>

 {availableModules.length > 0 && (
 <div>
 <label className="block text-xs font-semibold text-slate-700 mb-1.5">
 {isBn ? 'যেসব ফিচার প্রয়োজন সেগুলো বাছাই করুন *' : 'Select Required Features *'}
 </label>
 <div className="flex flex-wrap gap-2">
 {availableModules.map((mod) => {
 const checked = quoteForm.data.requested_module_keys.includes(mod.key);
 return (
 <button
 key={mod.key}
 type="button"
 onClick={() => toggleQuoteModule(mod.key)}
 className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
 checked
 ? 'border-[#0E5F3F] bg-[#0E5F3F] text-white'
 : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#0E5F3F]/50'
 }`}
 >
 {checked ? '✓ ' : '+ '}
 {mod.name}
 </button>
 );
 })}
 </div>
 </div>
 )}

 <div>
 <label className="block text-xs font-semibold text-slate-700 mb-1">
 {isBn ? 'অতিরিক্ত তথ্য / চাহিদা' : 'Additional Requirements'}
 </label>
 <textarea
 rows={2}
 value={quoteForm.data.notes}
 onChange={(e) => quoteForm.setData('notes', e.target.value)}
 placeholder={isBn ? 'আপনার ফার্মেসির বিশেষ কোনো চাহিদা থাকলে লিখুন...' : 'Tell us about your pharmacy workflow or special pricing needs...'}
 className="w-full rounded-[2px] border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-900 focus:border-[#0E5F3F] focus:outline-none"
 />
 </div>

 <div className="flex items-center justify-end gap-2 pt-1">
 <button
 type="button"
 onClick={() => setQuoteModalOpen(false)}
 className="h-9 rounded-[2px] border border-slate-200 px-3.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
 >
 {isBn ? 'বাতিল' : 'Cancel'}
 </button>
 <button
 type="submit"
 disabled={quoteForm.processing}
 className="h-9 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-70"
 >
 {quoteForm.processing ? (isBn ? 'পাঠানো হচ্ছে...' : 'Submitting...') : (isBn ? 'কোটেশন রিকোয়েস্ট পাঠান' : 'Submit Quote Request')}
 </button>
 </div>
 </form>
 </div>
 </div>
 )}
 </div>
 );
}
