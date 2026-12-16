import React, { useMemo, useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import {
 AlertTriangle,
 Edit,
 Eye,
 GitBranch,
 History,
 Key,
 PauseCircle,
 PlayCircle,
 Plus,
 Shield,
 ShieldAlert,
 ShieldCheck,
 SlidersHorizontal,
 Trash2,
 UserPlus,
 Users,
 X,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { StatusDot } from '@/Components/ui/StatusDot';
import { Button } from '@/Components/ui/Button';
import { Input } from '@/Components/ui/Input';
import { Select } from '@/Components/ui/Select';
import { BrtaField, BrtaFormGrid, BrtaFormModal, BrtaOptionItem, BrtaOptionStrip, brtaInputClass } from '@/Components/ui/BrtaForm';
import { DataTable, Column, EmptyState, TableActionMenu } from '@/Components/tables';
import { PermissionCatalogItem, RolePermissionPicker } from './components/RolePermissionPicker';
import { UserPermissionsInspectModal } from './components/UserPermissionsInspectModal';

interface UserOverride {
 id: number;
 permission_key: string;
 effect: 'allow' | 'deny';
 scope?: string | null;
 expires_at?: string | null;
 reason?: string | null;
 is_expired: boolean;
}

interface TeamMember {
 id: number;
 user_id: number;
 tenant_id: number;
 name: string;
 email: string;
 phone?: string | null;
 role_id: number | null;
 role_name: string;
 role_slug: string;
 branch_id: number | null;
 branch_name?: string | null;
 branch_code?: string | null;
 branch_ids: number[];
 access_all_branches: boolean;
 has_pin: boolean;
 is_active: boolean;
 is_owner: boolean;
 joined_at: string;
 overrides: UserOverride[];
}

interface RoleItem {
 id: number;
 name: string;
 slug: string;
 description: string;
 is_system: boolean;
 is_locked: boolean;
 is_active: boolean;
 sort: number;
 permissions: Record<string, string>; // permission_key => scope ('all', 'branch', 'own')
 limits: Record<string, number | null>;
}

interface BranchItem {
 id: number;
 tenant_id: number;
 name: string;
 code: string;
}

interface AuditLogItem {
 id: number;
 action: string;
 description: string;
 user_id?: number | null;
 created_at: string;
}

interface TeamProps {
 members: TeamMember[];
 roles: RoleItem[];
 permissionsCatalog: Record<string, PermissionCatalogItem[]>;
 branches: BranchItem[];
 activityLog: AuditLogItem[];
 currentTenantId: number;
 isOwner: boolean;
 isSimpleMode?: boolean;
 simpleDisabledPermissions?: string[];
 simpleDisabledRoleSlugs?: string[];
 canManageRoles: boolean;
 activeBranchId?: number | null;
 currentTab?: 'users' | 'matrix' | 'activity';
}

export default function TeamIndex({
 members,
 roles,
 permissionsCatalog,
 branches = [],
 activityLog,
 canManageRoles,
 activeBranchId,
 currentTab,
 isSimpleMode = false,
 simpleDisabledPermissions = [],
 simpleDisabledRoleSlugs = [],
}: TeamProps) {
 const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
 const tabFromUrl = (currentTab || searchParams?.get('tab')) as 'users' | 'matrix' | 'activity';
 const [activeTab, setActiveTab] = useState<'users' | 'matrix' | 'activity'>(() =>
 tabFromUrl === 'matrix' ? 'matrix' : tabFromUrl === 'activity' ? 'activity' : 'users'
 );
 const [selectedBranchId, setSelectedBranchId] = useState<number | 'all'>('all');
 const [showAddModal, setShowAddModal] = useState(false);
 const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
 const [inspectingUser, setInspectingUser] = useState<TeamMember | null>(null);
 const [pinModalUser, setPinModalUser] = useState<TeamMember | null>(null);
 const [overrideModalUser, setOverrideModalUser] = useState<TeamMember | null>(null);
 const [editingRoleLimits, setEditingRoleLimits] = useState<RoleItem | null>(null);
 const [editingRolePermissions, setEditingRolePermissions] = useState<RoleItem | null>(null);
 const [showNewRoleModal, setShowNewRoleModal] = useState(false);

 const defaultBranchId = activeBranchId ?? branches[0]?.id ?? '';

 const disabledPermSet = useMemo(() => new Set(isSimpleMode ? simpleDisabledPermissions : []), [isSimpleMode, simpleDisabledPermissions]);
 const disabledRoleSlugSet = useMemo(() => new Set(isSimpleMode ? simpleDisabledRoleSlugs : []), [isSimpleMode, simpleDisabledRoleSlugs]);

 const visibleRoles = useMemo(
 () => (isSimpleMode ? roles.filter((r) => !disabledRoleSlugSet.has(r.slug)) : roles),
 [roles, isSimpleMode, disabledRoleSlugSet]
 );

 const visiblePermissionsCatalog = useMemo(() => {
 const filtered: Record<string, PermissionCatalogItem[]> = {};
 for (const [mod, items] of Object.entries(permissionsCatalog)) {
 if (!mod) continue;
 const activeItems = items.filter(
 (p) => Boolean(p.key) && (!isSimpleMode || !disabledPermSet.has(p.key))
 );
 if (activeItems.length > 0) {
 filtered[mod] = activeItems;
 }
 }
 return filtered;
 }, [permissionsCatalog, isSimpleMode, disabledPermSet]);

 const defaultRoleId = roles.find((r) => !r.is_locked && r.is_active && !disabledRoleSlugSet.has(r.slug))?.id
 ?? roles.find((r) => !r.is_locked && r.is_active)?.id
 ?? roles[0]?.id
 ?? '';

 // Add User Form
 const addForm = useForm({
 name: '',
 email: '',
 phone: '',
 role_id: defaultRoleId,
 branch_id: defaultBranchId as number | string,
 branch_ids: defaultBranchId ? [Number(defaultBranchId)] : ([] as number[]),
 access_all_branches: false,
 manager_pin: '',
 password: '',
 });

 // Edit Member Form
 const editForm = useForm({
 role_id: 0,
 branch_id: '' as number | string,
 branch_ids: [] as number[],
 access_all_branches: false,
 is_active: true,
 manager_pin: '',
 });

 // PIN Form
 const pinForm = useForm({
 pin: '',
 });

 // Override Form
 const overrideForm = useForm({
 permission_key: '',
 effect: 'allow' as 'allow' | 'deny',
 scope: 'all',
 expires_at: '',
 reason: '',
 });

 // Limits Form
 const limitsForm = useForm({
 discount_percent: '' as string | number,
 max_refund_amount: '' as string | number,
 max_void_amount: '' as string | number,
 max_voucher_amount: '' as string | number,
 max_stock_adjust_value: '' as string | number,
 backdate_hours: '' as string | number,
 void_window_hours: '' as string | number,
 });

 // New Role Form
 const newRoleForm = useForm({
 name: '',
 description: '',
 permissions: [] as string[],
 scopes: {} as Record<string, string>,
 });

 // Role Permissions Form
 const rolePermissionsForm = useForm({
 permissions: [] as string[],
 scopes: {} as Record<string, string>,
 });

 const openAddModal = (presetBranchId?: number) => {
 const targetBranchId =
 presetBranchId ??
 (selectedBranchId !== 'all'
 ? selectedBranchId
 : activeBranchId ?? branches[0]?.id ?? '');
 addForm.setData((prev) => ({
 ...prev,
 branch_id: targetBranchId,
 branch_ids: targetBranchId ? [Number(targetBranchId)] : [],
 }));
 setShowAddModal(true);
 };

 const openEdit = (member: TeamMember) => {
 setEditingMember(member);
 const primaryId = member.branch_id ?? member.branch_ids[0] ?? branches[0]?.id ?? '';
 editForm.setData({
 role_id: member.role_id ?? roles[0]?.id ?? 0,
 branch_id: primaryId,
 branch_ids: member.branch_ids.length > 0 ? member.branch_ids : (primaryId ? [Number(primaryId)] : []),
 access_all_branches: member.access_all_branches,
 is_active: member.is_active,
 manager_pin: '',
 });
 };

 const filteredMembers = useMemo(() => {
 if (selectedBranchId === 'all') {
 return members;
 }
 return members.filter((m) => {
 if (m.access_all_branches) return true;
 if (m.branch_id === selectedBranchId) return true;
 if (m.branch_ids && m.branch_ids.includes(selectedBranchId)) return true;
 return false;
 });
 }, [members, selectedBranchId]);

 const branchCounts = useMemo(() => {
 const counts: Record<number | string, number> = { all: members.length };
 branches.forEach((b) => {
 counts[b.id] = members.filter(
 (m) => m.access_all_branches || m.branch_id === b.id || (m.branch_ids && m.branch_ids.includes(b.id))
 ).length;
 });
 return counts;
 }, [members, branches]);

 const openLimitsEditor = (role: RoleItem) => {
 setEditingRoleLimits(role);
 limitsForm.setData({
 discount_percent: role.limits['discount_percent'] ?? '',
 max_refund_amount: role.limits['max_refund_amount'] ?? '',
 max_void_amount: role.limits['max_void_amount'] ?? '',
 max_voucher_amount: role.limits['max_voucher_amount'] ?? '',
 max_stock_adjust_value: role.limits['max_stock_adjust_value'] ?? '',
 backdate_hours: role.limits['backdate_hours'] ?? '',
 void_window_hours: role.limits['void_window_hours'] ?? '',
 });
 };

 const handleAddUser = (e: React.FormEvent) => {
 e.preventDefault();
 addForm.post(route('team.store'), {
 preserveScroll: true,
 onSuccess: (page) => {
 const flashError = (page.props as { flash?: { error?: string } })?.flash?.error;
 if (!flashError) {
 addForm.reset();
 setShowAddModal(false);
 }
 },
 });
 };

 const handleUpdateMember = (e: React.FormEvent) => {
 e.preventDefault();
 if (!editingMember) return;
 editForm.put(route('team.memberships.update', editingMember.id), {
 preserveScroll: true,
 onSuccess: () => setEditingMember(null),
 });
 };

 const handleSetPin = (e: React.FormEvent) => {
 e.preventDefault();
 if (!pinModalUser) return;
 pinForm.post(route('team.users.pin', pinModalUser.user_id), {
 preserveScroll: true,
 onSuccess: () => {
 pinForm.reset();
 setPinModalUser(null);
 },
 });
 };

 const handleSaveOverride = (e: React.FormEvent) => {
 e.preventDefault();
 if (!overrideModalUser) return;
 overrideForm.post(route('team.users.overrides.store', overrideModalUser.user_id), {
 preserveScroll: true,
 onSuccess: () => {
 overrideForm.reset();
 setOverrideModalUser(null);
 },
 });
 };

 const handleDeleteOverride = (overrideId: number) => {
 if (!confirm('Are you sure you want to remove this permission override?')) return;
 router.delete(route('team.overrides.delete', overrideId), { preserveScroll: true });
 };

 const handleSaveLimits = (e: React.FormEvent) => {
 e.preventDefault();
 if (!editingRoleLimits) return;
 limitsForm.put(route('team.roles.limits.update', editingRoleLimits.id), {
 preserveScroll: true,
 onSuccess: () => setEditingRoleLimits(null),
 });
 };

 const handleCreateRole = (e: React.FormEvent) => {
 e.preventDefault();
 newRoleForm.post(route('team.roles.store'), {
 preserveScroll: true,
 onSuccess: () => {
 newRoleForm.reset();
 setShowNewRoleModal(false);
 },
 });
 };

 const openPermissionsEditor = (role: RoleItem) => {
 setEditingRolePermissions(role);
 const filteredPerms = Object.keys(role.permissions).filter(
 (key) => !isSimpleMode || !disabledPermSet.has(key)
 );
 const filteredScopes: Record<string, string> = {};
 for (const key of filteredPerms) {
 filteredScopes[key] = role.permissions[key];
 }
 rolePermissionsForm.setData({
 permissions: filteredPerms,
 scopes: filteredScopes,
 });
 };

 const handleSaveRolePermissions = (e: React.FormEvent) => {
 e.preventDefault();
 if (!editingRolePermissions) return;
 rolePermissionsForm.put(route('team.roles.permissions.update', editingRolePermissions.id), {
 preserveScroll: true,
 onSuccess: () => setEditingRolePermissions(null),
 });
 };

 const handleDeleteCustomRole = (role: RoleItem) => {
 if (!confirm(`Are you sure you want to delete role "${role.name}"?`)) return;
 router.delete(route('team.roles.delete', role.id), { preserveScroll: true });
 };

 const handleToggleRole = (role: RoleItem) => {
 router.patch(route('team.roles.toggle', role.id), {}, { preserveScroll: true });
 };

 const userColumns: Column<TeamMember>[] = useMemo(
 () => [
 {
 id: 'name',
 label: 'Employee',
 sortable: true,
 render: (row) => (
 <div className="flex items-center gap-2.5">
 <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAF5F0]0/10 text-[#0E5F3F] text-xs font-bold border border-[#0E5F3F]/25">
 {row.name.slice(0, 2).toUpperCase()}
 </div>
 <div>
 <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
 <span>{row.name}</span>
 {row.is_owner && (
 <span className="text-[10px] px-1.5 py-0.2 rounded-[2px] font-bold bg-[#0E5F3F]/10 text-[#0E5F3F] border border-[#0E5F3F]/30">
 Owner
 </span>
 )}
 </div>
 <div className="text-[11px] text-slate-400">{row.email}</div>
 </div>
 </div>
 ),
 },
 {
 id: 'role_name',
 label: 'System Role',
 sortable: true,
 render: (row) => (
 <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
 <Shield className="w-3.5 h-3.5 text-orange-500"/>
 {row.role_name && row.role_name !== 'No Role'
 ? row.role_name
 : row.is_owner
 ? 'Pharmacy Admin (Owner)'
 : 'Staff'}
 </span>
 ),
 },
 {
 id: 'branches',
 label: 'Assigned Branch',
 render: (row) => (
 <div className="text-xs space-y-0.5">
 <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
 <GitBranch className="w-3 h-3 text-[#0E5F3F] shrink-0"/>
 {row.branch_name ? (
 <span>
 {row.branch_name}{' '}
 {row.branch_code && (
 <span className="text-[10px] text-slate-400 tabular-nums">
 ({row.branch_code})
 </span>
 )}
 </span>
 ) : row.access_all_branches ? (
 <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
 All Branches
 </span>
 ) : (
 <span className="text-slate-400">Head Office</span>
 )}
 </div>
 {row.access_all_branches ? (
 <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
 Full Central Access
 </div>
 ) : row.branch_ids.length > 1 ? (
 <div className="text-[10px] text-slate-400">
 +{row.branch_ids.length - 1} roaming branch(es)
 </div>
 ) : null}
 </div>
 ),
 },
 {
 id: 'security',
 label: 'Security & PIN',
 render: (row) => (
 <div className="flex items-center gap-1.5 text-xs">
 {row.has_pin ? (
 <span className="text-emerald-500 flex items-center gap-1">
 <Key className="w-3 h-3"/> PIN active
 </span>
 ) : (
 <span className="text-slate-400 flex items-center gap-1">
 <Key className="w-3 h-3"/> No PIN
 </span>
 )}
 {row.overrides.length > 0 && (
 <span className="px-1.5 py-0.2 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-[2px] text-[10px] font-bold">
 {row.overrides.length} override(s)
 </span>
 )}
 </div>
 ),
 },
 {
 id: 'is_active',
 label: 'Status',
 render: (row) => (
 <StatusDot variant={row.is_active ? 'emerald' : 'slate'}>
 {row.is_active ? 'Active' : 'Suspended'}
 </StatusDot>
 ),
 },
 ],
 [roles]
 );

 const headerConfig = {
 users: {
 title: 'Staff Directory',
 subtitle: 'Active pharmacy staff accounts and branch assignments.',
 icon: Users,
 actions: (
 <Button
 size="sm"
 onClick={() => openAddModal()}
 className="bg-[#5CB85C] hover:bg-[#449D44] border border-[#4CAE4C] text-white gap-1.5 text-xs shadow-xs cursor-pointer"
 >
 <UserPlus className="w-3.5 h-3.5"/>
 Add Employee
 </Button>
 ),
 },
 matrix: {
 title: 'Roles & Permissions',
 subtitle: 'Access permissions, discount caps and supervisor limits.',
 icon: Shield,
 actions: canManageRoles ? (
 <Button
 variant="secondary"
 size="sm"
 onClick={() => setShowNewRoleModal(true)}
 className="gap-1.5 text-xs cursor-pointer"
 >
 <Plus className="w-3.5 h-3.5"/>
 Custom Role
 </Button>
 ) : null,
 },
 activity: {
 title: 'Activity & Audit Log',
 subtitle: 'Security audit logs for role changes and overrides.',
 icon: History,
 actions: null,
 },
 };

 const currentHeader = headerConfig[activeTab] || headerConfig.users;

 return (
 <AppLayout
 title={currentHeader.title}
 subtitle={currentHeader.subtitle}
 icon={currentHeader.icon}
 actions={currentHeader.actions}
 >
 <div className="space-y-4 w-full pb-12">
 {/* Access Control Underline Tabs */}
 <div className="flex flex-wrap items-center gap-6 border-b border-[#E2E8F0] dark:border-slate-800" role="tablist">
 {[
 { id: 'users' as const, label: 'Users', count: members.length, icon: Users },
 { id: 'matrix' as const, label: 'Role & Permissions', count: roles.length, icon: ShieldCheck },
 { id: 'activity' as const, label: 'Audit Log', count: activityLog.length, icon: History },
 ].map((tab) => {
 const Icon = tab.icon;
 const isActive = activeTab === tab.id;
 return (
 <button
 key={tab.id}
 type="button"
 role="tab"
 aria-selected={isActive}
 onClick={() => setActiveTab(tab.id)}
 className={`inline-flex items-center gap-1.5 pb-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap -mb-px ${
 isActive
 ? 'border-[#0E5F3F] text-[#0E5F3F] dark:border-emerald-400 dark:text-emerald-400'
 : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
 }`}
 >
 <Icon className="h-3.5 w-3.5" />
 <span>{tab.label}</span>
 <span
 className={`px-1.5 py-0.2 rounded-full text-[10.5px] tabular-nums font-bold ${
 isActive
 ? 'bg-[#EAF5F0] text-[#0E5F3F] dark:bg-emerald-950/60 dark:text-emerald-300'
 : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
 }`}
 >
 {tab.count}
 </span>
 </button>
 );
 })}
 </div>

 {/* Tab 1: Users */}
 {activeTab === 'users' && (
 <div className="bg-white dark:bg-[#1e2329] rounded-[4px] overflow-hidden shadow-none">
 <DataTable
 columns={userColumns}
 data={filteredMembers}
 actions={(row) => (
 <TableActionMenu
 items={[
 {
 key: 'inspect',
 label: 'Inspect Permissions',
 icon: <Eye className="h-3.5 w-3.5" />,
 onClick: () => setInspectingUser(row),
 },
 {
 key: 'pin',
 label: 'Set Manager PIN',
 icon: <Key className="h-3.5 w-3.5" />,
 onClick: () => {
 setPinModalUser(row);
 pinForm.reset();
 },
 },
 {
 key: 'override',
 label: 'Permission Override',
 icon: <ShieldAlert className="h-3.5 w-3.5" />,
 onClick: () => {
 setOverrideModalUser(row);
 overrideForm.reset();
 },
 },
 {
 key: 'edit',
 label: 'Edit Role & Branches',
 icon: <Edit className="h-3.5 w-3.5" />,
 onClick: () => openEdit(row),
 },
 ]}
 />
 )}
 filterContent={
 branches.length > 0 ? (
 <div className="flex flex-wrap items-center gap-1.5 text-xs">
 <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center gap-1.5">
 <GitBranch className="w-3.5 h-3.5 text-[#0E5F3F]"/>
 Branch:
 </span>
 <button
 type="button"
 onClick={() => setSelectedBranchId('all')}
 className={`px-2.5 py-1 rounded-[2px] font-medium transition cursor-pointer flex items-center gap-1.5 ${
 selectedBranchId === 'all'
 ? 'bg-[#0E5F3F] text-white font-semibold'
 : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
 }`}
 >
 <span>All Branches</span>
 <span className="text-[10px] opacity-80 tabular-nums">
 ({branchCounts['all'] ?? members.length})
 </span>
 </button>
 {branches.map((b) => (
 <button
 key={b.id}
 type="button"
 onClick={() => setSelectedBranchId(b.id)}
 className={`px-2.5 py-1 rounded-[2px] font-medium transition cursor-pointer flex items-center gap-1.5 ${
 selectedBranchId === b.id
 ? 'bg-[#0E5F3F] text-white font-semibold'
 : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
 }`}
 >
 <span>{b.name}</span>
 <span className="text-[10px] opacity-80 tabular-nums">
 ({branchCounts[b.id] ?? 0})
 </span>
 </button>
 ))}
 </div>
 ) : undefined
 }
 emptyState={
 <EmptyState
 icon={Users}
 title="No employees found"
 description={
 selectedBranchId === 'all'
 ? 'No team members have been added to this pharmacy yet.'
 : 'No employees assigned to the selected branch.'
 }
 />
 }
 />
 </div>
 )}

 {/* Tab 2: Roles Matrix */}
 {activeTab === 'matrix' && (
 <div className="space-y-4">
 {isSimpleMode && (
 <div className="rounded-[2px] border border-amber-300 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
 <div>
 <strong className="font-bold">Small Pharmacy (Simple Mode) Active:</strong>{' '}
 Enterprise roles (Branch Manager, Pharmacist, Salesman, Cashier) and multi-branch, counter shift, and advanced accounting permissions are hidden and disabled.
 </div>
 <a
 href={route('settings.business')}
 className="shrink-0 font-bold text-[#0E5F3F] dark:text-emerald-400 hover:underline"
 >
 Switch Mode in Business Settings →
 </a>
 </div>
 )}
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
 {visibleRoles.map((r) => {
 const visiblePermCount = Object.keys(r.permissions).filter(
 (key) => !isSimpleMode || !disabledPermSet.has(key)
 ).length;
 return (
 <div
 key={r.id}
 className={`bg-white dark:bg-[#1e2329] rounded-[4px] p-3.5 flex flex-col justify-between shadow-none transition-colors ${!r.is_active ? 'opacity-70 bg-slate-50/70 dark:bg-slate-900/40' : ''}`}
 >
 <div>
 <div className="flex items-center justify-between mb-2">
 <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5 truncate">
 <Shield className="w-4 h-4 text-[#0E5F3F] shrink-0"/>
 <span className="truncate">{r.name}</span>
 </span>
 {r.is_locked ? (
 <span className="text-[10px] bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 px-1.5 py-0.5 rounded-[2px] font-bold">
 Locked
 </span>
 ) : !r.is_active ? (
 <span className="text-[10px] bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20 px-1.5 py-0.5 rounded-[2px] font-bold">
 Paused
 </span>
 ) : (
 <span className="text-[10px] bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 px-1.5 py-0.5 rounded-[2px] font-bold">
 {r.is_system ? 'System' : 'Custom'}
 </span>
 )}
 </div>
 <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
 {r.description}
 </p>

 {/* Limits Preview */}
 <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800/80 rounded-[2px] p-2.5 text-[11px] space-y-1 mb-3">
 <div className="flex justify-between">
 <span className="text-slate-500 dark:text-slate-400">Discount Cap:</span>
 <span className="tabular-nums font-bold text-slate-900 dark:text-slate-100">
 {r.limits['discount_percent'] !== null && r.limits['discount_percent'] !== undefined
 ? `${r.limits['discount_percent']}%`
 : 'Unlimited'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-slate-500 dark:text-slate-400">Max Refund:</span>
 <span className="tabular-nums font-bold text-slate-900 dark:text-slate-100">
 {r.limits['max_refund_amount'] !== null && r.limits['max_refund_amount'] !== undefined
 ? `৳${r.limits['max_refund_amount']}`
 : 'Unlimited'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-slate-500 dark:text-slate-400">Void Window:</span>
 <span className="tabular-nums font-bold text-slate-900 dark:text-slate-100">
 {r.limits['void_window_hours'] !== null && r.limits['void_window_hours'] !== undefined
 ? `${r.limits['void_window_hours']} hrs`
 : 'Unlimited'}
 </span>
 </div>
 </div>
 </div>

 <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/80 pt-2.5">
 <span className="tabular-nums">{visiblePermCount} permissions</span>
 {!r.is_locked && canManageRoles && (
 <div className="flex items-center gap-1.5">
 <button
 type="button"
 onClick={() => openPermissionsEditor(r)}
 className="h-6 px-2 text-[11px] font-medium rounded-[2px] border border-[#0E5F3F]/30 bg-[#0E5F3F]/10 text-[#0E5F3F] dark:text-emerald-300 hover:bg-[#0E5F3F]/20 inline-flex items-center gap-1 transition-colors cursor-pointer"
 >
 <ShieldCheck className="w-3 h-3"/>
 Permissions
 </button>
 <button
 type="button"
 onClick={() => openLimitsEditor(r)}
 className="h-6 px-2 text-[11px] font-medium rounded-[2px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
 >
 <SlidersHorizontal className="w-3 h-3"/>
 Limits
 </button>
 <button
 type="button"
 onClick={() => handleToggleRole(r)}
 title={r.is_active ? 'Pause role (save as draft)' : 'Activate role'}
 className={`h-6 px-2 text-[11px] font-medium rounded-[2px] border inline-flex items-center gap-1 transition-colors cursor-pointer ${
 r.is_active
 ? 'border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-500/10 hover:bg-amber-100'
 : 'border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-500/10 hover:bg-emerald-100'
 }`}
 >
 {r.is_active ? <PauseCircle className="w-3 h-3"/> : <PlayCircle className="w-3 h-3"/>}
 {r.is_active ? 'Pause' : 'Activate'}
 </button>
 {!r.is_system && (
 <button
 type="button"
 onClick={() => handleDeleteCustomRole(r)}
 title="Delete custom role"
 className="h-6 w-6 rounded-[2px] border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 inline-flex items-center justify-center transition-colors cursor-pointer"
 >
 <Trash2 className="w-3 h-3"/>
 </button>
 )}
 </div>
 )}
 </div>
 </div>
 );
 })}
 </div>

 {/* Full Permissions Breakdown Table */}
 <div className="bg-white dark:bg-[#1e2329] rounded-[4px] p-4 sm:p-5 shadow-none">
 <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
 <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400"/>
 Master RBAC Permissions Matrix
 </h2>
 <div className="overflow-x-auto">
 <table className="w-full text-xs text-left">
 <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
 <tr>
 <th className="py-2.5 px-3">Permission Group / Action</th>
 <th className="py-2.5 px-3">Feature Req.</th>
 {visibleRoles.map((r) => (
 <th key={r.id} className="py-2.5 px-2 text-center text-slate-800 dark:text-slate-200">
 {r.name}
 </th>
 ))}
 </tr>
 </thead>
 <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
 {Object.entries(visiblePermissionsCatalog).map(([moduleName, items]) => (
 <React.Fragment key={moduleName}>
 <tr className="bg-slate-100/70 dark:bg-slate-800/40">
 <td
 colSpan={2 + visibleRoles.length}
 className="py-1.5 px-3 font-bold text-[#ea580c] dark:text-[#0E5F3F] tracking-wider text-[11px]"
 >
 {moduleName}
 </td>
 </tr>
 {items.map((perm) => (
 <tr key={perm.key} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30">
 <td className="py-2 px-3">
 <div className="flex items-center gap-1.5">
 {perm.is_sensitive && (
 <span title="Sensitive permission - audited">
 <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0"/>
 </span>
 )}
 <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-200">
 {perm.key}
 </span>
 </div>
 <div className="text-[11px] text-slate-500 dark:text-slate-400">
 {perm.description}
 </div>
 </td>
 <td className="py-2 px-3 text-slate-500 dark:text-slate-400 tabular-nums text-[11px]">
 {perm.requires_feature ? (
 <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-[2px] text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-slate-700/60">
 {perm.requires_feature}
 </span>
 ) : (
 '—'
 )}
 </td>
 {visibleRoles.map((r) => {
 const scope = r.permissions[perm.key];
 return (
 <td key={r.id} className="py-2 px-2 text-center">
 {scope ? (
 <span
 className={`inline-block px-1.5 py-0.5 rounded-[2px] tabular-nums text-[10px] font-bold ${
 scope === 'all'
 ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
 : scope === 'branch'
 ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30'
 : 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/30'
 }`}
 >
 {scope}
 </span>
 ) : (
 <span className="text-slate-300 dark:text-slate-600">—</span>
 )}
 </td>
 );
 })}
 </tr>
 ))}
 </React.Fragment>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 </div>
 )}

 {/* Tab 3: Activity Log */}
 {activeTab === 'activity' && (
 <div className="bg-white dark:bg-[#1e2329] rounded-[4px] p-4 sm:p-5 shadow-none">
 <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
 <History className="w-4 h-4 sm:w-5 sm:h-5 text-[#0E5F3F]"/>
 RBAC & Staff Activity Audit Trail
 </h2>
 {activityLog.length === 0 ? (
 <p className="text-slate-500 dark:text-slate-400 text-xs">No administrative actions logged yet.</p>
 ) : (
 <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
 {activityLog.map((log) => (
 <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
 <div>
 <span className="tabular-nums text-[#ea580c] dark:text-orange-400 font-semibold mr-2">
 [{log.action}]
 </span>
 <span className="text-slate-700 dark:text-slate-200">{log.description}</span>
 </div>
 <div className="text-slate-400 dark:text-slate-500 text-[11px] shrink-0 ml-4 tabular-nums">
 {new Date(log.created_at).toLocaleString()}
 </div>
 </div>
 ))}
 </div>
 )}
 </div>
 )}
 </div>

 {/* Modal: Add Employee */}
 <BrtaFormModal
 open={showAddModal}
 onClose={() => setShowAddModal(false)}
 onSubmit={handleAddUser}
 title="Onboard New Employee"
 icon={<UserPlus className="w-4 h-4"/>}
 maxWidth="3xl"
 footerProps={{
 cancelLabel: 'Cancel',
 submitLabel: 'Onboard Employee',
 submitting: addForm.processing,
 }}
 >
 {Object.keys(addForm.errors).length > 0 && (
 <div className="p-2.5 rounded-[2px] border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-[12px] text-rose-700 dark:text-rose-300 space-y-0.5">
 {Object.values(addForm.errors).map((err, idx) => (
 <div key={idx}>{err}</div>
 ))}
 </div>
 )}
 <BrtaFormGrid>
 <BrtaField label="Full Name" required error={addForm.errors.name}>
 <input
 value={addForm.data.name}
 onChange={(e) => addForm.setData('name', e.target.value)}
 placeholder="e.g. Tareq Hasan"
 required
 className={brtaInputClass}
 />
 </BrtaField>
 <BrtaField label="Email" required error={addForm.errors.email}>
 <input
 type="email"
 value={addForm.data.email}
 onChange={(e) => addForm.setData('email', e.target.value)}
 placeholder="tareq@pharma.com"
 required
 className={brtaInputClass}
 />
 </BrtaField>
 <BrtaField label="Phone" error={addForm.errors.phone}>
 <input
 value={addForm.data.phone}
 onChange={(e) => addForm.setData('phone', e.target.value)}
 placeholder="017XXXXXXXX"
 className={brtaInputClass}
 />
 </BrtaField>
 <BrtaField label="Assign Role" required error={addForm.errors.role_id}>
 <Select
 value={String(addForm.data.role_id)}
 onChange={(e) => addForm.setData('role_id', Number(e.target.value))}
 >
 {visibleRoles.filter((r) => !r.is_locked && r.is_active).map((r) => (
 <option key={r.id} value={String(r.id)}>
 {r.name}
 </option>
 ))}
 </Select>
 </BrtaField>
 <BrtaField label="Primary Branch" required error={addForm.errors.branch_id} hint="Default operational branch for shifts & transactions.">
 <Select
 value={String(addForm.data.branch_id)}
 onChange={(e) => {
 const newId = Number(e.target.value);
 addForm.setData((prev) => ({
 ...prev,
 branch_id: newId,
 branch_ids: prev.branch_ids.includes(newId)
 ? prev.branch_ids
 : [...prev.branch_ids, newId],
 }));
 }}
 required
 >
 <option value="" disabled>Select Primary Branch</option>
 {branches.map((b) => (
 <option key={b.id} value={String(b.id)}>
 {b.name} ({b.code})
 </option>
 ))}
 </Select>
 </BrtaField>
 <BrtaField label="Manager PIN" error={addForm.errors.manager_pin}>
 <input
 type="password"
 maxLength={4}
 value={addForm.data.manager_pin}
 onChange={(e) => addForm.setData('manager_pin', e.target.value)}
 placeholder="Optional 4-digit PIN"
 className={brtaInputClass}
 />
 </BrtaField>
 <BrtaField label="Initial Password" error={addForm.errors.password} hint="Minimum 8 characters if set; leave blank for default.">
 <input
 type="password"
 value={addForm.data.password}
 onChange={(e) => addForm.setData('password', e.target.value)}
 placeholder="Default: PharmaStaff@2026"
 className={brtaInputClass}
 />
 </BrtaField>
 </BrtaFormGrid>
 <BrtaField label="Branch Access" alignTop>
 <BrtaOptionStrip>
 <BrtaOptionItem>
 <input
 type="checkbox"
 checked={addForm.data.access_all_branches}
 onChange={(e) => addForm.setData('access_all_branches', e.target.checked)}
 className="accent-[#337AB7]"
 />
 <span className="text-[#0E5F3F] dark:text-emerald-400">All Branches (Roaming)</span>
 </BrtaOptionItem>
 {!addForm.data.access_all_branches &&
 branches.map((b) => {
 const isPrimary = Number(addForm.data.branch_id) === b.id;
 return (
 <BrtaOptionItem key={b.id}>
 <input
 type="checkbox"
 disabled={isPrimary}
 checked={isPrimary || addForm.data.branch_ids.includes(b.id)}
 onChange={(e) => {
 const cur = addForm.data.branch_ids;
 addForm.setData(
 'branch_ids',
 e.target.checked ? [...cur, b.id] : cur.filter((id) => id !== b.id)
 );
 }}
 className="accent-[#337AB7]"
 />
 <span>{b.name}</span>
 </BrtaOptionItem>
 );
 })}
 </BrtaOptionStrip>
 </BrtaField>
 </BrtaFormModal>

 {/* Modal: Edit Member */}
 <BrtaFormModal
 open={Boolean(editingMember)}
 onClose={() => setEditingMember(null)}
 onSubmit={handleUpdateMember}
 title={editingMember ? `Edit Employee: ${editingMember.name}` : 'Edit Employee'}
 icon={<Edit className="w-4 h-4"/>}
 maxWidth="3xl"
 footerProps={{
 cancelLabel: 'Cancel',
 submitLabel: 'Save Changes',
 submitting: editForm.processing,
 }}
 >
 <BrtaFormGrid>
 <BrtaField label="System Role" required>
 <Select
 value={String(editForm.data.role_id)}
 onChange={(e) => editForm.setData('role_id', Number(e.target.value))}
 >
 {roles
 .filter((r) => (!disabledRoleSlugSet.has(r.slug) && r.is_active) || r.id === editForm.data.role_id)
 .map((r) => (
 <option key={r.id} value={String(r.id)}>
 {r.name}
 {!r.is_active || (isSimpleMode && disabledRoleSlugSet.has(r.slug)) ? ' (Inactive)' : ''}
 </option>
 ))}
 </Select>
 </BrtaField>
 <BrtaField label="Primary Branch" required>
 <Select
 value={String(editForm.data.branch_id)}
 onChange={(e) => {
 const newId = Number(e.target.value);
 editForm.setData((prev) => ({
 ...prev,
 branch_id: newId,
 branch_ids: prev.branch_ids.includes(newId)
 ? prev.branch_ids
 : [...prev.branch_ids, newId],
 }));
 }}
 required
 >
 <option value="" disabled>Select Primary Branch</option>
 {branches.map((b) => (
 <option key={b.id} value={String(b.id)}>
 {b.name} ({b.code})
 </option>
 ))}
 </Select>
 </BrtaField>
 <BrtaField label="Account Status">
 <Select
 value={editForm.data.is_active ? '1' : '0'}
 onChange={(e) => editForm.setData('is_active', e.target.value === '1')}
 >
 <option value="1">Active</option>
 <option value="0">Suspended / Deactivated</option>
 </Select>
 </BrtaField>
 <BrtaField label="Manager PIN" hint="Leave blank to keep existing PIN.">
 <input
 type="password"
 maxLength={4}
 value={editForm.data.manager_pin}
 onChange={(e) => editForm.setData('manager_pin', e.target.value)}
 placeholder="New 4-digit PIN"
 className={brtaInputClass}
 />
 </BrtaField>
 </BrtaFormGrid>
 <BrtaField label="Branch Access" alignTop>
 <BrtaOptionStrip>
 <BrtaOptionItem>
 <input
 type="checkbox"
 checked={editForm.data.access_all_branches}
 onChange={(e) => editForm.setData('access_all_branches', e.target.checked)}
 className="accent-[#337AB7]"
 />
 <span className="text-[#0E5F3F] dark:text-emerald-400">All Branches (Roaming)</span>
 </BrtaOptionItem>
 {!editForm.data.access_all_branches &&
 branches.map((b) => {
 const isPrimary = Number(editForm.data.branch_id) === b.id;
 return (
 <BrtaOptionItem key={b.id}>
 <input
 type="checkbox"
 disabled={isPrimary}
 checked={isPrimary || editForm.data.branch_ids.includes(b.id)}
 onChange={(e) => {
 const cur = editForm.data.branch_ids;
 editForm.setData(
 'branch_ids',
 e.target.checked ? [...cur, b.id] : cur.filter((id) => id !== b.id)
 );
 }}
 className="accent-[#337AB7]"
 />
 <span>{b.name}</span>
 </BrtaOptionItem>
 );
 })}
 </BrtaOptionStrip>
 </BrtaField>
 </BrtaFormModal>

 {/* Modal: Set PIN */}
 <BrtaFormModal
 open={Boolean(pinModalUser)}
 onClose={() => setPinModalUser(null)}
 onSubmit={handleSetPin}
 title={pinModalUser ? `Manager PIN: ${pinModalUser.name}` : 'Manager PIN'}
 icon={<Key className="w-4 h-4"/>}
 maxWidth="xl"
 footerProps={{
 cancelLabel: 'Cancel',
 submitLabel: 'Save PIN',
 submitting: pinForm.processing,
 }}
 >
 <BrtaField
 label="4-Digit Security PIN"
 required
 hint="Used for inline cashier approvals (discounts over cap, below cost, void)."
 >
 <input
 type="password"
 maxLength={4}
 value={pinForm.data.pin}
 onChange={(e) => pinForm.setData('pin', e.target.value)}
 placeholder="4 digits"
 required
 className={`${brtaInputClass} font-mono`}
 />
 </BrtaField>
 </BrtaFormModal>

 {/* Modal: Role Limits Editor */}
 <BrtaFormModal
 open={Boolean(editingRoleLimits)}
 onClose={() => setEditingRoleLimits(null)}
 onSubmit={handleSaveLimits}
 title={editingRoleLimits ? `Operating Limits: ${editingRoleLimits.name}` : 'Operating Limits'}
 icon={<Shield className="w-4 h-4"/>}
 maxWidth="3xl"
 footerProps={{
 cancelLabel: 'Cancel',
 submitLabel: 'Save Role Limits',
 submitting: limitsForm.processing,
 }}
 >
 <BrtaFormGrid>
 <BrtaField label="Discount Cap (%)">
 <input
 type="number"
 step="0.1"
 value={limitsForm.data.discount_percent}
 onChange={(e) => limitsForm.setData('discount_percent', e.target.value)}
 placeholder="e.g. 10"
 className={`${brtaInputClass} font-mono`}
 />
 </BrtaField>
 <BrtaField label="Max Refund (৳)">
 <input
 type="number"
 step="0.01"
 value={limitsForm.data.max_refund_amount}
 onChange={(e) => limitsForm.setData('max_refund_amount', e.target.value)}
 placeholder="e.g. 2000"
 className={`${brtaInputClass} font-mono`}
 />
 </BrtaField>
 <BrtaField label="Max Void (৳)">
 <input
 type="number"
 step="0.01"
 value={limitsForm.data.max_void_amount}
 onChange={(e) => limitsForm.setData('max_void_amount', e.target.value)}
 placeholder="0 = not allowed"
 className={`${brtaInputClass} font-mono`}
 />
 </BrtaField>
 <BrtaField label="Void Window (Hrs)">
 <input
 type="number"
 step="0.5"
 value={limitsForm.data.void_window_hours}
 onChange={(e) => limitsForm.setData('void_window_hours', e.target.value)}
 placeholder="e.g. 2"
 className={`${brtaInputClass} font-mono`}
 />
 </BrtaField>
 <BrtaField label="Max Voucher (৳)">
 <input
 type="number"
 step="0.01"
 value={limitsForm.data.max_voucher_amount}
 onChange={(e) => limitsForm.setData('max_voucher_amount', e.target.value)}
 placeholder="e.g. 50000"
 className={`${brtaInputClass} font-mono`}
 />
 </BrtaField>
 <BrtaField label="Stock Adjust Cap (৳)">
 <input
 type="number"
 step="0.01"
 value={limitsForm.data.max_stock_adjust_value}
 onChange={(e) => limitsForm.setData('max_stock_adjust_value', e.target.value)}
 placeholder="e.g. 5000"
 className={`${brtaInputClass} font-mono`}
 />
 </BrtaField>
 </BrtaFormGrid>
 </BrtaFormModal>

 {/* Modal: Role Permissions Editor */}
 <BrtaFormModal
 open={Boolean(editingRolePermissions)}
 onClose={() => setEditingRolePermissions(null)}
 onSubmit={handleSaveRolePermissions}
 title={editingRolePermissions ? `Edit Permissions: ${editingRolePermissions.name}` : 'Edit Role Permissions'}
 icon={<ShieldCheck className="w-4 h-4"/>}
 maxWidth="3xl"
 footerProps={{
 cancelLabel: 'Cancel',
 submitLabel: `Save Permissions (${rolePermissionsForm.data.permissions.length})`,
 submitting: rolePermissionsForm.processing,
 }}
 >
 <RolePermissionPicker
 permissionsCatalog={visiblePermissionsCatalog}
 selectedPermissions={rolePermissionsForm.data.permissions}
 scopes={rolePermissionsForm.data.scopes}
 disabledKeys={isSimpleMode ? simpleDisabledPermissions : []}
 onChange={(permissions, scopes) =>
 rolePermissionsForm.setData({ permissions, scopes })
 }
 />
 </BrtaFormModal>

 {/* Modal: Custom Role */}
 <BrtaFormModal
 open={showNewRoleModal}
 onClose={() => setShowNewRoleModal(false)}
 onSubmit={handleCreateRole}
 title="Create Custom Role"
 icon={<Plus className="w-4 h-4"/>}
 maxWidth="3xl"
 footerProps={{
 cancelLabel: 'Cancel',
 submitLabel: `Create Role (${newRoleForm.data.permissions.length})`,
 submitting: newRoleForm.processing,
 }}
 >
 <div className="space-y-3">
 <BrtaFormGrid>
 <BrtaField label="Role Name" required>
 <input
 value={newRoleForm.data.name}
 onChange={(e) => newRoleForm.setData('name', e.target.value)}
 placeholder="e.g. Shift Supervisor"
 required
 className={brtaInputClass}
 />
 </BrtaField>
 <BrtaField label="Description">
 <input
 value={newRoleForm.data.description}
 onChange={(e) => newRoleForm.setData('description', e.target.value)}
 placeholder="Describe responsibilities"
 className={brtaInputClass}
 />
 </BrtaField>
 </BrtaFormGrid>

 <div className="space-y-1">
 <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
 Base Permissions <span className="text-rose-500">*</span>
 </label>
 <RolePermissionPicker
 permissionsCatalog={visiblePermissionsCatalog}
 selectedPermissions={newRoleForm.data.permissions}
 scopes={newRoleForm.data.scopes}
 disabledKeys={isSimpleMode ? simpleDisabledPermissions : []}
 onChange={(permissions, scopes) =>
 newRoleForm.setData({ ...newRoleForm.data, permissions, scopes })
 }
 />
 </div>
 </div>
 </BrtaFormModal>

 {/* Modal: User Permission Overrides */}
 {overrideModalUser && (
 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
 <div className="bg-white dark:bg-[#1e2329] border border-slate-200/90 dark:border-slate-800 rounded-[4px] max-w-lg w-full p-5 sm:p-6 text-slate-900 dark:text-slate-100 space-y-4 shadow-xl">
 <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
 <h3 className="font-bold text-base flex items-center gap-2 text-slate-900 dark:text-slate-100">
 <ShieldAlert className="w-5 h-5 text-purple-600 dark:text-purple-400"/>
 Permission Overrides: {overrideModalUser.name}
 </h3>
 <button
 type="button"
 onClick={() => setOverrideModalUser(null)}
 className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
 >
 <X className="w-5 h-5"/>
 </button>
 </div>

 {/* Existing overrides */}
 {overrideModalUser.overrides.length > 0 && (
 <div className="border border-slate-200 dark:border-slate-800 rounded-[2px] p-3 space-y-2 text-xs bg-slate-50/50 dark:bg-slate-900/30">
 <div className="font-semibold text-slate-700 dark:text-slate-300">Active Overrides:</div>
 {overrideModalUser.overrides.map((ov) => (
 <div key={ov.id} className="flex justify-between items-center bg-white dark:bg-slate-900/60 p-2 rounded-[2px] border border-slate-200/80 dark:border-slate-800">
 <div>
 <span className="tabular-nums text-purple-600 dark:text-purple-300 mr-2">{ov.permission_key}</span>
 <span
 className={`text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] ${
 ov.effect === 'allow'
 ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
 : 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30'
 }`}
 >
 {ov.effect.toUpperCase()}
 </span>
 {ov.reason && <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{ov.reason}</div>}
 </div>
 <button
 type="button"
 onClick={() => handleDeleteOverride(ov.id)}
 className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 p-1 cursor-pointer"
 >
 <Trash2 className="w-4 h-4"/>
 </button>
 </div>
 ))}
 </div>
 )}

 {/* Add new override */}
 <form onSubmit={handleSaveOverride} className="space-y-3 text-xs border-t border-slate-100 dark:border-slate-800 pt-3">
 <div className="font-semibold text-slate-700 dark:text-slate-300">Add New Override:</div>
 <div className="grid grid-cols-2 gap-3">
 <div>
 <label className="block text-slate-700 dark:text-slate-400 mb-1">Permission Key *</label>
 <Input
 value={overrideForm.data.permission_key}
 onChange={(e) => overrideForm.setData('permission_key', e.target.value)}
 placeholder="e.g. discount.manage"
 required
 />
 </div>
 <div>
 <label className="block text-slate-700 dark:text-slate-400 mb-1">Effect *</label>
 <Select
 value={overrideForm.data.effect}
 onChange={(e) => overrideForm.setData('effect', e.target.value as 'allow' | 'deny')}
 >
 <option value="allow">ALLOW (Grant permission)</option>
 <option value="deny">DENY (Explicitly block permission)</option>
 </Select>
 </div>
 </div>
 <div className="grid grid-cols-2 gap-3">
 <div>
 <label className="block text-slate-700 dark:text-slate-400 mb-1">Scope</label>
 <Select
 value={overrideForm.data.scope}
 onChange={(e) => overrideForm.setData('scope', String(e.target.value))}
 >
 <option value="all">All (Whole tenant)</option>
 <option value="branch">Branch (Assigned branches)</option>
 <option value="own">Own (Only own records)</option>
 </Select>
 </div>
 <div>
 <label className="block text-slate-700 dark:text-slate-400 mb-1">Reason</label>
 <Input
 value={overrideForm.data.reason}
 onChange={(e) => overrideForm.setData('reason', e.target.value)}
 placeholder="Reason for audit"
 />
 </div>
 </div>
 <div className="flex justify-end gap-2 pt-2">
 <Button type="button"variant="secondary"onClick={() => setOverrideModalUser(null)}>
 Close
 </Button>
 <Button type="submit"disabled={overrideForm.processing}>
 Save Override
 </Button>
 </div>
 </form>
 </div>
 </div>
 )}

 {/* Inspect User:"What can this user do?"Read-Only Preview */}
 {inspectingUser && (
 <UserPermissionsInspectModal
 user={inspectingUser}
 roles={roles}
 permissionsCatalog={visiblePermissionsCatalog}
 onClose={() => setInspectingUser(null)}
 />
 )}
 </AppLayout>
 );
}
