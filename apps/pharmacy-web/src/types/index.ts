export interface User {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
    is_super_admin: boolean;
    is_subscriber_admin: boolean;
    account_type: 'super_admin' | 'admin' | 'staff';
    has_usable_subscription: boolean;
    current_tenant_id: number | null;
    current_branch_id: number | null;
}

export interface PlanModuleSummary {
    id: number;
    key: string;
    name: string;
    description?: string | null;
    category?: string;
    is_core?: boolean;
    is_active?: boolean;
}

export interface TenantFeatureItem {
    id?: number;
    key: string;
    name: string;
    description?: string | null;
    category?: string;
    is_core: boolean;
    is_active?: boolean;
    is_enabled?: boolean;
}

export interface PlanSummary {
    id?: number;
    name: string;
    name_bn?: string | null;
    key: string;
    description?: string | null;
    description_bn?: string | null;
    monthly_price?: string | number;
    annual_price?: string | number;
    discount_percent?: string | number | null;
    yearly_free_months?: number | null;
    currency_code?: string;
    trial_days?: number;
    max_pharmacies: number;
    max_branches: number;
    max_users: number;
    max_medicines: number;
    ai_daily_token_limit?: number;
    ai_weekly_token_limit?: number;
    ai_monthly_token_limit?: number;
    features?: string[];
    features_bn?: string[];
    modules?: PlanModuleSummary[];
    is_popular?: boolean;
    is_active?: boolean;
    is_public?: boolean;
    subscription_status?: string;
}

export interface SubscriptionUsage {
    tenants: number;
    max_tenants: number;
    branches: number;
    max_branches: number;
    employees: number;
    max_users: number;
}

export interface SubscriptionSharedData {
    has_subscription: boolean;
    is_usable: boolean;
    is_writable?: boolean;
    status: string;
    status_badge?: { label: string; color: string };
    banner?: {
        type: string;
        title: string;
        message: string;
        action_label: string;
        action_url: string;
    } | null;
    billing_cycle: string;
    amount: number;
    payment_method?: string | null;
    starts_at?: string | null;
    ends_at?: string | null;
    days_left: number;
    plan?: PlanSummary | null;
    usage: SubscriptionUsage;
}

export interface BranchItem {
    id: number;
    tenant_id?: number;
    tenant_name?: string;
    name: string;
    code: string;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    city?: string | null;
    is_head_office: boolean;
    is_active?: boolean;
    batches_count?: number;
    sales_count?: number;
}

export interface TenantMembership {
    id: number;
    name: string;
    slug: string;
    domain?: string;
    domain_url?: string;
    status: string;
    city?: string | null;
    role: string;
    roles?: string[];
    role_label: string;
}

export interface CurrentTenant {
    id: number;
    uuid: string;
    name: string;
    slug: string;
    domain?: string | null;
    domain_url?: string | null;
    license_number?: string | null;
    tax_id?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    country: string;
    currency_code: string;
    timezone: string;
    operation_mode?: 'standard' | 'simple';
    status: string;
    trial_ends_at?: string | null;
    trial_days_left: number;
    settings?: Record<string, unknown>;
    plan?: PlanSummary | null;
}

export interface ShiftDefinition {
    key: string;
    label_en: string;
    label_bn: string;
    start_time: string;
    end_time: string;
    default_float: number;
    is_active: boolean;
}

export interface ShiftManagementConfig {
    shifts: ShiftDefinition[];
    default_opening_float: number;
    auto_detect_shift: boolean;
    discrepancy_alert_threshold: number;
    require_note_on_discrepancy: boolean;
}

export interface TenantSharedData {
    currentTenant: CurrentTenant | null;
    currentBranch: BranchItem | null;
    role: string | null;
    roles: string[];
    permissions: string[];
    isOwner?: boolean;
    roleLabel: string | null;
    canManageOrganization: boolean;
    canManageInventory: boolean;
    canEditInventory?: boolean;
    canAdjustInventory?: boolean;
    canManageCrm: boolean;
    canManageBilling: boolean;
    needsOnboarding?: boolean;
    enabledFeatures?: string[];
    featureStates?: Record<string, { name: string; type: string; enabled: boolean; level?: string | null; limit?: number | null }>;
    features?: TenantFeatureItem[];
    branches: BranchItem[];
    tenants: TenantMembership[];
    accountingMode?: 'simple' | 'advanced';
    batchAlertCount?: number;
    pendingApprovalsCount?: number;
    shiftConfig?: ShiftManagementConfig;
}

export interface DomainTenantBanner {
    id: number;
    name: string;
    slug: string;
    domain: string;
    city?: string | null;
}

export interface PosReceiptItem {
    name: string;
    generic_name?: string | null;
    strength?: string | null;
    sale_unit: string;
    pack_quantity: number;
    quantity: number;
    unit_price: number;
    line_total: number;
}

export interface PosReceiptData {
    id: number;
    invoice_number: string;
    sold_at: string;
    branch_name: string;
    branch_address?: string | null;
    branch_phone?: string | null;
    counter_code?: string | null;
    counter_name?: string | null;
    cashier_name: string;
    customer_name?: string | null;
    customer_phone?: string | null;
    doctor_name?: string | null;
    prescription_notes?: string | null;
    payment_method: string;
    payment_status?: string;
    subtotal: number;
    discount_amount: number;
    tax_amount: number;
    total_amount: number;
    paid_amount: number;
    due_amount?: number;
    change_amount?: number;
    payments?: Array<{
        method: string;
        amount: number;
        reference_number?: string | null;
    }>;
    currency: string;
    items: PosReceiptItem[];
}

export interface SharedPageProps {
    appName: string;
    tenancy?: {
        baseDomain: string;
        adminDomain?: string;
        adminLoginUrl?: string;
        demoLoginUrl?: string;
        scheme?: string;
        portSuffix?: string;
        domainHost?: string;
        isAdminDomain?: boolean;
        isTenantDomain: boolean;
    };
    domainTenant?: DomainTenantBanner | null;
    auth: {
        user: User | null;
    };
    subscription: SubscriptionSharedData | null;
    tenant: TenantSharedData | null;
    pharmacist?: {
        pendingRxCount: number;
    } | null;
    flash: {
        success?: string | null;
        error?: string | null;
        lastSale?: PosReceiptData | null;
        lastClosedSessionId?: number | null;
    };
    errors: Record<string, string>;
    [key: string]: unknown;
}
