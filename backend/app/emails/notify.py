"""High-level email triggers used by the routers. Emails are rendered from plain snapshots while the DB
session is open, then delivered in the background (see sender.py). Failures never break the caller."""

import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .. import store_settings
from ..config import settings
from ..database import SessionLocal
from ..models import Cart, Order, ProductVariant, ReturnRequest, User
from . import templates as t
from .sender import send, send_many

log = logging.getLogger("supremo.mail")


def _safe(fn):
    def wrapper(*args, **kwargs):
        try:
            return fn(*args, **kwargs)
        except Exception:  # noqa: BLE001 — email problems must never break checkout or admin actions
            log.exception("Could not queue email %s", fn.__name__)

    wrapper.__name__ = fn.__name__
    return wrapper


def order_snapshot(o: Order, note: str | None = None) -> dict:
    return {
        "number": o.order_number, "status": o.status, "payment_method": o.payment_method,
        "payment_status": o.payment_status, "subtotal": o.subtotal, "discount": o.discount,
        "shipping": o.shipping, "cod_fee": o.cod_fee, "total": o.total, "coupon": o.coupon_code,
        "shipping_method": o.shipping_method, "address": o.address or {}, "courier": o.courier,
        "tracking": o.tracking_number, "note": note,
        "customer_name": o.user.name if o.user else (o.address or {}).get("fullName", ""),
        "customer_email": o.email,
        "items": [{"name": i.name, "variant_name": i.variant_name, "slug": i.slug, "image": i.image,
                   "price": i.price, "quantity": i.quantity} for i in o.items],
    }


def return_snapshot(r: ReturnRequest) -> dict:
    return {"status": r.status, "rma": r.rma_number, "order_number": r.order.order_number, "reason": r.reason,
            "admin_note": r.admin_note, "items": r.items, "customer_name": r.user.name, "customer_email": r.user.email}


@_safe
def welcome(user: User):
    send(t.welcome(user.name, user.email))


@_safe
def newsletter(email: str):
    send(t.newsletter_welcome(email))


@_safe
def message(m: dict):
    send_many([t.message_received(m), t.admin_new_message(m)])


@_safe
def password_reset(user: User, link: str):
    send(t.password_reset(user.name, user.email, link))


@_safe
def password_changed(user: User):
    send(t.password_changed(user.name, user.email))


@_safe
def order_placed(o: Order):
    snap = order_snapshot(o)
    send_many([t.order_confirmation(snap), t.admin_new_order(snap)])


@_safe
def order_status_changed(o: Order, old_status: str, by: str = "admin", note: str | None = None):
    if o.status == old_status:
        return
    snap = order_snapshot(o, note)
    if o.status == "CANCELLED":
        send(t.order_cancelled(snap, by))
    elif o.status in t.STATUS_COPY:
        send(t.order_status(snap))


@_safe
def refund_issued(o: Order, amount: int):
    send(t.refund_issued(order_snapshot(o), amount))


@_safe
def return_changed(r: ReturnRequest, new: bool = False):
    snap = return_snapshot(r)
    mails = [t.return_update(snap)]
    if new:
        mails.append(t.admin_return_requested(snap))
    send_many(mails)


@_safe
def low_stock(db: Session, before: dict[str, int]):
    """Alerts the store when an order takes a SKU across its low-stock threshold."""
    rows = []
    for v in db.scalars(select(ProductVariant).where(ProductVariant.id.in_(before))
                        .options(selectinload(ProductVariant.product))).all():
        if before[v.id] > v.low_stock_threshold >= v.stock:
            rows.append({"name": v.product.name, "label": v.label, "sku": v.sku, "stock": v.stock})
    if rows:
        send(t.admin_low_stock(rows))


def process_abandoned_carts() -> int:
    """Sends due reminder emails for bags left by signed-in shoppers. Returns how many were sent."""
    hours = settings.reminder_hours
    if not hours:
        return 0
    now = datetime.now(timezone.utc)
    sent = 0
    with SessionLocal() as db:
        carts = db.scalars(select(Cart).where(Cart.reminders_sent < len(hours))).all()
        for cart in carts:
            updated = cart.updated_at if cart.updated_at.tzinfo else cart.updated_at.replace(tzinfo=timezone.utc)
            if now - updated < timedelta(hours=hours[cart.reminders_sent]) or not cart.items:
                continue
            user = db.get(User, cart.user_id)
            qty = {i["variantId"]: i["quantity"] for i in cart.items if "variantId" in i}
            variants = db.scalars(select(ProductVariant).where(ProductVariant.id.in_(qty))
                                  .options(selectinload(ProductVariant.product))).all()
            items = [{"name": v.product.name, "variant_name": v.label, "price": v.price, "quantity": qty[v.id],
                      "image": v.image or (v.product.images or [""])[0]}
                     for v in variants if v.stock > 0 and v.product.is_active]
            cart.reminders_sent += 1
            cart.last_reminder_at = now
            if user and user.is_active and items:
                send(t.cart_reminder({"step": cart.reminders_sent, "name": user.name, "email": user.email,
                                      "items": items}))
                sent += 1
        db.commit()
    return sent


def return_window(db: Session) -> int:
    return int(store_settings.get(db, "return_window_days"))


@_safe
def partner_application(a: dict):
    send_many([t.application_received(a), t.admin_new_application(a)])
