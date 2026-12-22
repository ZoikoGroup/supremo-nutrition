from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", extra="ignore")

    database_url: str = f"sqlite:///{(BASE_DIR / 'supremo.db').as_posix()}"
    jwt_secret: str = "dev-only-insecure-secret-change-me"
    jwt_expire_days: int = 7
    cors_origins: str = "http://localhost:3200,http://127.0.0.1:3200"
    # Public base URL of this API, used to build absolute URLs for uploaded images.
    public_url: str = "http://127.0.0.1:8010"
    upload_dir: Path = BASE_DIR / "uploads"

    admin_email: str = "admin@supremonutrition.com"
    admin_password: str = "Admin@12345"

    # Store currency. All amounts are stored as integer minor units (pence for GBP).
    currency: str = "GBP"

    # ── Card payments (Stripe) ──
    # With both keys set, online payments go through Stripe; without them checkout uses the demo gateway.
    stripe_secret_key: str = ""
    stripe_publishable_key: str = ""

    # ── Email ──
    smtp_host: str = ""
    smtp_port: int = 465  # 465 = implicit SSL, 587 = STARTTLS
    smtp_username: str = ""
    smtp_password: str = ""
    mail_from: str = "info@supremonutrition.com"
    mail_from_name: str = "Supremo Nutrition"
    admin_notify_email: str = "info@supremonutrition.com"
    # False = render and log emails without contacting the SMTP server
    mail_enabled: bool = True
    # Public storefront URL used for links in emails
    site_url: str = "http://localhost:3200"
    # Abandoned-cart reminders: hours after the cart was last changed, one email per entry
    cart_reminder_hours: str = "2,24"
    cart_reminder_check_minutes: int = 10

    @property
    def reminder_hours(self) -> list[float]:
        return [float(h) for h in self.cart_reminder_hours.split(",") if h.strip()]

    @property
    def stripe_enabled(self) -> bool:
        return bool(self.stripe_secret_key and self.stripe_publishable_key)

    @property
    def smtp_configured(self) -> bool:
        return bool(self.smtp_host and self.smtp_username and self.smtp_password)


settings = Settings()
