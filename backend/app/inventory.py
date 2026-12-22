"""Stock changes. Every change goes through here so the inventory ledger stays complete."""

from sqlalchemy import update
from sqlalchemy.orm import Session

from .models import Order, ProductVariant, StockMovement, User


class OutOfStock(Exception):
    def __init__(self, variant: ProductVariant):
        super().__init__(f"{variant.product.name} ({variant.label}) just sold out")
        self.variant = variant


def take(db: Session, variant: ProductVariant, qty: int, reference: str) -> None:
    """Atomic decrement — guards against overselling when two shoppers buy the last unit together."""
    res = db.execute(
        update(ProductVariant)
        .where(ProductVariant.id == variant.id, ProductVariant.stock >= qty)
        .values(stock=ProductVariant.stock - qty)
        .execution_options(synchronize_session=False)
    )
    if res.rowcount == 0:
        raise OutOfStock(variant)
    db.refresh(variant, ["stock"])
    db.add(StockMovement(variant_id=variant.id, delta=-qty, stock_after=variant.stock, reason="ORDER",
                         reference=reference))


def put_back(db: Session, variant_id: str | None, qty: int, reason: str, reference: str | None = None,
             note: str | None = None, user: User | None = None) -> None:
    if not variant_id or qty <= 0:
        return
    v = db.get(ProductVariant, variant_id)
    if not v:
        return
    v.stock += qty
    db.add(StockMovement(variant_id=v.id, delta=qty, stock_after=v.stock, reason=reason, reference=reference,
                         note=note, user_id=user.id if user else None))


def adjust(db: Session, v: ProductVariant, new_stock: int, reason: str, note: str | None, user: User) -> None:
    delta = new_stock - v.stock
    if delta == 0:
        return
    v.stock = new_stock
    db.add(StockMovement(variant_id=v.id, delta=delta, stock_after=new_stock, reason=reason, note=note,
                         user_id=user.id))


def restock_order(db: Session, order: Order, reason: str = "CANCEL", user: User | None = None) -> None:
    for item in order.items:
        put_back(db, item.variant_id, item.quantity - item.returned_quantity, reason, order.order_number, user=user)
