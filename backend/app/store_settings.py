"""Store settings kept in the database so admins can change them without a deploy."""

import time

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import StoreSetting

DEFAULTS: dict[str, object] = {
    "store_name": "Supremo Nutrition",
    "tagline": "Fuel Your Supremacy",
    "support_email": "info@supremonutrition.com",
    "support_phone": "+44 207 164 6399",
    "whatsapp": "",
    "address": "167-169 Great Portland Street, 5th Floor, London W1W 5PF",
    "vat_rate": 20,  # % VAT included in prices (shown on invoices)
    "cod_enabled": False,  # cash on delivery (off for the UK store; available for markets that use it)
    "cod_fee": 0,  # pence
    "cod_max_order": 20000,  # COD only below this order total (pence)
    "return_window_days": 14,
    "low_stock_threshold": 10,
    "announcement": [
        "Free UK delivery on orders over £40",
        "Use code SUPREMO10 for 10% off your first order",
        "14-day no-quibble returns on unopened items",
    ],
    "social": {
        "instagram": "https://www.instagram.com/supremo_nutrition/",
        "facebook": "https://www.facebook.com/SupremoNutrition",
        "youtube": "https://www.youtube.com/@SupremoNutrition",
        "x": "https://x.com/SupremoNutri",
        "tiktok": "https://www.tiktok.com/@supremonutrition",
    },
    "home_stats": [
        {"value": "HACCP", "label": "Certified production"},
        {"value": "Non-GMO", "label": "Clean formulas"},
        {"value": "Vegan", "label": "Plant-based extracts"},
        {"value": "£40+", "label": "Free UK delivery"},
    ],
}

PUBLIC_KEYS = ("store_name", "tagline", "support_email", "support_phone", "whatsapp", "address", "vat_rate",
               "cod_enabled", "cod_fee", "cod_max_order", "return_window_days", "announcement", "social",
               "home_stats")

_cache: tuple[float, dict] | None = None
_TTL = 30.0


def all_settings(db: Session) -> dict:
    global _cache
    if _cache and time.monotonic() - _cache[0] < _TTL:
        return _cache[1]
    stored = {s.key: s.value for s in db.scalars(select(StoreSetting)).all()}
    merged = {**DEFAULTS, **{k: v for k, v in stored.items() if k in DEFAULTS}}
    _cache = (time.monotonic(), merged)
    return merged


def get(db: Session, key: str):
    return all_settings(db)[key]


def update(db: Session, values: dict) -> dict:
    global _cache
    for k, v in values.items():
        if k not in DEFAULTS:
            continue
        row = db.get(StoreSetting, k)
        if row:
            row.value = v
        else:
            db.add(StoreSetting(key=k, value=v))
    db.commit()
    _cache = None
    return all_settings(db)


def public(db: Session) -> dict:
    s = all_settings(db)
    return {k: s[k] for k in PUBLIC_KEYS}
