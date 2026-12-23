"""Request/response schemas. JSON uses camelCase; Python uses snake_case. Money is integer pence."""

import re
from datetime import datetime, timezone
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, field_validator
from pydantic.alias_generators import to_camel

T = TypeVar("T")

# SQLite drops tzinfo; all stored times are UTC, so re-attach it for correct ISO output.
UTCDatetime = Annotated[datetime, AfterValidator(lambda d: d if d.tzinfo else d.replace(tzinfo=timezone.utc))]


class Schema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class Page(Schema, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int


class Ok(Schema):
    ok: bool = True


def _strong_password(v: str) -> str:
    if not any(c.isalpha() for c in v) or not any(c.isdigit() for c in v):
        raise ValueError("Password must include a letter and a number")
    return v


# ───────────── Auth & users ─────────────
class UserOut(Schema):
    id: str
    name: str
    email: str
    phone: str | None = None
    avatar: str | None = None
    role: str
    permissions: list[str] = []
    marketing_opt_in: bool = False
    created_at: UTCDatetime


class AuthOut(Schema):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class RegisterIn(Schema):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=40)
    password: str = Field(min_length=8, max_length=128)
    marketing_opt_in: bool = False

    @field_validator("password")
    @classmethod
    def strong_password(cls, v: str) -> str:
        return _strong_password(v)


class LoginIn(Schema):
    email: EmailStr
    password: str


class ProfileIn(Schema):
    name: str = Field(min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=40)
    marketing_opt_in: bool | None = None


class PasswordIn(Schema):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def strong_new_password(cls, v: str) -> str:
        return _strong_password(v)


class ForgotPasswordIn(Schema):
    email: EmailStr


class ResetPasswordIn(Schema):
    token: str
    password: str = Field(min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def strong_password(cls, v: str) -> str:
        return _strong_password(v)


# ───────────── Addresses ─────────────
class AddressIn(Schema):
    label: str | None = Field(default=None, max_length=30)
    full_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=7, max_length=40)
    line1: str = Field(min_length=3, max_length=255)
    line2: str | None = Field(default=None, max_length=255)
    city: str = Field(min_length=2, max_length=120)
    state: str | None = Field(default=None, max_length=120)
    postal_code: str = Field(min_length=3, max_length=20)
    country: str = Field(default="United Kingdom", max_length=80)
    is_default: bool = False

    @field_validator("phone")
    @classmethod
    def phone_digits(cls, v: str) -> str:
        if len(re.sub(r"\D", "", v)) < 7:
            raise ValueError("Enter a valid phone number")
        return v.strip()

    @field_validator("postal_code")
    @classmethod
    def pin(cls, v: str) -> str:
        v = v.strip()
        if not re.fullmatch(r"[A-Za-z0-9 -]{3,10}", v):
            raise ValueError("Enter a valid postcode")
        return v.upper()


class AddressOut(AddressIn):
    id: str


# ───────────── Catalogue ─────────────
class CategoryRef(Schema):
    id: str
    name: str
    slug: str


class CategoryOut(Schema):
    id: str
    name: str
    slug: str
    description: str | None = None
    image: str | None = None
    accent: str | None = None
    parent_id: str | None = None
    sort_order: int = 0
    is_active: bool = True
    featured: bool = True
    product_count: int = 0


class CategoryIn(Schema):
    name: str = Field(min_length=2, max_length=80)
    slug: str | None = None
    description: str | None = None
    image: str | None = None
    accent: str | None = Field(default=None, max_length=20)
    parent_id: str | None = None
    sort_order: int = 0
    is_active: bool = True
    featured: bool = True


class VariantOut(Schema):
    id: str
    sku: str
    flavour: str | None = None
    size: str | None = None
    label: str
    price: int
    compare_at_price: int | None = None
    stock: int
    low_stock_threshold: int = 10
    weight_grams: int | None = None
    image: str | None = None
    is_active: bool = True


class VariantIn(Schema):
    id: str | None = None
    sku: str = Field(min_length=2, max_length=60)
    flavour: str | None = Field(default=None, max_length=60)
    size: str | None = Field(default=None, max_length=60)
    price: int = Field(ge=0)
    compare_at_price: int | None = Field(default=None, ge=0)
    stock: int = Field(default=0, ge=0)
    low_stock_threshold: int = Field(default=10, ge=0)
    weight_grams: int | None = None
    image: str | None = None
    is_active: bool = True


class ProductCard(Schema):
    id: str
    slug: str
    name: str
    tagline: str | None = None
    brand: str
    category: CategoryRef | None = None
    image: str
    hover_image: str | None = None
    price: int
    compare_at_price: int | None = None
    rating: float = 0
    review_count: int = 0
    badge: str | None = None
    is_veg: bool = True
    in_stock: bool = True
    total_stock: int = 0
    flavours: list[str] = []
    sizes: list[str] = []
    goals: list[str] = []
    default_variant: VariantOut | None = None
    variant_count: int = 0
    featured: bool = False
    is_active: bool = True


class ReviewOut(Schema):
    id: str
    rating: int
    title: str | None = None
    body: str
    verified: bool = False
    approved: bool = True
    created_at: UTCDatetime
    user_name: str


class ProductDetail(ProductCard):
    short_description: str | None = None
    description: str
    images: list[str]
    highlights: list[str] = []
    nutrition: list[dict] = []
    serving_size: str | None = None
    ingredients: str | None = None
    how_to_use: list[str] = []
    faqs: list[dict] = []
    tags: list[str] = []
    variants: list[VariantOut] = []
    reviews: list[ReviewOut] = []
    rating_breakdown: dict[str, int] = {}
    meta_title: str | None = None
    meta_description: str | None = None
    sort_order: int = 0


class ProductIn(Schema):
    name: str = Field(min_length=2, max_length=200)
    slug: str | None = None
    brand: str = "Supremo Nutrition"
    category_id: str | None = None
    tagline: str | None = Field(default=None, max_length=255)
    short_description: str | None = None
    description: str = ""
    images: list[str] = Field(default_factory=list)
    highlights: list[str] = Field(default_factory=list)
    nutrition: list[dict] = Field(default_factory=list)
    serving_size: str | None = None
    ingredients: str | None = None
    how_to_use: list[str] = Field(default_factory=list)
    faqs: list[dict] = Field(default_factory=list)
    goals: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    badge: str | None = Field(default=None, max_length=30)
    is_veg: bool = True
    featured: bool = False
    is_active: bool = True
    meta_title: str | None = None
    meta_description: str | None = None
    sort_order: int = 0
    variants: list[VariantIn] = Field(min_length=1)


class ReviewIn(Schema):
    rating: int = Field(ge=1, le=5)
    title: str | None = Field(default=None, max_length=120)
    body: str = Field(min_length=10, max_length=3000)


class AdminReviewOut(ReviewOut):
    product_name: str
    product_slug: str


class FacetsOut(Schema):
    categories: list[CategoryOut]
    flavours: list[str]
    goals: list[str]
    price_min: int
    price_max: int


# ───────────── Cart & checkout ─────────────
class CartLine(Schema):
    variant_id: str = Field(max_length=32)
    quantity: int = Field(ge=1, le=20)


class CartLineOut(Schema):
    variant_id: str
    product_id: str
    slug: str
    name: str
    variant_name: str
    sku: str
    price: int
    compare_at_price: int | None = None
    image: str
    stock: int
    quantity: int


class ShippingMethodOut(Schema):
    id: str
    name: str
    description: str | None = None
    rate: int
    free_above: int | None = None
    min_days: int
    max_days: int
    cod_available: bool
    is_active: bool = True
    sort_order: int = 0


class ShippingMethodIn(Schema):
    name: str = Field(min_length=2, max_length=80)
    description: str | None = None
    rate: int = Field(ge=0)
    free_above: int | None = Field(default=None, ge=0)
    min_days: int = Field(ge=0, default=3)
    max_days: int = Field(ge=0, default=7)
    cod_available: bool = True
    is_active: bool = True
    sort_order: int = 0


class QuoteIn(Schema):
    items: list[CartLine] = Field(max_length=50)
    coupon: str | None = None
    shipping_method_id: str | None = None
    payment_method: Literal["ONLINE", "COD"] = "ONLINE"


class CouponApplied(Schema):
    code: str
    type: str
    value: int
    description: str | None = None


class QuoteOut(Schema):
    lines: list[CartLineOut]
    subtotal: int
    mrp_total: int
    discount: int
    shipping: int
    cod_fee: int
    tax: int
    total: int
    coupon: CouponApplied | None = None
    coupon_error: str | None = None
    shipping_method_id: str | None = None
    shipping_methods: list[ShippingMethodOut]
    cod_available: bool
    issues: list[str] = []


class PaymentStartIn(QuoteIn):
    saved_card_id: str | None = None  # pay with a card saved in the account


class SavedCardOut(Schema):
    id: str
    provider: str
    brand: str
    last4: str
    exp_month: int
    exp_year: int
    holder_name: str | None = None
    nickname: str | None = None
    is_default: bool
    expired: bool = False
    created_at: UTCDatetime


class SavedCardIn(Schema):
    """Stripe: the confirmed SetupIntent. Test gateway: the test card (only brand/last 4/expiry are kept)."""
    setup_intent_id: str | None = None
    card_number: str | None = Field(default=None, max_length=30)
    expiry: str | None = Field(default=None, max_length=7)
    cvc: str | None = Field(default=None, max_length=4)
    holder_name: str | None = Field(default=None, max_length=120)
    nickname: str | None = Field(default=None, max_length=40)
    make_default: bool = False


class SavedCardUpdate(Schema):
    nickname: str | None = Field(default=None, max_length=40)
    is_default: bool | None = None


class PaymentStartOut(Schema):
    provider: Literal["stripe", "demo"]
    payment_id: str
    provider_order_id: str  # Stripe PaymentIntent id, or the demo session id
    client_secret: str | None = None
    publishable_key: str | None = None
    amount: int
    currency: str


class DemoPayIn(Schema):
    payment_id: str
    card_number: str = ""
    expiry: str = ""
    cvc: str = ""
    name: str | None = None
    saved_card_id: str | None = None


class PaymentProof(Schema):
    provider_order_id: str
    provider_payment_id: str | None = None  # demo gateway only
    signature: str | None = None  # demo gateway only


class CheckoutIn(Schema):
    items: list[CartLine] = Field(min_length=1, max_length=50)
    address: AddressIn
    save_address: bool = False
    shipping_method_id: str
    payment_method: Literal["ONLINE", "COD"]
    payment: PaymentProof | None = None
    coupon: str | None = None
    notes: str | None = Field(default=None, max_length=500)


# ───────────── Orders ─────────────
class OrderItemOut(Schema):
    id: str
    product_id: str | None = None
    variant_id: str | None = None
    name: str
    variant_name: str | None = None
    sku: str | None = None
    slug: str | None = None
    image: str
    price: int
    quantity: int
    returned_quantity: int = 0


class OrderEventOut(Schema):
    id: str
    status: str
    title: str
    note: str | None = None
    actor: str
    public: bool
    created_at: UTCDatetime


class CustomerRef(Schema):
    id: str
    name: str
    email: str
    phone: str | None = None


class PaymentOut(Schema):
    id: str
    order_id: str | None = None
    order_number: str | None = None
    provider: str
    provider_order_id: str | None = None
    provider_payment_id: str | None = None
    method: str | None = None
    amount: int
    currency: str
    status: str
    error: str | None = None
    customer_email: str | None = None
    created_at: UTCDatetime


class RefundOut(Schema):
    id: str
    order_id: str
    order_number: str | None = None
    return_id: str | None = None
    amount: int
    reason: str | None = None
    method: str
    status: str
    provider_ref: str | None = None
    created_by: str | None = None
    created_at: UTCDatetime


class ReturnOut(Schema):
    id: str
    rma_number: str
    order_id: str
    order_number: str
    items: list[dict]
    reason: str
    details: str | None = None
    status: str
    refund_amount: int
    admin_note: str | None = None
    customer: CustomerRef | None = None
    created_at: UTCDatetime
    updated_at: UTCDatetime


class OrderOut(Schema):
    id: str
    order_number: str
    email: str
    status: str
    payment_method: str
    payment_status: str
    subtotal: int
    discount: int
    shipping: int
    cod_fee: int
    tax: int
    total: int
    refunded_amount: int = 0
    coupon_code: str | None = None
    shipping_method: str | None = None
    address: dict
    notes: str | None = None
    courier: str | None = None
    tracking_number: str | None = None
    tracking_url: str | None = None
    estimated_delivery: UTCDatetime | None = None
    delivered_at: UTCDatetime | None = None
    created_at: UTCDatetime
    updated_at: UTCDatetime
    items: list[OrderItemOut]
    events: list[OrderEventOut] = []
    returns: list[ReturnOut] = []
    can_cancel: bool = False
    can_return: bool = False
    customer: CustomerRef | None = None
    payments: list[PaymentOut] = []
    refunds: list[RefundOut] = []


class ReturnItemIn(Schema):
    order_item_id: str
    quantity: int = Field(ge=1, le=50)


class ReturnIn(Schema):
    items: list[ReturnItemIn] = Field(min_length=1)
    reason: str = Field(min_length=3, max_length=60)
    details: str | None = Field(default=None, max_length=1000)


# ───────────── Content ─────────────
class SubscribeIn(Schema):
    email: EmailStr


class MessageIn(Schema):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=40)
    subject: str | None = Field(default=None, max_length=200)
    message: str = Field(min_length=10, max_length=5000)


class MessageOut(MessageIn):
    id: str
    email: str
    status: str
    created_at: UTCDatetime


class StatusIn(Schema):
    status: str


class ApplicationLine(Schema):
    slug: str = Field(min_length=1, max_length=200)
    quantity: int = Field(ge=1, le=100000)
    name: str | None = None


class PartnerApplicationIn(Schema):
    kind: Literal["DISTRIBUTOR", "INTRODUCER"] = "DISTRIBUTOR"
    company_name: str = Field(min_length=2, max_length=160)
    company_email: EmailStr
    company_phone: str = Field(min_length=6, max_length=40)
    address: str = Field(min_length=3, max_length=255)
    city: str = Field(min_length=2, max_length=120)
    post_code: str = Field(min_length=2, max_length=20)
    country: str = Field(min_length=2, max_length=80)
    business_type: str = Field(min_length=2, max_length=120)
    website: str | None = Field(default=None, max_length=255)
    contact_person: str = Field(min_length=2, max_length=120)
    position: str = Field(min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=40)
    email: EmailStr | None = None
    products: list[ApplicationLine] = Field(default_factory=list, max_length=60)
    comments: str | None = Field(default=None, max_length=5000)


class PartnerApplicationOut(Schema):
    id: str
    reference: str
    kind: str
    company_name: str
    company_email: str
    company_phone: str
    address: str
    city: str
    post_code: str
    country: str
    business_type: str
    website: str | None = None
    contact_person: str
    position: str
    phone: str | None = None
    email: str | None = None
    products: list[ApplicationLine]
    comments: str | None = None
    status: str
    admin_note: str | None = None
    created_at: UTCDatetime
    updated_at: UTCDatetime


class PartnerApplicationUpdate(Schema):
    status: Literal["NEW", "REVIEWING", "APPROVED", "DECLINED"] | None = None
    admin_note: str | None = Field(default=None, max_length=5000)


class ApplicationReceipt(Schema):
    reference: str


class BannerIn(Schema):
    placement: Literal["HERO", "PROMO", "STRIP"] = "HERO"
    eyebrow: str | None = Field(default=None, max_length=80)
    title: str = Field(min_length=2, max_length=160)
    subtitle: str | None = Field(default=None, max_length=300)
    image: str | None = None
    photo: str | None = None
    cta_label: str | None = Field(default=None, max_length=40)
    cta_href: str | None = Field(default=None, max_length=300)
    accent: str | None = Field(default=None, max_length=20)
    sort_order: int = 0
    is_active: bool = True
    starts_at: UTCDatetime | None = None
    ends_at: UTCDatetime | None = None


class BannerOut(BannerIn):
    id: str
    created_at: UTCDatetime


class PageIn(Schema):
    slug: str = Field(min_length=2, max_length=80)
    title: str = Field(min_length=2, max_length=160)
    content: str = ""
    meta_description: str | None = Field(default=None, max_length=300)
    is_published: bool = True


class PageOut(PageIn):
    id: str
    updated_at: UTCDatetime


# ───────────── Blog ─────────────
_SLUG = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"


class BlogPostIn(Schema):
    slug: str = Field(min_length=2, max_length=160, pattern=_SLUG)
    title: str = Field(min_length=3, max_length=220)
    excerpt: str | None = Field(default=None, max_length=500)
    content: str = ""
    cover_image: str | None = Field(default=None, max_length=500)
    author: str = Field(default="Supremo Nutrition Team", min_length=2, max_length=120)
    category: str | None = Field(default=None, max_length=80)
    tags: list[str] = Field(default_factory=list, max_length=20)
    product_slugs: list[str] = Field(default_factory=list, max_length=8)
    featured: bool = False
    is_published: bool = False
    published_at: UTCDatetime | None = None
    meta_title: str | None = Field(default=None, max_length=200)
    meta_description: str | None = Field(default=None, max_length=300)


class BlogCardOut(Schema):
    id: str
    slug: str
    title: str
    excerpt: str | None
    cover_image: str | None
    author: str
    category: str | None
    tags: list[str]
    featured: bool
    is_published: bool
    published_at: UTCDatetime | None
    reading_minutes: int
    updated_at: UTCDatetime


class BlogPostOut(BlogCardOut):
    content: str
    product_slugs: list[str]
    meta_title: str | None
    meta_description: str | None
    created_at: UTCDatetime


# ───────────── Marketing ─────────────
class CouponIn(Schema):
    code: str = Field(min_length=3, max_length=40)
    description: str | None = None
    type: Literal["PERCENT", "FIXED", "FREE_SHIPPING"] = "PERCENT"
    value: int = Field(ge=0, default=0)
    max_discount: int | None = Field(default=None, ge=0)
    min_order: int = Field(ge=0, default=0)
    usage_limit: int | None = Field(default=None, ge=1)
    per_user_limit: int | None = Field(default=None, ge=1)
    first_order_only: bool = False
    is_public: bool = True
    active: bool = True
    starts_at: UTCDatetime | None = None
    expires_at: UTCDatetime | None = None


class CouponOut(CouponIn):
    id: str
    used_count: int
    created_at: UTCDatetime


class PublicOffer(Schema):
    code: str
    description: str | None = None
    type: str
    value: int
    max_discount: int | None = None
    min_order: int
    first_order_only: bool
    expires_at: UTCDatetime | None = None


# ───────────── Admin ─────────────
class OrderUpdateIn(Schema):
    status: str | None = None
    payment_status: str | None = None
    courier: str | None = None
    tracking_number: str | None = None
    tracking_url: str | None = None
    estimated_delivery: UTCDatetime | None = None
    note: str | None = Field(default=None, max_length=1000)
    notify_customer: bool = True


class OrderNoteIn(Schema):
    note: str = Field(min_length=1, max_length=1000)
    public: bool = False


class RefundIn(Schema):
    amount: int = Field(ge=1)
    reason: str | None = Field(default=None, max_length=255)
    method: Literal["ORIGINAL", "MANUAL"] = "ORIGINAL"
    restock: bool = False


class ReturnUpdateIn(Schema):
    status: Literal["APPROVED", "REJECTED", "PICKED_UP", "RECEIVED", "REFUNDED"]
    admin_note: str | None = Field(default=None, max_length=1000)
    refund_amount: int | None = Field(default=None, ge=0)
    restock: bool = True


class StockAdjustIn(Schema):
    mode: Literal["SET", "ADD"] = "ADD"
    quantity: int
    reason: Literal["RESTOCK", "ADJUSTMENT", "DAMAGED", "RETURN"] = "RESTOCK"
    note: str | None = Field(default=None, max_length=255)


class InventoryRow(Schema):
    variant_id: str
    product_id: str
    product_name: str
    product_slug: str
    image: str
    sku: str
    label: str
    price: int
    stock: int
    low_stock_threshold: int
    is_active: bool
    status: Literal["IN_STOCK", "LOW", "OUT"]


class StockMovementOut(Schema):
    id: str
    variant_id: str
    sku: str
    product_name: str
    label: str
    delta: int
    stock_after: int
    reason: str
    reference: str | None = None
    note: str | None = None
    created_at: UTCDatetime


class CustomerOut(Schema):
    id: str
    name: str
    email: str
    phone: str | None = None
    role: str
    is_active: bool
    marketing_opt_in: bool
    created_at: UTCDatetime
    last_login_at: UTCDatetime | None = None
    order_count: int = 0
    total_spent: int = 0


class CustomerDetail(CustomerOut):
    notes: str | None = None
    addresses: list[AddressOut]
    orders: list[OrderOut]


class CustomerUpdateIn(Schema):
    is_active: bool | None = None
    notes: str | None = None


class RoleIn(Schema):
    name: str = Field(min_length=2, max_length=60)
    description: str | None = None
    permissions: list[str]


class RoleOut(RoleIn):
    id: str
    is_system: bool
    user_count: int = 0


class StaffIn(Schema):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str | None = Field(default=None, min_length=8, max_length=128)
    admin_role_id: str
    is_active: bool = True


class StaffOut(Schema):
    id: str
    name: str
    email: str
    is_active: bool
    admin_role_id: str | None = None
    role_name: str | None = None
    last_login_at: UTCDatetime | None = None
    created_at: UTCDatetime


class AuditOut(Schema):
    id: str
    user_name: str
    action: str
    entity: str
    entity_id: str | None = None
    summary: str | None = None
    created_at: UTCDatetime


class EmailLogOut(Schema):
    id: str
    to: str
    subject: str
    template: str
    status: str
    error: str | None = None
    created_at: UTCDatetime
    sent_at: UTCDatetime | None = None


class StatsOut(Schema):
    revenue: int
    revenue_prev: int
    orders: int
    orders_prev: int
    customers: int
    new_customers: int
    avg_order_value: int
    pending_orders: int
    returns_open: int
    refunded: int
    repeat_rate: float
    revenue_by_day: list[dict]
    status_breakdown: dict[str, int]
    payment_breakdown: dict[str, int]
    category_sales: list[dict]
    top_products: list[dict]
    low_stock: list[InventoryRow]
    recent_orders: list[OrderOut]
    new_messages: int
