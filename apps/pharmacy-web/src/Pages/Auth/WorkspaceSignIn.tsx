import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, Building2 } from 'lucide-react';
import { AuthLayout } from '@/Layouts/AuthLayout';
import { Input } from '@/Components/ui/Input';
import { Button } from '@/Components/ui/Button';

export default function WorkspaceSignIn() {
    const [subdomain, setSubdomain] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = subdomain.trim();
        if (!trimmed) {
            setError('Enter your workspace subdomain (e.g. your-pharmacy).');
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const lookupUrl = `${route('workspace.lookup')}?subdomain=${encodeURIComponent(trimmed)}`;
            const response = await fetch(lookupUrl, {
                headers: { Accept: 'application/json' },
            });
            const payload = await response.json().catch(() => ({}));

            if (!response.ok || !payload?.url) {
                setError(
                    payload?.message ||
                        'No active pharmacy workspace found for this subdomain.'
                );
                return;
            }

            window.location.href = payload.url;
        } catch {
            setError('Could not reach workspace lookup. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Sign In to Your Workspace"
            subtitle="Each pharmacy uses its dedicated workspace subdomain portal."
            badge="Workspace Sign In"
            size="md"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                    label="Workspace Subdomain"
                    type="text"
                    required
                    autoFocus
                    placeholder="your-pharmacy"
                    value={subdomain}
                    onChange={(e) => {
                        setSubdomain(e.target.value);
                        setError(null);
                    }}
                    error={error ?? undefined}
                    icon={<Building2 className="h-3.5 w-3.5" />}
                    className="focus:border-[#CCCCCC]"
                />

                <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    isLoading={loading}
                    className="h-10 font-semibold"
                >
                    <span className="inline-flex items-center gap-1.5">
                        <span>Continue to Sign In</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                </Button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
                New pharmacy?{' '}
                <Link
                    href={route('register')}
                    className="font-semibold text-[#0E5F3F] hover:text-[#0A4D33] transition-colors"
                >
                    Start your 14-day free trial
                </Link>
            </p>
        </AuthLayout>
    );
}

