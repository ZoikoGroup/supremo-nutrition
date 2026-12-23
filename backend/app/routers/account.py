from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import Field
from sqlalchemy import select, update
from sqlalchemy.orm import Session, selectinload

from .. import payments
from ..config import settings
from ..database import get_db
from ..emails import notify
from ..models import Address, Cart, Order, Product, ProductVariant, ReturnRequest, SavedCard, User, WishlistItem
from ..orders import ORDER_LOAD, add_event, cancel, new_number
from ..schemas import (
    AddressIn, AddressOut, CartLine, CartLineOut, Ok, OrderOut, ProductCard, ReturnIn, ReturnOut, SavedCardIn,
    SavedCardOut, SavedCardUpdate, Schema,
)
from ..security import get_current_user
from ..serializers import order_out, product_card, return_out
from .catalog import LOAD as PRODUCT_LOAD

router = APIRouter(prefix="/api/account", tags=["account"])


# ───────────── Addresses ─────────────
@router.get("/addresses", response_model=list[AddressOut])
def list_addresses(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Address).where(Address.user_id == user.id).order_by(Address.is_default.desc())).all()


def _clear_default(db: Session, user_id: str):
    db.execute(update(Address).where(Address.user_id == user_id).values(is_default=False))


@router.post("/addresses", response_model=AddressOut, status_code=201)
def create_address(body: AddressIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    has_any = db.scalar(select(Address.id).where(Address.user_id == user.id).limit(1))
    make_default = body.is_default or not has_any
    if make_default:
        _clear_default(db, user.id)
    a = Address(user_id=user.id, **body.model_dump(exclude={"is_default"}), is_default=make_default)
    db.add(a)
    db.commit()
    return a


def _own_address(db: Session, user: User, address_id: str) -> Address:
    a = db.get(Address, address_id)
    if not a or a.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Address not found")
    return a


@router.put("/addresses/{address_id}", response_model=AddressOut)
def update_address(address_id: str, body: AddressIn, user: User = Depends(get_current_user),
                   db: Session = Depends(get_db)):
    a = _own_address(db, user, address_id)
    if body.is_default:
        _clear_default(db, user.id)
    for k, v in body.model_dump().items():
        if k == "is_default" and not v and a.is_default:
            continue  # keep one default; choose another address as default instead
        setattr(a, k, v)
    db.commit()
    return a


@router.delete("/addresses/{address_id}", response_model=Ok)
def delete_address(address_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    a = _own_address(db, user, address_id)
    was_default = a.is_default
    db.delete(a)
    db.flush()
    if was_default:
        nxt = db.scalar(select(Address).where(Address.user_id == user.id).limit(1))
        if nxt:
            nxt.is_default = True
    db.commit()
    return Ok()


# ───────────── Orders ─────────────
@router.get("/orders", response_model=list[OrderOut])
def my_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(Order).where(Order.user_id == user.id).options(*ORDER_LOAD).order_by(Order.created_at.desc())
    ).all()
    window = notify.return_window(db)
    return [order_out(o, return_window=window) for o in rows]


def _own_order(db: Session, user: User, order_number: str) -> Order:
    o = db.scalar(select(Order).where(Order.order_number == order_number).options(*ORDER_LOAD))
    if not o or o.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Order not found")
    return o


@router.get("/orders/{order_number}", response_model=OrderOut)
def my_order(order_number: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return order_out(_own_order(db, user, order_number), return_window=notify.return_window(db))


class CancelIn(Schema):
    reason: str | None = Field(default=None, max_length=255)


@router.post("/orders/{order_number}/cancel", response_model=OrderOut)
def cancel_order(order_number: str, body: CancelIn | None = None, user: User = Depends(get_current_user),
                 db: Session = Depends(get_db)):
    o = _own_order(db, user, order_number)
    old = o.status
    cancel(db, o, user, by="customer", reason=body.reason if body else None)
    db.commit()
    notify.order_status_changed(o, old, by="customer")
    return order_out(o, return_window=notify.return_window(db))


@router.post("/orders/{order_number}/returns", response_model=OrderOut, status_code=201)
def request_return(order_number: str, body: ReturnIn, user: User = Depends(get_current_user),
                   db: Session = Depends(get_db)):
    o = _own_order(db, user, order_number)
    window = notify.return_window(db)
    if not order_out(o, return_window=window).can_return:
        raise HTTPException(status.HTTP_400_BAD_REQUEST,
                            f"This order can't be returned (returns are accepted within {window} days of delivery)")
    by_id = {i.id: i for i in o.items}
    lines = []
    amount = 0
    for ri in body.items:
        item = by_id.get(ri.order_item_id)
        if not item or ri.quantity > item.quantity - item.returned_quantity:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Choose a valid quantity to return")
        lines.append({"orderItemId": item.id, "name": item.name, "variantName": item.variant_name,
                      "quantity": ri.quantity, "price": item.price, "image": item.image})
        amount += item.price * ri.quantity
    # discount is shared across items proportionally
    if o.discount and o.subtotal:
        amount = round(amount * (o.subtotal - o.discount) / o.subtotal)
    r = ReturnRequest(rma_number=new_number("RMA"), order_id=o.id, user_id=user.id, items=lines,
                      reason=body.reason, details=body.details, refund_amount=amount)
    o.returns.append(r)
    add_event(o, o.status, "Return requested", f"{r.rma_number}: {body.reason}", "customer")
    db.commit()
    db.refresh(r)
    notify.return_changed(r, new=True)
    return order_out(o, return_window=window)


@router.get("/returns", response_model=list[ReturnOut])
def my_returns(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(ReturnRequest).where(ReturnRequest.user_id == user.id)
                      .options(selectinload(ReturnRequest.order)).order_by(ReturnRequest.created_at.desc())).all()
    return [return_out(r) for r in rows]


# ───────────── Wishlist ─────────────
@router.get("/wishlist", response_model=list[ProductCard])
def wishlist(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(Product).join(WishlistItem, WishlistItem.product_id == Product.id)
        .where(WishlistItem.user_id == user.id, Product.is_active.is_(True))
        .options(*PRODUCT_LOAD).order_by(WishlistItem.created_at.desc())
    ).all()
    return [product_card(p) for p in rows]


class WishlistSyncIn(Schema):
    product_ids: list[str] = Field(max_length=200)


@router.post("/wishlist/merge", response_model=list[str])
def merge_wishlist(body: WishlistSyncIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Adds the browser's saved items to the account and returns the full list of saved product ids."""
    have = set(db.scalars(select(WishlistItem.product_id).where(WishlistItem.user_id == user.id)).all())
    valid = set(db.scalars(select(Product.id).where(Product.id.in_(body.product_ids))).all())
    for pid in valid - have:
        db.add(WishlistItem(user_id=user.id, product_id=pid))
    db.commit()
    return sorted(have | valid)


@router.put("/wishlist/{product_id}", response_model=Ok)
def add_wishlist(product_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not db.get(Product, product_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    if not db.get(WishlistItem, (user.id, product_id)):
        db.add(WishlistItem(user_id=user.id, product_id=product_id))
        db.commit()
    return Ok()


@router.delete("/wishlist/{product_id}", response_model=Ok)
def remove_wishlist(product_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.get(WishlistItem, (user.id, product_id))
    if item:
        db.delete(item)
        db.commit()
    return Ok()


# ───────────── Server cart (cross-device bag + abandoned-cart reminders) ─────────────
class CartIn(Schema):
    items: list[CartLine] = Field(max_length=50)


@router.get("/cart", response_model=list[CartLineOut])
def get_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = db.get(Cart, user.id)
    if not cart or not cart.items:
        return []
    qty = {i["variantId"]: i["quantity"] for i in cart.items if "variantId" in i}
    variants = db.scalars(select(ProductVariant).where(ProductVariant.id.in_(qty))
                          .options(selectinload(ProductVariant.product))).all()
    return [
        CartLineOut(variant_id=v.id, product_id=v.product_id, slug=v.product.slug, name=v.product.name,
                    variant_name=v.label, sku=v.sku, price=v.price, compare_at_price=v.compare_at_price,
                    image=v.image or (v.product.images or [""])[0], stock=v.stock, quantity=min(qty[v.id], v.stock))
        for v in variants if v.is_active and v.product.is_active and v.stock > 0
    ]


@router.put("/cart", response_model=Ok)
def save_cart(body: CartIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = [{"variantId": i.variant_id, "quantity": i.quantity} for i in body.items]
    cart = db.get(Cart, user.id)
    if not items:
        if cart:
            db.delete(cart)
            db.commit()
        return Ok()
    if cart and cart.items == items:
        return Ok()  # unchanged — don't restart the reminder clock
    if not cart:
        cart = Cart(user_id=user.id)
        db.add(cart)
    cart.items = items
    cart.updated_at = datetime.now(timezone.utc)
    cart.reminders_sent = 0
    db.commit()
    return Ok()


# ───────────── Saved cards ─────────────
MAX_CARDS = 10


def card_out(c: SavedCard) -> SavedCardOut:
    return SavedCardOut.model_validate(c).model_copy(update={"expired": payments.card_expired(c)})


def _cards(db: Session, user: User) -> list[SavedCard]:
    """Cards usable with the active gateway (test cards are hidden once Stripe is switched on, and vice versa)."""
    return db.scalars(select(SavedCard).where(SavedCard.user_id == user.id, SavedCard.provider == payments.provider())
                      .order_by(SavedCard.is_default.desc(), SavedCard.created_at.desc())).all()


@router.get("/cards", response_model=list[SavedCardOut])
def list_cards(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return [card_out(c) for c in _cards(db, user)]


@router.post("/cards/setup")
def start_card_setup(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Stripe: opens a SetupIntent for the card form. Test gateway: nothing to open."""
    if payments.provider() == "demo":
        return {"provider": "demo", "setupIntentId": None, "clientSecret": None, "publishableKey": None}
    try:
        si_id, secret = payments.open_setup(user)
    except payments.PaymentError as e:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(e)) from e
    db.commit()  # keeps a newly created Stripe customer id
    return {"provider": "stripe", "setupIntentId": si_id, "clientSecret": secret,
            "publishableKey": settings.stripe_publishable_key or None}


@router.post("/cards", response_model=SavedCardOut, status_code=201)
def add_card(body: SavedCardIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    existing = _cards(db, user)
    if len(existing) >= MAX_CARDS:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"You can save up to {MAX_CARDS} cards")
    try:
        if payments.provider() == "stripe":
            if not body.setup_intent_id:
                raise payments.PaymentError("Missing card confirmation")
            details = payments.finish_setup(user, body.setup_intent_id)
        else:
            if not (body.card_number and body.expiry and body.cvc):
                raise payments.PaymentError("Enter the card number, expiry and CVC")
            details = payments.test_card_details(body.card_number, body.expiry, body.cvc)
    except payments.PaymentError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e)) from e
    dup = next((c for c in existing if c.provider_ref == details["provider_ref"] or (
        c.brand == details["brand"] and c.last4 == details["last4"] and c.exp_month == details["exp_month"]
        and c.exp_year == details["exp_year"])), None)
    if dup:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Your {dup.brand.title()} ending {dup.last4} is already saved")
    make_default = body.make_default or not existing
    if make_default:
        for c in existing:
            c.is_default = False
    card = SavedCard(user_id=user.id, provider=payments.provider(), is_default=make_default,
                     holder_name=(body.holder_name or details.get("holder_name") or "").strip() or None,
                     nickname=(body.nickname or "").strip() or None,
                     **{k: v for k, v in details.items() if k != "holder_name"})
    db.add(card)
    db.commit()
    return card_out(card)


def _own_card(db: Session, user: User, card_id: str) -> SavedCard:
    c = db.get(SavedCard, card_id)
    if not c or c.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Card not found")
    return c


@router.patch("/cards/{card_id}", response_model=SavedCardOut)
def update_card(card_id: str, body: SavedCardUpdate, user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    c = _own_card(db, user, card_id)
    if body.nickname is not None:
        c.nickname = body.nickname.strip() or None
    if body.is_default:
        for other in _cards(db, user):
            other.is_default = other.id == c.id
    db.commit()
    return card_out(c)


@router.delete("/cards/{card_id}", response_model=Ok)
def delete_card(card_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    c = _own_card(db, user, card_id)
    payments.forget_card(c)
    was_default = c.is_default
    db.delete(c)
    db.flush()
    if was_default:
        nxt = next(iter(_cards(db, user)), None)
        if nxt:
            nxt.is_default = True
    db.commit()
    return Ok()
