import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
 ArrowRight,
 Bell,
 BookOpen,
 Check,
 ChevronDown,
 Clock,
 Download,
 FileScan,
 Languages,
 Layers,
 ScanLine,
 ShieldCheck,
 ShoppingCart,
 Smartphone,
 Sparkles,
 Truck,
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
 availableModules?: Array<{ id: number; key: string; name: string }>;
}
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

export default function Welcome({ plans = [], availableModules = [] }: WelcomeProps) {
 const { auth, flash } = usePage<SharedPageProps>().props;
 const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
 const [lang, setLang] = useState<'bn' | 'en'>('bn');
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
   if (quoteModalOpen || e.ctrlKey || e.metaKey) return;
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
 }, [quoteModalOpen]);

 return (
 <div className="min-h-screen bg-white text-slate-800 font-sans selection:bg-[#0E5F3F] selection:text-white overflow-x-clip">
 <Head title={isBn ? 'PharmaCore - ১৪ দিনের ফ্রি ট্রায়াল' : 'PharmaCore - 14-Day Free Trial'} />

 {/* Top Free Trial Notification Banner */}
 <div className="bg-[#EAF5F0] border-b border-[#0E5F3F]/20 text-[#0E5F3F] text-center text-xs py-1.5 px-4 font-medium flex items-center justify-center gap-2">
 <span>
 {isBn
 ? '🎉 নতুন গ্রাহকদের জন্য ১৪ দিনের ফ্রি ট্রায়াল চালু আছে | কোনো কার্ড ছাড়াই আপনার ফার্মেসির ট্রায়াল শুরু করুন'
 : '🎉 14-Day Free Trial available for all pharmacies | Launch your pharmacy workspace with zero card requirement'}
 </span>
 </div>

 {/* Main Header / Navigation */}
 <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 xl:px-10 py-3">
 <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto flex items-center justify-between gap-2">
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
 <a href="#app" className="hover:text-[#0E5F3F] transition-colors">
 {isBn ? 'অ্যাপ' : 'App'}
 </a>
 <a href="#tour" className="hover:text-[#0E5F3F] transition-colors">
 {isBn ? 'গাইডেড ট্যুর' : 'Workflows'}
 </a>
 <a href="#plans" className="hover:text-[#0E5F3F] transition-colors">
 {isBn ? 'প্রাইসিং' : 'Pricing'}
 </a>
 <a href="#faq" className="hover:text-[#0E5F3F] transition-colors">
 {isBn ? 'প্রশ্নোত্তর' : 'FAQ'}
 </a>
 </nav>

 <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
 {/* Language Switcher */}
 <button
 type="button"
 onClick={() => setLang(isBn ? 'en' : 'bn')}
 className="inline-flex items-center gap-1 sm:gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white shadow-xs border border-slate-200 transition-colors cursor-pointer"
 >
 <Languages className="h-3.5 w-3.5 text-[#0E5F3F]"/>
 <span>{isBn ? 'English' : 'বাংলা'}</span>
 </button>

 {auth?.user ? (
 <Link
 href={auth.user.is_super_admin ? route('admin.dashboard') : route('dashboard')}
 className="h-8 px-3.5 sm:px-4 rounded-full bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white text-[11px] sm:text-xs font-bold inline-flex items-center transition-colors shadow-sm whitespace-nowrap"
 >
 {isBn ? 'ড্যাশবোর্ড' : 'Dashboard'}
 </Link>
 ) : (
 <>
 <Link
 href={route('workspace.signin')}
 className="h-8 px-3 sm:px-3.5 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-[11px] sm:text-xs font-semibold inline-flex items-center transition-colors cursor-pointer whitespace-nowrap"
 >
 {isBn ? 'সাইন ইন' : 'Sign In'}
 </Link>
 <Link
 href={route('register', { plan: 'starter' })}
 className="h-8 px-3.5 sm:px-4 rounded-full bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white text-[11px] sm:text-xs font-bold inline-flex items-center transition-colors shadow-sm whitespace-nowrap"
 >
 {isBn ? '১৪ দিন ফ্রি ট্রায়াল' : '14-Day Free Trial'}
 </Link>
 </>
 )}
 </div>
 </div>
 </header>

 {/* Hero Section: Full-bleed Pharmacy Counter Photo + Left Pitch */}
 <section className="relative overflow-hidden bg-[#0A221A]">
 <img
 src="/images/hero-pharmacy-counter.jpg"
 alt={isBn ? 'ফার্মাসিস্ট ও রোগী — PharmaCore পিওএস' : 'Pharmacist serving customer — PharmaCore POS'}
 className="absolute inset-0 h-full w-full object-cover object-center"
 />
 <div
 aria-hidden="true"
 className="absolute inset-0 bg-[#092018]/85 md:bg-transparent md:bg-gradient-to-r md:from-[#092018]/95 md:via-[#0C291F]/80 md:to-[#0C291F]/15"
 />
 <div className="relative max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-12 sm:py-16 lg:py-24 xl:py-28 2xl:py-32">
 <div className="max-w-xl xl:max-w-2xl">
 <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-xs text-emerald-100 text-[11px] sm:text-xs font-semibold mb-5 sm:mb-6">
 <Sparkles className="h-3.5 w-3.5 text-[#F5B731]" />
 <span>{isBn ? 'বাংলাদেশের ফার্মেসির জন্য তৈরি' : 'Built for Bangladeshi Pharmacies'}</span>
 </div>

 <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-[54px] font-black text-white leading-[1.18] tracking-tight mb-4 sm:mb-5">
 {isBn ? (
 <>
 একটি সফটওয়্যারে
 <br />
 ফার্মেসির <span className="text-[#F5B731]">প্রতিটি কাজ</span>
 </>
 ) : (
 <>
 One Software for
 <br />
 Every <span className="text-[#F5B731]">Pharmacy Task</span>
 </>
 )}
 </h1>

 <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed mb-7 max-w-lg">
 {isBn
 ? 'বিক্রি, স্টক, মেয়াদ, রোগী ও সাপ্লায়ার — খাতা আর হিসাবের ঝামেলা ছাড়াই পুরো ফার্মেসি চালান।'
 : 'Sales, stock, expiry, patients & suppliers — run your entire pharmacy without notebooks or accounting headaches.'}
 </p>

 <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 mb-4">
 <Link
 href={route('register', { plan: 'starter' })}
 className="w-full sm:w-auto h-11 px-6 rounded-full bg-[#F5B731] hover:bg-[#E5A620] text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-lg cursor-pointer"
 >
 <span>{isBn ? '১৪ দিন ফ্রি চালু করুন' : 'Start 14 Days Free'}</span>
 <ArrowRight className="h-4 w-4" />
 </Link>
 <a
 href="#tour"
 className="w-full sm:w-auto h-11 px-6 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-xs text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center transition-colors"
 >
 {isBn ? 'ফিচার দেখুন' : 'See Features'}
 </a>
 </div>

 <p className="text-xs text-white/75 font-medium">
 {isBn
 ? 'কোনো কার্ড লাগবে না · যেকোনো সময় বাতিল'
 : 'No credit card required · Cancel anytime'}
 </p>
 </div>
 </div>
 </section>

 {/* Section: Key Metrics & Bangladesh Readiness Strip */}
 <RevealSection>
 <section className="px-4 sm:px-6 lg:px-8 xl:px-10 pt-8 sm:pt-10 pb-10 sm:pb-12 max-w-7xl 2xl:max-w-[1440px] mx-auto">
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 xl:gap-5">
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
 className="rounded-xl bg-[#F4F8F6] p-4 sm:p-5 border border-[#0E5F3F]/[0.07] transition-colors duration-200 hover:bg-[#EDF5F1] hover:border-[#0E5F3F]/20"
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


 {/* Section:"৫ মিনিটে যা যা চেষ্টা করবেন"(Guided Tour) */}
 <RevealSection delay={50}>
 <section id="tour"className="px-4 sm:px-6 lg:px-8 xl:px-10 py-12 sm:py-16 border-t border-slate-200 max-w-7xl 2xl:max-w-[1440px] mx-auto scroll-mt-14">
 <div className="mb-8">
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'মূল ওয়ার্কফ্লো' : 'Core Workflows'}
 </span>
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
 {isBn ? 'আপনার ফার্মেসির প্রতিদিনের মূল কাজসমূহ' : 'Built for Daily Pharmacy Operations'}
 </h2>
 <p className="text-slate-500 text-xs sm:text-sm">
 {isBn
 ? 'আপনার ফার্মেসির ওয়ার্কস্পেসে এই চারটি কাজ দ্রুত ও সহজেই সম্পন্ন করতে পারবেন।'
 : 'Four core operational workflows built into your 14-day free trial workspace.'}
 </p>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 xl:gap-5 mb-8">
 {/* Step 1 */}
 <div className="rounded-xl bg-[#F4F8F6] p-5 border border-[#0E5F3F]/[0.07] transition-colors duration-200 hover:bg-[#EDF5F1] hover:border-[#0E5F3F]/20">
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
 <div className="rounded-xl bg-[#F4F8F6] p-5 border border-[#0E5F3F]/[0.07] transition-colors duration-200 hover:bg-[#EDF5F1] hover:border-[#0E5F3F]/20">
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
 <div className="rounded-xl bg-[#F4F8F6] p-5 border border-[#0E5F3F]/[0.07] transition-colors duration-200 hover:bg-[#EDF5F1] hover:border-[#0E5F3F]/20">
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
 <div className="rounded-xl bg-[#F4F8F6] p-5 border border-[#0E5F3F]/[0.07] transition-colors duration-200 hover:bg-[#EDF5F1] hover:border-[#0E5F3F]/20">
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

 </section>
 </RevealSection>

 {/* Plans & Pricing Section */}
 <RevealSection delay={50}>
 <section id="plans"className="px-4 sm:px-6 lg:px-8 xl:px-10 py-12 sm:py-16 border-t border-slate-200 max-w-7xl 2xl:max-w-[1440px] mx-auto scroll-mt-14">
 <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
 <div>
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'সাবস্ক্রিপশন প্ল্যান' : 'Subscription Plans'}
 </span>
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
 {isBn ? 'আপনার ফার্মেসির জন্য সঠিক প্ল্যান বেছে নিন' : 'Choose Your Own Plan'}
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
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 xl:gap-7">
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
 className={`rounded-xl p-6 flex flex-col justify-between transition-colors duration-200 ${
 planItem.isPopular
 ? 'bg-[#E8F3ED] border-2 border-[#0E5F3F]/35 relative'
 : 'bg-[#F4F8F6] border border-[#0E5F3F]/[0.07] hover:bg-[#EDF5F1] hover:border-[#0E5F3F]/20'
 }`}
 >
 {planItem.isPopular && (
 <div className="absolute -top-3 left-6 px-2.5 py-0.5 rounded-full bg-[#0E5F3F] text-white text-[10px] font-bold tracking-wider flex items-center gap-1">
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
 <section id="features" className="px-4 sm:px-6 lg:px-8 xl:px-10 py-12 sm:py-16 border-t border-slate-200 max-w-7xl 2xl:max-w-[1440px] mx-auto scroll-mt-14">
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

 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 xl:gap-5">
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
 className="rounded-xl bg-[#F4F8F6] p-5 border border-[#0E5F3F]/[0.07] transition-colors duration-200 hover:bg-[#EDF5F1] hover:border-[#0E5F3F]/20"
 >
 <div className="w-10 h-10 rounded-lg bg-white border border-[#0E5F3F]/10 flex items-center justify-center text-[#0E5F3F] mb-3.5">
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
 <div className="rounded-xl bg-[#F4F8F6] p-6 border border-[#0E5F3F]/[0.07] transition-colors duration-200 hover:bg-[#EDF5F1] hover:border-[#0E5F3F]/20">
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

 <div className="rounded-xl bg-[#E8F3ED] p-6 border border-[#0E5F3F]/20 transition-colors duration-200 hover:border-[#0E5F3F]/35">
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

 {/* Section: PharmaCore App Mockup (#app) */}
 <RevealSection delay={50}>
 <section id="app" className="px-4 sm:px-6 lg:px-8 xl:px-10 py-12 sm:py-16 border-t border-slate-200 max-w-7xl 2xl:max-w-[1440px] mx-auto scroll-mt-14">
 <div className="rounded-2xl bg-[#0A221A] text-white overflow-hidden border border-[#0E5F3F]/40">
 <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center p-6 sm:p-10 lg:p-12">
 {/* Left: App Pitch + Highlights + CTA */}
 <div className="lg:col-span-5 space-y-5">
 <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-200 text-[11px] font-semibold">
 <Layers className="h-3.5 w-3.5 text-[#F5B731]" />
 <span>{isBn ? 'PharmaCore ফার্মেসি অ্যাপ' : 'PharmaCore Pharmacy App'}</span>
 </div>

 <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
 {isBn ? (
 <>
 এক স্ক্রিনেই দেখুন আপনার <span className="text-[#F5B731]">সম্পূর্ণ ফার্মেসি অ্যাপ</span>
 </>
 ) : (
 <>
 Inside the <span className="text-[#F5B731]">PharmaCore App</span> Workspace
 </>
 )}
 </h2>

 <p className="text-sm text-emerald-100/80 leading-relaxed">
 {isBn
 ? 'দ্রুত POS বিলিং, ক্যাশ কাউন্টার কিউ, FEFO ব্যাচ ও মেয়াদ অ্যালার্ট, ৩৩,৭২০+ বাংলাদেশি ওষুধের ক্যাটালগ এবং ডাবল-এন্ট্রি অ্যাকাউন্টিং — সবকিছুই এক পরিচ্ছন্ন ওয়েব ও ডেস্কটপ অ্যাপে।'
 : 'Fast POS billing, cashier counter queues, FEFO batch & expiry alerts, a pre-loaded 33,720+ Bangladeshi medicine catalog, and double-entry accounting — unified in one fast workspace.'}
 </p>

 <ul className="space-y-2.5 text-xs text-emerald-100/90">
 {[
 isBn ? 'কুইক POS ও থার্মাল রিসিট প্রিন্টিং' : 'Fast POS Billing & Thermal Receipt Printing',
 isBn ? 'রিয়েল-টাইম FEFO মেয়াদোত্তীর্ণ ও স্টক অ্যালার্ট' : 'Real-Time FEFO Expiry & Low-Stock Alerts',
 isBn ? 'ব্রাঞ্চ, কাউন্টার শিফট ও ডাবল-এন্ট্রি অ্যাকাউন্টিং' : 'Multi-Branch, Shift Counters & Double-Entry Accounting',
 ].map((point, idx) => (
 <li key={idx} className="flex items-center gap-2.5">
 <span className="w-5 h-5 rounded-full bg-[#0E5F3F] border border-emerald-400/30 flex items-center justify-center shrink-0">
 <Check className="h-3 w-3 text-[#F5B731]" />
 </span>
 <span>{point}</span>
 </li>
 ))}
 </ul>

 <div className="flex flex-wrap items-center gap-3 pt-2">
 <Link
 href={route('register', { plan: 'starter' })}
 className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5CB85C] hover:bg-[#449D44] text-white text-xs font-bold shadow-sm transition-colors"
 >
 <span>{isBn ? '১৪ দিনের ফ্রি ট্রায়াল শুরু করুন' : 'Start 14-Day Free Trial'}</span>
 <ArrowRight className="h-3.5 w-3.5" />
 </Link>
 <a
 href="#plans"
 className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-semibold transition-colors"
 >
 {isBn ? 'প্ল্যান ও প্রাইসিং দেখুন' : 'View Plans & Pricing'}
 </a>
 </div>
 </div>

 {/* Right: Generated App Mockup Image */}
 <div className="lg:col-span-7">
 <div className="rounded-xl overflow-hidden border border-white/15 shadow-2xl bg-[#071913]">
 <img
 src="/images/pharmacore-app-mockup.png"
 alt={isBn ? 'PharmaCore ফার্মেসি অ্যাপ মকআপ' : 'PharmaCore Pharmacy App Mockup'}
 className="w-full h-auto block object-cover"
 loading="lazy"
 />
 </div>
 </div>
 </div>
 </div>
 </section>
 </RevealSection>

 {/* Section: Trusted by Bangladesh Pharmacies */}
 <RevealSection delay={50}>
 <section className="px-4 sm:px-6 lg:px-8 xl:px-10 py-12 sm:py-14 border-t border-slate-200 max-w-7xl 2xl:max-w-[1440px] mx-auto">
 <div className="text-center max-w-2xl mx-auto mb-8">
 <span className="text-[#0E5F3F] text-xs font-bold tracking-wider block mb-1">
 {isBn ? 'ফার্মেসি মালিকদের অভিজ্ঞতা' : 'Customer Stories'}
 </span>
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
 {isBn ? 'বাংলাদেশের ফার্মেসিগুলো যেভাবে PharmaCore ব্যবহার করছে' : 'Built for Real Pharmacies Across Bangladesh'}
 </h2>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 xl:gap-6">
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
 className="rounded-xl bg-[#F4F8F6] p-5 border border-[#0E5F3F]/[0.07] flex flex-col justify-between transition-colors duration-200 hover:bg-[#EDF5F1] hover:border-[#0E5F3F]/20"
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
 <section id="faq" className="px-4 sm:px-6 lg:px-8 xl:px-10 py-12 sm:py-14 border-t border-slate-200 max-w-7xl 2xl:max-w-[1440px] mx-auto scroll-mt-14">
 <div className="max-w-4xl mx-auto">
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
 className="rounded-xl bg-[#F4F8F6] border border-[#0E5F3F]/[0.07] overflow-hidden transition-colors duration-200 hover:border-[#0E5F3F]/20"
 >
 <button
 type="button"
 onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
 className="w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer hover:text-[#0E5F3F] transition-colors"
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
 </div>
 </section>


 </RevealSection>

 {/* Bottom Call to Action Card Banner */}
 <RevealSection delay={50}>
 <section className="px-4 sm:px-6 lg:px-8 xl:px-10 py-12 sm:py-14 max-w-7xl 2xl:max-w-[1440px] mx-auto">
 <div className="rounded-2xl bg-[#E8F3ED] border border-[#0E5F3F]/15 p-8 sm:p-12 text-center relative overflow-hidden">
 <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
 {isBn ? 'আজই আপনার নিজস্ব ফার্মেসি চালু করুন' : 'Launch Your Real Pharmacy Today'}
 </h2>
 <p className="text-slate-500 text-xs sm:text-sm mb-6">
 {isBn ? '১৪ দিনের ফ্রি ট্রায়াল। কোনো কার্ড লাগবে না।' : '14-day free trial. No credit card required.'}
 </p>

 <div className="flex flex-wrap items-center justify-center gap-3">
 <Link
 href={route('register', { plan: 'starter' })}
 className="h-11 px-6 rounded-[2px] bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
 >
 <span>🚀</span>
 <span>{isBn ? 'ব্যবসা নিবন্ধন ও ফ্রি ট্রায়াল' : 'Register Business & Start Free Trial'}</span>
 </Link>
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
 <footer className="border-t border-slate-200 py-8 px-4 sm:px-6 lg:px-8 xl:px-10 max-w-7xl 2xl:max-w-[1440px] mx-auto text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
 <div>
 {isBn
 ? '© ২০২৬ PharmaCore SaaS | সর্বস্বত্ব সংরক্ষিত।'
 : '© 2026 PharmaCore SaaS | All rights reserved.'}
 </div>
 <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium">
 <a href="#tour"className="hover:text-slate-700 transition-colors">
 {isBn ? 'মূল ওয়ার্কফ্লো' : 'Workflows'}
 </a>
 <a href="#plans"className="hover:text-slate-700 transition-colors">
 {isBn ? 'প্ল্যান ও দাম' : 'Plans & Pricing'}
 </a>
 <Link
 href={route('workspace.signin')}
 className="hover:text-slate-700 transition-colors cursor-pointer"
 >
 {isBn ? 'সাইন ইন' : 'Sign In'}
 </Link>
 </div>
 </footer>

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
 <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[5px] border border-slate-200 bg-white p-5 sm:p-6 shadow-xl">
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

 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
