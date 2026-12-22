"""Creates tables and loads the store: roles, admin, catalogue, shipping, coupons, banners and pages.

    python -m app.seed            # safe to re-run: only adds what is missing
    python -m app.seed --demo     # also adds demo customers and ~60 days of sample orders (for local testing)
"""

import json
import random
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from sqlalchemy import select

from .config import settings
from .database import Base, SessionLocal, add_missing_columns, engine
from .models import (
    AdminRole, Banner, BlogPost, Category, Coupon, Order, OrderEvent, OrderItem, Page, Payment, Product, ProductVariant,
    ShippingMethod, StockMovement, User,
)
from .orders import new_number
from .permissions import DEFAULT_ROLES
from .pricing import money
from .security import hash_password

DATA = Path(__file__).parent / "data"


def seed_roles(db) -> dict[str, AdminRole]:
    roles = {r.name: r for r in db.scalars(select(AdminRole)).all()}
    for spec in DEFAULT_ROLES:
        if spec["name"] not in roles:
            roles[spec["name"]] = AdminRole(**spec)
            db.add(roles[spec["name"]])
    db.flush()
    return roles


def seed_users(db, roles):
    def ensure(email, name, password, role="CUSTOMER", admin_role=None):
        u = db.scalar(select(User).where(User.email == email))
        if not u:
            u = User(email=email, name=name, password_hash=hash_password(password), role=role,
                     admin_role_id=admin_role.id if admin_role else None)
            db.add(u)
        return u

    ensure(settings.admin_email.lower(), "Store Admin", settings.admin_password, "STAFF", roles["Super Admin"])
    ensure("manager@supremonutrition.com", "Store Manager", "Manager@12345", "STAFF", roles["Store Manager"])
    ensure("demo@supremonutrition.com", "Demo Customer", "Demo@12345")
    db.flush()


def seed_catalog(db):
    data = json.loads((DATA / "catalog.json").read_text(encoding="utf-8"))
    cats = {c.slug: c for c in db.scalars(select(Category)).all()}
    for i, c in enumerate(data["categories"]):
        if c["slug"] not in cats:
            cats[c["slug"]] = Category(name=c["name"], slug=c["slug"], description=c["description"],
                                       accent=c["accent"], sort_order=i, image=None)
            db.add(cats[c["slug"]])
    db.flush()
    added = 0
    for p in data["products"]:
        if db.scalar(select(Product.id).where(Product.slug == p["slug"])):
            continue
        cat = cats[p["category"]]
        if not cat.image:
            cat.image = p["images"][0]
        prod = Product(
            slug=p["slug"], name=p["name"], category_id=cat.id, tagline=p["tagline"],
            short_description=p["short_description"], description=p["description"], images=p["images"],
            highlights=p["highlights"], ingredients=p["ingredients"], how_to_use=p["how_to_use"], faqs=p["faqs"],
            goals=p["goals"], tags=p["tags"], is_veg=p["is_veg"], featured=p["featured"], badge=p["badge"],
            sort_order=p["sort_order"],
            meta_description=(p["short_description"] or "")[:300] or None,
            variants=[ProductVariant(sku=v["sku"], flavour=v["flavour"], size=v["size"], price=v["price"],
                                     stock=v["stock"], image=v.get("image"), sort_order=j)
                      for j, v in enumerate(p["variants"])],
        )
        db.add(prod)
        db.flush()
        for v in prod.variants:
            db.add(StockMovement(variant_id=v.id, delta=v.stock, stock_after=v.stock, reason="RESTOCK",
                                 note="Opening stock"))
        added += 1
    return added


def seed_shipping(db):
    if db.scalar(select(ShippingMethod.id).limit(1)):
        return
    db.add_all([
        ShippingMethod(name="Standard UK Delivery", description="Royal Mail Tracked · free over £40", rate=399,
                       free_above=4000, min_days=3, max_days=5, cod_available=False, sort_order=0),
        ShippingMethod(name="Express UK Delivery", description="DPD next-day courier for orders before 1pm",
                       rate=699, free_above=None, min_days=1, max_days=2, cod_available=False, sort_order=1),
        ShippingMethod(name="International Tracked", description="Royal Mail International Tracked & Signed",
                       rate=1499, free_above=None, min_days=7, max_days=12, cod_available=False, sort_order=2),
    ])


def seed_coupons(db):
    specs = [
        dict(code="SUPREMO10", description="10% off your first order", type="PERCENT", value=10,
             first_order_only=True),
        dict(code="STACK15", description="15% off when you spend £60 or more", type="PERCENT", value=15,
             min_order=6000, max_discount=2500),
        dict(code="FREESHIP", description="Free delivery on any order over £20", type="FREE_SHIPPING", value=0,
             min_order=2000),
        dict(code="COMEBACK5", description="5% off — sent with bag reminders", type="PERCENT", value=5,
             is_public=False, per_user_limit=1),
    ]
    for s in specs:
        if not db.scalar(select(Coupon.id).where(Coupon.code == s["code"])):
            db.add(Coupon(**s))


def seed_banners(db):
    if db.scalar(select(Banner.id).limit(1)):
        return
    db.add_all([
        Banner(placement="HERO", eyebrow="Sports Performance", title="Built for the last rep.",
               subtitle="Micronised creatine, BCAAs and pre-workout made with clean, research-backed ingredients.",
               image="/products/ultimate-creatine-powder-1.webp", photo="/lifestyle/athlete-portrait.webp", cta_label="Shop performance",
               cta_href="/shop?category=sports-performance", accent="#ff5b1f", sort_order=0),
        Banner(placement="HERO", eyebrow="Men's Health", title="Vitality, engineered.",
               subtitle="TestoMaxx blends Tribulus, Shilajit and Mucuna for natural hormone support.",
               image="/products/ultimate-testomaxx-1.webp", photo="/lifestyle/athlete-man.webp", cta_label="Discover TestoMaxx",
               cta_href="/product/ultimate-testomaxx", accent="#19c6ff", sort_order=1),
        Banner(placement="HERO", eyebrow="Women's Health", title="Strong is beautiful.",
               subtitle="VitaWomen, cycle and menopause support — made for active women at every stage.",
               image="/products/ultimate-vitawomen-1.webp", photo="/lifestyle/athlete-woman-hd.webp",
               cta_label="Shop women's health", cta_href="/shop?category=womens-health", accent="#ff3d8b",
               sort_order=2),
        Banner(placement="HERO", eyebrow="Daily Essentials", title="Fundamentals, done right.",
               subtitle="Vitamin D3 + Calcium, Omega 3-6-9 and multivitamins — non-GMO and vegan-friendly.",
               image="/products/ultimate-vitamin-d3-calcium-1.webp", photo="/lifestyle/athlete-hero.webp",
               cta_label="Shop essentials", cta_href="/shop?category=vitamins-essentials", accent="#ffc21a",
               sort_order=3),
        Banner(placement="PROMO", eyebrow="Stack & save", title="15% off orders over £60",
               subtitle="Build your stack and use code STACK15 at checkout.", cta_label="Build your stack",
               cta_href="/shop?category=sports-performance", accent="#ff5b1f", sort_order=0),
        Banner(placement="PROMO", eyebrow="New here?", title="10% off your first order",
               subtitle="Create an account and use code SUPREMO10.", cta_label="Join now",
               cta_href="/register", accent="#7ee03a", sort_order=1),
    ])


PAGES = {
    "about": ("About Supremo Nutrition", """Supremo Nutrition makes clean, research-backed food supplements for people who take their health and training seriously.

## What we stand for
- **Quality first** — produced to HACCP-certified standards for ingredient accuracy.
- **Clean formulas** — non-GMO, and free from gluten, dairy, unnecessary additives and common allergens wherever possible.
- **Plant-powered** — many of our products use nutrient-rich vegan extracts.
- **Built on research** — every formula starts with the evidence behind its ingredients.

## Who we make it for
Athletes, gym-goers and anyone building healthier habits — from performance staples like creatine and BCAAs to targeted support for men's and women's health and everyday wellness.

Supremo Nutrition is a trading name of Zoiko Healthcare Inc. Our UK head office is at 167-169 Great Portland Street, 5th Floor, London W1W 5PF."""),
    "shipping-policy": ("Shipping Policy", """## UK delivery
| Service | Delivery time | Price |
|---|---|---|
| Standard UK Delivery (Royal Mail Tracked) | 3–5 working days | £3.99 · **free over £40** |
| Express UK Delivery (DPD) | 1–2 working days | £6.99 |

Orders placed before **1pm, Monday to Friday** (in-stock items) are dispatched the same day. We don't dispatch on weekends or UK public holidays.

## International delivery
International Tracked & Signed (Royal Mail) arrives in 7–12 working days and costs £14.99. Customers outside the UK are responsible for any customs or import duties, and international shipping costs are non-refundable.

## Tracking
You'll receive an order confirmation email with your order number, then a shipping email with your tracking number. Tracking becomes active 1–2 working days after dispatch. You can follow every order in **My Account → Orders**.

## Lost or undeliverable parcels
If a parcel hasn't arrived within 28 working days of dispatch, we'll send a replacement or a full refund. Please report any problem with your order within 14 days of delivery."""),
    "returns-policy": ("Returns & Refunds", """We want you to love your order. If something isn't right, you can return it within **14 days of receiving it**.

## What can be returned
- Unopened products with seals and shrink-wrap intact.
- Opened products only if they are faulty or damaged on arrival.

## How to return
1. Go to **My Account → Orders**, open the order and choose **Request a return** (or email info@supremonutrition.com).
2. We'll review your request within one working day and send the return address.
3. Send the items back — return postage is paid by the customer unless the item is faulty.
4. Once we receive and check the items, we'll refund you to the original payment method and email you.

Refunds usually reach your account within 5–10 working days. UK customers also have a 7-working-day cooling-off period to cancel an order (not applicable to unsealed items). International returns are not free of charge."""),
    "privacy-policy": ("Privacy Policy", """Supremo Nutrition (a trading name of Zoiko Healthcare Inc.) is the data controller for the personal information you share with us. We follow the UK GDPR.

## What we collect
Your name, email, phone number, delivery addresses and order history; and technical data such as cookies and usage statistics.

## How we use it
To process and deliver your orders, provide customer support, keep your account secure, send the transactional emails you need (order confirmations, shipping and refund updates) and — only if you opt in — marketing emails.

## Payments
Card payments are processed by Stripe. We never see or store your full card number.

## Your rights
You can access, correct or delete your personal data, or withdraw marketing consent at any time. Email info@supremonutrition.com and we'll respond within one month."""),
    "terms": ("Terms & Conditions", """These terms apply to every order placed on supremonutrition.com. Your statutory rights under UK consumer law (including the Consumer Rights Act 2015) are not affected.

## Orders and pricing
All prices are in pounds sterling and include VAT. We may refuse or cancel an order if a product was listed at an obviously incorrect price; if we do, any payment will be refunded in full.

## Product information
Our products are food supplements. They are not intended to diagnose, treat, cure or prevent any disease and should not replace a varied, balanced diet and a healthy lifestyle. Do not exceed the recommended daily dose. Consult your doctor before use if you are pregnant, breastfeeding, taking medication or under medical supervision.

## Reviews
Reviews are moderated. We don't publish reviews that contain unsubstantiated medical claims or offensive content."""),
    "faq": ("Frequently Asked Questions", """## When will my order arrive?
UK standard delivery takes 3–5 working days and express 1–2 working days. Orders before 1pm on weekdays are dispatched the same day.

## Do you offer free delivery?
Yes — standard UK delivery is free on orders over £40.

## How do I track my order?
Open **My Account → Orders** and select your order to see the live timeline and your tracking number.

## Can I cancel my order?
You can cancel from your account until the order has been dispatched. Online payments are refunded automatically.

## What is your returns policy?
Unopened items can be returned within 14 days of delivery. See our Returns & Refunds page for details.

## Are your products vegan?
Many of our formulas use vegan extracts and are labelled **Vegan** on the product page. Softgel products may contain gelatin — check the ingredients on each product.

## Which payment methods do you accept?
All major debit and credit cards, Apple Pay and Google Pay, processed securely by Stripe."""),
}


def seed_blog(db) -> int:
    """Journal articles imported from the previous site (data/blog.json). Existing slugs are left alone."""
    path = DATA / "blog.json"
    if not path.exists():
        return 0
    have = set(db.scalars(select(BlogPost.slug)).all())
    added = 0
    for post in json.loads(path.read_text(encoding="utf-8")):
        if post["slug"] in have:
            continue
        post = {**post, "published_at": datetime.fromisoformat(post["published_at"]) if post.get("published_at") else None}
        db.add(BlogPost(**post))
        added += 1
    return added


def seed_pages(db):
    for slug, (title, content) in PAGES.items():
        if not db.scalar(select(Page.id).where(Page.slug == slug)):
            db.add(Page(slug=slug, title=title, content=content))


DEMO_NAMES = ["Oliver Bennett", "Amelia Hughes", "Jack Patel", "Isla Robinson", "Harry Wilson", "Sophie Turner",
              "Leo Clarke", "Mia Edwards", "Noah Wright", "Grace Walker", "Ethan Shah", "Freya Lewis"]
CITIES = [("London", "SW1A 1AA"), ("Manchester", "M1 1AE"), ("Birmingham", "B1 1AA"), ("Leeds", "LS1 1UR"),
          ("Bristol", "BS1 4DJ"), ("Glasgow", "G1 1XQ"), ("Edinburgh", "EH1 1YZ"), ("Cardiff", "CF10 1EP")]


def seed_demo_orders(db):
    """Sample customers and orders so the dashboard has something to show. Local testing only."""
    if db.scalar(select(Order.id).limit(1)):
        return 0
    rng = random.Random(42)
    variants = db.scalars(select(ProductVariant).join(Product).where(Product.is_active.is_(True))).all()
    customers = []
    now = datetime.now(timezone.utc)
    for i, name in enumerate(DEMO_NAMES):
        email = name.lower().replace(" ", ".") + "@example.com"
        u = db.scalar(select(User).where(User.email == email))
        if not u:
            u = User(name=name, email=email, password_hash=hash_password("Demo@12345"),
                     created_at=now - timedelta(days=rng.randint(5, 90)))
            db.add(u)
        customers.append(u)
    db.flush()
    n = 0
    for day in range(60, -1, -1):
        for _ in range(rng.choice([0, 1, 1, 2, 2, 3])):
            u = rng.choice(customers)
            picks = rng.sample(variants, rng.randint(1, 3))
            items = [(v, rng.choice([1, 1, 2])) for v in picks]
            subtotal = sum(v.price * q for v, q in items)
            shipping = 0 if subtotal >= 4000 else 399
            created = now - timedelta(days=day, hours=rng.randint(0, 20))
            age = day
            status = ("DELIVERED" if age > 6 else "SHIPPED" if age > 3 else "PROCESSING" if age > 1 else
                      rng.choice(["CONFIRMED", "PENDING"]))
            if rng.random() < 0.06:
                status = "CANCELLED"
            city, pc = rng.choice(CITIES)
            o = Order(order_number=new_number(), user_id=u.id, email=u.email, status=status, payment_method="ONLINE",
                      payment_status="REFUNDED" if status == "CANCELLED" else "PAID", subtotal=subtotal, discount=0,
                      shipping=shipping, cod_fee=0, tax=round(subtotal - subtotal / 1.2), total=subtotal + shipping,
                      refunded_amount=subtotal + shipping if status == "CANCELLED" else 0,
                      shipping_method="Standard UK Delivery", created_at=created, updated_at=created,
                      address={"fullName": u.name, "phone": "+44 7700 900" + str(rng.randint(100, 999)),
                               "line1": f"{rng.randint(1, 200)} High Street", "city": city, "postalCode": pc,
                               "country": "United Kingdom"},
                      courier="Royal Mail" if status in {"SHIPPED", "DELIVERED"} else None,
                      tracking_number=f"RM{rng.randint(10**8, 10**9)}GB" if status in {"SHIPPED", "DELIVERED"} else None,
                      delivered_at=created + timedelta(days=4) if status == "DELIVERED" else None,
                      estimated_delivery=created + timedelta(days=5),
                      items=[OrderItem(product_id=v.product_id, variant_id=v.id, name=v.product.name,
                                       variant_name=v.label, sku=v.sku, slug=v.product.slug,
                                       image=v.image or v.product.images[0], price=v.price, quantity=q)
                             for v, q in items])
            o.events = [OrderEvent(status="PENDING", title="Order placed", note="Paid online", created_at=created),
                        OrderEvent(status="CONFIRMED", title="Payment received", note=f"{money(o.total)} paid online",
                                   created_at=created)]
            for st, d in (("PROCESSING", 1), ("SHIPPED", 2), ("DELIVERED", 4)):
                if status in {"PROCESSING", "SHIPPED", "DELIVERED"} and \
                        ["PROCESSING", "SHIPPED", "DELIVERED"].index(st) <= \
                        ["PROCESSING", "SHIPPED", "DELIVERED"].index(status):
                    o.events.append(OrderEvent(status=st, title={"PROCESSING": "Packing your order", "SHIPPED": "Shipped",
                                                                  "DELIVERED": "Delivered"}[st],
                                               created_at=created + timedelta(days=d)))
            if status == "CANCELLED":
                o.events.append(OrderEvent(status="CANCELLED", title="Order cancelled", created_at=created))
            o.payments = [Payment(user_id=u.id, provider="demo", provider_order_id=f"demo_pi_seed{n}",
                                  provider_payment_id=f"demo_ch_seed{n}", method="card", amount=o.total,
                                  status="REFUNDED" if status == "CANCELLED" else "CAPTURED", created_at=created)]
            db.add(o)
            n += 1
    return n


def main():
    Base.metadata.create_all(bind=engine)
    add_missing_columns()
    with SessionLocal() as db:
        roles = seed_roles(db)
        seed_users(db, roles)
        added = seed_catalog(db)
        seed_shipping(db)
        seed_coupons(db)
        seed_banners(db)
        seed_pages(db)
        blog = seed_blog(db)
        demo = seed_demo_orders(db) if "--demo" in sys.argv else 0
        db.commit()
    print(f"Seeded: {added} new products, {blog} new articles, {demo} demo orders.")
    print(f"Admin login: {settings.admin_email} / (ADMIN_PASSWORD from .env)")
    print("Demo customer: demo@supremonutrition.com / Demo@12345")


if __name__ == "__main__":
    main()
