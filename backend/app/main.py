import asyncio
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import settings
from .database import Base, add_missing_columns, engine
from .emails.notify import process_abandoned_carts
from .routers import (
    account, admin_catalog, admin_dashboard, admin_orders, admin_store, auth, blog, catalog, checkout, content,
    partners,
)

log = logging.getLogger("supremo")
if not log.handlers:  # uvicorn only configures its own loggers; without this our INFO lines are dropped
    _h = logging.StreamHandler()
    _h.setFormatter(logging.Formatter("%(levelname)s:     %(name)s: %(message)s"))
    log.addHandler(_h)
    log.setLevel(logging.INFO)
    log.propagate = False


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    for col in add_missing_columns():
        log.info("Added column %s", col)
    task = asyncio.create_task(_cart_reminder_loop())
    yield
    task.cancel()


async def _cart_reminder_loop():
    """Checks for abandoned bags every few minutes and sends due reminder emails."""
    await asyncio.sleep(20)
    while True:
        try:
            n = await asyncio.to_thread(process_abandoned_carts)
            if n:
                log.info("Sent %s abandoned-cart reminder(s)", n)
        except Exception:  # noqa: BLE001 — keep the loop alive
            log.exception("Abandoned-cart job failed")
        await asyncio.sleep(settings.cart_reminder_check_minutes * 60)


app = FastAPI(
    title="Supremo Nutrition API",
    version="1.0.0",
    description="E-commerce backend for Supremo Nutrition: catalogue, checkout, accounts and admin.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError):
    """Flatten Pydantic errors into one friendly message the UI can show."""
    errors = exc.errors()
    first = errors[0] if errors else {}
    field = ".".join(str(p) for p in first.get("loc", [])[1:])
    msg = str(first.get("msg", "Invalid request")).removeprefix("Value error, ")
    return JSONResponse(status_code=422, content={
        "detail": f"{field}: {msg}" if field else msg,
        "errors": [{"loc": e.get("loc"), "msg": e.get("msg")} for e in errors],
    })


for r in (auth.router, catalog.router, account.router, checkout.router, content.router, admin_dashboard.router,
          admin_catalog.router, admin_orders.router, admin_store.router, blog.router, partners.router):
    app.include_router(r)

Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")


@app.get("/api/health", tags=["meta"])
def health():
    return {"status": "ok"}
