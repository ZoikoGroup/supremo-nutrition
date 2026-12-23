"""Journal: public reading endpoints and admin management."""

import re
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .. import doc_import
from ..database import get_db
from ..models import BlogPost, Product, User
from ..schemas import BlogCardOut, BlogPostIn, BlogPostOut, Ok, Page, ProductCard, Schema
from ..security import audit, require
from ..serializers import product_card

router = APIRouter(prefix="/api", tags=["blog"])


def reading_minutes(text: str) -> int:
    words = len(re.findall(r"\w+", text or ""))
    return max(1, round(words / 220))


def _data(p: BlogPost) -> dict:
    # read through getattr so attributes expired by a commit are reloaded
    data = {c.key: getattr(p, c.key) for c in BlogPost.__table__.columns}
    return {**data, "reading_minutes": reading_minutes(data["content"])}


def card(p: BlogPost) -> BlogCardOut:
    return BlogCardOut.model_validate(_data(p))


def full(p: BlogPost) -> BlogPostOut:
    return BlogPostOut.model_validate(_data(p))


def _live():
    now = datetime.now(timezone.utc)
    return select(BlogPost).where(
        BlogPost.is_published.is_(True),
        or_(BlogPost.published_at.is_(None), BlogPost.published_at <= now),
    )


def _search(stmt, q: str | None, category: str | None, tag: str | None):
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(BlogPost.title.ilike(like), BlogPost.excerpt.ilike(like)))
    if category:
        stmt = stmt.where(func.lower(BlogPost.category) == category.lower())
    return stmt


class BlogPostPage(BaseModel):
    post: BlogPostOut
    products: list[ProductCard]
    related: list[BlogCardOut]


# ───────────── public ─────────────
@router.get("/blog", response_model=Page[BlogCardOut])
def list_posts(
    q: str | None = None,
    category: str | None = None,
    tag: str | None = None,
    featured: bool | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(9, ge=1, le=50, alias="pageSize"),
    db: Session = Depends(get_db),
):
    stmt = _search(_live(), q, category, tag)
    if featured is not None:
        stmt = stmt.where(BlogPost.featured.is_(featured))
    posts = db.scalars(stmt.order_by(BlogPost.published_at.desc().nullslast(), BlogPost.created_at.desc())).all()
    if tag:  # tags live in a JSON list; filter in Python so it works on any database
        posts = [p for p in posts if tag.lower() in (t.lower() for t in p.tags or [])]
    start = (page - 1) * page_size
    return Page(items=[card(p) for p in posts[start:start + page_size]], total=len(posts), page=page,
                page_size=page_size)


@router.get("/blog/categories")
def blog_categories(db: Session = Depends(get_db)):
    sub = _live().where(BlogPost.category.is_not(None)).subquery()
    rows = db.execute(select(sub.c.category, func.count()).group_by(sub.c.category).order_by(func.count().desc())).all()
    return [{"name": name, "count": n} for name, n in rows]


@router.get("/blog/{slug}", response_model=BlogPostPage)
def get_post(slug: str, db: Session = Depends(get_db)):
    p = db.scalar(_live().where(BlogPost.slug == slug))
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Article not found")
    products = []
    if p.product_slugs:
        found = db.scalars(select(Product).options(selectinload(Product.category), selectinload(Product.variants))
                           .where(Product.slug.in_(p.product_slugs), Product.is_active.is_(True))).all()
        order = {s: i for i, s in enumerate(p.product_slugs)}
        products = [product_card(x) for x in sorted(found, key=lambda x: order.get(x.slug, 99))]
    rel = _live().where(BlogPost.id != p.id)
    related = db.scalars(rel.where(BlogPost.category == p.category).order_by(BlogPost.published_at.desc()).limit(3)).all() \
        if p.category else []
    if len(related) < 3:
        more = db.scalars(rel.where(BlogPost.id.not_in([r.id for r in related] or [""]))
                          .order_by(BlogPost.published_at.desc()).limit(3 - len(related))).all()
        related = [*related, *more]
    return BlogPostPage(post=full(p), products=products, related=[card(r) for r in related])


# ───────────── admin ─────────────
@router.get("/admin/blog", response_model=Page[BlogCardOut])
def admin_posts(
    q: str | None = None,
    state: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100, alias="pageSize"),
    _: User = Depends(require("content")),
    db: Session = Depends(get_db),
):
    stmt = _search(select(BlogPost), q, None, None)
    if state == "published":
        stmt = stmt.where(BlogPost.is_published.is_(True))
    elif state == "draft":
        stmt = stmt.where(BlogPost.is_published.is_(False))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(stmt.order_by(BlogPost.published_at.desc().nullsfirst(), BlogPost.created_at.desc())
                      .offset((page - 1) * page_size).limit(page_size)).all()
    return Page(items=[card(p) for p in rows], total=total, page=page, page_size=page_size)


@router.get("/admin/blog/{post_id}", response_model=BlogPostOut)
def admin_post(post_id: str, _: User = Depends(require("content")), db: Session = Depends(get_db)):
    p = db.get(BlogPost, post_id)
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Article not found")
    return full(p)


def _apply(p: BlogPost, body: BlogPostIn, db: Session):
    if db.scalar(select(BlogPost.id).where(BlogPost.slug == body.slug, BlogPost.id != (p.id or ""))):
        raise HTTPException(status.HTTP_409_CONFLICT, "An article with this URL slug already exists")
    data = body.model_dump()
    data["tags"] = sorted({t.strip() for t in data["tags"] if t.strip()}, key=str.lower)
    data["product_slugs"] = list(dict.fromkeys(s.strip() for s in data["product_slugs"] if s.strip()))
    if data["is_published"] and not data["published_at"]:
        data["published_at"] = p.published_at or datetime.now(timezone.utc)
    for k, v in data.items():
        setattr(p, k, v)


@router.post("/admin/blog", response_model=BlogPostOut, status_code=201)
def create_post(body: BlogPostIn, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    p = BlogPost()
    _apply(p, body, db)
    db.add(p)
    audit(db, user, "create", "blog", None, p.slug)
    db.commit()
    return full(p)


@router.put("/admin/blog/{post_id}", response_model=BlogPostOut)
def update_post(post_id: str, body: BlogPostIn, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    p = db.get(BlogPost, post_id)
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Article not found")
    _apply(p, body, db)
    audit(db, user, "update", "blog", p.id, p.slug)
    db.commit()
    return full(p)


@router.delete("/admin/blog/{post_id}", response_model=Ok)
def delete_post(post_id: str, user: User = Depends(require("content")), db: Session = Depends(get_db)):
    p = db.get(BlogPost, post_id)
    if p:
        audit(db, user, "delete", "blog", p.id, p.slug)
        db.delete(p)
        db.commit()
    return Ok()


class BlogImportOut(Schema):
    title: str
    excerpt: str | None
    content: str
    cover_image: str | None
    images: int
    tables: int
    words: int
    source: str
    warnings: list[str]


MAX_IMPORT_BYTES = 25 * 1024 * 1024


@router.post("/admin/blog/import", response_model=BlogImportOut)
async def import_document(file: UploadFile = File(...), user: User = Depends(require("content"))):
    """Convert a Word/PDF/Markdown/text file into a draft (nothing is saved until the article itself is saved)."""
    data = await file.read(MAX_IMPORT_BYTES + 1)
    if len(data) > MAX_IMPORT_BYTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The file must be 25 MB or smaller")
    if not data:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The file is empty")
    try:
        draft = await run_in_threadpool(doc_import.convert, file.filename or "document", data)
    except doc_import.ImportFailed as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e)) from e
    return BlogImportOut(**draft.__dict__)
