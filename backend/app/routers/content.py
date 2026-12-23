from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic.alias_generators import to_camel
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .. import store_settings
from ..database import get_db
from ..emails import notify
from ..models import Banner, Coupon, Message, Page, Subscriber
from ..pricing import active_shipping_methods
from ..schemas import BannerOut, MessageIn, Ok, PageOut, PublicOffer, ShippingMethodOut, SubscribeIn

router = APIRouter(prefix="/api", tags=["content"])


@router.get("/settings")
def public_settings(db: Session = Depends(get_db)):
    return {to_camel(k): v for k, v in store_settings.public(db).items()}


@router.get("/banners", response_model=list[BannerOut])
def banners(placement: str | None = None, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    stmt = select(Banner).where(
        Banner.is_active.is_(True),
        or_(Banner.starts_at.is_(None), Banner.starts_at <= now),
        or_(Banner.ends_at.is_(None), Banner.ends_at >= now),
    ).order_by(Banner.sort_order)
    if placement:
        stmt = stmt.where(Banner.placement == placement)
    return db.scalars(stmt).all()


@router.get("/pages/{slug}", response_model=PageOut)
def page(slug: str, db: Session = Depends(get_db)):
    p = db.scalar(select(Page).where(Page.slug == slug, Page.is_published.is_(True)))
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Page not found")
    return p


@router.get("/pages", response_model=list[PageOut])
def pages(db: Session = Depends(get_db)):
    return db.scalars(select(Page).where(Page.is_published.is_(True)).order_by(Page.title)).all()


@router.get("/offers", response_model=list[PublicOffer])
def offers(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    rows = db.scalars(select(Coupon).where(
        Coupon.active.is_(True), Coupon.is_public.is_(True),
        or_(Coupon.starts_at.is_(None), Coupon.starts_at <= now),
        or_(Coupon.expires_at.is_(None), Coupon.expires_at >= now),
    ).order_by(Coupon.created_at.desc())).all()
    return [c for c in rows if c.usage_limit is None or c.used_count < c.usage_limit]


@router.get("/shipping-methods", response_model=list[ShippingMethodOut])
def shipping_methods(db: Session = Depends(get_db)):
    return active_shipping_methods(db)


@router.post("/subscribe", response_model=Ok)
def subscribe(body: SubscribeIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    if not db.scalar(select(Subscriber).where(Subscriber.email == email)):
        db.add(Subscriber(email=email))
        db.commit()
        notify.newsletter(email)
    return Ok()


@router.post("/messages", response_model=Ok, status_code=201)
def send_message(body: MessageIn, db: Session = Depends(get_db)):
    data = body.model_dump()
    data["email"] = data["email"].lower()
    db.add(Message(**data))
    db.commit()
    notify.message(data)
    return Ok()
