import re
import secrets
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from .. import inventory
from ..config import settings
from ..database import get_db
from ..models import Category, OrderItem, Product, ProductVariant, Review, User
from ..schemas import AdminReviewOut, CategoryIn, CategoryOut, Ok, Page, ProductCard, ProductDetail, ProductIn
from ..security import audit, require, require_staff
from ..serializers import product_card, product_detail, review_out
from .catalog import LOAD

router = APIRouter(prefix="/api/admin", tags=["admin: catalogue"])


def slugify(s: str) -> str:
    return re.sub(r"(^-|-$)", "", re.sub(r"[^a-z0-9]+", "-", s.lower().strip()))


# ───────────── Products ─────────────
@router.get("/products", response_model=Page[ProductCard])
def admin_products(
    q: str | None = None,
    category: str | None = None,
    state: str | None = Query(None, description="active | draft | out"),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=200, alias="pageSize"),
    _: User = Depends(require("products")),
    db: Session = Depends(get_db),
):
    stmt = select(Product).options(*LOAD).order_by(Product.sort_order, Product.created_at.desc())
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(Product.name.ilike(like) | Product.variants.any(ProductVariant.sku.ilike(like)))
    if category:
        stmt = stmt.where(Product.category_id == category)
    if state == "active":
        stmt = stmt.where(Product.is_active.is_(True))
    elif state == "draft":
        stmt = stmt.where(Product.is_active.is_(False))
    cards = [product_card(p, storefront=False) for p in db.scalars(stmt).all()]
    if state == "out":
        cards = [c for c in cards if c.total_stock <= 0]
    start = (page - 1) * page_size
    return Page(items=cards[start:start + page_size], total=len(cards), page=page, page_size=page_size)


@router.get("/products/{product_id}", response_model=ProductDetail)
def admin_product(product_id: str, _: User = Depends(require("products")), db: Session = Depends(get_db)):
    p = db.scalar(select(Product).where(Product.id == product_id).options(*LOAD))
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    return product_detail(p, include_hidden=True, storefront=False)


def _apply(db: Session, p: Product, body: ProductIn, user: User) -> None:
    slug = slugify(body.slug or body.name)
    if db.scalar(select(Product.id).where(Product.slug == slug, Product.id != (p.id or ""))):
        raise HTTPException(status.HTTP_409_CONFLICT, f"Slug '{slug}' is already used by another product")
    skus = [v.sku.strip().upper() for v in body.variants]
    if len(set(skus)) != len(skus):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Each variant needs a unique SKU")
    clash = db.scalar(select(ProductVariant.sku).where(ProductVariant.sku.in_(skus),
                                                      ProductVariant.product_id != (p.id or "")))
    if clash:
        raise HTTPException(status.HTTP_409_CONFLICT, f"SKU {clash} is already used by another product")
    for k, v in body.model_dump(exclude={"variants", "slug"}).items():
        setattr(p, k, v)
    p.slug = slug

    existing = {v.id: v for v in p.variants}
    keep: list[ProductVariant] = []
    for i, vin in enumerate(body.variants):
        data = vin.model_dump(exclude={"id", "stock"})
        data["sku"] = data["sku"].strip().upper()
        v = existing.get(vin.id or "")
        if v:
            for k, val in data.items():
                setattr(v, k, val)
            if vin.stock != v.stock:
                inventory.adjust(db, v, vin.stock, "ADJUSTMENT", "Edited on product page", user)
        else:
            v = ProductVariant(**data, stock=vin.stock)
            p.variants.append(v)
        v.sort_order = i
        keep.append(v)
    for v in p.variants:
        if v not in keep:
            if db.scalar(select(OrderItem.id).where(OrderItem.variant_id == v.id).limit(1)):
                v.is_active = False  # sold before: keep it for order history, just hide it
                keep.append(v)
    p.variants = keep


@router.post("/products", response_model=ProductDetail, status_code=201)
def create_product(body: ProductIn, user: User = Depends(require("products")), db: Session = Depends(get_db)):
    p = Product(variants=[])
    _apply(db, p, body, user)
    db.add(p)
    db.flush()
    for v in p.variants:
        if v.stock:
            from ..models import StockMovement
            db.add(StockMovement(variant_id=v.id, delta=v.stock, stock_after=v.stock, reason="RESTOCK",
                                 note="Opening stock", user_id=user.id))
    audit(db, user, "create", "product", p.id, p.name)
    db.commit()
    return admin_product(p.id, user, db)


@router.put("/products/{product_id}", response_model=ProductDetail)
def update_product(product_id: str, body: ProductIn, user: User = Depends(require("products")),
                   db: Session = Depends(get_db)):
    p = db.scalar(select(Product).where(Product.id == product_id).options(selectinload(Product.variants)))
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    _apply(db, p, body, user)
    audit(db, user, "update", "product", p.id, p.name)
    db.commit()
    return admin_product(p.id, user, db)


@router.patch("/products/{product_id}/status", response_model=Ok)
def toggle_product(product_id: str, user: User = Depends(require("products")), db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    p.is_active = not p.is_active
    audit(db, user, "publish" if p.is_active else "unpublish", "product", p.id, p.name)
    db.commit()
    return Ok()


@router.delete("/products/{product_id}", response_model=Ok)
def delete_product(product_id: str, user: User = Depends(require("products")), db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    sold = db.scalar(select(OrderItem.id).where(OrderItem.product_id == p.id).limit(1))
    if sold:  # keep products with sales history; hide them instead
        p.is_active = False
        audit(db, user, "archive", "product", p.id, p.name)
    else:
        audit(db, user, "delete", "product", p.id, p.name)
        db.delete(p)
    db.commit()
    return Ok()


ALLOWED_IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/avif": ".avif"}


@router.post("/upload")
async def upload_image(file: UploadFile = File(...), _: User = Depends(require_staff)):
    ext = ALLOWED_IMAGE_TYPES.get(file.content_type or "")
    if not ext:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Upload a JPG, PNG, WEBP or AVIF image")
    data = await file.read()
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Image must be 5 MB or smaller")
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    name = f"{secrets.token_hex(8)}{ext}"
    (Path(settings.upload_dir) / name).write_bytes(data)
    return {"url": f"{settings.public_url.rstrip('/')}/uploads/{name}"}


# ───────────── Categories ─────────────
@router.get("/categories", response_model=list[CategoryOut])
def admin_categories(_: User = Depends(require_staff), db: Session = Depends(get_db)):
    counts = dict(db.execute(select(Product.category_id, func.count()).group_by(Product.category_id)).all())
    rows = db.scalars(select(Category).order_by(Category.sort_order, Category.name)).all()
    return [CategoryOut.model_validate(c).model_copy(update={"product_count": counts.get(c.id, 0)}) for c in rows]


def _apply_category(db: Session, c: Category, body: CategoryIn):
    slug = slugify(body.slug or body.name)
    if db.scalar(select(Category.id).where(Category.slug == slug, Category.id != (c.id or ""))):
        raise HTTPException(status.HTTP_409_CONFLICT, "Category slug already exists")
    if body.parent_id and body.parent_id == c.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "A category can't be its own parent")
    for k, v in body.model_dump(exclude={"slug"}).items():
        setattr(c, k, v)
    c.slug = slug


@router.post("/categories", response_model=CategoryOut, status_code=201)
def create_category(body: CategoryIn, user: User = Depends(require("products")), db: Session = Depends(get_db)):
    c = Category()
    _apply_category(db, c, body)
    db.add(c)
    audit(db, user, "create", "category", None, c.name)
    db.commit()
    return c


@router.put("/categories/{category_id}", response_model=CategoryOut)
def update_category(category_id: str, body: CategoryIn, user: User = Depends(require("products")),
                    db: Session = Depends(get_db)):
    c = db.get(Category, category_id)
    if not c:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Category not found")
    _apply_category(db, c, body)
    audit(db, user, "update", "category", c.id, c.name)
    db.commit()
    return c


@router.delete("/categories/{category_id}", response_model=Ok)
def delete_category(category_id: str, user: User = Depends(require("products")), db: Session = Depends(get_db)):
    c = db.get(Category, category_id)
    if c:
        audit(db, user, "delete", "category", c.id, c.name)
        db.delete(c)  # products keep existing, uncategorised
        db.commit()
    return Ok()


# ───────────── Reviews ─────────────
@router.get("/reviews", response_model=list[AdminReviewOut])
def reviews(state: str | None = None, _: User = Depends(require("content")), db: Session = Depends(get_db)):
    stmt = select(Review).options(selectinload(Review.user), selectinload(Review.product)) \
        .order_by(Review.created_at.desc())
    if state == "pending":
        stmt = stmt.where(Review.approved.is_(False))
    return [AdminReviewOut(**review_out(r).model_dump(), product_name=r.product.name, product_slug=r.product.slug)
            for r in db.scalars(stmt).all()]


@router.patch("/reviews/{review_id}", response_model=Ok)
def toggle_review(review_id: str, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    r = db.get(Review, review_id)
    if not r:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Review not found")
    r.approved = not r.approved
    audit(db, user, "approve" if r.approved else "hide", "review", r.id)
    db.commit()
    return Ok()


@router.delete("/reviews/{review_id}", response_model=Ok)
def delete_review(review_id: str, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    r = db.get(Review, review_id)
    if r:
        audit(db, user, "delete", "review", r.id)
        db.delete(r)
        db.commit()
    return Ok()
