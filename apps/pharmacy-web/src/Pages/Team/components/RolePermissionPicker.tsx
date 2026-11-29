import React, { useMemo, useState } from 'react';
import { CheckSquare, Search, Square } from 'lucide-react';

export interface PermissionCatalogItem {
    key: string;
    name: string;
    module: string;
    action: string;
    description: string;
    is_sensitive: boolean;
    requires_feature: string | null;
    supports_scope: boolean;
}

interface RolePermissionPickerProps {
    permissionsCatalog: Record<string, PermissionCatalogItem[]>;
    selectedPermissions: string[];
    scopes: Record<string, string>;
    onChange: (permissions: string[], scopes: Record<string, string>) => void;
}

const formatModuleTitle = (moduleName: string): string =>
    moduleName
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());

export const RolePermissionPicker: React.FC<RolePermissionPickerProps> = ({
    permissionsCatalog,
    selectedPermissions,
    scopes,
    onChange,
}) => {
    const [searchQuery, setSearchQuery] = useState('');

    const allPermissions = useMemo(
        () => Object.values(permissionsCatalog).flat(),
        [permissionsCatalog]
    );

    const selectedSet = useMemo(
        () => new Set(selectedPermissions),
        [selectedPermissions]
    );

    const filteredModules = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return Object.entries(permissionsCatalog)
            .map(([moduleName, items]) => {
                if (!q) return [moduleName, items] as const;
                const moduleMatches = moduleName.toLowerCase().includes(q);
                const matchedItems = moduleMatches
                    ? items
                    : items.filter(
                          (item) =>
                              item.key.toLowerCase().includes(q) ||
                              item.name.toLowerCase().includes(q)
                      );
                return [moduleName, matchedItems] as const;
            })
            .filter(([, items]) => items.length > 0);
    }, [permissionsCatalog, searchQuery]);

    const allSelected =
        allPermissions.length > 0 &&
        allPermissions.every((perm) => selectedSet.has(perm.key));

    const handleToggleAll = (selectAll: boolean) => {
        if (!selectAll) {
            onChange([], {});
            return;
        }
        const nextScopes = { ...scopes };
        const nextKeys = allPermissions.map((perm) => {
            if (!nextScopes[perm.key]) {
                nextScopes[perm.key] = 'all';
            }
            return perm.key;
        });
        onChange(nextKeys, nextScopes);
    };

    const handleToggleModule = (items: PermissionCatalogItem[], selectModule: boolean) => {
        const nextSet = new Set(selectedPermissions);
        const nextScopes = { ...scopes };
        items.forEach((perm) => {
            if (selectModule) {
                nextSet.add(perm.key);
                if (!nextScopes[perm.key]) {
                    nextScopes[perm.key] = 'all';
                }
            } else {
                nextSet.delete(perm.key);
            }
        });
        onChange(Array.from(nextSet), nextScopes);
    };

    const handleToggleSingle = (permKey: string, checked: boolean) => {
        const nextSet = new Set(selectedPermissions);
        const nextScopes = { ...scopes };
        if (checked) {
            nextSet.add(permKey);
            if (!nextScopes[permKey]) {
                nextScopes[permKey] = 'all';
            }
        } else {
            nextSet.delete(permKey);
        }
        onChange(Array.from(nextSet), nextScopes);
    };

    return (
        <div className="space-y-2">
            {/* Compact Search & Global Select Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/60 px-2.5 py-1.5">
                <div className="relative flex-1 min-w-[180px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search permission or module..."
                        className="w-full h-7 pl-7 pr-2.5 rounded-[2px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151921] text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0E5F3F]"
                    />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 h-7 inline-flex items-center rounded-[2px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151921] text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                        {selectedPermissions.length}/{allPermissions.length}
                    </span>

                    <button
                        type="button"
                        onClick={() => handleToggleAll(!allSelected)}
                        className={`h-7 px-2.5 rounded-[2px] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            allSelected
                                ? 'border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20'
                                : 'bg-[#0E5F3F] text-white hover:bg-[#0b4d33]'
                        }`}
                    >
                        {allSelected ? (
                            <>
                                <Square className="w-3 h-3" />
                                Clear All
                            </>
                        ) : (
                            <>
                                <CheckSquare className="w-3 h-3" />
                                Select All
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Compact Module-Grouped List */}
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {filteredModules.length === 0 ? (
                    <div className="rounded-[2px] border border-slate-200 dark:border-slate-700/80 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
                        No permissions matched "{searchQuery}".
                    </div>
                ) : (
                    filteredModules.map(([moduleName, items]) => {
                        const selectedInModule = items.filter((item) =>
                            selectedSet.has(item.key)
                        ).length;
                        const allInModuleSelected =
                            items.length > 0 && selectedInModule === items.length;

                        return (
                            <div
                                key={moduleName}
                                className="rounded-[2px] border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1b2028] overflow-hidden"
                            >
                                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-50/90 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-700/80">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={allInModuleSelected}
                                            onChange={(e) =>
                                                handleToggleModule(items, e.target.checked)
                                            }
                                            className="w-3.5 h-3.5 accent-[#0E5F3F] cursor-pointer"
                                        />
                                        <span className="text-[11.5px] font-bold text-[#0E5F3F] dark:text-emerald-400">
                                            {formatModuleTitle(moduleName)}
                                        </span>
                                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                                            ({selectedInModule}/{items.length})
                                        </span>
                                    </label>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleToggleModule(items, !allInModuleSelected)
                                        }
                                        className="text-[11px] font-semibold text-[#0E5F3F] dark:text-emerald-400 hover:underline cursor-pointer"
                                    >
                                        {allInModuleSelected ? 'Clear' : 'Select Module'}
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 p-2">
                                    {items.map((perm) => {
                                        const checked = selectedSet.has(perm.key);
                                        const scope = scopes[perm.key] ?? 'all';

                                        return (
                                            <div
                                                key={perm.key}
                                                title={perm.description || perm.key}
                                                className={`flex items-center justify-between gap-1.5 rounded-[2px] border px-2 py-1 text-[11.5px] transition-colors ${
                                                    checked
                                                        ? 'border-[#0E5F3F]/40 bg-[#EAF5F0]/60 dark:bg-[#0E5F3F]/15 text-slate-900 dark:text-slate-100'
                                                        : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151921] text-slate-700 dark:text-slate-300'
                                                }`}
                                            >
                                                <label className="flex items-center gap-1.5 cursor-pointer flex-1 min-w-0">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={(e) =>
                                                            handleToggleSingle(
                                                                perm.key,
                                                                e.target.checked
                                                            )
                                                        }
                                                        className="w-3.5 h-3.5 accent-[#0E5F3F] shrink-0 cursor-pointer"
                                                    />
                                                    <span className="truncate font-medium">
                                                        {perm.name || perm.key}
                                                    </span>
                                                </label>

                                                {checked && perm.supports_scope && (
                                                    <select
                                                        value={scope}
                                                        onChange={(e) =>
                                                            onChange(selectedPermissions, {
                                                                ...scopes,
                                                                [perm.key]: e.target.value,
                                                            })
                                                        }
                                                        className="h-5 shrink-0 rounded-[2px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1 text-[10px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                                                    >
                                                        <option value="all">all</option>
                                                        <option value="branch">branch</option>
                                                        <option value="own">own</option>
                                                    </select>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};
