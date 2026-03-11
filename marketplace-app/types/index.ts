// ─── Auth & Profile ───────────────────────────────────────────────────────────

export type UserRole = 'customer' | 'provider' | 'admin';

export type Profile = {
    id: string;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    avatar_url: string | null;
    role: UserRole | null;
    cpf: string | null;
    address_street: string | null;
    address_number: string | null;
    address_neighborhood: string | null;
    address_city: string | null;
    address_state: string | null;
    address_zip: string | null;
    stripe_customer_id: string | null;
    created_at: string;
    updated_at: string;
};

// ─── Company ──────────────────────────────────────────────────────────────────

export type Company = {
    id: string;
    owner_id: string;
    business_name: string;
    description: string | null;
    bio: string | null;
    logo_url: string | null;
    cover_url: string | null;
    document_id: string | null;
    stripe_account_id: string | null;
    stripe_onboarding_complete: boolean;
    address_street: string | null;
    address_city: string | null;
    address_state: string | null;
    lat: number | null;
    lng: number | null;
    h3_index: string | null;
    created_at: string;
    updated_at: string;
};

export type CompanySummary = Pick<
    Company,
    'id' | 'business_name' | 'bio' | 'logo_url' | 'cover_url' | 'address_city' | 'address_state'
>;

// ─── Category ─────────────────────────────────────────────────────────────────

export type Category = {
    id: string;
    name: string;
    icon_url: string | null;
};

// ─── Service ──────────────────────────────────────────────────────────────────

export type PriceType = 'fixed' | 'budget';

export type Service = {
    id: string;
    company_id: string;
    category_id: string | null;
    title: string;
    description: string | null;
    price_type: PriceType;
    price: number;
    estimated_duration_minutes: number | null;
    is_active: boolean;
    created_at: string;
};

export type ServiceWithCompany = Service & {
    company: Pick<Company, 'id' | 'business_name' | 'logo_url' | 'cover_url' | 'address_city'>;
};

// ─── Order ────────────────────────────────────────────────────────────────────

export type OrderStatus = 'pending' | 'accepted' | 'rejected' | 'in_progress' | 'completed' | 'canceled';

export type ServiceOrder = {
    id: string;
    client_id: string;
    company_id: string;
    service_id: string | null;
    status: OrderStatus;
    scheduled_for: string;
    total_price: number;
    stripe_payment_intent_id: string | null;
    created_at: string;
    updated_at: string;
};

export type ServiceOrderWithRelations = ServiceOrder & {
    client?: Pick<Profile, 'id' | 'first_name' | 'last_name' | 'avatar_url'>;
    company?: Pick<Company, 'id' | 'business_name' | 'logo_url'>;
    service?: Pick<Service, 'id' | 'title' | 'price' | 'price_type'>;
};

// ─── Messages ─────────────────────────────────────────────────────────────────

export type Message = {
    id: string;
    order_id: string;
    sender_id: string | null;
    content: string | null;
    file_url: string | null;
    is_system_message: boolean;
    created_at: string;
};

export type MessageWithSender = Message & {
    sender?: Pick<Profile, 'id' | 'first_name' | 'last_name' | 'avatar_url'>;
};

// ─── Favorites ────────────────────────────────────────────────────────────────

export type FavoriteCompany = {
    id: string;
    client_id: string;
    company_id: string;
    created_at: string;
};

// ─── Subscription ─────────────────────────────────────────────────────────────

export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'trialing';

export type SubscriptionPlan = {
    id: string;
    name: string;
    stripe_product_id: string | null;
    stripe_price_id: string | null;
    price_brl: number;
    take_rate: number;
    max_services: number;
    features: string[];
    is_active: boolean;
};

export type CompanySubscription = {
    id: string;
    company_id: string;
    plan_id: string;
    stripe_subscription_id: string | null;
    status: SubscriptionStatus;
    current_period_start: string | null;
    current_period_end: string | null;
    created_at: string;
    updated_at: string;
};

// ─── Search ───────────────────────────────────────────────────────────────────

export type SearchFilters = {
    categoryId?: string | null;
    city?: string | null;
    limit?: number;
};
