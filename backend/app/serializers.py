from datetime import datetime, timedelta, timezone

from .models import Order, Payment, Product, ProductVariant, Refund, ReturnRequest, Review
from .schemas import (
    CategoryRef,
    CustomerRef,
    OrderEventOut,
    OrderItemOut,
    OrderOut,
    PaymentOut,
    ProductCard,
    ProductDetail,
    RefundOut,
    ReturnOut,
    ReviewOut,
    VariantOut,
)

CANCELLABLE = {"PENDING", "CONFIRMED", "PROCESSING"}


def variant_out(v: ProductVariant) -> VariantOut:
    return VariantOut(
        id=v.id, sku=v.sku, flavour=v.flavour, size=v.size, label=v.label, price=v.price,
        compare_at_price=v.compare_at_price, stock=v.stock, low_stock_threshold=v.low_stock_threshold,
        weight_grams=v.weight_grams, image=v.image, is_active=v.is_active,
    )


def _ratings(p: Product) -> tuple[float, int]:
    vals = [r.rating for r in p.reviews if r.approved]
    return (sum(vals) / len(vals), len(vals)) if vals else (0.0, 0)


def _uniq(values) -> list[str]:
    seen: list[str] = []
    for v in values:
        if v and v not in seen:
            seen.append(v)
    return seen


def product_card(p: Product, storefront: bool = True) -> ProductCard:
    variants = [v for v in p.variants if v.is_active] if storefront else list(p.variants)
    buyable = [v for v in variants if v.stock > 0]
    default = min(buyable or variants, key=lambda v: (v.sort_order, v.price)) if variants else None
    rating, count = _ratings(p)
    images = p.images or [""]
    return ProductCard(
        id=p.id,
        slug=p.slug,
        name=p.name,
        tagline=p.tagline,
        brand=p.brand,
        category=CategoryRef.model_validate(p.category) if p.category else None,
        image=images[0],
        hover_image=images[1] if len(images) > 1 else None,
        price=default.price if default else 0,
        compare_at_price=default.compare_at_price if default else None,
        rating=round(rating, 1),
        review_count=count,
        badge=p.badge,
        is_veg=p.is_veg,
        in_stock=bool(buyable),
        total_stock=sum(v.stock for v in variants),
        flavours=_uniq(v.flavour for v in variants),
        sizes=_uniq(v.size for v in variants),
        goals=p.goals or [],
        default_variant=variant_out(default) if default else None,
        variant_count=len(variants),
        featured=p.featured,
        is_active=p.is_active,
    )


def review_out(r: Review) -> ReviewOut:
    return ReviewOut(
        id=r.id, rating=r.rating, title=r.title, body=r.body, verified=r.verified, approved=r.approved,
        created_at=r.created_at, user_name=r.user.name if r.user else "Customer",
    )


def product_detail(p: Product, include_hidden: bool = False, storefront: bool = True) -> ProductDetail:
    card = product_card(p, storefront)
    reviews = sorted((r for r in p.reviews if include_hidden or r.approved), key=lambda r: r.created_at,
                     reverse=True)
    breakdown = {str(i): 0 for i in range(5, 0, -1)}
    for r in p.reviews:
        if r.approved:
            breakdown[str(r.rating)] += 1
    variants = p.variants if not storefront else [v for v in p.variants if v.is_active]
    return ProductDetail(
        **card.model_dump(),
        short_description=p.short_description,
        description=p.description,
        images=p.images or [],
        highlights=p.highlights or [],
        nutrition=p.nutrition or [],
        serving_size=p.serving_size,
        ingredients=p.ingredients,
        how_to_use=p.how_to_use or [],
        faqs=p.faqs or [],
        tags=p.tags or [],
        variants=[variant_out(v) for v in variants],
        reviews=[review_out(r) for r in reviews],
        rating_breakdown=breakdown,
        meta_title=p.meta_title,
        meta_description=p.meta_description,
        sort_order=p.sort_order,
    )


def payment_out(p: Payment) -> PaymentOut:
    return PaymentOut(
        id=p.id, order_id=p.order_id, order_number=p.order.order_number if p.order else None,
        provider=p.provider, provider_order_id=p.provider_order_id, provider_payment_id=p.provider_payment_id,
        method=p.method, amount=p.amount, currency=p.currency, status=p.status, error=p.error,
        customer_email=p.order.email if p.order else None, created_at=p.created_at,
    )


def refund_out(r: Refund) -> RefundOut:
    return RefundOut(
        id=r.id, order_id=r.order_id, order_number=r.order.order_number if r.order else None,
        return_id=r.return_id, amount=r.amount, reason=r.reason, method=r.method, status=r.status,
        provider_ref=r.provider_ref, created_by=r.created_by, created_at=r.created_at,
    )


def return_out(r: ReturnRequest, with_customer: bool = False) -> ReturnOut:
    return ReturnOut(
        id=r.id, rma_number=r.rma_number, order_id=r.order_id, order_number=r.order.order_number,
        items=r.items, reason=r.reason, details=r.details, status=r.status, refund_amount=r.refund_amount,
        admin_note=r.admin_note,
        customer=CustomerRef.model_validate(r.user) if with_customer and r.user else None,
        created_at=r.created_at, updated_at=r.updated_at,
    )


def _aware(d: datetime | None) -> datetime | None:
    return d if d is None or d.tzinfo else d.replace(tzinfo=timezone.utc)


def can_return(o: Order, window_days: int) -> bool:
    if o.status != "DELIVERED" or not o.delivered_at:
        return False
    if any(r.status in {"REQUESTED", "APPROVED", "PICKED_UP", "RECEIVED"} for r in o.returns):
        return False
    if all(i.returned_quantity >= i.quantity for i in o.items):
        return False
    return datetime.now(timezone.utc) <= _aware(o.delivered_at) + timedelta(days=window_days)


def order_out(o: Order, admin: bool = False, return_window: int = 7) -> OrderOut:
    events = [e for e in o.events if admin or e.public]
    return OrderOut(
        id=o.id,
        order_number=o.order_number,
        email=o.email,
        status=o.status,
        payment_method=o.payment_method,
        payment_status=o.payment_status,
        subtotal=o.subtotal,
        discount=o.discount,
        shipping=o.shipping,
        cod_fee=o.cod_fee,
        tax=o.tax,
        total=o.total,
        refunded_amount=o.refunded_amount,
        coupon_code=o.coupon_code,
        shipping_method=o.shipping_method,
        address=o.address or {},
        notes=o.notes,
        courier=o.courier,
        tracking_number=o.tracking_number,
        tracking_url=o.tracking_url,
        estimated_delivery=o.estimated_delivery,
        delivered_at=o.delivered_at,
        created_at=o.created_at,
        updated_at=o.updated_at,
        items=[OrderItemOut.model_validate(i) for i in o.items],
        events=[OrderEventOut.model_validate(e) for e in events],
        returns=[return_out(r) for r in sorted(o.returns, key=lambda r: r.created_at)],
        can_cancel=o.status in CANCELLABLE,
        can_return=can_return(o, return_window),
        customer=CustomerRef.model_validate(o.user) if admin and o.user else None,
        payments=[payment_out(p) for p in o.payments] if admin else [],
        refunds=[refund_out(r) for r in o.refunds] if admin else [],
    )
