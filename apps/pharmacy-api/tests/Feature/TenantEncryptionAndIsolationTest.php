<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Customer;
use App\Models\Sale;
use App\Models\Supplier;
use App\Models\Tenant;
use App\Models\User;
use App\Tenancy\CurrentTenant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TenantEncryptionAndIsolationTest extends TestCase
{
    use RefreshDatabase;

    public function test_tenants_are_strictly_isolated_and_sensitive_fields_are_encrypted_at_rest(): void
    {
        $ownerA = User::factory()->create(['account_type' => 'admin']);
        $ownerB = User::factory()->create(['account_type' => 'admin']);

        $tenantA = Tenant::query()->create(['owner_id' => $ownerA->id, 'name' => 'Alpha Pharmacy']);
        $tenantB = Tenant::query()->create(['owner_id' => $ownerB->id, 'name' => 'Beta Pharmacy']);

        $currentTenant = app(CurrentTenant::class);

        // Create sensitive data inside Tenant A context
        $customerA = $currentTenant->run($tenantA, function () {
            return Customer::query()->create([
                'name' => 'Rahim Uddin',
                'phone' => '01711111111',
                'address' => 'House 12, Dhanmondi, Dhaka',
                'allergies' => 'Penicillin, Sulfa drugs',
                'notes' => 'Chronic diabetes patient',
            ]);
        });

        $supplierA = $currentTenant->run($tenantA, function () {
            return Supplier::query()->create([
                'name' => 'Square Distribution',
                'address' => 'Mohakhali C/A, Dhaka',
            ]);
        });

        $saleA = $currentTenant->run($tenantA, function () use ($ownerA, $customerA) {
            $branchA = Branch::query()->create([
                'name' => 'Main Branch',
                'code' => 'MAIN-A',
                'is_head_office' => true,
            ]);

            return Sale::query()->create([
                'branch_id' => $branchA->id,
                'user_id' => $ownerA->id,
                'customer_id' => $customerA->id,
                'invoice_number' => 'INV-A-0001',
                'subtotal' => 250,
                'total_amount' => 250,
                'paid_amount' => 250,
                'prescription_notes' => 'Take 1 tab after meal for 7 days',
                'notes' => 'VIP home delivery',
                'internal_notes' => 'Approved by chief pharmacist',
                'sold_at' => now(),
            ]);
        });

        // Raw database values must be ciphertext, never plaintext
        $rawCustomer = DB::table('customers')->where('id', $customerA->id)->first();
        $this->assertNotSame('Penicillin, Sulfa drugs', $rawCustomer->allergies);
        $this->assertNotSame('House 12, Dhanmondi, Dhaka', $rawCustomer->address);
        $this->assertNotSame('Chronic diabetes patient', $rawCustomer->notes);

        $rawSupplier = DB::table('suppliers')->where('id', $supplierA->id)->first();
        $this->assertNotSame('Mohakhali C/A, Dhaka', $rawSupplier->address);

        $rawSale = DB::table('sales')->where('id', $saleA->id)->first();
        $this->assertNotSame('Take 1 tab after meal for 7 days', $rawSale->prescription_notes);
        $this->assertNotSame('Approved by chief pharmacist', $rawSale->internal_notes);

        // Tenant A reads decrypted values transparently
        $currentTenant->run($tenantA, function () use ($customerA, $saleA): void {
            $freshCustomer = Customer::query()->findOrFail($customerA->id);
            $this->assertSame('Penicillin, Sulfa drugs', $freshCustomer->allergies);
            $this->assertSame('House 12, Dhanmondi, Dhaka', $freshCustomer->address);

            $freshSale = Sale::query()->findOrFail($saleA->id);
            $this->assertSame('Take 1 tab after meal for 7 days', $freshSale->prescription_notes);
        });

        // Tenant B cannot see ANY of Tenant A's records
        $currentTenant->run($tenantB, function () use ($customerA, $supplierA, $saleA): void {
            $this->assertNull(Customer::query()->find($customerA->id));
            $this->assertNull(Supplier::query()->find($supplierA->id));
            $this->assertNull(Sale::query()->find($saleA->id));
            $this->assertSame(0, Customer::query()->count());
            $this->assertSame(0, Supplier::query()->count());
            $this->assertSame(0, Sale::query()->count());
        });

        // Without tenant context, TenantScope fails closed (0 rows)
        $currentTenant->clear();
        $this->assertSame(0, Customer::query()->count());
        $this->assertSame(0, Supplier::query()->count());
        $this->assertSame(0, Sale::query()->count());
    }
}
