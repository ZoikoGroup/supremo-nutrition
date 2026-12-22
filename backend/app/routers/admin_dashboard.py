from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Category, Message, Order, OrderItem, Product, ProductVariant, Refund, ReturnRequest, User
from ..orders import ORDER_LOAD
from ..schemas import InventoryRow, StatsOut
from ..security import require
from ..serializers import order_out

router = APIRouter(prefix="/api/admin", tags=["admin: dashboard"])


def inventory_row(v: ProductVariant) -> InventoryRow:
    p = v.product
    state = "OUT" if v.stock <= 0 else "LOW" if v.stock <= v.low_stock_threshold else "IN_STOCK"
    return InventoryRow(variant_id=v.id, product_id=p.id, product_name=p.name, product_slug=p.slug,
                        image=v.image or (p.images or [""])[0], sku=v.sku, label=v.label, price=v.price,
                        stock=v.stock, low_stock_threshold=v.low_stock_threshold, is_active=v.is_active and p.is_active,
                        status=state)


@router.get("/stats", response_model=StatsOut, dependencies=[Depends(require("dashboard"))])
def stats(days: int = Query(30, ge=7, le=365), db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    since = (now - timedelta(days=days - 1)).replace(hour=0, minute=0, second=0, microsecond=0)
    prev_since = since - timedelta(days=days)
    valid = Order.status != "CANCELLED"

    def window(start, end):
        return valid, Order.created_at >= start, Order.created_at < end

    revenue = db.scalar(select(func.coalesce(func.sum(Order.total - Order.refunded_amount), 0))
                        .where(*window(since, now + timedelta(seconds=1)))) or 0
    revenue_prev = db.scalar(select(func.coalesce(func.sum(Order.total - Order.refunded_amount), 0))
                             .where(*window(prev_since, since))) or 0
    orders = db.scalar(select(func.count()).select_from(Order).where(*window(since, now + timedelta(seconds=1)))) or 0
    orders_prev = db.scalar(select(func.count()).select_from(Order).where(*window(prev_since, since))) or 0
    customers = db.scalar(select(func.count()).select_from(User).where(User.role == "CUSTOMER")) or 0
    new_customers = db.scalar(select(func.count()).select_from(User)
                              .where(User.role == "CUSTOMER", User.created_at >= since)) or 0
    pending = db.scalar(select(func.count()).select_from(Order)
                        .where(Order.status.in_(["PENDING", "CONFIRMED", "PROCESSING"]))) or 0
    returns_open = db.scalar(select(func.count()).select_from(ReturnRequest)
                             .where(ReturnRequest.status.in_(["REQUESTED", "APPROVED", "PICKED_UP", "RECEIVED"]))) or 0
    refunded = db.scalar(select(func.coalesce(func.sum(Refund.amount), 0)).where(Refund.created_at >= since)) or 0
    new_messages = db.scalar(select(func.count()).select_from(Message).where(Message.status == "NEW")) or 0

    buyers = db.execute(select(Order.user_id, func.count()).where(valid).group_by(Order.user_id)).all()
    repeat_rate = round(100 * sum(1 for _, n in buyers if n > 1) / len(buyers), 1) if buyers else 0.0

    recent = db.scalars(select(Order).where(valid, Order.created_at >= since)).all()
    by_day: dict[str, dict] = defaultdict(lambda: {"revenue": 0, "orders": 0})
    pay = Counter()
    for o in recent:
        d = o.created_at.date().isoformat()
        by_day[d]["revenue"] += o.total - o.refunded_amount
        by_day[d]["orders"] += 1
        pay[o.payment_method] += 1
    series = [{"date": (since + timedelta(days=i)).date().isoformat(),
               **by_day.get((since + timedelta(days=i)).date().isoformat(), {"revenue": 0, "orders": 0})}
              for i in range(days)]

    breakdown = Counter(db.scalars(select(Order.status).where(Order.created_at >= since)).all())

    item_rows = db.execute(
        select(OrderItem.product_id, OrderItem.name, func.sum(OrderItem.quantity),
               func.sum(OrderItem.quantity * OrderItem.price))
        .join(Order).where(valid, Order.created_at >= since)
        .group_by(OrderItem.product_id, OrderItem.name)
    ).all()
    cat_of = dict(db.execute(select(Product.id, Category.name).join(Category, Product.category_id == Category.id)).all())
    by_cat: dict[str, int] = defaultdict(int)
    for pid, _, _, rev in item_rows:
        by_cat[cat_of.get(pid, "Other")] += int(rev or 0)
    top = sorted(item_rows, key=lambda r: r[3] or 0, reverse=True)[:6]

    low = db.scalars(
        select(ProductVariant).join(Product)
        .where(Product.is_active.is_(True), ProductVariant.is_active.is_(True),
               ProductVariant.stock <= ProductVariant.low_stock_threshold)
        .options(selectinload(ProductVariant.product)).order_by(ProductVariant.stock).limit(8)
    ).all()
    latest = db.scalars(select(Order).options(*ORDER_LOAD).order_by(Order.created_at.desc()).limit(8)).all()

    return StatsOut(
        revenue=revenue, revenue_prev=revenue_prev, orders=orders, orders_prev=orders_prev, customers=customers,
        new_customers=new_customers, avg_order_value=revenue // orders if orders else 0, pending_orders=pending,
        returns_open=returns_open, refunded=refunded, repeat_rate=repeat_rate, revenue_by_day=series,
        status_breakdown=dict(breakdown), payment_breakdown=dict(pay),
        category_sales=sorted([{"name": k, "revenue": v} for k, v in by_cat.items()], key=lambda r: -r["revenue"]),
        top_products=[{"productId": pid, "name": n, "units": int(u or 0), "revenue": int(r or 0)}
                      for pid, n, u, r in top],
        low_stock=[inventory_row(v) for v in low],
        recent_orders=[order_out(o, admin=True) for o in latest],
        new_messages=new_messages,
    )
