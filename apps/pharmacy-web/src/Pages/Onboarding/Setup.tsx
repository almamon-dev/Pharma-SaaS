import { Head, usePage } from '@inertiajs/react';
import { BrtaOnboardingPortal } from '@/Components/BrtaOnboardingPortal';
import { SharedPageProps } from '@/types';

interface OnboardingSetupProps {
    tenantName?: string;
    initialMode?: 'standard' | 'simple';
    initialLicenseNumber?: string | null;
    initialCity?: string | null;
    initialAlertDays?: string;
}

export default function OnboardingSetup({
    tenantName,
    initialMode = 'standard',
    initialLicenseNumber,
    initialCity,
    initialAlertDays = '30',
}: OnboardingSetupProps) {
    const { auth } = usePage<SharedPageProps>().props;

    return (
        <>
            <Head title="Workspace Setup" />
            <BrtaOnboardingPortal
                tenantName={tenantName}
                ownerName={auth?.user?.name}
                initialMode={initialMode}
                initialLicenseNumber={initialLicenseNumber}
                initialCity={initialCity}
                initialAlertDays={initialAlertDays}
            />
        </>
    );
}

