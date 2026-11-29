import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Clock, Plus, Settings2, Trash2 } from 'lucide-react';
import {
    BrtaField,
    BrtaFormModal,
    brtaInputClass,
} from '@/Components/ui/BrtaForm';
import type { ShiftDefinition, ShiftManagementConfig } from '@/types';

interface ShiftSettingsModalProps {
    open: boolean;
    config: ShiftManagementConfig;
    currency: string;
    onClose: () => void;
}

export function ShiftSettingsModal({
    open,
    config,
    currency,
    onClose,
}: ShiftSettingsModalProps) {
    const [shifts, setShifts] = useState<ShiftDefinition[]>(() =>
        config.shifts.map((s) => ({ ...s }))
    );
    const [defaultOpeningFloat, setDefaultOpeningFloat] = useState<string>(
        String(config.default_opening_float ?? 2000)
    );
    const [autoDetectShift, setAutoDetectShift] = useState<boolean>(
        config.auto_detect_shift ?? true
    );
    const [discrepancyThreshold, setDiscrepancyThreshold] = useState<string>(
        String(config.discrepancy_alert_threshold ?? 50)
    );
    const [requireNote, setRequireNote] = useState<boolean>(
        config.require_note_on_discrepancy ?? true
    );
    const [submitting, setSubmitting] = useState(false);

    if (!open) return null;

    const addShift = () => {
        const idx = shifts.length + 1;
        setShifts((prev) => [
            ...prev,
            {
                key: `shift_${idx}`,
                label_en: `Shift ${idx}`,
                label_bn: `শিফট ${idx}`,
                start_time: '09:00',
                end_time: '17:00',
                default_float: Number(defaultOpeningFloat) || 2000,
                is_active: true,
            },
        ]);
    };

    const updateRow = (
        index: number,
        field: keyof ShiftDefinition,
        value: string | number | boolean
    ) => {
        setShifts((prev) =>
            prev.map((row, idx) =>
                idx === index ? { ...row, [field]: value } : row
            )
        );
    };

    const removeRow = (index: number) => {
        if (shifts.length <= 1) return;
        setShifts((prev) => prev.filter((_, idx) => idx !== index));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        const cleanedShifts = shifts.map((s) => ({
            ...s,
            key:
                s.key
                    .toLowerCase()
                    .replace(/[^a-z0-9_]+/g, '_')
                    .replace(/^_+|_+$/g, '') || 'shift',
            default_float: Math.max(0, Number(s.default_float) || 0),
        }));

        router.put(
            route('counters.shift-settings.update'),
            {
                shifts: cleanedShifts,
                default_opening_float: Math.max(
                    0,
                    Number(defaultOpeningFloat) || 0
                ),
                auto_detect_shift: autoDetectShift,
                discrepancy_alert_threshold: Math.max(
                    0,
                    Number(discrepancyThreshold) || 0
                ),
                require_note_on_discrepancy: requireNote,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSubmitting(false);
                    onClose();
                },
                onError: (errs) => {
                    setSubmitting(false);
                    const first = Object.values(errs)[0];
                    alert(
                        typeof first === 'string'
                            ? first
                            : 'Failed to save shift configuration.'
                    );
                },
            }
        );
    };

    return (
        <BrtaFormModal
            open={open}
            onClose={onClose}
            onSubmit={handleSubmit}
            title="Dynamic Shift Schedules & Drawer Rules"
            subtitle="Super Admin configuration synced live across all branches, Counter POS & My Shift stations"
            icon={<Settings2 className="h-4 w-4" />}
            maxWidth="4xl"
            footerProps={{
                cancelLabel: 'Cancel',
                submitLabel: 'Save Shift Rules',
                submitting,
            }}
        >
            <div className="space-y-4">
                {/* Global Rules */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-[2px] border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#12161c]">
                    <BrtaField
                        label={`Default Opening Float (${currency})`}
                        labelWidthClass="sm:w-[175px]"
                    >
                        <input
                            type="number"
                            min={0}
                            step="10"
                            value={defaultOpeningFloat}
                            onChange={(e) =>
                                setDefaultOpeningFloat(e.target.value)
                            }
                            className={`${brtaInputClass} tabular-nums font-bold`}
                        />
                    </BrtaField>

                    <BrtaField
                        label={`Discrepancy Alert (${currency})`}
                        labelWidthClass="sm:w-[175px]"
                    >
                        <input
                            type="number"
                            min={0}
                            step="5"
                            value={discrepancyThreshold}
                            onChange={(e) =>
                                setDiscrepancyThreshold(e.target.value)
                            }
                            className={`${brtaInputClass} tabular-nums font-bold`}
                        />
                    </BrtaField>

                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={autoDetectShift}
                            onChange={(e) =>
                                setAutoDetectShift(e.target.checked)
                            }
                            className="h-4 w-4 accent-[#0E5F3F]"
                        />
                        <span>Auto-detect active shift by current time</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={requireNote}
                            onChange={(e) => setRequireNote(e.target.checked)}
                            className="h-4 w-4 accent-[#0E5F3F]"
                        />
                        <span>Require explanation note on cash discrepancy</span>
                    </label>
                </div>

                {/* Shift Rows */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[#0E5F3F]" />
                            Configured Shift Schedules ({shifts.length})
                        </h4>
                        <button
                            type="button"
                            onClick={addShift}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] bg-[#EAF5F0] hover:bg-[#0E5F3F] text-[#0E5F3F] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Add Shift
                        </button>
                    </div>

                    <div className="border border-slate-200 dark:border-slate-800 rounded-[2px] divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                        <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-3 py-2 bg-slate-50 dark:bg-[#181d25] text-[11px] font-bold text-slate-600 dark:text-slate-400">
                            <span className="col-span-2">Key Slug</span>
                            <span className="col-span-2">Name (EN)</span>
                            <span className="col-span-3">Name (বাংলা)</span>
                            <span className="col-span-2">Start – End</span>
                            <span className="col-span-2">Float ({currency})</span>
                            <span className="col-span-1 text-right">On/Del</span>
                        </div>

                        {shifts.map((shift, idx) => (
                            <div
                                key={`${shift.key}-${idx}`}
                                className="grid grid-cols-1 sm:grid-cols-12 gap-2 px-3 py-2.5 items-center bg-white dark:bg-[#12161c]"
                            >
                                <div className="sm:col-span-2">
                                    <input
                                        type="text"
                                        value={shift.key}
                                        required
                                        onChange={(e) =>
                                            updateRow(
                                                idx,
                                                'key',
                                                e.target.value
                                                    .toLowerCase()
                                                    .replace(/[^a-z0-9_]/g, '')
                                            )
                                        }
                                        placeholder="morning"
                                        className={`${brtaInputClass} !h-8 !text-xs font-mono`}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <input
                                        type="text"
                                        value={shift.label_en}
                                        required
                                        onChange={(e) =>
                                            updateRow(
                                                idx,
                                                'label_en',
                                                e.target.value
                                            )
                                        }
                                        placeholder="Morning Shift"
                                        className={`${brtaInputClass} !h-8 !text-xs`}
                                    />
                                </div>
                                <div className="sm:col-span-3">
                                    <input
                                        type="text"
                                        value={shift.label_bn}
                                        required
                                        onChange={(e) =>
                                            updateRow(
                                                idx,
                                                'label_bn',
                                                e.target.value
                                            )
                                        }
                                        placeholder="সকাল শিফট"
                                        className={`${brtaInputClass} !h-8 !text-xs`}
                                    />
                                </div>
                                <div className="sm:col-span-2 flex items-center gap-1">
                                    <input
                                        type="time"
                                        value={shift.start_time}
                                        required
                                        onChange={(e) =>
                                            updateRow(
                                                idx,
                                                'start_time',
                                                e.target.value
                                            )
                                        }
                                        className={`${brtaInputClass} !h-8 !px-1.5 !text-[11px] tabular-nums`}
                                    />
                                    <input
                                        type="time"
                                        value={shift.end_time}
                                        required
                                        onChange={(e) =>
                                            updateRow(
                                                idx,
                                                'end_time',
                                                e.target.value
                                            )
                                        }
                                        className={`${brtaInputClass} !h-8 !px-1.5 !text-[11px] tabular-nums`}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <input
                                        type="number"
                                        min={0}
                                        step="10"
                                        value={shift.default_float}
                                        onChange={(e) =>
                                            updateRow(
                                                idx,
                                                'default_float',
                                                Number(e.target.value)
                                            )
                                        }
                                        className={`${brtaInputClass} !h-8 !text-xs tabular-nums font-semibold`}
                                    />
                                </div>
                                <div className="sm:col-span-1 flex items-center justify-end gap-1.5">
                                    <input
                                        type="checkbox"
                                        checked={shift.is_active}
                                        title="Active"
                                        onChange={(e) =>
                                            updateRow(
                                                idx,
                                                'is_active',
                                                e.target.checked
                                            )
                                        }
                                        className="h-4 w-4 accent-[#0E5F3F] cursor-pointer"
                                    />
                                    {shifts.length > 1 && (
                                        <button
                                            type="button"
                                            onClick={() => removeRow(idx)}
                                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                            title="Remove shift"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </BrtaFormModal>
    );
}

