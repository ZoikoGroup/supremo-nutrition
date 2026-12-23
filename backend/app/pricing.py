"""Server-side pricing: the only place cart totals are computed. The storefront never sets a price."""

from dataclasses import dataclass, field
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from . import store_settings
from .models import Coupon, Order, Product, ProductVariant, ShippingMethod
from .schemas import CartLine


class CouponError(ValueError):
    pass


class CartError(ValueError):
    pass


def money(pence: int) -> str:
    return f"£{pence / 100:,.2f}"


@dataclass
class PricedLine:
    variant: ProductVariant
    product: Product
    quantity: int

    @property
    def unit_price(self) -> int:
        return self.variant.price

    @property
    def line_total(self) -> int:
        return self.variant.price * self.quantity

    @property
    def image(self) -> str:
        return self.variant.image or (self.product.images[0] if self.product.images else "")


@dataclass
class PricedCart:
    lines: list[PricedLine]
    issues: list[str] = field(default_factory=list)

    @property
    def subtotal(self) -> int:
        return sum(line.line_total for line in self.lines)

    @property
    def mrp_total(self) -> int:
        return sum((line.variant.compare_at_price or line.variant.price) * line.quantity for line in self.lines)

    @property
    def need(self) -> dict[str, int]:
        return {line.variant.id: line.quantity for line in self.lines}


def price_cart(db: Session, items: list[CartLine], strict: bool = True) -> PricedCart:
    """Merges duplicate lines and loads current prices. strict=True raises on any unavailable item;
    strict=False (quotes) drops/clamps lines and reports issues so the bag can be fixed."""
    qty: dict[str, int] = {}
    for line in items:
        qty[line.variant_id] = qty.get(line.variant_id, 0) + line.quantity
    variants = {
        v.id: v
        for v in db.scalars(
            select(ProductVariant).where(ProductVariant.id.in_(qty)).options(selectinload(ProductVariant.product))
        ).all()
    }
    out = PricedCart(lines=[])
    for vid, q in qty.items():
        v = variants.get(vid)
        if not v or not v.is_active or not v.product.is_active:
            msg = "An item in your bag is no longer available"
            if strict:
                raise CartError(msg)
            out.issues.append(msg)
            continue
        if v.stock <= 0:
            msg = f"{v.product.name} ({v.label}) is out of stock"
            if strict:
                raise CartError(msg)
            out.issues.append(msg)
            continue
        if v.stock < q:
            msg = f"Only {v.stock} left of {v.product.name} ({v.label})"
            if strict:
                raise CartError(msg)
            out.issues.append(msg)
            q = v.stock
        out.lines.append(PricedLine(v, v.product, q))
    return out


def find_valid_coupon(db: Session, code: str, subtotal: int, user_id: str | None) -> Coupon:
    coupon = db.scalar(select(Coupon).where(Coupon.code == code.strip().upper()))
    now = datetime.now(timezone.utc)

    def aware(d: datetime) -> datetime:
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)

    if not coupon or not coupon.active:
        raise CouponError("This code isn't valid")
    if coupon.starts_at and aware(coupon.starts_at) > now:
        raise CouponError("This code isn't active yet")
    if coupon.expires_at and aware(coupon.expires_at) < now:
        raise CouponError("This code has expired")
    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        raise CouponError("This code has reached its usage limit")
    if subtotal < coupon.min_order:
        raise CouponError(f"Add {money(coupon.min_order - subtotal)} more to use this code")
    if user_id and (coupon.first_order_only or coupon.per_user_limit):
        valid_orders = select(func.count()).select_from(Order).where(
            Order.user_id == user_id, Order.status != "CANCELLED"
        )
        if coupon.first_order_only and db.scalar(valid_orders):
            raise CouponError("This code is for first orders only")
        if coupon.per_user_limit and db.scalar(valid_orders.where(Order.coupon_code == coupon.code)) >= \
                coupon.per_user_limit:
            raise CouponError("You've already used this code")
    return coupon


def coupon_discount(coupon: Coupon | None, subtotal: int) -> int:
    if not coupon or subtotal < coupon.min_order:
        return 0
    if coupon.type == "PERCENT":
        d = round(subtotal * coupon.value / 100)
        return min(d, coupon.max_discount) if coupon.max_discount else d
    if coupon.type == "FIXED":
        return min(coupon.value, subtotal)
    return 0  # FREE_SHIPPING


def active_shipping_methods(db: Session) -> list[ShippingMethod]:
    return list(db.scalars(
        select(ShippingMethod).where(ShippingMethod.is_active.is_(True)).order_by(ShippingMethod.sort_order)
    ).all())


def compute_totals(
    db: Session, subtotal: int, coupon: Coupon | None, method: ShippingMethod | None, payment_method: str
) -> dict:
    """Single source of truth for order totals (all amounts in pence). Prices include VAT."""
    s = store_settings.all_settings(db)
    discount = coupon_discount(coupon, subtotal)
    goods = subtotal - discount
    shipping = 0
    if method and subtotal > 0:
        free = method.free_above is not None and goods >= method.free_above
        if not free and not (coupon and coupon.type == "FREE_SHIPPING"):
            shipping = method.rate
    cod_fee = int(s["cod_fee"]) if payment_method == "COD" and subtotal > 0 else 0
    vat = float(s["vat_rate"] or 0)
    tax = round(goods - goods / (1 + vat / 100)) if vat else 0
    return {
        "subtotal": subtotal,
        "discount": discount,
        "shipping": shipping,
        "cod_fee": cod_fee,
        "tax": tax,
        "total": goods + shipping + cod_fee,
    }


def cod_allowed(db: Session, method: ShippingMethod | None, total: int) -> bool:
    s = store_settings.all_settings(db)
    return bool(s["cod_enabled"]) and (method is None or method.cod_available) and total <= int(s["cod_max_order"])
