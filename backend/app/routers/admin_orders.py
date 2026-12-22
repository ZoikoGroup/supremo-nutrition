import csv
import io
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .. import inventory
from ..database import get_db
from ..emails import notify
from ..models import Order, Payment, Refund, ReturnRequest, User
from ..orders import FLOW, ORDER_LOAD, add_event, cancel, load, refund
from ..schemas import (
    OrderNoteIn, OrderOut, OrderUpdateIn, Page, PaymentOut, RefundIn, RefundOut, ReturnOut, ReturnUpdateIn,
)
from ..security import audit, require
from ..serializers import order_out, payment_out, refund_out, return_out

router = APIRouter(prefix="/api/admin", tags=["admin: orders"])


def _filtered(status_filter, payment, q, date_from, date_to):
    stmt = select(Order).join(User)
    if status_filter:
        stmt = stmt.where(Order.status.in_(status_filter.split(",")))
    if payment:
        stmt = stmt.where(Order.payment_status == payment)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Order.order_number.ilike(like), User.email.ilike(like), User.name.ilike(like),
                              Order.tracking_number.ilike(like)))
    if date_from:
        stmt = stmt.where(Order.created_at >= date_from)
    if date_to:
        stmt = stmt.where(Order.created_at <= date_to)
    return stmt


@router.get("/orders", response_model=Page[OrderOut])
def admin_orders(
    status_filter: str | None = Query(None, alias="status"),
    payment: str | None = None,
    q: str | None = None,
    date_from: datetime | None = Query(None, alias="from"),
    date_to: datetime | None = Query(None, alias="to"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100, alias="pageSize"),
    _: User = Depends(require("orders")),
    db: Session = Depends(get_db),
):
    stmt = _filtered(status_filter, payment, q, date_from, date_to)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.options(*ORDER_LOAD).order_by(Order.created_at.desc())
                      .offset((page - 1) * page_size).limit(page_size)).all()
    return Page(items=[order_out(o, admin=True) for o in rows], total=total, page=page, page_size=page_size)


@router.get("/orders/export.csv")
def export_orders(
    status_filter: str | None = Query(None, alias="status"),
    payment: str | None = None,
    q: str | None = None,
    date_from: datetime | None = Query(None, alias="from"),
    date_to: datetime | None = Query(None, alias="to"),
    _: User = Depends(require("orders")),
    db: Session = Depends(get_db),
):
    rows = db.scalars(_filtered(status_filter, payment, q, date_from, date_to).options(*ORDER_LOAD)
                      .order_by(Order.created_at.desc())).all()
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Order", "Date", "Customer", "Email", "Status", "Payment", "Payment status", "Items", "Subtotal",
                "Discount", "Shipping", "Total", "Refunded", "Coupon", "Postcode", "Tracking"])
    for o in rows:
        w.writerow([o.order_number, o.created_at.strftime("%Y-%m-%d %H:%M"), o.user.name, o.email, o.status,
                    o.payment_method, o.payment_status, sum(i.quantity for i in o.items), o.subtotal / 100,
                    o.discount / 100, o.shipping / 100, o.total / 100, o.refunded_amount / 100, o.coupon_code or "",
                    (o.address or {}).get("postalCode", ""), o.tracking_number or ""])
    buf.seek(0)
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=orders.csv"})


@router.get("/orders/{order_number}", response_model=OrderOut)
def admin_order(order_number: str, _: User = Depends(require("orders")), db: Session = Depends(get_db)):
    return order_out(load(db, order_number), admin=True)


@router.patch("/orders/{order_number}", response_model=OrderOut)
def update_order(order_number: str, body: OrderUpdateIn, user: User = Depends(require("orders")),
                 db: Session = Depends(get_db)):
    o = load(db, order_number)
    old = o.status
    shipping_changed = False
    for field in ("courier", "tracking_number", "tracking_url", "estimated_delivery"):
        if field not in body.model_fields_set:  # omitted = unchanged; an explicit null or "" clears it
            continue
        val = getattr(body, field)
        if (val or None) != getattr(o, field):
            setattr(o, field, val or None)
            shipping_changed = True

    if body.status and body.status != o.status:
        if o.status in {"CANCELLED", "RETURNED"}:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Closed orders can't be reopened")
        if body.status == "CANCELLED":
            cancel(db, o, user, by="admin", reason=body.note)
        elif body.status in FLOW:
            if FLOW.index(body.status) < FLOW.index(o.status):
                raise HTTPException(status.HTTP_400_BAD_REQUEST, "Orders can only move forward")
            if body.status in {"SHIPPED", "OUT_FOR_DELIVERY"} and not o.tracking_number:
                raise HTTPException(status.HTTP_400_BAD_REQUEST, "Add a courier and tracking number first")
            o.status = body.status
            note = body.note
            if body.status == "SHIPPED":
                note = note or f"{o.courier or 'Courier'} · tracking {o.tracking_number}"
            add_event(o, body.status, note=note, actor=user.name)
            if body.status == "DELIVERED":
                o.delivered_at = datetime.now(timezone.utc)
                if o.payment_method == "COD":
                    o.payment_status = "PAID"
                    for p in o.payments:
                        if p.provider == "cod":
                            p.status = "CAPTURED"
        else:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Unknown status")
    elif shipping_changed:
        add_event(o, o.status, "Shipping details updated",
                  f"{o.courier or 'Courier'} · tracking {o.tracking_number}" if o.tracking_number else None,
                  user.name)
    elif body.note:
        add_event(o, o.status, "Note", body.note, user.name, public=False)

    if body.payment_status and body.payment_status != o.payment_status:
        o.payment_status = body.payment_status
        add_event(o, o.status, f"Payment marked {body.payment_status.lower()}", actor=user.name, public=False)

    audit(db, user, "update", "order", o.order_number, f"{old} → {o.status}")
    db.commit()
    if body.notify_customer:
        notify.order_status_changed(o, old, by="admin", note=body.note)
    return order_out(load(db, order_number), admin=True)


@router.post("/orders/{order_number}/notes", response_model=OrderOut)
def add_note(order_number: str, body: OrderNoteIn, user: User = Depends(require("orders")),
             db: Session = Depends(get_db)):
    o = load(db, order_number)
    add_event(o, o.status, "Update" if body.public else "Internal note", body.note, user.name, public=body.public)
    db.commit()
    return order_out(load(db, order_number), admin=True)


@router.post("/orders/{order_number}/refund", response_model=OrderOut)
def refund_order(order_number: str, body: RefundIn, user: User = Depends(require("payments")),
                 db: Session = Depends(get_db)):
    o = load(db, order_number)
    refund(db, o, body.amount, body.reason, body.method, user.name)
    if body.restock:
        inventory.restock_order(db, o, "RETURN", user)
    audit(db, user, "refund", "order", o.order_number, f"{body.amount / 100:.2f} ({body.method})")
    db.commit()
    notify.refund_issued(o, body.amount)
    return order_out(load(db, order_number), admin=True)


# ───────────── Payments & refunds ─────────────
@router.get("/payments", response_model=Page[PaymentOut])
def admin_payments(
    status_filter: str | None = Query(None, alias="status"),
    provider: str | None = None,
    q: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100, alias="pageSize"),
    _: User = Depends(require("payments")),
    db: Session = Depends(get_db),
):
    stmt = select(Payment).outerjoin(Order, Payment.order_id == Order.id)
    if status_filter:
        stmt = stmt.where(Payment.status == status_filter)
    if provider:
        stmt = stmt.where(Payment.provider == provider)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Order.order_number.ilike(like), Payment.provider_order_id.ilike(like),
                              Payment.provider_payment_id.ilike(like), Order.email.ilike(like)))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.options(selectinload(Payment.order)).order_by(Payment.created_at.desc())
                      .offset((page - 1) * page_size).limit(page_size)).all()
    return Page(items=[payment_out(p) for p in rows], total=total, page=page, page_size=page_size)


@router.get("/refunds", response_model=list[RefundOut])
def admin_refunds(_: User = Depends(require("payments")), db: Session = Depends(get_db)):
    rows = db.scalars(select(Refund).options(selectinload(Refund.order)).order_by(Refund.created_at.desc())
                      .limit(200)).all()
    return [refund_out(r) for r in rows]


# ───────────── Returns ─────────────
@router.get("/returns", response_model=list[ReturnOut])
def admin_returns(status_filter: str | None = Query(None, alias="status"), _: User = Depends(require("returns")),
                  db: Session = Depends(get_db)):
    stmt = select(ReturnRequest).options(selectinload(ReturnRequest.order), selectinload(ReturnRequest.user)) \
        .order_by(ReturnRequest.created_at.desc())
    if status_filter:
        stmt = stmt.where(ReturnRequest.status == status_filter)
    return [return_out(r, with_customer=True) for r in db.scalars(stmt).all()]


RETURN_FLOW = {
    "REQUESTED": {"APPROVED", "REJECTED"},
    "APPROVED": {"PICKED_UP", "RECEIVED", "REJECTED"},
    "PICKED_UP": {"RECEIVED"},
    "RECEIVED": {"REFUNDED"},
}


@router.patch("/returns/{return_id}", response_model=ReturnOut)
def update_return(return_id: str, body: ReturnUpdateIn, user: User = Depends(require("returns")),
                  db: Session = Depends(get_db)):
    r = db.scalar(select(ReturnRequest).where(ReturnRequest.id == return_id)
                  .options(selectinload(ReturnRequest.user)))
    if not r:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Return not found")
    if body.status not in RETURN_FLOW.get(r.status, set()):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"A {r.status.lower()} return can't move to "
                                                         f"{body.status.lower()}")
    o = load(db, r.order.order_number)
    if body.admin_note is not None:
        r.admin_note = body.admin_note or None
    if body.refund_amount is not None:
        r.refund_amount = body.refund_amount

    if body.status == "RECEIVED":
        by_id = {i.id: i for i in o.items}
        for line in r.items:
            item = by_id.get(line["orderItemId"])
            if item:
                item.returned_quantity += line["quantity"]
                if body.restock:
                    inventory.put_back(db, item.variant_id, line["quantity"], "RETURN", r.rma_number, user=user)
        if all(i.returned_quantity >= i.quantity for i in o.items):
            o.status = "RETURNED"
    if body.status == "REFUNDED" and r.refund_amount:
        method = "ORIGINAL" if o.payment_method == "ONLINE" else "MANUAL"
        refund(db, o, r.refund_amount, f"Return {r.rma_number}", method, user.name, r)
    r.status = body.status
    add_event(o, o.status, f"Return {body.status.lower().replace('_', ' ')}", r.rma_number, user.name)
    audit(db, user, body.status.lower(), "return", r.rma_number)
    db.commit()
    notify.return_changed(r)
    if body.status == "REFUNDED" and r.refund_amount:
        notify.refund_issued(o, r.refund_amount)
    return return_out(r, with_customer=True)
