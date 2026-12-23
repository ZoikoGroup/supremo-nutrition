"""Admin: inventory, customers, marketing, content, settings, shipping, staff & roles, audit, emails."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import HTMLResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .. import inventory, store_settings
from ..database import get_db
from ..emails import templates
from ..emails.sender import send
from ..models import (
    AdminRole, AuditLog, Banner, Coupon, EmailLog, Message, Order, Page, Product, ProductVariant, ShippingMethod,
    StockMovement, Subscriber, User,
)
from ..orders import ORDER_LOAD
from ..permissions import PERMISSIONS
from ..schemas import (
    AuditOut, BannerIn, BannerOut, CouponIn, CouponOut, CustomerDetail, CustomerOut, CustomerUpdateIn,
    EmailLogOut, InventoryRow, MessageOut, Ok, PageIn, PageOut, Page as PageOf, RoleIn, RoleOut,
    ShippingMethodIn, ShippingMethodOut, StaffIn, StaffOut, StatusIn, StockAdjustIn, StockMovementOut,
)
from ..security import audit, hash_password, require
from ..serializers import order_out
from .admin_dashboard import inventory_row

router = APIRouter(prefix="/api/admin", tags=["admin: store"])


def _404(what: str):
    raise HTTPException(status.HTTP_404_NOT_FOUND, f"{what} not found")


# ───────────── Inventory ─────────────
@router.get("/inventory", response_model=list[InventoryRow])
def inventory_list(q: str | None = None, state: str | None = Query(None, alias="status"),
                   _: User = Depends(require("inventory")), db: Session = Depends(get_db)):
    stmt = select(ProductVariant).join(Product).options(selectinload(ProductVariant.product)) \
        .order_by(Product.name, ProductVariant.sort_order)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Product.name.ilike(like), ProductVariant.sku.ilike(like)))
    rows = [inventory_row(v) for v in db.scalars(stmt).all()]
    if state:
        rows = [r for r in rows if r.status == state or (state == "LOW" and r.status == "OUT")]
    return rows


@router.post("/inventory/{variant_id}/adjust", response_model=InventoryRow)
def adjust_stock(variant_id: str, body: StockAdjustIn, user: User = Depends(require("inventory")),
                 db: Session = Depends(get_db)):
    v = db.scalar(select(ProductVariant).where(ProductVariant.id == variant_id)
                  .options(selectinload(ProductVariant.product)))
    if not v:
        _404("Variant")
    new = body.quantity if body.mode == "SET" else v.stock + body.quantity
    if new < 0:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Stock can't go below zero")
    inventory.adjust(db, v, new, body.reason, body.note, user)
    audit(db, user, "stock", "variant", v.sku, f"{v.stock} ({body.reason})")
    db.commit()
    return inventory_row(v)


@router.get("/inventory/movements", response_model=list[StockMovementOut])
def movements(variant_id: str | None = Query(None, alias="variantId"), limit: int = Query(100, le=500),
              _: User = Depends(require("inventory")), db: Session = Depends(get_db)):
    stmt = select(StockMovement).options(selectinload(StockMovement.variant).selectinload(ProductVariant.product)) \
        .order_by(StockMovement.created_at.desc()).limit(limit)
    if variant_id:
        stmt = stmt.where(StockMovement.variant_id == variant_id)
    return [StockMovementOut(id=m.id, variant_id=m.variant_id, sku=m.variant.sku, product_name=m.variant.product.name,
                             label=m.variant.label, delta=m.delta, stock_after=m.stock_after, reason=m.reason,
                             reference=m.reference, note=m.note, created_at=m.created_at)
            for m in db.scalars(stmt).all()]


# ───────────── Customers ─────────────
def _customer_rows(db: Session, q: str | None, ids: list[str] | None = None):
    agg = (select(Order.user_id, func.count(Order.id).label("n"),
                  func.coalesce(func.sum(Order.total - Order.refunded_amount), 0).label("spent"))
           .where(Order.status != "CANCELLED").group_by(Order.user_id).subquery())
    stmt = select(User, agg.c.n, agg.c.spent).outerjoin(agg, agg.c.user_id == User.id) \
        .where(User.role == "CUSTOMER").order_by(User.created_at.desc())
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(User.name.ilike(like), User.email.ilike(like), User.phone.ilike(like)))
    if ids:
        stmt = stmt.where(User.id.in_(ids))
    return [CustomerOut(id=u.id, name=u.name, email=u.email, phone=u.phone, role=u.role, is_active=u.is_active,
                        marketing_opt_in=u.marketing_opt_in, created_at=u.created_at, last_login_at=u.last_login_at,
                        order_count=n or 0, total_spent=spent or 0) for u, n, spent in db.execute(stmt).all()]


@router.get("/customers", response_model=PageOf[CustomerOut])
def customers(q: str | None = None, page: int = Query(1, ge=1),
              page_size: int = Query(25, ge=1, le=100, alias="pageSize"),
              _: User = Depends(require("customers")), db: Session = Depends(get_db)):
    rows = _customer_rows(db, q)
    start = (page - 1) * page_size
    return PageOf(items=rows[start:start + page_size], total=len(rows), page=page, page_size=page_size)


@router.get("/customers/{user_id}", response_model=CustomerDetail)
def customer(user_id: str, _: User = Depends(require("customers")), db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.id == user_id).options(selectinload(User.addresses)))
    if not u or u.role != "CUSTOMER":
        _404("Customer")
    base = _customer_rows(db, None, [u.id])[0]
    orders = db.scalars(select(Order).where(Order.user_id == u.id).options(*ORDER_LOAD)
                        .order_by(Order.created_at.desc())).all()
    return CustomerDetail(**base.model_dump(), notes=u.notes, addresses=u.addresses,
                          orders=[order_out(o, admin=True) for o in orders])


@router.patch("/customers/{user_id}", response_model=Ok)
def update_customer(user_id: str, body: CustomerUpdateIn, user: User = Depends(require("customers")),
                    db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if not u or u.role != "CUSTOMER":
        _404("Customer")
    if body.is_active is not None:
        u.is_active = body.is_active
        audit(db, user, "enable" if body.is_active else "disable", "customer", u.id, u.email)
    if body.notes is not None:
        u.notes = body.notes or None
    db.commit()
    return Ok()


# ───────────── Coupons ─────────────
@router.get("/coupons", response_model=list[CouponOut])
def coupons(_: User = Depends(require("marketing")), db: Session = Depends(get_db)):
    return db.scalars(select(Coupon).order_by(Coupon.created_at.desc())).all()


def _check_coupon(body: CouponIn):
    if body.type == "PERCENT" and not 1 <= body.value <= 100:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Percent discount must be between 1 and 100")
    if body.type == "FIXED" and body.value <= 0:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Enter the discount amount")


@router.post("/coupons", response_model=CouponOut, status_code=201)
def create_coupon(body: CouponIn, user: User = Depends(require("marketing")), db: Session = Depends(get_db)):
    _check_coupon(body)
    code = body.code.strip().upper()
    if db.scalar(select(Coupon).where(Coupon.code == code)):
        raise HTTPException(status.HTTP_409_CONFLICT, "A coupon with this code already exists")
    c = Coupon(**body.model_dump(exclude={"code"}), code=code)
    db.add(c)
    audit(db, user, "create", "coupon", None, code)
    db.commit()
    return c


@router.put("/coupons/{coupon_id}", response_model=CouponOut)
def update_coupon(coupon_id: str, body: CouponIn, user: User = Depends(require("marketing")),
                  db: Session = Depends(get_db)):
    _check_coupon(body)
    c = db.get(Coupon, coupon_id)
    if not c:
        _404("Coupon")
    code = body.code.strip().upper()
    if db.scalar(select(Coupon.id).where(Coupon.code == code, Coupon.id != c.id)):
        raise HTTPException(status.HTTP_409_CONFLICT, "A coupon with this code already exists")
    for k, v in body.model_dump(exclude={"code"}).items():
        setattr(c, k, v)
    c.code = code
    audit(db, user, "update", "coupon", c.id, code)
    db.commit()
    return c


@router.delete("/coupons/{coupon_id}", response_model=Ok)
def delete_coupon(coupon_id: str, user: User = Depends(require("marketing")), db: Session = Depends(get_db)):
    c = db.get(Coupon, coupon_id)
    if c:
        audit(db, user, "delete", "coupon", c.id, c.code)
        db.delete(c)
        db.commit()
    return Ok()


# ───────────── Banners ─────────────
@router.get("/banners", response_model=list[BannerOut])
def banners(_: User = Depends(require("content")), db: Session = Depends(get_db)):
    return db.scalars(select(Banner).order_by(Banner.placement, Banner.sort_order)).all()


@router.post("/banners", response_model=BannerOut, status_code=201)
def create_banner(body: BannerIn, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    b = Banner(**body.model_dump())
    db.add(b)
    audit(db, user, "create", "banner", None, b.title)
    db.commit()
    return b


@router.put("/banners/{banner_id}", response_model=BannerOut)
def update_banner(banner_id: str, body: BannerIn, user: User = Depends(require("content")),
                  db: Session = Depends(get_db)):
    b = db.get(Banner, banner_id)
    if not b:
        _404("Banner")
    for k, v in body.model_dump().items():
        setattr(b, k, v)
    audit(db, user, "update", "banner", b.id, b.title)
    db.commit()
    return b


@router.delete("/banners/{banner_id}", response_model=Ok)
def delete_banner(banner_id: str, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    b = db.get(Banner, banner_id)
    if b:
        audit(db, user, "delete", "banner", b.id, b.title)
        db.delete(b)
        db.commit()
    return Ok()


# ───────────── Pages ─────────────
@router.get("/pages", response_model=list[PageOut])
def admin_pages(_: User = Depends(require("content")), db: Session = Depends(get_db)):
    return db.scalars(select(Page).order_by(Page.title)).all()


@router.post("/pages", response_model=PageOut, status_code=201)
def create_page(body: PageIn, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    if db.scalar(select(Page).where(Page.slug == body.slug)):
        raise HTTPException(status.HTTP_409_CONFLICT, "A page with this slug already exists")
    p = Page(**body.model_dump())
    db.add(p)
    audit(db, user, "create", "page", None, p.slug)
    db.commit()
    return p


@router.put("/pages/{page_id}", response_model=PageOut)
def update_page(page_id: str, body: PageIn, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    p = db.get(Page, page_id)
    if not p:
        _404("Page")
    if db.scalar(select(Page.id).where(Page.slug == body.slug, Page.id != p.id)):
        raise HTTPException(status.HTTP_409_CONFLICT, "A page with this slug already exists")
    for k, v in body.model_dump().items():
        setattr(p, k, v)
    audit(db, user, "update", "page", p.id, p.slug)
    db.commit()
    return p


@router.delete("/pages/{page_id}", response_model=Ok)
def delete_page(page_id: str, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    p = db.get(Page, page_id)
    if p:
        audit(db, user, "delete", "page", p.id, p.slug)
        db.delete(p)
        db.commit()
    return Ok()


# ───────────── Messages & subscribers ─────────────
@router.get("/messages", response_model=list[MessageOut])
def messages(_: User = Depends(require("messages")), db: Session = Depends(get_db)):
    return db.scalars(select(Message).order_by(Message.created_at.desc())).all()


@router.patch("/messages/{message_id}", response_model=MessageOut)
def update_message(message_id: str, body: StatusIn, _: User = Depends(require("messages")),
                   db: Session = Depends(get_db)):
    m = db.get(Message, message_id)
    if not m:
        _404("Message")
    if body.status not in ("NEW", "READ", "RESOLVED"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid status")
    m.status = body.status
    db.commit()
    return m


@router.delete("/messages/{message_id}", response_model=Ok)
def delete_message(message_id: str, _: User = Depends(require("messages")), db: Session = Depends(get_db)):
    m = db.get(Message, message_id)
    if m:
        db.delete(m)
        db.commit()
    return Ok()


@router.get("/subscribers")
def subscribers(_: User = Depends(require("messages")), db: Session = Depends(get_db)):
    rows = db.scalars(select(Subscriber).order_by(Subscriber.created_at.desc())).all()
    return [{"id": s.id, "email": s.email, "createdAt": s.created_at} for s in rows]


# ───────────── Settings & shipping ─────────────
@router.get("/settings")
def get_settings(_: User = Depends(require("settings")), db: Session = Depends(get_db)):
    return store_settings.all_settings(db)


@router.put("/settings")
def put_settings(body: dict, user: User = Depends(require("settings")), db: Session = Depends(get_db)):
    audit(db, user, "update", "settings", None, ", ".join(sorted(body))[:400])
    return store_settings.update(db, body)


@router.get("/shipping-methods", response_model=list[ShippingMethodOut])
def shipping_list(_: User = Depends(require("settings")), db: Session = Depends(get_db)):
    return db.scalars(select(ShippingMethod).order_by(ShippingMethod.sort_order)).all()


@router.post("/shipping-methods", response_model=ShippingMethodOut, status_code=201)
def shipping_create(body: ShippingMethodIn, user: User = Depends(require("settings")), db: Session = Depends(get_db)):
    m = ShippingMethod(**body.model_dump())
    db.add(m)
    audit(db, user, "create", "shipping", None, m.name)
    db.commit()
    return m


@router.put("/shipping-methods/{method_id}", response_model=ShippingMethodOut)
def shipping_update(method_id: str, body: ShippingMethodIn, user: User = Depends(require("settings")),
                    db: Session = Depends(get_db)):
    m = db.get(ShippingMethod, method_id)
    if not m:
        _404("Shipping method")
    for k, v in body.model_dump().items():
        setattr(m, k, v)
    audit(db, user, "update", "shipping", m.id, m.name)
    db.commit()
    return m


@router.delete("/shipping-methods/{method_id}", response_model=Ok)
def shipping_delete(method_id: str, user: User = Depends(require("settings")), db: Session = Depends(get_db)):
    m = db.get(ShippingMethod, method_id)
    if m:
        audit(db, user, "delete", "shipping", m.id, m.name)
        db.delete(m)
        db.commit()
    return Ok()


# ───────────── Staff & roles ─────────────
@router.get("/permissions")
def permission_list(_: User = Depends(require("staff"))):
    return [{"key": k, "label": v} for k, v in PERMISSIONS.items()]


@router.get("/roles", response_model=list[RoleOut])
def roles(_: User = Depends(require("staff")), db: Session = Depends(get_db)):
    counts = dict(db.execute(select(User.admin_role_id, func.count()).where(User.role == "STAFF")
                             .group_by(User.admin_role_id)).all())
    return [RoleOut.model_validate(r).model_copy(update={"user_count": counts.get(r.id, 0)})
            for r in db.scalars(select(AdminRole).order_by(AdminRole.created_at)).all()]


def _clean_perms(perms: list[str]) -> list[str]:
    bad = [p for p in perms if p not in PERMISSIONS]
    if bad:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Unknown permission: {bad[0]}")
    return sorted(set(perms))


@router.post("/roles", response_model=RoleOut, status_code=201)
def create_role(body: RoleIn, user: User = Depends(require("staff")), db: Session = Depends(get_db)):
    if db.scalar(select(AdminRole).where(AdminRole.name == body.name)):
        raise HTTPException(status.HTTP_409_CONFLICT, "A role with this name already exists")
    r = AdminRole(name=body.name, description=body.description, permissions=_clean_perms(body.permissions))
    db.add(r)
    audit(db, user, "create", "role", None, r.name)
    db.commit()
    return RoleOut.model_validate(r)


@router.put("/roles/{role_id}", response_model=RoleOut)
def update_role(role_id: str, body: RoleIn, user: User = Depends(require("staff")), db: Session = Depends(get_db)):
    r = db.get(AdminRole, role_id)
    if not r:
        _404("Role")
    if r.is_system:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The Super Admin role can't be changed")
    r.name, r.description, r.permissions = body.name, body.description, _clean_perms(body.permissions)
    audit(db, user, "update", "role", r.id, r.name)
    db.commit()
    return RoleOut.model_validate(r)


@router.delete("/roles/{role_id}", response_model=Ok)
def delete_role(role_id: str, user: User = Depends(require("staff")), db: Session = Depends(get_db)):
    r = db.get(AdminRole, role_id)
    if not r:
        return Ok()
    if r.is_system:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "System roles can't be deleted")
    if db.scalar(select(User.id).where(User.admin_role_id == r.id).limit(1)):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Move staff off this role before deleting it")
    audit(db, user, "delete", "role", r.id, r.name)
    db.delete(r)
    db.commit()
    return Ok()


def _staff_out(u: User) -> StaffOut:
    return StaffOut(id=u.id, name=u.name, email=u.email, is_active=u.is_active, admin_role_id=u.admin_role_id,
                    role_name=u.admin_role.name if u.admin_role else None, last_login_at=u.last_login_at,
                    created_at=u.created_at)


@router.get("/staff", response_model=list[StaffOut])
def staff(_: User = Depends(require("staff")), db: Session = Depends(get_db)):
    rows = db.scalars(select(User).where(User.role == "STAFF").options(selectinload(User.admin_role))
                      .order_by(User.created_at)).all()
    return [_staff_out(u) for u in rows]


def _super_admins_left(db: Session, excluding: str) -> int:
    return db.scalar(select(func.count()).select_from(User).join(AdminRole, User.admin_role_id == AdminRole.id)
                     .where(AdminRole.is_system.is_(True), User.is_active.is_(True), User.id != excluding)) or 0


@router.post("/staff", response_model=StaffOut, status_code=201)
def create_staff(body: StaffIn, user: User = Depends(require("staff")), db: Session = Depends(get_db)):
    email = body.email.lower()
    if not db.get(AdminRole, body.admin_role_id):
        _404("Role")
    if not body.password:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Set a temporary password for the new staff member")
    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        if existing.role == "STAFF":
            raise HTTPException(status.HTTP_409_CONFLICT, "This person is already on the team")
        raise HTTPException(status.HTTP_409_CONFLICT, "This email belongs to a customer account — use another email")
    u = User(name=body.name, email=email, password_hash=hash_password(body.password), role="STAFF",
             admin_role_id=body.admin_role_id, is_active=body.is_active)
    db.add(u)
    audit(db, user, "create", "staff", None, email)
    db.commit()
    db.refresh(u, ["admin_role"])
    return _staff_out(u)


@router.put("/staff/{user_id}", response_model=StaffOut)
def update_staff(user_id: str, body: StaffIn, user: User = Depends(require("staff")), db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.id == user_id, User.role == "STAFF").options(selectinload(User.admin_role)))
    if not u:
        _404("Staff member")
    role = db.get(AdminRole, body.admin_role_id)
    if not role:
        _404("Role")
    losing_super = u.admin_role and u.admin_role.is_system and (not role.is_system or not body.is_active)
    if losing_super and not _super_admins_left(db, u.id):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Keep at least one active Super Admin")
    u.name, u.email, u.admin_role_id, u.is_active = body.name, body.email.lower(), role.id, body.is_active
    if body.password:
        u.password_hash = hash_password(body.password)
    audit(db, user, "update", "staff", u.id, f"{u.email} → {role.name}")
    db.commit()
    db.refresh(u, ["admin_role"])
    return _staff_out(u)


@router.delete("/staff/{user_id}", response_model=Ok)
def delete_staff(user_id: str, user: User = Depends(require("staff")), db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.id == user_id, User.role == "STAFF").options(selectinload(User.admin_role)))
    if not u:
        return Ok()
    if u.id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't remove yourself")
    if u.admin_role and u.admin_role.is_system and not _super_admins_left(db, u.id):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Keep at least one active Super Admin")
    u.is_active = False  # keep the account for the audit trail
    u.role, u.admin_role_id = "CUSTOMER", None
    audit(db, user, "remove", "staff", u.id, u.email)
    db.commit()
    return Ok()


@router.get("/audit", response_model=list[AuditOut])
def audit_log(limit: int = Query(100, le=500), _: User = Depends(require("staff")), db: Session = Depends(get_db)):
    return db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit)).all()


# ───────────── Emails ─────────────
@router.get("/emails/log", response_model=list[EmailLogOut])
def email_log(_: User = Depends(require("settings")), db: Session = Depends(get_db)):
    return db.scalars(select(EmailLog).order_by(EmailLog.created_at.desc()).limit(200)).all()


@router.get("/emails/templates")
def email_templates(_: User = Depends(require("settings"))):
    return [{"key": k, "subject": e.subject} for k, e in templates.samples().items()]


@router.get("/emails/preview/{key}", response_class=HTMLResponse)
def email_preview(key: str, _: User = Depends(require("settings"))):
    mail = templates.samples().get(key)
    if not mail:
        _404("Template")
    return HTMLResponse(mail.html)


@router.post("/emails/test/{key}")
def email_test(key: str, user: User = Depends(require("settings"))):
    mail = templates.samples().get(key)
    if not mail:
        _404("Template")
    mail.to = user.email
    log_id = send(mail, wait=True)
    return {"ok": True, "logId": log_id}
