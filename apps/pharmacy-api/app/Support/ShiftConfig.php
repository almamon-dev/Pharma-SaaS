<?php

namespace App\Support;

use App\Models\Tenant;
use Illuminate\Support\Str;

class ShiftConfig
{
    /**
     * @return array{
     *     shifts: array<int, array{
     *         key: string,
     *         label_en: string,
     *         label_bn: string,
     *         start_time: string,
     *         end_time: string,
     *         default_float: float,
     *         is_active: bool
     *     }>,
     *     default_opening_float: float,
     *     auto_detect_shift: bool,
     *     discrepancy_alert_threshold: float,
     *     require_note_on_discrepancy: bool
     * }
     */
    public static function forTenant(?Tenant $tenant): array
    {
        $defaults = [
            'shifts' => [
                [
                    'key' => 'morning',
                    'label_en' => 'Morning Shift',
                    'label_bn' => 'সকাল শিফট',
                    'start_time' => '08:00',
                    'end_time' => '16:00',
                    'default_float' => 2000.0,
                    'is_active' => true,
                ],
                [
                    'key' => 'evening',
                    'label_en' => 'Evening Shift',
                    'label_bn' => 'বিকাল শিফট',
                    'start_time' => '16:00',
                    'end_time' => '23:59',
                    'default_float' => 2000.0,
                    'is_active' => true,
                ],
                [
                    'key' => 'night',
                    'label_en' => 'Night Shift',
                    'label_bn' => 'রাত শিফট',
                    'start_time' => '00:00',
                    'end_time' => '08:00',
                    'default_float' => 1500.0,
                    'is_active' => true,
                ],
            ],
            'default_opening_float' => 2000.0,
            'auto_detect_shift' => true,
            'discrepancy_alert_threshold' => 50.0,
            'require_note_on_discrepancy' => true,
        ];

        $stored = is_array($tenant?->settings) ? ($tenant->settings['shift_management'] ?? []) : [];
        if (! is_array($stored) || empty($stored)) {
            return $defaults;
        }

        $shifts = [];
        if (! empty($stored['shifts']) && is_array($stored['shifts'])) {
            foreach ($stored['shifts'] as $row) {
                if (! is_array($row)) {
                    continue;
                }
                $rawKey = (string) ($row['key'] ?? '');
                $cleanKey = Str::of($rawKey ?: ($row['label_en'] ?? 'shift'))
                    ->lower()
                    ->replaceMatches('/[^a-z0-9_]+/', '_')
                    ->trim('_')
                    ->limit(32, '')
                    ->value();
                if ($cleanKey === '') {
                    continue;
                }

                $shifts[] = [
                    'key' => $cleanKey,
                    'label_en' => trim((string) ($row['label_en'] ?? ucfirst($cleanKey))),
                    'label_bn' => trim((string) ($row['label_bn'] ?? $row['label_en'] ?? ucfirst($cleanKey))),
                    'start_time' => self::normalizeTime((string) ($row['start_time'] ?? '08:00')),
                    'end_time' => self::normalizeTime((string) ($row['end_time'] ?? '16:00')),
                    'default_float' => max(0.0, (float) ($row['default_float'] ?? ($stored['default_opening_float'] ?? 2000.0))),
                    'is_active' => (bool) ($row['is_active'] ?? true),
                ];
            }
        }

        if (empty($shifts)) {
            $shifts = $defaults['shifts'];
        }

        return [
            'shifts' => array_values($shifts),
            'default_opening_float' => max(0.0, (float) ($stored['default_opening_float'] ?? $defaults['default_opening_float'])),
            'auto_detect_shift' => array_key_exists('auto_detect_shift', $stored) ? (bool) $stored['auto_detect_shift'] : true,
            'discrepancy_alert_threshold' => max(0.0, (float) ($stored['discrepancy_alert_threshold'] ?? $defaults['discrepancy_alert_threshold'])),
            'require_note_on_discrepancy' => array_key_exists('require_note_on_discrepancy', $stored) ? (bool) $stored['require_note_on_discrepancy'] : true,
        ];
    }

    /**
     * @return array<int, string>
     */
    public static function activeKeys(?Tenant $tenant): array
    {
        $cfg = self::forTenant($tenant);
        $active = array_values(array_map(
            fn (array $s) => $s['key'],
            array_filter($cfg['shifts'], fn (array $s) => $s['is_active'])
        ));

        return ! empty($active)
            ? $active
            : array_values(array_map(fn (array $s) => $s['key'], $cfg['shifts']));
    }

    public static function detectCurrentKey(?Tenant $tenant): string
    {
        $cfg = self::forTenant($tenant);
        $tz = $tenant?->timezone ?: config('app.timezone', 'Asia/Dhaka');
        $nowMins = (int) now($tz)->format('H') * 60 + (int) now($tz)->format('i');

        $activeShifts = array_values(array_filter($cfg['shifts'], fn (array $s) => $s['is_active']));
        if (empty($activeShifts)) {
            $activeShifts = $cfg['shifts'];
        }

        foreach ($activeShifts as $shift) {
            $start = self::toMinutes($shift['start_time']);
            $end = self::toMinutes($shift['end_time']);

            if ($start <= $end) {
                if ($nowMins >= $start && $nowMins <= $end) {
                    return $shift['key'];
                }
            } else {
                // Overnight range e.g. 22:00 - 06:00
                if ($nowMins >= $start || $nowMins <= $end) {
                    return $shift['key'];
                }
            }
        }

        return $activeShifts[0]['key'] ?? 'morning';
    }

    private static function normalizeTime(string $value): string
    {
        if (preg_match('/^(\d{1,2}):(\d{2})/', trim($value), $m)) {
            $h = min(23, max(0, (int) $m[1]));
            $i = min(59, max(0, (int) $m[2]));

            return str_pad((string) $h, 2, '0', STR_PAD_LEFT).':'.str_pad((string) $i, 2, '0', STR_PAD_LEFT);
        }

        return '08:00';
    }

    private static function toMinutes(string $hhmm): int
    {
        [$h, $i] = array_pad(explode(':', $hhmm), 2, '0');

        return ((int) $h) * 60 + (int) $i;
    }
}

