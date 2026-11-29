import React, { useMemo, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { PermissionCatalogItem } from './RolePermissionPicker';

interface UserOverrideRef {
    id: number;
    permission_key: string;
    effect: 'allow' | 'deny';
    scope?: string | null;
    expires_at?: string | null;
    reason?: string | null;
    is_expired: boolean;
}

interface InspectUserRef {
    id: number;
    name: string;
    role_id: number | null;
    role_name: string;
    branch_name?: string | null;
    branch_ids: number[];
    access_all_branches: boolean;
    is_owner: boolean;
    overrides: UserOverrideRef[];
}

interface RoleRef {
    id: number;
    name: string;
    permissions: Record<string, string>;
}

interface UserPermissionsInspectModalProps {
    user: InspectUserRef;
    roles: RoleRef[];
    permissionsCatalog: Record<string, PermissionCatalogItem[]>;
    onClose: () => void;
}

export const UserPermissionsInspectModal: React.FC<UserPermissionsInspectModalProps> = ({
    user,
    roles,
    permissionsCatalog,
    onClose,
}) => {
    const [search, setSearch] = useState('');
    const [showAll, setShowAll] = useState(false);

    const roleModel = useMemo(
        () => roles.find((r) => r.id === user.role_id),
        [roles, user.role_id],
    );

    const { modules, allowedCount, totalCount } = useMemo(() => {
        const q = search.trim().toLowerCase();
        let allowed = 0;
        let total = 0;

        const mapped = Object.entries(permissionsCatalog)
            .map(([mod, items]) => {
                const resolved = items.map((p) => {
                    total++;
                    const override = user.overrides.find(
                        (ov) => ov.permission_key === p.key && !ov.is_expired,
                    );
                    let isAllowed = false;
                    let isDenied = false;
                    let source = '';
                    let scope = 'all';

                    if (override) {
                        isAllowed = override.effect === 'allow';
                        isDenied = override.effect === 'deny';
                        source = override.effect === 'allow' ? 'Allow Override' : 'Deny Override';
                        scope = override.scope || 'all';
                    } else if (user.is_owner) {
                        isAllowed = true;
                        source = 'Owner';
                    } else if (roleModel && roleModel.permissions[p.key]) {
                        isAllowed = true;
                        source = roleModel.name;
                        scope = roleModel.permissions[p.key];
                    }

                    if (isAllowed) allowed++;

                    return {
                        item: p,
                        isAllowed,
                        isDenied,
                        source,
                        scope,
                    };
                });

                const filtered = resolved.filter((entry) => {
                    if (!showAll && !entry.isAllowed && !entry.isDenied) return false;
                    if (!q) return true;
                    return (
                        entry.item.key.toLowerCase().includes(q) ||
                        (entry.item.name ?? '').toLowerCase().includes(q) ||
                        entry.item.description.toLowerCase().includes(q) ||
                        mod.toLowerCase().includes(q)
                    );
                });

                return { mod, items: filtered };
            })
            .filter((g) => g.items.length > 0);

        return { modules: mapped, allowedCount: allowed, totalCount: total };
    }, [permissionsCatalog, user, roleModel, search, showAll]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={onClose}
        >
            <div
                className="bg-white dark:bg-[#1e2329] border border-slate-200 dark:border-slate-800 rounded-[2px] max-w-2xl w-full text-slate-900 dark:text-slate-100 shadow-xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Compact Header */}
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                    <div className="min-w-0">
                        <h3 className="font-bold text-sm flex items-center gap-1.5 text-slate-900 dark:text-slate-100 truncate">
                            <Eye className="w-4 h-4 text-[#0E5F3F] shrink-0" />
                            <span>{user.name}</span>
                            <span className="text-[11px] font-normal text-slate-500">
                                · {user.role_name}
                            </span>
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {user.branch_name || 'Head Office'} ·{' '}
                            {user.access_all_branches
                                ? 'All Branches'
                                : `${user.branch_ids.length} Branch(es)`}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Compact Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="relative flex-1 min-w-[180px]">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search permissions..."
                            className="w-full h-7 pl-8 pr-2.5 text-xs rounded-[2px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0E5F3F]"
                        />
                    </div>

                    <div className="inline-flex rounded-[2px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => setShowAll(false)}
                            className={`px-2 py-0.5 text-[11px] font-medium rounded-[1px] cursor-pointer transition-colors ${
                                !showAll
                                    ? 'bg-white dark:bg-slate-700 text-[#0E5F3F] dark:text-emerald-300 shadow-2xs'
                                    : 'text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            Allowed ({allowedCount})
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowAll(true)}
                            className={`px-2 py-0.5 text-[11px] font-medium rounded-[1px] cursor-pointer transition-colors ${
                                showAll
                                    ? 'bg-white dark:bg-slate-700 text-[#0E5F3F] dark:text-emerald-300 shadow-2xs'
                                    : 'text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            All ({totalCount})
                        </button>
                    </div>
                </div>

                {/* Compact Scrollable Body */}
                <div className="p-3 max-h-72 overflow-y-auto space-y-2.5">
                    {modules.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                            No permissions match this filter.
                        </div>
                    ) : (
                        modules.map(({ mod, items }) => (
                            <div
                                key={mod}
                                className="border border-slate-200/80 dark:border-slate-800 rounded-[2px] overflow-hidden"
                            >
                                <div className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-[#0E5F3F] dark:text-emerald-400">
                                        {mod}
                                    </span>
                                    <span className="text-[10px] text-slate-400 tabular-nums">
                                        {items.length}
                                    </span>
                                </div>
                                <div className="p-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                                    {items.map(({ item, isAllowed, isDenied, source, scope }) => (
                                        <div
                                            key={item.key}
                                            title={`${item.key}${source ? ` (${source})` : ''} — ${item.description}`}
                                            className={`px-2 py-1 rounded-[2px] flex items-center justify-between gap-1.5 text-[11px] border ${
                                                isAllowed
                                                    ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/40 text-emerald-900 dark:text-emerald-200'
                                                    : isDenied
                                                      ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40 text-rose-800 dark:text-rose-300'
                                                      : 'bg-slate-50/60 dark:bg-slate-900/30 border-slate-200/60 dark:border-slate-800 text-slate-400'
                                            }`}
                                        >
                                            <span className="font-mono text-[10.5px] truncate">
                                                {item.key}
                                            </span>
                                            {isAllowed ? (
                                                <span className="text-[9.5px] font-bold text-[#0E5F3F] dark:text-emerald-400 shrink-0">
                                                    ✓ {scope}
                                                </span>
                                            ) : isDenied ? (
                                                <span className="text-[9.5px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                                                    ✗ deny
                                                </span>
                                            ) : (
                                                <span className="text-[10px] text-slate-300 dark:text-slate-600 shrink-0">
                                                    —
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Compact Footer */}
                <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                        {allowedCount} of {totalCount} permissions active
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-3 py-1 rounded-[2px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer font-medium"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};
