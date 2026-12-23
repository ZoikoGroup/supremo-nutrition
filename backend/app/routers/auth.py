import io
import secrets
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from PIL import Image, ImageOps
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..config import settings
from ..database import get_db
from ..emails import notify
from ..models import Subscriber, User
from ..schemas import (
    AuthOut, ForgotPasswordIn, LoginIn, Ok, PasswordIn, ProfileIn, RegisterIn, ResetPasswordIn, UserOut,
)
from ..security import (
    COOKIE_NAME, create_access_token, create_reset_token, get_current_user, hash_password, read_reset_token,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _issue(user: User, response: Response) -> AuthOut:
    token = create_access_token(user)
    # Cookie is set for direct browser use; the Next.js app stores the token itself.
    response.set_cookie(COOKIE_NAME, token, httponly=True, samesite="lax",
                        secure=settings.public_url.startswith("https"), max_age=settings.jwt_expire_days * 86400)
    return AuthOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/register", response_model=AuthOut, status_code=201)
def register(body: RegisterIn, response: Response, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    user = User(name=body.name.strip(), email=email, phone=body.phone, password_hash=hash_password(body.password),
                marketing_opt_in=body.marketing_opt_in, last_login_at=datetime.now(timezone.utc))
    db.add(user)
    if body.marketing_opt_in and not db.scalar(select(Subscriber).where(Subscriber.email == email)):
        db.add(Subscriber(email=email))
    db.commit()
    notify.welcome(user)
    return _issue(user, response)


@router.post("/login", response_model=AuthOut)
def login(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()).options(selectinload(User.admin_role)))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    if not user.is_active:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "This account has been disabled. Please contact support.")
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()
    return _issue(user, response)


@router.post("/logout", response_model=Ok)
def logout(response: Response):
    response.delete_cookie(COOKIE_NAME)
    return Ok()


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=AuthOut)
def update_me(body: ProfileIn, response: Response, user: User = Depends(get_current_user),
              db: Session = Depends(get_db)):
    user.name = body.name.strip()
    user.phone = body.phone or None
    if body.marketing_opt_in is not None:
        user.marketing_opt_in = body.marketing_opt_in
    db.commit()
    return _issue(user, response)  # re-issue so the token carries the new name


@router.post("/change-password", response_model=Ok)
def change_password(body: PasswordIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(body.current_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Current password is incorrect")
    user.password_hash = hash_password(body.new_password)
    db.commit()
    notify.password_changed(user)
    return Ok()


@router.post("/forgot-password", response_model=Ok)
def forgot_password(body: ForgotPasswordIn, db: Session = Depends(get_db)):
    """Always returns OK so the endpoint can't be used to discover which emails have accounts."""
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if user and user.is_active:
        link = f"{settings.site_url.rstrip('/')}/reset-password?token={create_reset_token(user)}"
        notify.password_reset(user, link)
    return Ok()


@router.post("/reset-password", response_model=Ok)
def reset_password(body: ResetPasswordIn, db: Session = Depends(get_db)):
    user = read_reset_token(body.token, db)
    if not user:
        raise HTTPException(status.HTTP_400_BAD_REQUEST,
                            "This reset link is invalid or has expired. Please request a new one.")
    user.password_hash = hash_password(body.password)
    db.commit()
    notify.password_changed(user)
    return Ok()


# ───────────── profile photo ─────────────
AVATAR_TYPES = {"image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"}


def _save_avatar(data: bytes) -> str:
    """Square-crops the photo around its centre, resizes to 400×400 and stores it as WEBP."""
    try:
        im = Image.open(io.BytesIO(data))
        im = ImageOps.exif_transpose(im)  # phone photos carry their rotation in EXIF
        im = ImageOps.fit(im.convert("RGB"), (400, 400), Image.Resampling.LANCZOS)
    except Exception as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This image couldn't be read. Try a JPG or PNG.") from e
    folder = Path(settings.upload_dir)
    folder.mkdir(parents=True, exist_ok=True)
    name = f"avatar-{secrets.token_hex(8)}.webp"
    im.save(folder / name, "WEBP", quality=85, method=4)
    return f"{settings.public_url.rstrip('/')}/uploads/{name}"


def _delete_avatar_file(url: str | None):
    prefix = f"{settings.public_url.rstrip('/')}/uploads/avatar-"
    if url and url.startswith(prefix):
        (Path(settings.upload_dir) / url.rsplit("/", 1)[-1]).unlink(missing_ok=True)


@router.post("/me/avatar", response_model=AuthOut)
async def upload_avatar(response: Response, file: UploadFile = File(...), user: User = Depends(get_current_user),
                        db: Session = Depends(get_db)):
    if (file.content_type or "") not in AVATAR_TYPES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Upload a JPG, PNG, WEBP or GIF image")
    data = await file.read(8 * 1024 * 1024 + 1)
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The photo must be 8 MB or smaller")
    url = await run_in_threadpool(_save_avatar, data)
    old, user.avatar = user.avatar, url
    db.commit()
    _delete_avatar_file(old)
    return _issue(user, response)  # the token carries the photo for the header


@router.delete("/me/avatar", response_model=AuthOut)
def remove_avatar(response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    old, user.avatar = user.avatar, None
    db.commit()
    _delete_avatar_file(old)
    return _issue(user, response)
