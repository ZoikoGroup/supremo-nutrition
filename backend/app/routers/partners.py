"""Partner programme: distributor / introducer applications and their admin review queue."""

import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..emails import notify
from ..models import PartnerApplication, Product, User
from ..schemas import (ApplicationReceipt, Ok, Page, PartnerApplicationIn, PartnerApplicationOut,
                       PartnerApplicationUpdate)
from ..security import audit, require

router = APIRouter(prefix="/api", tags=["partners"])


def _data(a: PartnerApplication) -> dict:
    return {c.key: getattr(a, c.key) for c in PartnerApplication.__table__.columns}


def _reference(db: Session) -> str:
    while True:
        ref = "SNP-" + secrets.token_hex(3).upper()
        if not db.scalar(select(PartnerApplication.id).where(PartnerApplication.reference == ref)):
            return ref


@router.post("/partners/applications", response_model=ApplicationReceipt, status_code=201)
def apply(body: PartnerApplicationIn, db: Session = Depends(get_db)):
    data = body.model_dump()
    # keep only real, active products and record their names as they were at the time of applying
    wanted: dict[str, int] = {}
    for line in body.products:
        wanted[line.slug] = wanted.get(line.slug, 0) + line.quantity
    names = dict(db.execute(select(Product.slug, Product.name)
                            .where(Product.slug.in_(wanted), Product.is_active.is_(True))).all()) if wanted else {}
    data["products"] = [{"slug": s, "name": names[s], "quantity": q} for s, q in wanted.items() if s in names]
    data["company_email"] = data["company_email"].lower()
    if data.get("email"):
        data["email"] = data["email"].lower()
    for key in ("website", "phone", "email", "comments"):
        if isinstance(data.get(key), str) and not data[key].strip():
            data[key] = None
    app = PartnerApplication(**data, reference=_reference(db))
    db.add(app)
    db.commit()
    notify.partner_application(_data(app))
    return ApplicationReceipt(reference=app.reference)


@router.get("/admin/applications", response_model=Page[PartnerApplicationOut])
def applications(
    q: str | None = None,
    state: str | None = Query(None, alias="status"),
    kind: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100, alias="pageSize"),
    _: User = Depends(require("messages")),
    db: Session = Depends(get_db),
):
    stmt = select(PartnerApplication)
    if state:
        stmt = stmt.where(PartnerApplication.status == state.upper())
    if kind:
        stmt = stmt.where(PartnerApplication.kind == kind.upper())
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(PartnerApplication.company_name.ilike(like), PartnerApplication.contact_person.ilike(like),
                              PartnerApplication.company_email.ilike(like), PartnerApplication.reference.ilike(like),
                              PartnerApplication.country.ilike(like)))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(PartnerApplication.created_at.desc())
                      .offset((page - 1) * page_size).limit(page_size)).all()
    return Page(items=[PartnerApplicationOut.model_validate(_data(a)) for a in rows], total=total, page=page,
                page_size=page_size)


@router.get("/admin/applications/counts")
def application_counts(_: User = Depends(require("messages")), db: Session = Depends(get_db)):
    rows = db.execute(select(PartnerApplication.status, func.count()).group_by(PartnerApplication.status)).all()
    counts = {s: n for s, n in rows}
    return {"all": sum(counts.values()), **{s.lower(): counts.get(s, 0) for s in ("NEW", "REVIEWING", "APPROVED", "DECLINED")}}


def _get(db: Session, app_id: str) -> PartnerApplication:
    a = db.get(PartnerApplication, app_id)
    if not a:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found")
    return a


@router.get("/admin/applications/{app_id}", response_model=PartnerApplicationOut)
def application(app_id: str, _: User = Depends(require("messages")), db: Session = Depends(get_db)):
    return PartnerApplicationOut.model_validate(_data(_get(db, app_id)))


@router.patch("/admin/applications/{app_id}", response_model=PartnerApplicationOut)
def update_application(app_id: str, body: PartnerApplicationUpdate, user: User = Depends(require("messages")),
                       db: Session = Depends(get_db)):
    a = _get(db, app_id)
    changes = []
    if "status" in body.model_fields_set and body.status and body.status != a.status:
        changes.append(f"{a.status} → {body.status}")
        a.status = body.status
    if "admin_note" in body.model_fields_set:
        a.admin_note = (body.admin_note or "").strip() or None
        changes.append("note")
    if changes:
        audit(db, user, "update", "application", a.id, f"{a.reference}: {', '.join(changes)}")
    db.commit()
    return PartnerApplicationOut.model_validate(_data(a))


@router.delete("/admin/applications/{app_id}", response_model=Ok)
def delete_application(app_id: str, user: User = Depends(require("messages")), db: Session = Depends(get_db)):
    a = db.get(PartnerApplication, app_id)
    if a:
        audit(db, user, "delete", "application", a.id, f"{a.reference} {a.company_name}")
        db.delete(a)
        db.commit()
    return Ok()
