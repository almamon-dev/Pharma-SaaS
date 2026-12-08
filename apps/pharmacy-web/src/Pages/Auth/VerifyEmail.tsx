import React from 'react';
import { router } from '@inertiajs/react';
import { CheckCircle2, LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { AuthLayout } from '@/Layouts/AuthLayout';
import { Button } from '@/Components/ui/Button';

interface VerifyEmailProps {
    email: string;
    status?: string | null;
}

export default function VerifyEmail({ email, status }: VerifyEmailProps) {
    const [resending, setResending] = React.useState(false);

    const handleResend = () => {
        setResending(true);
        router.post(
            route('verification.send'),
            {},
            {
                preserveScroll: true,
                onFinish: () => setResending(false),
            }
        );
    };

    return (
        <AuthLayout
            title="Verify Your Email"
            subtitle="We sent a verification link to your email address. Click the link in your inbox to verify and activate your workspace."
            badge="Email Verification"
            highlights={[
                'Open your inbox and find the PharmaCore email',
                'Click the Verify Email Address link inside',
                'Automatic confirmation email & workspace activation',
            ]}
        >
            <div className="space-y-5">
                <div className="flex items-start gap-3 rounded-[4px] bg-[#EAF5F0] dark:bg-[#0E5F3F]/15 p-3.5 text-xs text-[#0E5F3F] dark:text-emerald-300">
                    <MailCheck className="h-5 w-5 shrink-0 mt-0.5" />
                    <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                            Verification link sent to {email}
                        </p>
                        <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                            আপনার ইমেইলে পাঠানো <strong>Verify Email Address</strong> লিংকে ক্লিক করুন। ইমেইল ভেরিফাই হওয়ার সাথে সাথেই একটি কনফার্মেশন ইমেইল যাবে এবং আপনার ওয়ার্কস্পেস চালু হবে।
                        </p>
                    </div>
                </div>

                {status === 'verification-link-sent' && (
                    <div className="flex items-center gap-2 rounded-[4px] bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                            A fresh verification link has been sent to{' '}
                            <strong>{email}</strong>.
                        </span>
                    </div>
                )}

                <Button
                    type="button"
                    onClick={handleResend}
                    disabled={resending}
                    className="w-full h-10 bg-[#5CB85C] hover:bg-[#449D44] border-[#4CAE4C] text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2"
                >
                    <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
                    {resending ? 'Sending Verification Link...' : 'Resend Verification Email'}
                </Button>

                <div className="flex items-center justify-end pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                    <button
                        type="button"
                        onClick={() => router.post(route('logout'))}
                        className="inline-flex items-center gap-1.5 font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                    </button>
                </div>
            </div>
        </AuthLayout>
    );
}
