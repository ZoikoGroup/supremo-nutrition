"""Checkout: quote → (online) payment → order.

The bag is re-priced on the server at every step. Online orders are created only after the gateway
payment is verified for the exact total; if the order then fails (e.g. the last unit sold), the payment
is refunded automatically.
"""

import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import inventory, payments
from ..config import settings
from ..database import get_db
from ..emails import notify
from ..models import Address, Cart, Coupon, Order, OrderItem, Payment, SavedCard, ShippingMethod, User
from ..orders import ORDER_LOAD, add_event, new_number
from ..pricing import (
    CartError, CouponError, money, active_shipping_methods, cod_allowed, compute_totals, find_valid_coupon, price_cart,
)
from ..schemas import (
    CartLineOut, CheckoutIn, CouponApplied, DemoPayIn, Ok, OrderOut, PaymentStartIn, PaymentStartOut, QuoteIn,
    QuoteOut, ShippingMethodOut,
)
from ..security import get_current_user, get_optional_user
from ..serializers import order_out

router = APIRouter(prefix="/api/checkout", tags=["checkout"])
log = logging.getLogger("supremo.checkout")


def _bad(msg: str, code: int = status.HTTP_400_BAD_REQUEST):
    raise HTTPException(code, msg)


def _method(db: Session, method_id: str | None) -> ShippingMethod | None:
    methods = active_shipping_methods(db)
    if method_id:
        m = next((m for m in methods if m.id == method_id), None)
        if not m:
            _bad("Choose a delivery option")
        return m
    return methods[0] if methods else None


@router.get("/payment-config")
def payment_config():
    """Tells the storefront which gateway to show. The publishable key is public by design."""
    return {"provider": payments.provider(), "publishableKey": settings.stripe_publishable_key or None,
            "currency": settings.currency}


@router.post("/quote", response_model=QuoteOut)
def quote(body: QuoteIn, user: User | None = Depends(get_optional_user), db: Session = Depends(get_db)):
    """Live pricing for the bag and checkout pages. Never fails on a bad coupon — reports it instead."""
    cart = price_cart(db, body.items, strict=False)
    methods = active_shipping_methods(db)
    method = next((m for m in methods if m.id == body.shipping_method_id), methods[0] if methods else None)
    coupon, coupon_error = None, None
    if body.coupon:
        try:
            coupon = find_valid_coupon(db, body.coupon, cart.subtotal, user.id if user else None)
        except CouponError as e:
            coupon_error = str(e)
    totals = compute_totals(db, cart.subtotal, coupon, method, body.payment_method)
    return QuoteOut(
        lines=[CartLineOut(variant_id=line.variant.id, product_id=line.product.id, slug=line.product.slug,
                           name=line.product.name, variant_name=line.variant.label, sku=line.variant.sku,
                           price=line.unit_price, compare_at_price=line.variant.compare_at_price, image=line.image,
                           stock=line.variant.stock, quantity=line.quantity) for line in cart.lines],
        mrp_total=cart.mrp_total,
        coupon=CouponApplied.model_validate(coupon) if coupon else None,
        coupon_error=coupon_error,
        shipping_method_id=method.id if method else None,
        shipping_methods=[ShippingMethodOut.model_validate(m) for m in methods],
        cod_available=cod_allowed(db, method, totals["total"]),
        issues=cart.issues,
        **totals,
    )


def _priced(db: Session, body, user: User):
    try:
        cart = price_cart(db, body.items, strict=True)
    except CartError as e:
        _bad(str(e))
    if not cart.lines:
        _bad("Your bag is empty")
    method = _method(db, body.shipping_method_id)
    coupon: Coupon | None = None
    if body.coupon:
        try:
            coupon = find_valid_coupon(db, body.coupon, cart.subtotal, user.id)
        except CouponError as e:
            _bad(str(e))
    totals = compute_totals(db, cart.subtotal, coupon, method, body.payment_method)
    return cart, method, coupon, totals


@router.post("/payment", response_model=PaymentStartOut)
def start_payment(body: PaymentStartIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Prices the bag and opens a payment for exactly that amount."""
    _, _, _, totals = _priced(db, body.model_copy(update={"payment_method": "ONLINE"}), user)
    card = _saved_card(db, user, body.saved_card_id) if body.saved_card_id else None
    try:
        intent_id, client_secret = payments.open_intent(totals["total"], user, card)
    except payments.PaymentError as e:
        _bad(str(e), status.HTTP_502_BAD_GATEWAY)
    p = Payment(user_id=user.id, provider=payments.provider(), provider_order_id=intent_id, amount=totals["total"],
                currency=settings.currency)
    db.add(p)
    db.commit()
    return PaymentStartOut(provider=p.provider, payment_id=p.id, provider_order_id=intent_id,
                           client_secret=client_secret, publishable_key=settings.stripe_publishable_key or None,
                           amount=p.amount, currency=p.currency)


def _saved_card(db: Session, user: User, card_id: str) -> SavedCard:
    card = db.get(SavedCard, card_id)
    if not card or card.user_id != user.id or card.provider != payments.provider():
        _bad("This saved card is no longer available. Please choose another.")
    if payments.card_expired(card):
        _bad("This saved card has expired. Please choose another.")
    return card


@router.post("/demo-pay")
def demo_pay(body: DemoPayIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """The built-in test gateway (only when Stripe isn't configured). Card 4000 0000 0000 0002 declines."""
    if payments.provider() != "demo":
        _bad("Demo payments are disabled")
    p = db.get(Payment, body.payment_id)
    if not p or p.user_id != user.id or p.status != "CREATED":
        _bad("This payment session has expired. Please try again.")
    try:
        if body.saved_card_id:
            pay_id, sig = payments.demo_charge_saved(p.provider_order_id, _saved_card(db, user, body.saved_card_id))
        else:
            pay_id, sig = payments.demo_charge(p.provider_order_id, body.card_number, body.expiry, body.cvc)
    except payments.PaymentError as e:
        p.status, p.error = "FAILED", str(e)
        db.commit()
        _bad(str(e), status.HTTP_402_PAYMENT_REQUIRED)
    return {"providerOrderId": p.provider_order_id, "providerPaymentId": pay_id, "signature": sig}


@router.post("/payment-failed", response_model=Ok)
def payment_failed(body: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """The storefront reports a declined/abandoned attempt so admins can see it under Payments."""
    p = db.scalar(select(Payment).where(Payment.provider_order_id == str(body.get("providerOrderId", ""))))
    if p and p.user_id == user.id and p.status == "CREATED":
        p.status, p.error = "FAILED", str(body.get("reason") or "Payment failed")[:255]
        db.commit()
    return Ok()


@router.post("/orders", response_model=OrderOut, status_code=201)
def place_order(body: CheckoutIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart, method, coupon, totals = _priced(db, body, user)
    payment: Payment | None = None

    if body.payment_method == "COD":
        if not cod_allowed(db, method, totals["total"]):
            _bad("Cash on delivery isn't available for this order")
    else:
        proof = body.payment
        if not proof:
            _bad("Payment is missing, please try again")
        payment = db.scalar(select(Payment).where(Payment.provider_order_id == proof.provider_order_id))
        if not payment or payment.user_id != user.id:
            _bad("We couldn't find this payment")
        if payment.order_id or payment.status == "CAPTURED":
            _bad("This payment has already been used for an order", status.HTTP_409_CONFLICT)
        try:
            ref, pay_method = payments.verify(proof.provider_order_id, user, payment.amount,
                                              proof.provider_payment_id, proof.signature)
        except payments.PaymentError as e:
            payment.status, payment.error = "FAILED", str(e)[:255]
            db.commit()
            _bad(str(e), status.HTTP_402_PAYMENT_REQUIRED)
        payment.provider_payment_id, payment.method, payment.status = ref, pay_method, "CAPTURED"
        db.commit()
        if payment.amount != totals["total"]:  # the bag changed after the payment was opened
            payments.refund(_refund_ref(payment), None)
            payment.status = "REFUNDED"
            db.commit()
            _bad("Your bag changed while paying, so the payment was refunded. Please check out again.",
                 status.HTTP_409_CONFLICT)

    stock_before = {line.variant.id: line.variant.stock for line in cart.lines}
    try:
        order = _create_order(db, body, user, cart, method, coupon, totals, payment)
    except Exception as e:
        db.rollback()
        if payment:  # the customer was charged but no order exists: give the money back
            try:
                payments.refund(_refund_ref(payment), None)
                payment = db.get(Payment, payment.id)
                payment.status, payment.error = "REFUNDED", "Order could not be created"
                db.commit()
            except Exception:  # noqa: BLE001
                log.exception("Automatic refund failed for %s", payment.provider_payment_id)
        if isinstance(e, inventory.OutOfStock):
            _bad(str(e) + (" — your payment has been refunded" if payment else ""), status.HTTP_409_CONFLICT)
        raise
    notify.order_placed(order)
    notify.low_stock(db, stock_before)
    return order_out(order, return_window=notify.return_window(db))


def _refund_ref(p: Payment) -> str:
    """Stripe refunds take the PaymentIntent id; demo refunds take the demo charge id."""
    return p.provider_payment_id if p.provider == "demo" else p.provider_order_id


def _create_order(db: Session, body: CheckoutIn, user: User, cart, method, coupon, totals, payment) -> Order:
    number = new_number()
    for line in cart.lines:
        inventory.take(db, line.variant, line.quantity, number)
    online = body.payment_method == "ONLINE"
    eta = datetime.now(timezone.utc) + timedelta(days=method.max_days if method else 7)
    order = Order(
        order_number=number,
        user_id=user.id,
        email=user.email,
        status="CONFIRMED" if online else "PENDING",
        payment_method=body.payment_method,
        payment_status="PAID" if online else "PENDING",
        coupon_code=coupon.code if coupon else None,
        shipping_method=method.name if method else None,
        address=body.address.model_dump(by_alias=True, exclude={"is_default"}),
        notes=body.notes,
        estimated_delivery=eta,
        items=[OrderItem(product_id=line.product.id, variant_id=line.variant.id, name=line.product.name,
                         variant_name=line.variant.label, sku=line.variant.sku, slug=line.product.slug,
                         image=line.image, price=line.unit_price, quantity=line.quantity) for line in cart.lines],
        **totals,
    )
    order.events = []
    add_event(order, "PENDING", "Order placed",
              "Paid online" if online else "Cash on delivery — we'll confirm your order shortly")
    if online:
        add_event(order, "CONFIRMED", "Payment received", f"{money(totals['total'])} paid online")
    db.add(order)
    db.flush()
    if payment:
        payment.order_id = order.id
    else:
        db.add(Payment(order_id=order.id, user_id=user.id, provider="cod", method="cod", amount=totals["total"],
                       currency=settings.currency, status="CREATED"))
    if coupon:
        coupon.used_count += 1
    if body.save_address:
        exists = db.scalar(select(Address.id).where(
            Address.user_id == user.id, Address.line1 == body.address.line1,
            Address.postal_code == body.address.postal_code).limit(1))
        if not exists:
            has_any = db.scalar(select(Address.id).where(Address.user_id == user.id).limit(1))
            db.add(Address(user_id=user.id, **body.address.model_dump(exclude={"is_default"}), is_default=not has_any))
    db.execute(Cart.__table__.delete().where(Cart.user_id == user.id))  # the bag is now an order
    db.commit()
    return db.scalar(select(Order).where(Order.id == order.id).options(*ORDER_LOAD))
