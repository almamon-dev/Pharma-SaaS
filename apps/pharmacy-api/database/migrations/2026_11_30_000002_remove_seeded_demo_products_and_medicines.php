<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Remove hardcoded seeder catalog products and demo medicines from existing databases
     * so operators populate real products cleanly via `php artisan lazzpharma:import`.
     */
    public function up(): void
    {
        if (Schema::hasTable('products')) {
            $seededCatalogSkus = array_merge(
                array_map(fn (int $n) => 'MED-' . $n, range(1001, 1020)),
                ['DEV-2001', 'DEV-2002', 'OTC-3001']
            );

            $seededProductIds = DB::table('products')
                ->whereIn('sku', $seededCatalogSkus)
                ->whereNull('import_job_id')
                ->pluck('id')
                ->all();

            if (! empty($seededProductIds)) {
                if (Schema::hasTable('product_branch_settings')) {
                    DB::table('product_branch_settings')->whereIn('product_id', $seededProductIds)->delete();
                }
                if (Schema::hasTable('product_barcodes')) {
                    DB::table('product_barcodes')->whereIn('product_id', $seededProductIds)->delete();
                }
                if (Schema::hasTable('product_units')) {
                    DB::table('product_units')->whereIn('product_id', $seededProductIds)->delete();
                }
                if (Schema::hasTable('product_discount_rules')) {
                    DB::table('product_discount_rules')
                        ->where('scope', 'product')
                        ->whereIn('scope_id', $seededProductIds)
                        ->delete();
                }

                DB::table('products')->whereIn('id', $seededProductIds)->delete();
            }

            if (Schema::hasTable('categories')) {
                DB::table('categories')
                    ->whereNotIn('id', DB::table('products')->whereNotNull('category_id')->select('category_id'))
                    ->whereNotIn('id', DB::table('categories')->whereNotNull('parent_id')->select('parent_id'))
                    ->delete();
                DB::table('categories')
                    ->whereNotIn('id', DB::table('products')->whereNotNull('category_id')->select('category_id'))
                    ->whereNotIn('id', DB::table('categories')->whereNotNull('parent_id')->select('parent_id'))
                    ->delete();
            }
            if (Schema::hasTable('generics')) {
                DB::table('generics')
                    ->whereNotIn('id', DB::table('products')->whereNotNull('generic_id')->select('generic_id'))
                    ->delete();
            }
            if (Schema::hasTable('companies')) {
                DB::table('companies')
                    ->whereNotIn('id', DB::table('products')->whereNotNull('company_id')->select('company_id'))
                    ->delete();
            }
        }

        if (Schema::hasTable('medicines')) {
            $demoSkus = ['MED-1001', 'MED-1002', 'MED-1003', 'MED-1004', 'MED-1005', 'CP-2001'];
            $demoMedicineIds = DB::table('medicines')
                ->whereIn('sku', $demoSkus)
                ->pluck('id')
                ->all();

            if (! empty($demoMedicineIds)) {
                if (Schema::hasTable('sale_returns') && Schema::hasTable('sales')) {
                    $demoSaleIds = DB::table('sales')
                        ->whereIn('invoice_number', ['INV-2026-0001', 'ORD-2026-9001'])
                        ->pluck('id')
                        ->all();

                    if (! empty($demoSaleIds)) {
                        DB::table('sale_returns')->whereIn('sale_id', $demoSaleIds)->delete();
                    }
                }
                if (Schema::hasTable('sale_items')) {
                    DB::table('sale_items')->whereIn('medicine_id', $demoMedicineIds)->delete();
                }
                if (Schema::hasTable('sales')) {
                    DB::table('sales')
                        ->whereIn('invoice_number', ['INV-2026-0001', 'ORD-2026-9001'])
                        ->delete();
                }
                if (Schema::hasTable('stock_movements')) {
                    DB::table('stock_movements')->whereIn('medicine_id', $demoMedicineIds)->delete();
                }
                if (Schema::hasTable('medicine_batches')) {
                    DB::table('medicine_batches')->whereIn('medicine_id', $demoMedicineIds)->delete();
                }

                DB::table('medicines')->whereIn('id', $demoMedicineIds)->delete();
            }

            if (Schema::hasTable('medicine_categories')) {
                DB::table('medicine_categories')
                    ->whereNotIn('id', DB::table('medicines')->whereNotNull('category_id')->select('category_id'))
                    ->delete();
            }
        }
    }

    public function down(): void
    {
        // Permanent removal of demo seeded products.
    }
};

