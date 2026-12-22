"""Order lifecycle helpers shared by the customer and admin routers."""

import secrets
import time

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from . import inventory, payments
from .pricing import money
from .models import Order, OrderEvent, Payment, Refund, ReturnRequest, User

ORDER_LOAD = (
    selectinload(Order.items),
    selectinload(Order.events),
    selectinload(Order.user),
    selectinload(Order.payments),
    selectinload(Order.refunds),
    selectinload(Order.returns).selectinload(ReturnRequest.user),
)

EVENT_TITLES = {
    "PENDING": "Order placed",
    "CONFIRMED": "Order confirmed",
    "PROCESSING": "Packing your order",
    "SHIPPED": "Shipped",
    "OUT_FOR_DELIVERY": "Out for delivery",
    "DELIVERED": "Delivered",
    "CANCELLED": "Order cancelled",
    "RETURNED": "Order returned",
}

# Allowed forward moves; CANCELLED is reachable until the parcel leaves.
FLOW = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"]


def new_number(prefix: str = "SN") -> str:
    t = format(int(time.time() * 1000), "X")[-5:]
    return f"{prefix}-{t}{secrets.token_hex(2).upper()}"


def add_event(o: Order, status_: str, title: str | None = None, note: str | None = None, actor: str = "system",
              public: bool = True) -> None:
    o.events.append(OrderEvent(status=status_, title=title or EVENT_TITLES.get(status_, status_.title()),
                               note=note, actor=actor, public=public))


def load(db: Session, order_number: str) -> Order:
    o = db.scalar(select(Order).where(Order.order_number == order_number).options(*ORDER_LOAD))
    if not o:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found")
    return o


def captured_payment(o: Order) -> Payment | None:
    return next((p for p in o.payments if p.status in {"CAPTURED", "REFUNDED"} and p.provider_payment_id), None)


def refund(db: Session, o: Order, amount: int, reason: str | None, method: str, actor: str,
           return_req: ReturnRequest | None = None) -> Refund:
    """Refunds money on an order (through the gateway when method=ORIGINAL). Caller commits."""
    refundable = o.total - o.refunded_amount
    if o.payment_status not in {"PAID", "PARTIALLY_REFUNDED"}:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Only paid orders can be refunded")
    if amount > refundable:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"At most {money(refundable)} can still be refunded")
    ref = None
    if method == "ORIGINAL":
        pay = captured_payment(o)
        if not pay:
            raise HTTPException(status.HTTP_400_BAD_REQUEST,
                                "No online payment to refund to — use a manual refund (bank transfer)")
        try:
            ref = payments.refund(pay.provider_payment_id if pay.provider == "demo" else pay.provider_order_id, amount)
        except payments.PaymentError as e:
            raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(e))
    r = Refund(order_id=o.id, return_id=return_req.id if return_req else None, amount=amount, reason=reason,
               method=method, status="PROCESSED", provider_ref=ref, created_by=actor)
    o.refunds.append(r)
    o.refunded_amount += amount
    o.payment_status = "REFUNDED" if o.refunded_amount >= o.total else "PARTIALLY_REFUNDED"
    if o.payment_status == "REFUNDED":
        for p in o.payments:
            if p.status == "CAPTURED":
                p.status = "REFUNDED"
    add_event(o, o.status, "Refund issued", f"{money(amount)} refunded" + (f" — {reason}" if reason else ""),
              actor)
    return r


def cancel(db: Session, o: Order, actor: User, by: str, reason: str | None = None) -> None:
    """Cancels an order: restocks, refunds online payments in full. Caller commits."""
    if o.status not in {"PENDING", "CONFIRMED", "PROCESSING"}:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This order can no longer be cancelled")
    inventory.restock_order(db, o, "CANCEL", actor if by == "admin" else None)
    o.status = "CANCELLED"
    add_event(o, "CANCELLED", note=reason or ("Cancelled at your request" if by == "customer" else None),
              actor="customer" if by == "customer" else actor.name)
    if o.payment_method == "ONLINE" and o.payment_status == "PAID" and o.total > o.refunded_amount:
        refund(db, o, o.total - o.refunded_amount, "Order cancelled", "ORIGINAL",
               "customer" if by == "customer" else actor.name)
    elif o.payment_method == "COD":
        o.payment_status = "VOID" if o.payment_status == "PENDING" else o.payment_status
