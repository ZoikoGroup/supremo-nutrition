"""Branded HTML emails.

Built for real inboxes: table layout, inline styles, bullet-proof buttons and solid-colour fallbacks for every
gradient (Outlook ignores them). A small <style> block adds mobile tweaks for clients that support it.
"""

from datetime import datetime
from html import escape

from ..config import settings
from ..pricing import money
from .sender import Email

# ── brand palette (matches the storefront) ──
INK = "#0b0b0d"      # page
CARD = "#141418"     # card
PANEL = "#1b1b21"    # inset panels
LINE = "#2a2a31"
TEXT = "#e4e4e7"
MUTED = "#8a8a93"
FLAME = "#ff5b1f"
SUN = "#ffc21a"
LIME = "#7ee03a"
CYAN = "#19c6ff"
BERRY = "#ff3d8b"
VIOLET = "#9b8cff"
SPECTRUM = (BERRY, FLAME, SUN, LIME, CYAN)
VOLT = LIME  # kept for backwards compatibility

FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif"
DISPLAY = "'Arial Black','Helvetica Neue',Helvetica,Arial,sans-serif"
MONO = "'SFMono-Regular',Menlo,Consolas,'Courier New',monospace"

COMPANY = "Supremo Nutrition is a trading name of Zoiko Healthcare Inc."
ADDRESS = "167-169 Great Portland Street, 5th Floor, London W1W 5PF"


# ───────────── helpers ─────────────
def _abs(url: str | None) -> str:
    if not url:
        return ""
    if url.startswith("http"):
        return url
    return settings.site_url.rstrip("/") + url


def _link(path: str) -> str:
    return settings.site_url.rstrip("/") + path


def _first(name: str | None) -> str:
    return escape((name or "there").split()[0])


def _p(text: str, size: int = 15, color: str = TEXT, margin: str = "0 0 16px") -> str:
    return f'<p style="margin:{margin};font-family:{FONT};font-size:{size}px;line-height:1.65;color:{color}">{text}</p>'


def _b(text: str, color: str = "#ffffff") -> str:
    return f'<b style="color:{color};font-weight:700">{text}</b>'


def _button(label: str, href: str, accent: str = FLAME, dark_text: bool = True) -> str:
    """Bullet-proof pill button (the <td> carries the colour so it survives image-blocking and Outlook)."""
    fg = INK if dark_text else "#ffffff"
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0"><tr>'
            f'<td align="center" bgcolor="{accent}" style="border-radius:999px;background:{accent}">'
            f'<a href="{escape(href)}" target="_blank" style="display:inline-block;padding:15px 30px;font-family:{FONT};'
            f'font-size:13px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:{fg};text-decoration:none;'
            f'border-radius:999px">{escape(label)} &rarr;</a></td></tr></table>')


def _cta(label: str, href: str, accent: str = FLAME, secondary: tuple[str, str] | None = None) -> str:
    sec = ""
    if secondary:
        sec = (f'<td style="padding-left:18px"><a href="{escape(secondary[1])}" target="_blank" style="font-family:{FONT};'
               f'font-size:13px;font-weight:700;color:{TEXT};text-decoration:underline">{escape(secondary[0])}</a></td>')
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 4px"><tr>'
            f'<td>{_button(label, href, accent)}</td>{sec}</tr></table>')


def _panel(inner: str, pad: str = "20px 22px", bg: str = PANEL, border: str = LINE, margin: str = "8px 0 0") -> str:
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:{margin}">'
            f'<tr><td bgcolor="{bg}" style="background:{bg};border:1px solid {border};border-radius:18px;padding:{pad}">'
            f'{inner}</td></tr></table>')


def _label(text: str, color: str = MUTED) -> str:
    return (f'<p style="margin:0 0 10px;font-family:{FONT};font-size:11px;font-weight:700;letter-spacing:2px;'
            f'text-transform:uppercase;color:{color}">{text}</p>')


def _quote(text: str) -> str:
    return _panel(f'<p style="margin:0;font-family:{FONT};font-size:14px;line-height:1.7;color:{TEXT}">'
                  f'{escape(text).replace(chr(10), "<br>")}</p>', bg="#101014")


def _kv(rows: list[tuple[str, str]]) -> str:
    body = "".join(
        f'<tr><td valign="top" style="padding:7px 16px 7px 0;font-family:{FONT};font-size:13px;color:{MUTED};'
        f'white-space:nowrap">{k}</td><td valign="top" style="padding:7px 0;font-family:{FONT};font-size:14px;color:#fff">'
        f'{v}</td></tr>' for k, v in rows if v)
    return f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">{body}</table>'


def _coupon(code: str, caption: str, accent: str = LIME) -> str:
    """A ticket-style discount code."""
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 4px">'
            f'<tr><td align="center" bgcolor="#101014" style="background:#101014;border:2px dashed {accent};border-radius:18px;'
            f'padding:22px 16px">'
            f'<p style="margin:0 0 6px;font-family:{FONT};font-size:11px;font-weight:700;letter-spacing:2.5px;'
            f'text-transform:uppercase;color:{MUTED}">{escape(caption)}</p>'
            f'<p style="margin:0;font-family:{MONO};font-size:30px;font-weight:800;letter-spacing:6px;color:{accent}">'
            f'{escape(code)}</p></td></tr></table>')


def _spectrum_bar(height: int = 5) -> str:
    cells = "".join(f'<td height="{height}" bgcolor="{c}" style="background:{c};font-size:0;line-height:0;height:{height}px">'
                    f'&nbsp;</td>' for c in SPECTRUM)
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>{cells}</tr></table>')


def _items(o: dict, accent: str = FLAME) -> str:
    rows = []
    for k, i in enumerate(o["items"]):
        img = escape(_abs(i.get("image")))
        border = f"border-top:1px solid {LINE};" if k else ""
        variant = escape(i.get("variant_name") or "")
        thumb = (f'<img src="{img}" width="60" height="60" alt="" style="display:block;width:60px;height:60px;border:0;'
                 f'object-fit:contain">' if img else "&nbsp;")
        price = (f'<td align="right" valign="middle" style="{border}padding:14px 0;font-family:{FONT};font-size:15px;'
                 f'font-weight:800;color:#fff;white-space:nowrap">{money(i["price"] * i["quantity"])}</td>'
                 if "price" in i else "")
        rows.append(
            f'<tr><td width="76" valign="middle" style="{border}padding:14px 0">'
            f'<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
            f'<td width="64" height="64" align="center" valign="middle" bgcolor="#22222a" '
            f'style="background:#22222a;border-radius:14px;width:64px;height:64px">{thumb}</td></tr></table></td>'
            f'<td valign="middle" style="{border}padding:14px 12px 14px 4px;font-family:{FONT}">'
            f'<p style="margin:0;font-size:14px;font-weight:700;line-height:1.35;color:#fff">{escape(i["name"])}</p>'
            f'<p style="margin:4px 0 0;font-size:12px;color:{MUTED}">{variant + " &middot; " if variant else ""}'
            f'<span style="color:{accent};font-weight:700">Qty {i["quantity"]}</span></p></td>{price}</tr>')
    return _panel(f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">{"".join(rows)}</table>',
                  pad="6px 18px", margin="18px 0 0")


def _totals(o: dict, accent: str = FLAME) -> str:
    rows = [("Subtotal", money(o["subtotal"]))]
    if o["discount"]:
        code = f" ({escape(o['coupon'])})" if o.get("coupon") else ""
        rows.append((f"Discount{code}", f'<span style="color:{LIME}">&minus;{money(o["discount"])}</span>'))
    rows.append(("Delivery", f'<span style="color:{LIME}">Free</span>' if not o["shipping"] else money(o["shipping"])))
    if o.get("cod_fee"):
        rows.append(("Cash on delivery fee", money(o["cod_fee"])))
    body = "".join(
        f'<tr><td style="padding:5px 0;font-family:{FONT};font-size:14px;color:{MUTED}">{k}</td>'
        f'<td align="right" style="padding:5px 0;font-family:{FONT};font-size:14px;color:#fff">{v}</td></tr>'
        for k, v in rows)
    body += (f'<tr><td style="padding:14px 0 0;border-top:1px solid {LINE};font-family:{FONT};font-size:13px;font-weight:700;'
             f'letter-spacing:1.5px;text-transform:uppercase;color:#fff">Total <span style="color:{MUTED};font-weight:400;'
             f'letter-spacing:0;text-transform:none">incl. VAT</span></td>'
             f'<td align="right" style="padding:14px 0 0;border-top:1px solid {LINE};font-family:{DISPLAY};font-size:24px;'
             f'font-weight:900;color:{accent}">{money(o["total"])}</td></tr>')
    return _panel(f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">{body}</table>',
                  margin="12px 0 0")


def _address(a: dict) -> str:
    parts = [a.get("fullName"), a.get("line1"), a.get("line2"),
             ", ".join(x for x in (a.get("city"), a.get("state"), a.get("postalCode")) if x), a.get("country"),
             a.get("phone")]
    return "<br>".join(escape(p) for p in parts if p)


TRACK_STEPS = [("CONFIRMED", "Confirmed"), ("PROCESSING", "Packed"), ("SHIPPED", "Shipped"), ("DELIVERED", "Delivered")]
TRACK_INDEX = {"PENDING": 0, "CONFIRMED": 0, "PROCESSING": 1, "SHIPPED": 2, "OUT_FOR_DELIVERY": 2, "DELIVERED": 3}


def _tracker(status: str, accent: str) -> str:
    """Four-step progress tracker: Confirmed → Packed → Shipped → Delivered."""
    at = TRACK_INDEX.get(status, 0)
    dots, labels = [], []
    for k, (_, name) in enumerate(TRACK_STEPS):
        done = k <= at
        dot_bg = accent if done else "#2a2a31"
        mark = "&#10003;" if done else str(k + 1)
        dots.append(
            f'<td align="center" width="25%" style="padding:0">'
            f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>'
            f'<td width="50%" style="padding:0"><div style="height:3px;line-height:3px;font-size:0;'
            f'background:{(accent if k <= at else "#2a2a31") if k else "transparent"}">&nbsp;</div></td>'
            f'<td width="30" align="center" style="padding:0"><div style="width:30px;height:30px;line-height:30px;'
            f'border-radius:15px;background:{dot_bg};color:{INK if done else MUTED};font-family:{FONT};font-size:13px;'
            f'font-weight:800;text-align:center">{mark}</div></td>'
            f'<td width="50%" style="padding:0"><div style="height:3px;line-height:3px;font-size:0;'
            f'background:{(accent if k < at else "#2a2a31") if k < 3 else "transparent"}">&nbsp;</div></td>'
            f'</tr></table></td>')
        labels.append(f'<td align="center" width="25%" style="padding:8px 2px 0;font-family:{FONT};font-size:11px;'
                      f'font-weight:700;letter-spacing:.5px;color:{"#fff" if done else MUTED}">{name}</td>')
    return _panel(f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">'
                  f'<tr>{"".join(dots)}</tr><tr>{"".join(labels)}</tr></table>', pad="20px 10px 16px", margin="20px 0 0")


def _two_col(left: str, right: str) -> str:
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px"><tr>'
            f'<td class="sn-stack" valign="top" width="50%" style="padding-right:6px">{left}</td>'
            f'<td class="sn-stack" valign="top" width="50%" style="padding-left:6px">{right}</td></tr></table>')


def _info_box(title: str, html: str) -> str:
    return _panel(_label(title) + f'<p style="margin:0;font-family:{FONT};font-size:13px;line-height:1.65;color:{TEXT}">'
                  f'{html}</p>', pad="18px 20px", margin="0")


# ───────────── layout ─────────────
def _layout(preheader: str, heading: str, body: str, *, eyebrow: str = "", accent: str = FLAME, icon: str = "",
            sub: str = "", admin: bool = False) -> str:
    year = datetime.now().year
    site = settings.site_url.rstrip("/")
    icon_html = ""
    if icon:
        icon_html = (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr>'
                     f'<td width="56" height="56" align="center" valign="middle" bgcolor="{accent}" '
                     f'style="background:{accent};border-radius:18px;width:56px;height:56px;font-size:26px;line-height:56px">'
                     f'{icon}</td></tr></table>')
    eyebrow_html = (f'<p style="margin:0 0 10px;font-family:{FONT};font-size:12px;font-weight:700;letter-spacing:3px;'
                    f'text-transform:uppercase;color:{accent}">{escape(eyebrow)}</p>') if eyebrow else ""
    sub_html = (f'<p style="margin:14px 0 0;font-family:{FONT};font-size:16px;line-height:1.55;color:{MUTED}">{sub}</p>'
                if sub else "")
    nav = " &nbsp;&middot;&nbsp; ".join(
        f'<a href="{site}{href}" style="color:{TEXT};text-decoration:none">{label}</a>'
        for label, href in (("Shop", "/shop"), ("Offers", "/offers"), ("Journal", "/blog"), ("My account", "/account")))
    trust = "".join(
        f'<td class="sn-stack" align="center" width="33%" style="padding:14px 8px;font-family:{FONT}">'
        f'<p style="margin:0;font-size:18px;line-height:1">{ico}</p>'
        f'<p style="margin:6px 0 0;font-size:12px;font-weight:700;color:#fff">{t1}</p>'
        f'<p style="margin:2px 0 0;font-size:11px;color:{MUTED}">{t2}</p></td>'
        for ico, t1, t2 in (("&#128737;", "HACCP certified", "GMP manufacturing"),
                            ("&#128666;", "Free UK delivery", "On orders over &pound;40"),
                            ("&#8617;", "14-day returns", "On unopened items")))
    trust_row = "" if admin else (
        f'<tr><td style="padding:22px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
        f'bgcolor="{CARD}" style="background:{CARD};border:1px solid {LINE};border-radius:18px"><tr>{trust}</tr></table></td></tr>')
    hero_bg = (f"background-color:{CARD};background-image:radial-gradient(120% 90% at 100% 0%,{accent}33 0%,{CARD} 55%)")

    return f"""<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<title>{escape(heading)}</title>
<style>
  body {{ margin:0; padding:0; -webkit-text-size-adjust:100%; }}
  a {{ color:{accent}; }}
  @media only screen and (max-width:620px) {{
    .sn-wrap {{ padding:18px 10px !important; }}
    .sn-pad {{ padding-left:22px !important; padding-right:22px !important; }}
    .sn-h1 {{ font-size:28px !important; }}
    .sn-stack {{ display:block !important; width:100% !important; padding-left:0 !important; padding-right:0 !important; }}
    .sn-stack + .sn-stack {{ padding-top:12px !important; }}
  }}
</style></head>
<body style="margin:0;padding:0;background:{INK}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">{escape(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{INK}" style="background:{INK}">
<tr><td class="sn-wrap" align="center" style="padding:32px 16px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">

<tr><td style="padding:0 4px 22px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td valign="middle"><a href="{site}" target="_blank" style="text-decoration:none"><img src="{site}/brand/supremo-logo.png" width="150" height="52" alt="SUPREMO NUTRITION" style="display:block;border:0;width:150px;height:52px;color:#fff;font-family:{DISPLAY};font-size:18px;letter-spacing:2px"></a></td>
    <td valign="middle" align="right" style="font-family:{FONT};font-size:12px">{'<span style="color:' + MUTED + ';letter-spacing:2px;text-transform:uppercase;font-weight:700">Staff alert</span>' if admin else f'<a href="{site}/shop" target="_blank" style="color:{TEXT};text-decoration:none;font-weight:700">Shop now &rarr;</a>'}</td>
  </tr></table>
</td></tr>

<tr><td style="border-radius:24px;overflow:hidden;border:1px solid {LINE}" bgcolor="{CARD}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr><td style="border-radius:24px 24px 0 0;overflow:hidden">{_spectrum_bar()}</td></tr>
    <tr><td class="sn-pad" style="{hero_bg};padding:38px 38px 8px">
      {icon_html}{eyebrow_html}
      <h1 class="sn-h1" style="margin:0;font-family:{DISPLAY};font-size:34px;line-height:1.05;font-weight:900;letter-spacing:-.5px;text-transform:uppercase;color:#ffffff">{heading}</h1>
      {sub_html}
    </td></tr>
    <tr><td class="sn-pad" bgcolor="{CARD}" style="background:{CARD};padding:22px 38px 38px">
      {body}
    </td></tr>
  </table>
</td></tr>

{trust_row}

<tr><td align="center" style="padding:28px 12px 8px;font-family:{FONT};font-size:13px;font-weight:600">{nav}</td></tr>
<tr><td align="center" style="padding:10px 24px 0;font-family:{FONT};font-size:12px;line-height:1.7;color:{MUTED}">
  Questions? Just reply to this email or write to <a href="mailto:{settings.mail_from}" style="color:{TEXT}">{settings.mail_from}</a>.<br>
  {COMPANY}<br>{ADDRESS}<br>&copy; {year} Supremo Nutrition. All prices include VAT.
</td></tr>
<tr><td style="padding:22px 120px 0">{_spectrum_bar(3)}</td></tr>

</table></td></tr></table></body></html>"""


def _email(key: str, to: str, subject: str, preheader: str, heading: str, body: str, text: str,
           reply_to: str | None = None, **look) -> Email:
    return Email(to=to, subject=subject, html=_layout(preheader, heading, body, **look), text=text, template=key,
                 reply_to=reply_to)


# ───────────── account ─────────────
def welcome(name: str, to: str) -> Email:
    body = (_p(f"Hey {_first(name)}, welcome to the team. Your Supremo account is ready — clean, research-backed "
               "supplements for training days and every day in between.")
            + _coupon("SUPREMO10", "10% off your first order", LIME)
            + _two_col(_info_box("Your dashboard", "Track orders, save addresses and re-order your stack in a tap."),
                       _info_box("Your wishlist", "Save favourites and we'll keep them ready for checkout."))
            + _cta("Start shopping", _link("/shop"), FLAME, ("Take the bestsellers", _link("/shop?sort=popular"))))
    return _email("welcome", to, "Welcome to Supremo Nutrition 💪", "Your account is ready — here's 10% off your first order.",
                  "Welcome to<br>the team.", body,
                  f"Welcome to Supremo Nutrition, {name}! Use SUPREMO10 for 10% off your first order. {_link('/shop')}",
                  eyebrow="Account created", accent=FLAME, icon="&#9889;",
                  sub="Here's 10% off to get your stack started.")


def password_reset(name: str, to: str, link: str) -> Email:
    body = (_p(f"Hi {_first(name)}, we received a request to reset the password for your Supremo account. "
               "Tap the button below to choose a new one.")
            + _cta("Reset password", link, CYAN)
            + _panel(_p("This link expires in <b style=\"color:#fff\">60 minutes</b> and can only be used once. If you "
                        "didn't ask for a reset, you can safely ignore this email — your password won't change.",
                        size=13, color=MUTED, margin="0"), margin="24px 0 0"))
    return _email("password_reset", to, "Reset your Supremo password", "Your password reset link (valid for 60 minutes).",
                  "Reset your<br>password", body, f"Reset your password: {link}",
                  eyebrow="Account security", accent=CYAN, icon="&#128273;")


def password_changed(name: str, to: str) -> Email:
    body = (_p(f"Hi {_first(name)}, the password for your Supremo account was just changed.")
            + _panel(_p("If this was you, there's nothing else to do. If it wasn't, reset your password straight away "
                        "and contact our team so we can secure your account.", size=14, margin="0"),
                     border=f"{BERRY}55")
            + _cta("Secure my account", _link("/forgot-password"), BERRY))
    return _email("password_changed", to, "Your password was changed", "Security notice for your account.",
                  "Password<br>updated", body, "Your Supremo Nutrition password was changed.",
                  eyebrow="Security notice", accent=BERRY, icon="&#128274;")


def newsletter_welcome(to: str) -> Email:
    perks = "".join(
        f'<tr><td width="28" valign="top" style="padding:6px 0;font-size:16px">{ico}</td>'
        f'<td style="padding:6px 0;font-family:{FONT};font-size:14px;line-height:1.5;color:{TEXT}">{txt}</td></tr>'
        for ico, txt in (("&#127942;", "<b style=\"color:#fff\">First dibs</b> on launches and limited drops"),
                         ("&#127873;", "<b style=\"color:#fff\">Members-only offers</b> before anyone else"),
                         ("&#129504;", "<b style=\"color:#fff\">Nutrition tips</b> and stack guides from our experts")))
    body = (_p("You're on the Supremo list. Here's what's coming your way:")
            + _panel(f'<table role="presentation" cellpadding="0" cellspacing="0" border="0">{perks}</table>')
            + _cta("Shop bestsellers", _link("/shop?sort=popular"), SUN, ("Read the Journal", _link("/blog"))))
    return _email("newsletter", to, "You're in — Supremo Nutrition", "Thanks for subscribing — here's what to expect.",
                  "You're on<br>the list.", body, "Thanks for subscribing to Supremo Nutrition.",
                  eyebrow="Welcome to the Supremo list", accent=SUN, icon="&#128140;")


def message_received(m: dict) -> Email:
    body = (_p(f"Hi {_first(m['name'])}, thanks for getting in touch. A member of our team will reply within "
               f"{_b('one working day')}.")
            + _label("Your message") + _quote(m["message"])
            + _cta("Browse the FAQs", _link("/pages/faq"), CYAN))
    return _email("message_received", m["email"], "We've got your message", "We'll get back to you within one working day.",
                  "Message<br>received", body, "Thanks for contacting Supremo Nutrition. We'll reply soon.",
                  eyebrow="Customer care", accent=CYAN, icon="&#128172;")


# ───────────── orders ─────────────
def _order_boxes(o: dict) -> str:
    pay = "Cash on delivery" if o["payment_method"] == "COD" else "Paid online"
    return _two_col(
        _info_box("Delivering to", _address(o["address"]) or "—"),
        _info_box("Delivery &amp; payment", f'{escape(o.get("shipping_method") or "Standard delivery")}<br>'
                                             f'<span style="color:{MUTED}">{pay}</span>'))


def order_confirmation(o: dict) -> Email:
    body = (_p(f"Hi {_first(o['customer_name'])}, thanks for your order — we've got it and it's heading to our "
               "packing team. We'll email you again the moment it ships.")
            + _panel(_kv([("Order number", f'<span style="font-family:{MONO};font-weight:700;letter-spacing:1px">{o["number"]}</span>'),
                          ("Order total", f'<b style="color:{LIME}">{money(o["total"])}</b>')]), margin="4px 0 0")
            + _tracker("CONFIRMED", LIME)
            + _items(o, LIME) + _totals(o, LIME) + _order_boxes(o)
            + _cta("Track your order", _link("/account/orders/" + o["number"]), LIME, ("Keep shopping", _link("/shop"))))
    return _email("order_confirmation", o["customer_email"], f"Order {o['number']} confirmed ✅",
                  f"Thanks for your order — {money(o['total'])}. We'll let you know when it ships.",
                  "Order<br>confirmed.", body,
                  f"Order {o['number']} confirmed. Total {money(o['total'])}. Track: {_link('/account/orders/' + o['number'])}",
                  eyebrow=f"Order {o['number']}", accent=LIME, icon="&#9989;",
                  sub="Thanks for training with Supremo.")


STATUS_COPY = {
    "CONFIRMED": ("Order confirmed", "Your order is confirmed and queued for packing."),
    "PROCESSING": ("Being packed", "Our team is packing your order right now."),
    "SHIPPED": ("Your order has shipped 🚚", "Your order is on its way."),
    "OUT_FOR_DELIVERY": ("Out for delivery", "Your order is out for delivery today."),
    "DELIVERED": ("Delivered 🎉", "Your order has been delivered. Enjoy — and let us know how you get on."),
}
STATUS_LOOK = {
    "CONFIRMED": (LIME, "&#9989;", "Order<br>confirmed."),
    "PROCESSING": (SUN, "&#128230;", "Being<br>packed."),
    "SHIPPED": (CYAN, "&#128666;", "On its<br>way."),
    "OUT_FOR_DELIVERY": (VIOLET, "&#128205;", "Out for<br>delivery."),
    "DELIVERED": (LIME, "&#127881;", "Delivered."),
}


def order_status(o: dict) -> Email:
    subject_head, line = STATUS_COPY.get(o["status"], ("Order update", "There's an update on your order."))
    accent, icon, heading = STATUS_LOOK.get(o["status"], (FLAME, "&#128276;", "Order<br>update"))
    track = ""
    if o.get("tracking"):
        track = _panel(_kv([("Courier", escape(o.get("courier") or "Courier")),
                            ("Tracking no.", f'<span style="font-family:{MONO};font-weight:700;letter-spacing:1px;'
                                             f'color:{accent}">{escape(o["tracking"])}</span>')]), margin="4px 0 0")
    note = _quote(o["note"]) if o.get("note") else ""
    order_url = _link("/account/orders/" + o["number"])
    if o["status"] == "DELIVERED" and o["items"] and o["items"][0].get("slug"):
        cta = _cta("Write a review", _link(f"/product/{o['items'][0]['slug']}#reviews"), accent, ("View order", order_url))
        extra = _p("Loving it? A quick review helps other athletes choose the right formula — and helps us keep improving.",
                   size=14, color=MUTED, margin="20px 0 0")
    else:
        cta = _cta("Track order", order_url, accent)
        extra = ""
    body = (_p(f"Hi {_first(o['customer_name'])}, {line[0].lower() + line[1:]}") + track + note
            + (_tracker(o["status"], accent) if o["status"] in TRACK_INDEX else "")
            + _items(o, accent) + extra + cta)
    return _email(f"order_{o['status'].lower()}", o["customer_email"], f"{subject_head} — {o['number']}", line,
                  heading, body, f"{subject_head}: order {o['number']}. {order_url}",
                  eyebrow=f"Order {o['number']}", accent=accent, icon=icon)


def order_cancelled(o: dict, by: str) -> Email:
    who = "as you requested" if by == "customer" else "by our team"
    refund = _panel(_p("Your payment will be refunded to the original payment method within <b style=\"color:#fff\">"
                       "5–7 working days</b>.", size=14, margin="0"), border=f"{SUN}55") \
        if o["payment_status"] in {"PAID", "REFUNDED"} and o["payment_method"] == "ONLINE" else ""
    body = (_p(f"Hi {_first(o['customer_name'])}, order {_b(o['number'])} has been cancelled {who}.")
            + refund + _items(o, BERRY)
            + _p("Changed your mind? Your favourites are only a tap away.", size=14, color=MUTED, margin="20px 0 0")
            + _cta("Continue shopping", _link("/shop"), BERRY))
    return _email("order_cancelled", o["customer_email"], f"Order {o['number']} cancelled", "Your order was cancelled.",
                  "Order<br>cancelled", body, f"Order {o['number']} was cancelled.",
                  eyebrow=f"Order {o['number']}", accent=BERRY, icon="&#10006;")


def refund_issued(o: dict, amount: int) -> Email:
    body = (_p(f"Hi {_first(o['customer_name'])}, good news — we've issued your refund for order {_b(o['number'])}.")
            + _panel(f'<p style="margin:0;font-family:{FONT};font-size:11px;font-weight:700;letter-spacing:2px;'
                     f'text-transform:uppercase;color:{MUTED}">Refund amount</p>'
                     f'<p style="margin:6px 0 0;font-family:{DISPLAY};font-size:38px;font-weight:900;color:{SUN}">'
                     f'{money(amount)}</p>', pad="22px 24px")
            + _p("Refunds usually reach your card or account within 5–10 working days, depending on your bank.",
                 size=14, color=MUTED, margin="18px 0 0")
            + _cta("View order", _link("/account/orders/" + o["number"]), SUN))
    return _email("refund_issued", o["customer_email"], f"Refund issued — {o['number']}",
                  f"{money(amount)} is on its way back to you.", "Refund<br>issued", body,
                  f"We refunded {money(amount)} for order {o['number']}.",
                  eyebrow=f"Order {o['number']}", accent=SUN, icon="&#128176;")


RETURN_COPY = {
    "REQUESTED": ("Return requested", "We've received your return request and will review it within 24 hours."),
    "APPROVED": ("Return approved", "Your return is approved. Our courier partner will contact you to arrange pickup."),
    "REJECTED": ("Return update", "We couldn't approve this return request."),
    "PICKED_UP": ("Return picked up", "Your return has been picked up and is on its way to us."),
    "RECEIVED": ("Return received", "We've received your return and are processing your refund."),
    "REFUNDED": ("Return refunded", "Your return is complete and the refund has been issued."),
}
RETURN_ACCENT = {"REQUESTED": SUN, "APPROVED": LIME, "REJECTED": BERRY, "PICKED_UP": CYAN, "RECEIVED": CYAN,
                 "REFUNDED": LIME}


def return_update(r: dict) -> Email:
    heading, line = RETURN_COPY.get(r["status"], ("Return update", "There's an update on your return."))
    accent = RETURN_ACCENT.get(r["status"], FLAME)
    note = (_label("Note from our team") + _quote(r["admin_note"])) if r.get("admin_note") else ""
    body = (_p(f"Hi {_first(r['customer_name'])}, {line[0].lower() + line[1:]}")
            + _panel(_kv([("Return", f'<span style="font-family:{MONO};font-weight:700">{r["rma"]}</span>'),
                          ("Order", r["order_number"])]), margin="4px 0 0")
            + _items({"items": r["items"]}, accent)
            + (f'<div style="margin-top:18px">{note}</div>' if note else "")
            + _cta("View order", _link("/account/orders/" + r["order_number"]), accent))
    return _email(f"return_{r['status'].lower()}", r["customer_email"], f"{heading} — {r['rma']}", line,
                  heading.replace(" ", "<br>", 1), body, f"{heading}: {r['rma']} ({r['order_number']}).",
                  eyebrow=f"Return {r['rma']}", accent=accent, icon="&#8617;")


def cart_reminder(d: dict) -> Email:
    second = d["step"] > 1
    offer = _coupon("COMEBACK5", "Extra 5% off — today only", FLAME) if second else ""
    body = (_p(f"Hi {_first(d['name'])}, you left a few things in your bag. We've saved them for you — but popular "
               "formulas don't stay in stock forever.")
            + _items({"items": d["items"]}, FLAME) + offer
            + _cta("Complete checkout", _link("/cart"), FLAME, ("Keep browsing", _link("/shop"))))
    return _email(f"cart_reminder_{d['step']}", d["email"],
                  "Still thinking it over? 5% off inside" if second else "You left something in your bag",
                  "Your bag is waiting." + (" Here's 5% off." if second else ""), "Your bag<br>misses you.", body,
                  f"Your bag is waiting: {_link('/cart')}", eyebrow="Saved for you", accent=FLAME, icon="&#128717;")


# ───────────── staff alerts ─────────────
def admin_new_order(o: dict) -> Email:
    body = (_panel(_kv([("Customer", f"{escape(o['customer_name'])} &lt;{escape(o['customer_email'])}&gt;"),
                        ("Order", f'<span style="font-family:{MONO};font-weight:700">{o["number"]}</span>'),
                        ("Payment", "Cash on delivery" if o["payment_method"] == "COD" else "Paid online"),
                        ("Total", f'<b style="color:{LIME}">{money(o["total"])}</b>')]), margin="0")
            + _items(o, VIOLET) + _totals(o, VIOLET) + _order_boxes(o)
            + _cta("Open in admin", _link("/admin/orders/" + o["number"]), VIOLET))
    return _email("admin_new_order", settings.admin_notify_email, f"🛒 New order {o['number']} — {money(o['total'])}",
                  f"{o['customer_name']} spent {money(o['total'])}.", "New order", body,
                  f"New order {o['number']} {money(o['total'])}", eyebrow="Sales", accent=VIOLET, icon="&#128722;",
                  admin=True)


def admin_new_message(m: dict) -> Email:
    body = (_panel(_kv([("From", f"{escape(m['name'])} &lt;{escape(m['email'])}&gt;"),
                        ("Phone", escape(m.get("phone") or "")), ("Subject", escape(m.get("subject") or ""))]), margin="0")
            + f'<div style="margin-top:18px">{_label("Message")}{_quote(m["message"])}</div>'
            + _cta("Open messages", _link("/admin/messages"), VIOLET, ("Reply by email", f"mailto:{m['email']}")))
    return _email("admin_new_message", settings.admin_notify_email, f"New message: {m.get('subject') or m['name']}",
                  "New contact form message.", "New message", body, m["message"], reply_to=m["email"],
                  eyebrow="Customer care", accent=VIOLET, icon="&#128172;", admin=True)


def admin_return_requested(r: dict) -> Email:
    body = (_panel(_kv([("Customer", escape(r["customer_name"])), ("Return", r["rma"]), ("Order", r["order_number"]),
                        ("Reason", escape(r["reason"]))]), margin="0")
            + _items({"items": r["items"]}, SUN)
            + _cta("Review return", _link("/admin/returns"), SUN))
    return _email("admin_return_requested", settings.admin_notify_email, f"↩️ Return requested {r['rma']}",
                  "A customer requested a return.", "Return<br>requested", body, f"Return {r['rma']} requested.",
                  eyebrow="Returns", accent=SUN, icon="&#8617;", admin=True)


def admin_low_stock(rows: list[dict]) -> Email:
    lines = "".join(
        f'<tr><td style="padding:10px 0;border-top:1px solid {LINE};font-family:{FONT};font-size:14px;color:#fff">'
        f'<b>{escape(r["name"])}</b><br><span style="font-size:12px;color:{MUTED}">{escape(r["label"])} &middot; '
        f'{escape(r["sku"])}</span></td><td align="right" style="padding:10px 0;border-top:1px solid {LINE};'
        f'font-family:{DISPLAY};font-size:20px;font-weight:900;color:{BERRY}">{r["stock"]}</td></tr>' for r in rows)
    body = (_p("These SKUs just reached their low-stock threshold:")
            + _panel(f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">'
                     f'<tr><td style="padding:0 0 8px">{_label("Product")}</td><td align="right" style="padding:0 0 8px">'
                     f'{_label("Left")}</td></tr>{lines}</table>')
            + _cta("Open inventory", _link("/admin/inventory?status=LOW"), BERRY))
    return _email("admin_low_stock", settings.admin_notify_email, "⚠️ Low stock alert", "Some SKUs are running low.",
                  "Low stock", body, "Low stock: " + ", ".join(r["sku"] for r in rows),
                  eyebrow="Inventory", accent=BERRY, icon="&#9888;", admin=True)


# ───────────── partner applications ─────────────
def _application_lines(a: dict) -> str:
    if not a.get("products"):
        return ""
    rows = "".join(
        f'<tr><td style="padding:9px 0;{"border-top:1px solid " + LINE + ";" if k else ""}font-family:{FONT};'
        f'font-size:14px;color:{TEXT}">{escape(p.get("name") or p["slug"])}</td>'
        f'<td align="right" style="padding:9px 0;{"border-top:1px solid " + LINE + ";" if k else ""}font-family:{FONT};'
        f'font-size:14px;font-weight:800;color:#fff;white-space:nowrap">&times; {int(p["quantity"])}</td></tr>'
        for k, p in enumerate(a["products"]))
    units = sum(int(p["quantity"]) for p in a["products"])
    return (f'<div style="margin-top:18px">{_label(f"Products of interest &middot; {units} units")}'
            + _panel(f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">{rows}</table>',
                     pad="8px 20px", margin="0") + "</div>")


def _scheme(a: dict) -> str:
    return "business introducer" if a.get("kind") == "INTRODUCER" else "distributor"


def application_received(a: dict) -> Email:
    body = (_p(f"Hi {_first(a['contact_person'])}, thank you for applying to become a Supremo Nutrition {_scheme(a)} on "
               f"behalf of {_b(escape(a['company_name']))}.")
            + _coupon(a["reference"], "Your application reference", CYAN)
            + _p("Our partnerships team reviews every application personally and will be in touch within "
                 f"{_b('two working days')} to talk through territory, trade pricing and next steps.", margin="20px 0 0")
            + _application_lines(a)
            + _cta("Explore the range", _link("/shop"), CYAN))
    return _email("application_received", a["company_email"], f"Application received — {a['reference']}",
                  "We've received your partner application.", "Application<br>received", body,
                  f"Thanks for applying. Your reference is {a['reference']}. We'll be in touch within two working days.",
                  eyebrow="Partner programme", accent=CYAN, icon="&#129309;")


def admin_new_application(a: dict) -> Email:
    body = (_panel(_kv([("Company", escape(a["company_name"])), ("Business type", escape(a["business_type"])),
                        ("Location", escape(f"{a['city']}, {a['country']}")),
                        ("Contact", escape(f"{a['contact_person']} — {a['position']}")),
                        ("Email", escape(a["company_email"])), ("Phone", escape(a["company_phone"])),
                        ("Reference", f'<span style="font-family:{MONO};font-weight:700">{a["reference"]}</span>')]),
                   margin="0")
            + _application_lines(a)
            + (f'<div style="margin-top:18px">{_label("Comments")}{_quote(a["comments"])}</div>' if a.get("comments") else "")
            + _cta("Review application", _link(f"/admin/applications/{a['id']}"), VIOLET))
    return _email("admin_new_application", settings.admin_notify_email,
                  f"🤝 New {_scheme(a)} application — {a['company_name']}", "A new partner application arrived.",
                  "New partner<br>application", body, f"New application {a['reference']} from {a['company_name']}.",
                  reply_to=a["company_email"], eyebrow="Partner programme", accent=VIOLET, icon="&#129309;", admin=True)


# ───────────── previews for the admin email studio ─────────────
def samples() -> dict[str, Email]:
    order = {
        "number": "SN-DEMO1", "status": "SHIPPED", "payment_method": "ONLINE", "payment_status": "PAID",
        "subtotal": 4938, "discount": 494, "shipping": 0, "cod_fee": 0, "total": 4444, "coupon": "SUPREMO10",
        "shipping_method": "Standard UK Delivery", "customer_name": "Sam Carter", "customer_email": "sam@example.com",
        "courier": "Royal Mail", "tracking": "RM123456789GB", "note": None,
        "address": {"fullName": "Sam Carter", "line1": "12 King Street", "city": "Manchester", "state": "",
                    "postalCode": "M2 4WU", "phone": "+44 7700 900123"},
        "items": [{"name": "Ultimate Creatine Powder", "variant_name": "Unflavoured · 300 g",
                   "image": "/products/ultimate-creatine-powder-1.webp", "price": 2469, "quantity": 2,
                   "slug": "ultimate-creatine-powder"}],
    }
    ret = {"status": "APPROVED", "rma": "RMA-DEMO1", "order_number": "SN-DEMO1", "customer_name": "Sam Carter",
           "customer_email": "sam@example.com", "reason": "Damaged in transit", "admin_note": None,
           "items": [{"name": "Ultimate Creatine Powder", "quantity": 1,
                      "image": "/products/ultimate-creatine-powder-1.webp"}]}
    application = {"id": "demo", "reference": "SNP-1A2B3C", "kind": "DISTRIBUTOR", "company_name": "Northfit Wholesale Ltd",
                   "company_email": "buying@example.com", "company_phone": "+44 161 000 0000", "city": "Leeds",
                   "country": "United Kingdom", "business_type": "Gym chain", "contact_person": "Alex Morgan",
                   "position": "Head of purchasing", "comments": "Looking to stock 12 gyms across the North.",
                   "products": [{"slug": "ultimate-creatine-powder", "name": "Ultimate Micronised Creatine", "quantity": 48},
                                {"slug": "ultimate-bcaa-powder", "name": "Ultimate BCAA Powder", "quantity": 24}]}
    return {
        "welcome": welcome("Sam Carter", "sam@example.com"),
        "order_confirmation": order_confirmation(order),
        "order_shipped": order_status(order),
        "order_delivered": order_status({**order, "status": "DELIVERED"}),
        "order_cancelled": order_cancelled({**order, "status": "CANCELLED"}, "customer"),
        "refund_issued": refund_issued(order, 2469),
        "return_approved": return_update(ret),
        "cart_reminder": cart_reminder({"step": 2, "name": "Sam", "email": "sam@example.com", "items": order["items"]}),
        "password_reset": password_reset("Sam", "sam@example.com", _link("/reset-password?token=demo")),
        "password_changed": password_changed("Sam", "sam@example.com"),
        "newsletter": newsletter_welcome("sam@example.com"),
        "message_received": message_received({"name": "Sam Carter", "email": "sam@example.com",
                                              "message": "Hi, is the creatine suitable for vegans?"}),
        "application_received": application_received(application),
        "admin_new_order": admin_new_order(order),
        "admin_new_application": admin_new_application(application),
        "admin_low_stock": admin_low_stock([{"name": "Ultimate BCAA Powder", "label": "Watermelon · 300 g",
                                             "sku": "SN-BCAA-WM", "stock": 4}]),
    }
