import { useMemo } from 'react';
import { Link } from '@inertiajs/react';
import { Building2, GitBranch, Settings, ShieldCheck, Users } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { StatusDot } from '@/Components/ui/StatusDot';
import { Badge } from '@/Components/ui/Badge';
import { DataTable, Column, EmptyState } from '@/Components/tables';

interface TenantRow {
    id: number;
    name: string;
    slug: string;
    owner_name: string;
    owner_email: string;
    city: string;
    branches_count: number;
    users_count: number;
    status: string;
    overrides_count: number;
}

interface AdminTenantsProps {
    tenants: TenantRow[];
}

export default function AdminTenants({ tenants }: AdminTenantsProps) {
    const columns: Column<TenantRow>[] = useMemo(
        () => [
            {
                id: 'name',
                label: 'Pharmacy / Business',
                sortable: true,
                render: (row) => (
                    <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 text-[13px]">
                            {row.name}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">{row.slug}</div>
                    </div>
                ),
            },
            {
                id: 'owner_name',
                label: 'Owner',
                sortable: true,
                render: (row) => (
                    <div>
                        <div className="text-[12px] text-slate-800 dark:text-slate-200 font-medium">
                            {row.owner_name}
                        </div>
                        <div className="text-[11px] text-slate-400">{row.owner_email}</div>
                    </div>
                ),
            },
            {
                id: 'city',
                label: 'City',
                render: (row) => (
                    <span className="text-[12px] text-slate-600 dark:text-slate-400">{row.city}</span>
                ),
            },
            {
                id: 'branches_count',
                label: 'Branches',
                className: 'text-center',
                render: (row) => (
                    <span className="inline-flex items-center gap-1 text-[12px] text-slate-700 dark:text-slate-300">
                        <GitBranch className="w-3 h-3 text-slate-400" />
                        {row.branches_count}
                    </span>
                ),
            },
            {
                id: 'users_count',
                label: 'Users',
                className: 'text-center',
                render: (row) => (
                    <span className="inline-flex items-center gap-1 text-[12px] text-slate-700 dark:text-slate-300">
                        <Users className="w-3 h-3 text-slate-400" />
                        {row.users_count}
                    </span>
                ),
            },
            {
                id: 'overrides_count',
                label: 'Overrides',
                className: 'text-center',
                render: (row) =>
                    row.overrides_count > 0 ? (
                        <Badge variant="amber" className="text-[10px] px-1.5 py-0.5">
                            {row.overrides_count} active
                        </Badge>
                    ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                    ),
            },
            {
                id: 'status',
                label: 'Status',
                render: (row) => (
                    <StatusDot
                        variant={row.status === 'active' ? 'emerald' : 'slate'}
                        className="capitalize text-[11px]"
                    >
                        {row.status}
                    </StatusDot>
                ),
            },
            {
                id: 'actions',
                label: '',
                className: 'text-right',
                render: (row) => (
                    <Link
                        href={route('admin.tenants.access', row.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0E5F3F] hover:underline whitespace-nowrap"
                    >
                        <Settings className="w-3 h-3" />
                        Feature Access
                    </Link>
                ),
            },
        ],
        [],
    );

    return (
        <AppLayout title="Tenant Registry">
            <div className="space-y-4">
                {/* Header */}
                <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#0E5F3F]" />
                    <h1 className="text-[15px] font-semibold text-slate-800 dark:text-slate-100">
                        Tenant Registry
                    </h1>
                    <span className="ml-auto text-[11px] text-slate-400">
                        {tenants.length} tenants
                    </span>
                </div>

                <DataTable
                    data={tenants}
                    columns={columns}
                    keyExtractor={(row) => row.id}
                    searchPlaceholder="Search tenants..."
                    emptyState={
                        <EmptyState
                            icon={ShieldCheck}
                            title="No tenants yet"
                            description="Registered pharmacies will appear here."
                        />
                    }
                />
            </div>
        </AppLayout>
    );
}
