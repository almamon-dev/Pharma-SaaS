import React, { useState } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import {
 Building2,
 Check,
 Eye,
 EyeOff,
 Globe,
 Lock,
 Mail,
 Phone,
 User,
 X,
} from 'lucide-react';
import { AuthLayout } from '@/Layouts/AuthLayout';
import { Input } from '@/Components/ui/Input';
import { Button } from '@/Components/ui/Button';
import { SharedPageProps } from '@/types';

function slugifySubdomain(value: string): string {
 return value
 .toLowerCase()
 .trim()
 .replace(/[^a-z0-9]+/g, '-')
 .replace(/^-+|-+$/g, '');
}

interface RegisterProps {
 initialPlan?: {
 key: string;
 name: string;
 name_bn?: string | null;
 trial_days: number;
 monthly_price?: number | string;
 } | null;
 initialQuotation?: {
 quotation_number: string;
 title: string;
 plan_name: string;
 billing_cycle: string;
 base_price: number;
 discount_percent: number;
 yearly_free_months: number;
 final_price: number;
 currency_code: string;
 prospect_name?: string | null;
 prospect_email?: string | null;
 prospect_phone?: string | null;
 valid_until?: string | null;
 } | null;
}

export default function Register({ initialPlan, initialQuotation }: RegisterProps) {
 const { tenancy } = usePage<SharedPageProps>().props;
 const baseDomain = tenancy?.baseDomain ?? 'localhost';
 const [showPassword, setShowPassword] = useState(false);
 const [showConfirm, setShowConfirm] = useState(false);
 const [domainCustomized, setDomainCustomized] = useState(false);

 // Read plan query param if available
 const searchParams =
 typeof window !== 'undefined'
 ? new URLSearchParams(window.location.search)
 : null;
 const planFromUrl = searchParams?.get('plan');
 const selectedPlanKey = initialPlan?.key ?? planFromUrl ?? '';

 const { data, setData, post, processing, errors } = useForm({
 business_name: '',
 domain: '',
 name: initialQuotation?.prospect_name ?? '',
 email: initialQuotation?.prospect_email ?? '',
 phone: initialQuotation?.prospect_phone ?? '',
 password: '',
 password_confirmation: '',
 plan: selectedPlanKey,
 quotation: initialQuotation?.quotation_number ?? '',
 website_url: '',
 });

 const handleBusinessNameChange = (value: string) => {
 if (!domainCustomized) {
 setData((prev) => ({
 ...prev,
 business_name: value,
 domain: slugifySubdomain(value),
 }));
 return;
 }
 setData('business_name', value);
 };

 const handleDomainChange = (value: string) => {
 setDomainCustomized(value.trim() !== '');
 setData('domain', value);
 };

 const handleSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 const postUrl = data.plan
 ? `${route('register')}?plan=${encodeURIComponent(data.plan)}`
 : route('register');
 post(postUrl);
 };

 const passwordChecks = [
 { label: 'At least 8 characters', met: data.password.length >= 8 },
 { label: 'Uppercase letter (A-Z)', met: /[A-Z]/.test(data.password) },
 { label: 'Lowercase letter (a-z)', met: /[a-z]/.test(data.password) },
 { label: 'At least one number (0-9)', met: /\d/.test(data.password) },
 ];
 const hasConfirmTyped = data.password_confirmation.length > 0;
 const passwordsMatch = hasConfirmTyped && data.password === data.password_confirmation;
 const passwordMismatch = hasConfirmTyped && data.password !== data.password_confirmation;

 return (
 <AuthLayout
 title="Create Your Workspace"
 subtitle={
 selectedPlanKey
 ? `Register to begin your ${initialPlan?.trial_days ?? 14}-day free trial on the ${initialPlan?.name ?? selectedPlanKey.toUpperCase()} plan. No payment required today.`
 :"Enter your business details and administrator credentials. You will select a subscription plan on the next step."
 }
 badge="Pharmacy Onboarding"
 size="md"
 highlights={[
 'Step 1 — Register your business & workspace subdomain',
 `Step 2 — ${initialPlan?.trial_days ?? 14}-Day Free Trial activated with zero card requirement`,
 'Step 3 — Operate on your isolated domain with Branches, POS & Staff RBAC',
 ]}
 >
 <form onSubmit={handleSubmit} className="space-y-4">
 {initialQuotation && (
 <div className="rounded-[3px] border border-[#0E5F3F]/30 bg-[#EAF5F0] p-3.5 text-xs space-y-1">
 <div className="flex items-center justify-between gap-2">
 <span className="font-mono font-bold text-[#0E5F3F]">
 {initialQuotation.quotation_number}
 </span>
 {initialQuotation.discount_percent > 0 && (
 <span className="rounded-[2px] bg-[#0E5F3F] px-1.5 py-0.5 text-[10px] font-bold text-white">
 {initialQuotation.discount_percent}% OFF
 </span>
 )}
 </div>
 <p className="font-bold text-slate-900">
 {initialQuotation.title} ({initialQuotation.plan_name})
 </p>
 <p className="text-slate-700 tabular-nums">
 Quoted: <strong>৳{Math.round(initialQuotation.final_price).toLocaleString('en-US')}</strong> / {initialQuotation.billing_cycle}
 {initialQuotation.valid_until ? ` · Valid until ${initialQuotation.valid_until}` : ''}
 </p>
 <p className="text-[11px] text-slate-600">
 Register below to attach this custom offer directly to your Business Owner account.
 </p>
 </div>
 )}
 {selectedPlanKey && (
 <div className="rounded-[2px] border border-orange-200 dark:border-orange-500/30 bg-orange-50/80 dark:bg-[#1f1917] p-3 text-xs flex items-center justify-between gap-2 shadow-none">
 <div className="flex items-center gap-2.5">
 <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0E5F3F] text-white text-[10px] font-bold shrink-0">
 ✓
 </span>
 <div>
 <p className="font-bold text-slate-900 dark:text-slate-100 tracking-wider text-[11px]">
 {initialPlan?.name ?? selectedPlanKey} Plan — {initialPlan?.trial_days ?? 14} দিনের ফ্রি ট্রায়াল
 </p>
 <p className="text-[11px] text-slate-500 dark:text-slate-400">
 কোনো ক্রেডিট কার্ড লাগবে না। সাথে সাথে সব ফিচার আনলক হবে।
 </p>
 </div>
 </div>
 <span className="tabular-nums font-bold text-[#0E5F3F] text-xs shrink-0">৳0 / {initialPlan?.trial_days ?? 14} দিন</span>
 </div>
 )}
 <input
 type="hidden"
 name="website_url"
 value={data.website_url}
 readOnly
 />
 <Input
 label="Business Name"
 required
 placeholder="MedCore Pharmacy Ltd."
 value={data.business_name}
 onChange={(e) => handleBusinessNameChange(e.target.value)}
 error={errors.business_name}
 icon={<Building2 className="h-3.5 w-3.5"/>}
 />

 <Input
 label="Subdomain"
 placeholder="medcore"
 value={data.domain}
 onChange={(e) => handleDomainChange(e.target.value)}
 error={errors.domain}
 icon={<Globe className="h-3.5 w-3.5"/>}
 />

 <Input
 label="Full Name"
 required
 placeholder="Enter your full name"
 value={data.name}
 onChange={(e) => setData('name', e.target.value)}
 error={errors.name}
 icon={<User className="h-3.5 w-3.5"/>}
 />

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <Input
 label="Email"
 type="email"
 required
 placeholder="you@pharmacy.com"
 value={data.email}
 onChange={(e) => setData('email', e.target.value)}
 error={errors.email}
 icon={<Mail className="h-3.5 w-3.5"/>}
 />
 <Input
 label="Phone"
 placeholder="+880 1700-000000"
 value={data.phone}
 onChange={(e) => setData('phone', e.target.value)}
 error={errors.phone}
 icon={<Phone className="h-3.5 w-3.5"/>}
 />
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <Input
 label="Password"
 type={showPassword ? 'text' : 'password'}
 required
 placeholder="Minimum 8 characters"
 value={data.password}
 onChange={(e) => setData('password', e.target.value)}
 error={errors.password}
 icon={<Lock className="h-3.5 w-3.5"/>}
 rightIcon={
 <button
 type="button"
 onClick={() =>
 setShowPassword((prev) => !prev)
 }
 className="text-slate-400 hover:text-slate-600 focus:outline-none"
 aria-label="Toggle password visibility"
 >
 {showPassword ? (
 <EyeOff className="h-3.5 w-3.5"/>
 ) : (
 <Eye className="h-3.5 w-3.5"/>
 )}
 </button>
 }
 />
 <Input
 label="Confirm Password"
 type={showConfirm ? 'text' : 'password'}
 required
 placeholder="Confirm your password"
 value={data.password_confirmation}
 onChange={(e) =>
 setData('password_confirmation', e.target.value)
 }
 error={
 errors.password_confirmation ??
 (passwordMismatch ? 'Passwords do not match.' : undefined)
 }
 icon={<Lock className="h-3.5 w-3.5"/>}
 rightIcon={
 <button
 type="button"
 onClick={() =>
 setShowConfirm((prev) => !prev)
 }
 className="text-slate-400 hover:text-slate-600 focus:outline-none"
 aria-label="Toggle confirmation password visibility"
 >
 {showConfirm ? (
 <EyeOff className="h-3.5 w-3.5"/>
 ) : (
 <Eye className="h-3.5 w-3.5"/>
 )}
 </button>
 }
 />
 </div>

 <div className="rounded-[2px] border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2.5 space-y-1.5">
 <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
 <span>Password Requirements</span>
 {hasConfirmTyped && (
 <span
 className={`inline-flex items-center gap-1 ${
 passwordsMatch
 ? 'text-[#0E5F3F] dark:text-emerald-400'
 : 'text-rose-600 dark:text-rose-400'
 }`}
 >
 {passwordsMatch ? (
 <>
 <Check className="h-3 w-3" />
 Passwords match
 </>
 ) : (
 <>
 <X className="h-3 w-3" />
 Passwords do not match
 </>
 )}
 </span>
 )}
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
 {passwordChecks.map((rule) => (
 <div
 key={rule.label}
 className={`flex items-center gap-1.5 text-[11px] transition-colors ${
 rule.met
 ? 'text-[#0E5F3F] dark:text-emerald-400 font-medium'
 : 'text-slate-500 dark:text-slate-400'
 }`}
 >
 {rule.met ? (
 <Check className="h-3 w-3 shrink-0 text-[#0E5F3F] dark:text-emerald-400" />
 ) : (
 <span className="h-3 w-3 shrink-0 inline-flex items-center justify-center">
 <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
 </span>
 )}
 <span>{rule.label}</span>
 </div>
 ))}
 </div>
 </div>

 <Button
 type="submit"
 variant="primary"
 size="lg"
 fullWidth
 isLoading={processing}
 className="h-10 font-semibold mt-1"
 >
 Continue to Plans
 </Button>
 </form>

 <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs text-slate-500 dark:text-slate-400">
 <span>Already have a workspace?</span>
 <a
 href={
 tenancy?.adminLoginUrl ??
 `http://admin.${baseDomain}:8001/login`
 }
 className="font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0E5F3F] transition-colors"
 >
 Platform Owner Login
 </a>
 </div>
 </AuthLayout>
 );
}
