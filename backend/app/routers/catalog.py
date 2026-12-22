import time
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Category, Order, OrderItem, Product, Review, User
from ..schemas import CategoryOut, FacetsOut, Page, ProductCard, ProductDetail, ReviewIn, ReviewOut
from ..security import get_current_user
from ..serializers import product_card, product_detail, review_out

router = APIRouter(prefix="/api", tags=["catalog"])

LOAD = (
    selectinload(Product.category),
    selectinload(Product.variants),
    selectinload(Product.reviews).selectinload(Review.user),
)

GOAL_LABELS = {
    "performance": "Performance & Strength",
    "recovery": "Muscle Recovery",
    "energy": "Energy & Stamina",
    "weight-management": "Weight Management",
    "hormone-balance": "Hormone Balance",
    "fertility": "Fertility & Reproductive",
    "immunity": "Immunity",
    "bones-joints": "Bones & Joints",
    "heart-health": "Heart Health",
    "hair-skin-nails": "Hair, Skin & Nails",
    "brain-focus": "Brain & Focus",
    "sleep-stress": "Sleep & Stress",
    "detox-digestion": "Liver & Metabolism",
}

_sold_cache: tuple[float, dict[str, int]] | None = None


def _units_sold(db: Session) -> dict[str, int]:
    """Units sold per product (cached for 5 minutes) — drives the "popular" sort."""
    global _sold_cache
    if _sold_cache and time.monotonic() - _sold_cache[0] < 300:
        return _sold_cache[1]
    rows = db.execute(
        select(OrderItem.product_id, func.sum(OrderItem.quantity))
        .join(Order).where(Order.status != "CANCELLED", OrderItem.product_id.is_not(None))
        .group_by(OrderItem.product_id)
    ).all()
    _sold_cache = (time.monotonic(), {pid: int(n) for pid, n in rows})
    return _sold_cache[1]


def _active_products(db: Session) -> list[Product]:
    return list(db.scalars(select(Product).where(Product.is_active.is_(True)).options(*LOAD)).all())


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: Session = Depends(get_db)):
    counts = dict(db.execute(
        select(Product.category_id, func.count()).where(Product.is_active.is_(True)).group_by(Product.category_id)
    ).all())
    rows = db.scalars(select(Category).where(Category.is_active.is_(True)).order_by(Category.sort_order)).all()
    return [CategoryOut.model_validate(c).model_copy(update={"product_count": counts.get(c.id, 0)}) for c in rows]


@router.get("/categories/{slug}", response_model=CategoryOut)
def category(slug: str, db: Session = Depends(get_db)):
    c = db.scalar(select(Category).where(Category.slug == slug, Category.is_active.is_(True)))
    if not c:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Category not found")
    return c


@router.get("/facets", response_model=FacetsOut)
def facets(db: Session = Depends(get_db)):
    cards = [product_card(p) for p in _active_products(db)]
    flavours = sorted({f for c in cards for f in c.flavours})
    goals = [g for g in GOAL_LABELS if any(g in c.goals for c in cards)]
    prices = [c.price for c in cards] or [0]
    return FacetsOut(categories=categories(db), flavours=flavours, goals=goals, price_min=min(prices),
                     price_max=max(prices))


@router.get("/goals")
def goals():
    return [{"slug": k, "name": v} for k, v in GOAL_LABELS.items()]


SortKey = Literal["featured", "popular", "price-asc", "price-desc", "newest", "rating", "discount", "name"]


@router.get("/products", response_model=Page[ProductCard])
def list_products(
    q: str | None = None,
    category: str | None = None,
    goal: str | None = None,
    flavour: list[str] | None = Query(None),
    min_price: int | None = Query(None, alias="min", description="Minimum price in rupees"),
    max_price: int | None = Query(None, alias="max", description="Maximum price in rupees"),
    in_stock: bool = Query(False, alias="inStock"),
    rating: int | None = Query(None, ge=1, le=5),
    veg: bool | None = None,
    featured: bool | None = None,
    ids: str | None = Query(None, description="Comma-separated product ids"),
    sort: SortKey = "featured",
    page: int = Query(1, ge=1),
    page_size: int = Query(24, ge=1, le=100, alias="pageSize"),
    db: Session = Depends(get_db),
):
    products = _active_products(db)
    if category:
        cat = db.scalar(select(Category).where(Category.slug == category))
        family = {cat.id} | {c.id for c in db.scalars(select(Category).where(Category.parent_id == cat.id))} \
            if cat else set()
        products = [p for p in products if p.category_id in family]
    if q:
        terms = q.lower().split()

        def haystack(p: Product) -> str:
            return " ".join([p.name, p.tagline or "", p.short_description or "", p.category.name if p.category else "",
                             " ".join(p.tags or []), " ".join(p.goals or []),
                             " ".join(v.flavour or "" for v in p.variants)]).lower()

        products = [p for p in products if all(t in haystack(p) for t in terms)]
    if goal:
        products = [p for p in products if goal in (p.goals or [])]
    if featured is not None:
        products = [p for p in products if p.featured == featured]
    if veg is not None:
        products = [p for p in products if p.is_veg == veg]
    if ids:
        wanted = [i for i in ids.split(",") if i]
        products = [p for p in products if p.id in wanted]

    cards = [product_card(p) for p in products]
    if flavour:
        wanted_f = {f.lower() for f in flavour}
        cards = [c for c in cards if wanted_f & {f.lower() for f in c.flavours}]
    if min_price is not None:
        cards = [c for c in cards if c.price >= min_price * 100]
    if max_price is not None:
        cards = [c for c in cards if c.price <= max_price * 100]
    if in_stock:
        cards = [c for c in cards if c.in_stock]
    if rating:
        cards = [c for c in cards if c.rating >= rating]

    order = {p.id: (p.sort_order, p.created_at) for p in products}
    if sort == "popular":
        sold = _units_sold(db)
        cards.sort(key=lambda c: (sold.get(c.id, 0), c.review_count), reverse=True)
    elif sort == "price-asc":
        cards.sort(key=lambda c: c.price)
    elif sort == "price-desc":
        cards.sort(key=lambda c: -c.price)
    elif sort == "newest":
        cards.sort(key=lambda c: order[c.id][1], reverse=True)
    elif sort == "rating":
        cards.sort(key=lambda c: (c.rating, c.review_count), reverse=True)
    elif sort == "discount":
        cards.sort(key=lambda c: (c.compare_at_price or c.price) - c.price, reverse=True)
    elif sort == "name":
        cards.sort(key=lambda c: c.name.lower())
    else:
        cards.sort(key=lambda c: (not c.featured, not c.in_stock, order[c.id][0]))

    total = len(cards)
    start = (page - 1) * page_size
    return Page(items=cards[start:start + page_size], total=total, page=page, page_size=page_size)


@router.get("/search/suggest")
def suggest(q: str = Query(min_length=1, max_length=80), db: Session = Depends(get_db)):
    """Instant-search dropdown: a few products and matching categories."""
    res = list_products(q=q, category=None, goal=None, flavour=None, min_price=None, max_price=None, in_stock=False,
                        rating=None, veg=None, featured=None, ids=None, sort="popular", page=1, page_size=6, db=db)
    ql = q.lower()
    cats = [c for c in categories(db) if ql in c.name.lower()][:3]
    return {"products": [c.model_dump(by_alias=True) for c in res.items],
            "categories": [c.model_dump(by_alias=True) for c in cats], "total": res.total}


@router.get("/products/{slug}", response_model=ProductDetail)
def get_product(slug: str, db: Session = Depends(get_db)):
    p = db.scalar(select(Product).where(Product.slug == slug, Product.is_active.is_(True)).options(*LOAD))
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    return product_detail(p)


@router.get("/products/{slug}/related", response_model=list[ProductCard])
def related(slug: str, limit: int = Query(4, le=12), db: Session = Depends(get_db)):
    p = db.scalar(select(Product).where(Product.slug == slug))
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    others = [o for o in _active_products(db) if o.id != p.id]
    goals = set(p.goals or [])
    others.sort(key=lambda o: (o.category_id == p.category_id, len(goals & set(o.goals or [])), o.featured),
                reverse=True)
    return [product_card(o) for o in others[:limit]]


@router.post("/products/{slug}/reviews", response_model=ReviewOut, status_code=201)
def add_review(slug: str, body: ReviewIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.scalar(select(Product).where(Product.slug == slug))
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Product not found")
    if db.scalar(select(Review).where(Review.product_id == p.id, Review.user_id == user.id)):
        raise HTTPException(status.HTTP_409_CONFLICT, "You've already reviewed this product")
    bought = db.scalar(
        select(OrderItem.id).join(Order)
        .where(Order.user_id == user.id, OrderItem.product_id == p.id, Order.status == "DELIVERED").limit(1)
    )
    # verified buyers publish straight away; other reviews wait for moderation
    r = Review(product_id=p.id, user_id=user.id, verified=bool(bought), approved=bool(bought), **body.model_dump())
    db.add(r)
    db.commit()
    db.refresh(r)
    return review_out(r)
