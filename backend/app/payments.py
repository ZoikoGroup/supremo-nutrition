"""Online payments through Stripe (cards, Apple Pay, Google Pay, Klarna… via the Payment Element), with a
built-in demo gateway when no Stripe keys are configured.

Flow (same for both providers):
  1. POST /api/checkout/payment — the API prices the bag and opens a PaymentIntent for exactly that amount.
  2. The storefront confirms the payment (Stripe.js, including 3-D Secure — or the demo card form).
  3. POST /api/checkout/orders  — the API re-checks the intent with Stripe (owner, status, amount) before
     creating the order, and refunds automatically if the order can't be created.
"""

import hashlib
import hmac
import logging
import re
import secrets
from calendar import monthrange
from datetime import datetime

import stripe

from .config import settings
from .models import SavedCard, User

log = logging.getLogger("supremo.payments")


class PaymentError(Exception):
    """A message that is safe to show the customer."""


def provider() -> str:
    return "stripe" if settings.stripe_enabled else "demo"


def _client() -> stripe.StripeClient:
    return stripe.StripeClient(settings.stripe_secret_key, max_network_retries=2)


def _demo_key() -> str:
    return settings.jwt_secret + ":demo-gateway"


def _sign(message: str) -> str:
    return hmac.new(_demo_key().encode(), message.encode(), hashlib.sha256).hexdigest()


# ───────────── open ─────────────
def open_intent(amount: int, user: User, card: SavedCard | None = None) -> tuple[str, str | None]:
    """Returns (intent id, client secret). The demo gateway has no client secret.

    With a saved card the intent is tied to that card; the storefront only confirms it (and handles 3-D Secure)."""
    if provider() == "demo":
        return f"demo_pi_{secrets.token_hex(10)}", None
    params: dict = {
        "amount": amount,
        "currency": settings.currency.lower(),
        "receipt_email": user.email,
        "description": "Supremo Nutrition order",
        "metadata": {"user_id": user.id, "email": user.email},
    }
    if card:
        params.update(customer=user.stripe_customer_id, payment_method=card.provider_ref, payment_method_types=["card"])
    else:
        # methods (cards, wallets, Klarna…) come from Stripe Dashboard → Settings → Payment methods
        params["automatic_payment_methods"] = {"enabled": True}
    try:
        pi = _client().v1.payment_intents.create(params)
        return pi.id, pi.client_secret
    except stripe.StripeError as e:
        log.warning("Stripe could not open a payment: %s", e)
        raise PaymentError("We couldn't start the card payment. Please try again.") from e


# ───────────── demo gateway ─────────────
def _check_test_card(card_number: str, expiry: str, cvc: str) -> tuple[str, int, int]:
    """Validates a test card. Returns (digits, exp month, exp year)."""
    digits = re.sub(r"\D", "", card_number)
    if not 13 <= len(digits) <= 19:
        raise PaymentError("Card number looks incomplete")
    m = re.fullmatch(r"\s*(\d{2})\s*/\s*(\d{2})\s*", expiry)
    if not m:
        raise PaymentError("Expiry must be MM/YY")
    mm, yy = int(m.group(1)), 2000 + int(m.group(2))
    if not 1 <= mm <= 12:
        raise PaymentError("Expiry month is invalid")
    if datetime(yy, mm, monthrange(yy, mm)[1], 23, 59) < datetime.now():
        raise PaymentError("This card has expired")
    if not re.fullmatch(r"\d{3,4}", cvc.strip()):
        raise PaymentError("CVC is invalid")
    if digits == "4000000000000002":
        raise PaymentError("Your card was declined")
    return digits, mm, yy


def demo_charge(intent_id: str, card_number: str, expiry: str, cvc: str) -> tuple[str, str]:
    """Validates a test card and returns (payment id, signature). 4000 0000 0000 0002 is declined."""
    _check_test_card(card_number, expiry, cvc)
    payment_id = f"demo_ch_{secrets.token_hex(8)}"
    return payment_id, _sign(f"{intent_id}|{payment_id}")


def demo_charge_saved(intent_id: str, card: SavedCard) -> tuple[str, str]:
    if card_expired(card):
        raise PaymentError("This saved card has expired. Please use another card.")
    payment_id = f"demo_ch_{secrets.token_hex(8)}"
    return payment_id, _sign(f"{intent_id}|{payment_id}")


def card_brand(digits: str) -> str:
    if re.match(r"^4", digits):
        return "visa"
    if re.match(r"^(5[1-5]|2[2-7])", digits):
        return "mastercard"
    if re.match(r"^3[47]", digits):
        return "amex"
    if re.match(r"^(6011|65|64[4-9])", digits):
        return "discover"
    return "card"


def card_expired(card: SavedCard) -> bool:
    now = datetime.now()
    return (card.exp_year, card.exp_month) < (now.year, now.month)


# ───────────── saved cards ─────────────
def _customer(user: User) -> str:
    """The customer's Stripe Customer id, created on first use (the caller commits)."""
    if user.stripe_customer_id:
        return user.stripe_customer_id
    c = _client().v1.customers.create({"email": user.email, "name": user.name, "metadata": {"user_id": user.id}})
    user.stripe_customer_id = c.id
    return c.id


def open_setup(user: User) -> tuple[str, str]:
    """Starts saving a card with Stripe. Returns (SetupIntent id, client secret)."""
    try:
        si = _client().v1.setup_intents.create({
            "customer": _customer(user), "payment_method_types": ["card"], "usage": "on_session",
            "metadata": {"user_id": user.id},
        })
        return si.id, si.client_secret
    except stripe.StripeError as e:
        log.warning("Stripe could not start saving a card: %s", e)
        raise PaymentError("We couldn't start saving your card. Please try again.") from e


def finish_setup(user: User, setup_intent_id: str) -> dict:
    """Checks the confirmed SetupIntent belongs to this customer and returns the card's display details."""
    try:
        si = _client().v1.setup_intents.retrieve(setup_intent_id, {"expand": ["payment_method"]})
    except stripe.StripeError as e:
        raise PaymentError("We couldn't confirm your card. Please try again.") from e
    if si.customer != user.stripe_customer_id or (si.metadata and si.metadata.to_dict().get("user_id") != user.id):
        raise PaymentError("This card setup does not belong to your account")
    if si.status != "succeeded" or not si.payment_method or isinstance(si.payment_method, str):
        raise PaymentError("Your card wasn't confirmed")
    pm = si.payment_method
    card = pm.card
    return {"provider_ref": pm.id, "brand": card.brand or "card", "last4": card.last4, "exp_month": card.exp_month,
            "exp_year": card.exp_year, "holder_name": (pm.billing_details.name if pm.billing_details else None)}


def test_card_details(card_number: str, expiry: str, cvc: str) -> dict:
    """Test gateway: validates the card and keeps only what is needed to show it again."""
    digits, mm, yy = _check_test_card(card_number, expiry, cvc)
    return {"provider_ref": f"demo_pm_{secrets.token_hex(8)}", "brand": card_brand(digits), "last4": digits[-4:],
            "exp_month": mm, "exp_year": yy}


def forget_card(card: SavedCard) -> None:
    """Removes a saved card from Stripe too (the local row is deleted by the caller)."""
    if card.provider != "stripe":
        return
    try:
        _client().v1.payment_methods.detach(card.provider_ref)
    except stripe.StripeError as e:  # already detached / deleted in the dashboard
        log.info("Could not detach %s: %s", card.provider_ref, e)


# ───────────── verify ─────────────
def verify(intent_id: str, user: User, amount: int, demo_payment_id: str | None = None,
           demo_signature: str | None = None) -> tuple[str, str]:
    """Raises PaymentError unless the payment belongs to this customer and was captured in full.
    Returns (payment reference, method)."""
    if provider() == "demo":
        if not demo_payment_id or not demo_signature or \
                not hmac.compare_digest(_sign(f"{intent_id}|{demo_payment_id}"), demo_signature):
            raise PaymentError("We couldn't confirm your payment")
        return demo_payment_id, "card"
    try:
        pi = _client().v1.payment_intents.retrieve(intent_id, {"expand": ["latest_charge"]})
    except stripe.StripeError as e:
        log.warning("Stripe could not load payment %s: %s", intent_id, e)
        raise PaymentError("We couldn't confirm your payment. Please try again.") from e
    owner = pi.metadata.to_dict().get("user_id") if pi.metadata else None
    if owner != user.id:
        raise PaymentError("This payment does not belong to your account")
    if pi.status != "succeeded":
        raise PaymentError("Your payment has not completed")
    if pi.amount_received != amount or pi.currency != settings.currency.lower():
        refund(pi.id, None)
        raise PaymentError("Your bag changed while paying, so the payment was refunded. Please check out again.")
    method = "card"
    charge = pi.latest_charge
    if charge and not isinstance(charge, str) and charge.payment_method_details:
        method = charge.payment_method_details.type or "card"
    return pi.id, method


# ───────────── refunds ─────────────
def refund(reference: str, amount: int | None) -> str:
    """Refunds a payment (amount None = in full). `reference` is the PaymentIntent id. Returns the refund id."""
    if reference.startswith("demo_"):
        ref = f"demo_re_{secrets.token_hex(6)}"
        log.info("Demo refund %s for %s", ref, reference)
        return ref
    try:
        params: dict = {"payment_intent": reference}
        if amount:
            params["amount"] = amount
        r = _client().v1.refunds.create(params)
        log.info("Refunded %s (%s)", reference, r.id)
        return r.id
    except stripe.StripeError as e:
        log.exception("REFUND FAILED for payment %s: refund it in the Stripe dashboard", reference)
        raise PaymentError("Stripe refused the refund. Please refund it from the Stripe dashboard.") from e
