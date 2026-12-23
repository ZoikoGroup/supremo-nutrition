"""Turn a Word document, PDF, Markdown or text file into a blog draft.

The result is Markdown in the same shape the journal renders: ``##``/``###`` section headings, lists, tables, links,
and images re-saved as WEBP in the uploads folder. A title, excerpt and cover image are picked out of the document so
the marketing team only has to review and publish.
"""

from __future__ import annotations

import hashlib
import io
import re
import secrets
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

from PIL import Image

from .config import settings

MAX_IMAGES = 40
MAX_PDF_PAGES = 80
LIGATURES = {"ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl", "ﬅ": "st", "ﬆ": "st", "\u00ad": "", "\u200b": ""}
# bullet glyphs, including the private-use code points Word's Symbol/Wingdings bullets turn into in PDFs
BULLET_CHARS = "•●▪■◦○‣∙·►▸➢✓✔–—\uf0b7\uf0a7\uf076\uf0d8\uf0fc\uf06e\uf0a8"
BULLET_RE = re.compile(rf"^\s*[{BULLET_CHARS}*\-]\s*(?=\S)")
NUMBER_RE = re.compile(r"^\s*\(?(\d{1,2})[.)]\s+(?=\S)")


class ImportFailed(Exception):
    """A user-facing reason the file could not be imported."""


@dataclass
class Draft:
    title: str
    excerpt: str | None
    content: str
    cover_image: str | None
    images: int
    tables: int
    words: int
    source: str
    warnings: list[str] = field(default_factory=list)


# ───────────── images ─────────────
class ImageStore:
    """Saves each distinct image once, as a web-friendly WEBP no wider than 1600px."""

    def __init__(self):
        self.seen: dict[str, str | None] = {}
        self.count = 0
        self.skipped = 0

    def save(self, data: bytes | Image.Image) -> str | None:
        try:
            im = data if isinstance(data, Image.Image) else Image.open(io.BytesIO(data))
            im.load()
        except Exception:  # EMF/WMF drawings, corrupt data…
            self.skipped += 1
            return None
        key = hashlib.sha1(im.tobytes()).hexdigest()
        if key in self.seen:
            return self.seen[key]
        if im.width < 60 or im.height < 60 or self.count >= MAX_IMAGES:  # icons, bullets, spacer images
            self.seen[key] = None
            return None
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGBA" if "A" in im.getbands() or im.mode == "P" else "RGB")
        if im.width > 1600:
            im.thumbnail((1600, 1600 * 10))
        folder = Path(settings.upload_dir)
        folder.mkdir(parents=True, exist_ok=True)
        name = f"{secrets.token_hex(8)}.webp"
        im.save(folder / name, "WEBP", quality=82, method=4)
        url = f"{settings.public_url.rstrip('/')}/uploads/{name}"
        self.seen[key] = url
        self.count += 1
        return url


# ───────────── shared Markdown tidy-up ─────────────
def _fix_text(s: str) -> str:
    for a, b in LIGATURES.items():
        s = s.replace(a, b)
    return s.replace("\u00a0", " ")


def _strip_md(s: str) -> str:
    s = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", s)
    s = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", s)
    return re.sub(r"[*_`#>]+", "", s).strip()


def tidy(md: str, promote_bold: bool = True) -> str:
    """Normalise spacing, bullets and heading levels so every import reads like a hand-written article."""
    md = _fix_text(md).replace("\r\n", "\n")
    out: list[str] = []
    for raw in md.split("\n"):
        line = raw.rstrip()
        m = BULLET_RE.match(line)
        if m and not line.lstrip().startswith(("**", "---", "- [")) and not re.match(r"^\s*-\s", line):
            line = "- " + line[m.end():]
        # a short paragraph that is bold from end to end is really a section heading
        bm = re.fullmatch(r"\s*(?:\*\*|__)(.{2,110}?)(?:\*\*|__)\s*:?", line)
        if promote_bold and bm and not bm.group(1).rstrip().endswith((".", "!", "?", ",")) and "**" not in bm.group(1):
            line = "## " + bm.group(1).strip()
        hm = re.match(r"^(#{1,6})\s+(.*)$", line)
        if hm:
            text = re.sub(r"^(\*\*|__)(.*)\1$", r"\2", hm.group(2).strip())  # no bold inside headings
            text = text.rstrip(" #")
            if not _strip_md(text):
                continue
            line = f"{hm.group(1)} {text}"
        out.append(line)
    md = "\n".join(out)
    # article titles live outside the body: the body starts at ##
    if re.search(r"^# ", md, re.M):
        md = re.sub(r"^(#{1,5}) ", lambda m: "#" + m.group(1) + " ", md, flags=re.M)
    md = re.sub(r"!\[[^\]]*\]\(\s*\)", "", md)  # images that could not be saved
    md = re.sub(r"\*\*\s*\*\*|__\s*__", "", md)
    md = re.sub(r"[ \t]+\n", "\n", md)
    # blank line around headings, images and tables so Markdown renders them as blocks
    md = re.sub(r"\n(#{2,6} [^\n]+)\n(?!\n)", r"\n\1\n\n", md)
    md = re.sub(r"([^\n])\n(#{2,6} )", r"\1\n\n\2", md)
    md = re.sub(r"\n{3,}", "\n\n", md)
    return md.strip() + "\n"


def _finish(md: str, fallback_title: str, title: str | None, source: str, store: ImageStore, warnings: list[str],
            tables: int) -> Draft:
    md = tidy(md)
    blocks = [b for b in md.split("\n\n") if b.strip()]

    # title: an explicit document title, otherwise a leading heading, otherwise the file name
    if not title and blocks and re.match(r"^#{2,3} ", blocks[0]) and len(blocks[0]) < 180:
        title = re.sub(r"^#+ ", "", blocks.pop(0)).strip()
    title = _strip_md(title or fallback_title)[:220] or "Untitled article"
    if blocks and _strip_md(re.sub(r"^#+ ", "", blocks[0])).lower() == title.lower():
        blocks.pop(0)

    # excerpt: the opening paragraph (moved out of the body when it fits, so it is not printed twice)
    excerpt = None
    for i, b in enumerate(blocks[:6]):
        if b.startswith(("#", "-", "|", "!", ">", "1.")) or len(_strip_md(b)) < 40:
            continue
        plain = re.sub(r"\s+", " ", _strip_md(b))
        if len(plain) <= 500:
            excerpt = plain
            blocks.pop(i)
        else:
            cut = plain[:300]
            end = max(cut.rfind(". "), cut.rfind("! "), cut.rfind("? "))
            excerpt = cut[: end + 1] if end > 120 else cut.rsplit(" ", 1)[0] + "…"
        break

    # cover: an image at the very top becomes the cover instead of repeating under it
    cover = None
    img_re = re.compile(r"^!\[[^\]]*\]\(([^)\s]+)[^)]*\)$")
    for i, b in enumerate(blocks[:3]):
        m = img_re.match(b.strip())
        if m:
            cover = m.group(1)
            blocks.pop(i)
            break
        if not b.startswith("#"):
            break
    if not cover:
        m = re.search(r"!\[[^\]]*\]\(([^)\s]+)", "\n".join(blocks))
        cover = m.group(1) if m else None

    content = "\n\n".join(blocks).strip() + "\n"
    if store.skipped:
        warnings.append(f"{store.skipped} image{'s' if store.skipped != 1 else ''} used a format browsers can't show "
                        "(for example a Word drawing or chart) and {} left out — add {} with the Image button."
                        .format("was" if store.skipped == 1 else "were", "it" if store.skipped == 1 else "them"))
    if store.count >= MAX_IMAGES:
        warnings.append(f"Only the first {MAX_IMAGES} images were imported.")
    words = len(re.findall(r"\w+", _strip_md(content)))
    if words < 30:
        warnings.append("Very little text was found. If this is a scanned document, ask for the original Word file.")
    return Draft(title=title, excerpt=excerpt, content=content, cover_image=cover, images=store.count, tables=tables,
                 words=words, source=source, warnings=warnings)


# ───────────── Word (.docx) ─────────────
DOCX_STYLES = """
p[style-name='Title'] => h1:fresh
p[style-name='Subtitle'] => p:fresh
p[style-name='Quote'] => blockquote > p:fresh
p[style-name='Intense Quote'] => blockquote > p:fresh
r[style-name='Strong'] => strong
r[style-name='Emphasis'] => em
u => em
strike => s
"""


def from_docx(data: bytes, filename: str) -> Draft:
    import mammoth
    from markdownify import markdownify

    store, warnings = ImageStore(), []

    def convert_image(image):
        with image.open() as f:
            url = store.save(f.read())
        return {"src": url or "", "alt": (image.alt_text or "").replace("\n", " ")[:120]}

    try:
        result = mammoth.convert_to_html(io.BytesIO(data), style_map=DOCX_STYLES,
                                         convert_image=mammoth.images.img_element(convert_image))
    except Exception as e:
        raise ImportFailed("This Word file couldn't be read. Open it in Word and save it again as .docx.") from e
    html = result.value
    title = None
    m = re.search(r"<h1>(.*?)</h1>", html, re.S)
    if m and html.count("<h1>") == 1:  # a single Title/Heading 1 is the article title
        title = re.sub(r"<[^>]+>", "", m.group(1))
        html = html.replace(m.group(0), "", 1)
    tables = html.count("<table")
    md = markdownify(html, heading_style="ATX", bullets="-", strong_em_symbol="*", escape_underscores=False,
                     escape_misc=False, table_infer_header=True, strip=["span"])
    md = md.replace("\\*", "*").replace("*\n*", "")
    md = re.sub(r"(?<!\*)\*(?!\*)([^*\n]+?)(?<!\*)\*(?!\*)", r"_\1_", md)  # *italic* → _italic_ (keep **bold**)
    return _finish(md, Path(filename).stem.replace("-", " ").replace("_", " "), title, "Word document",
                   store, warnings, tables)


# ───────────── PDF ─────────────
@dataclass
class _Line:
    page: int
    top: float
    bottom: float
    x0: float
    x1: float
    size: float
    bold: bool
    text: str      # plain
    md: str        # with inline bold/italic/links
    marker: bool = False  # a drawn bullet (dot/square shape) sits just left of the line


def _is_bold(font: str) -> bool:
    return bool(re.search(r"bold|black|heavy|semibold|demi", font, re.I))


def _is_italic(font: str) -> bool:
    return bool(re.search(r"italic|oblique", font, re.I))


def _pdf_lines(page, pno: int, skip_boxes: list[tuple]) -> list[_Line]:
    words = page.extract_words(extra_attrs=["fontname", "size"], keep_blank_chars=False, x_tolerance=1.5)
    links = [(h["x0"], h["top"], h["x1"], h["bottom"], h.get("uri")) for h in page.hyperlinks if h.get("uri")]

    def inside(w, box):
        cx, cy = (w["x0"] + w["x1"]) / 2, (w["top"] + w["bottom"]) / 2
        return box[0] - 1 <= cx <= box[2] + 1 and box[1] - 1 <= cy <= box[3] + 1

    # bullets that are drawn as small shapes instead of text characters
    markers = [(o["x0"], o["top"], o["x1"], o["bottom"]) for o in (*page.curves, *page.rects)
               if 1 < o["x1"] - o["x0"] < 9 and 1 < o["bottom"] - o["top"] < 9]

    rows: list[list[dict]] = []
    for w in words:
        if any(inside(w, b) for b in skip_boxes):
            continue
        w["text"] = _fix_text(w["text"])
        if rows and abs(w["top"] - rows[-1][0]["top"]) <= max(2.5, w["size"] * 0.3) and w["x0"] >= rows[-1][-1]["x0"]:
            rows[-1].append(w)
        else:
            rows.append([w])

    lines = []
    for ws in rows:
        runs: list[tuple[str, bool, bool, str | None, str]] = []
        plain = ""
        for k, w in enumerate(ws):
            # no space when a word continues right where the last one ended (e.g. bold word + regular full stop)
            sep = "" if k == 0 else (" " if w["x0"] - ws[k - 1]["x1"] > w["size"] * 0.12 else "")
            plain += sep + w["text"]
            uri = next((u for *box, u in links if inside(w, box)), None)
            style = (_is_bold(w["fontname"]), _is_italic(w["fontname"]), uri)
            if runs and runs[-1][1:4] == style:
                runs[-1] = (runs[-1][0] + sep + w["text"], *style, runs[-1][4])
            else:
                runs.append((w["text"], *style, sep))
        parts = []
        for text, b, i, uri, sep in runs:
            piece = text
            if uri:
                piece = f"[{piece}]({uri})"
            elif b and len(runs) > 1:
                piece = f"**{piece}**"
            elif i:
                piece = f"_{piece}_"
            parts.append(sep + piece)
        sizes = Counter(round(w["size"] * 2) / 2 for w in ws for _ in w["text"])
        bold_chars = sum(len(w["text"]) for w in ws if _is_bold(w["fontname"]))
        total = sum(len(w["text"]) for w in ws) or 1
        top, bottom, x0 = ws[0]["top"], max(w["bottom"] for w in ws), ws[0]["x0"]
        marker = any(m[2] <= x0 + 1 and m[0] >= x0 - 30 and top - 1 <= (m[1] + m[3]) / 2 <= bottom + 1 for m in markers)
        lines.append(_Line(page=pno, top=top, bottom=bottom, x0=x0, x1=ws[-1]["x1"], size=sizes.most_common(1)[0][0],
                           bold=bold_chars / total > 0.85, text=plain, md="".join(parts), marker=marker))
    return lines


def _table_md(rows: list[list]) -> str:
    rows = [[re.sub(r"\s+", " ", _fix_text(c or "")).strip().replace("|", "\\|") for c in r] for r in rows]
    rows = [r for r in rows if any(r)]
    width = max(len(r) for r in rows)
    rows = [r + [""] * (width - len(r)) for r in rows]
    out = ["| " + " | ".join(rows[0]) + " |", "| " + " | ".join(["---"] * width) + " |"]
    out += ["| " + " | ".join(r) + " |" for r in rows[1:]]
    return "\n".join(out)


def from_pdf(data: bytes, filename: str) -> Draft:
    import pdfplumber

    store, warnings = ImageStore(), []
    try:
        pdf = pdfplumber.open(io.BytesIO(data))
    except Exception as e:
        raise ImportFailed("This PDF couldn't be opened. If it is password-protected, remove the password first.") from e

    with pdf:
        pages = pdf.pages[:MAX_PDF_PAGES]
        if len(pdf.pages) > MAX_PDF_PAGES:
            warnings.append(f"Only the first {MAX_PDF_PAGES} pages were imported.")
        items: list[tuple[int, float, str, object]] = []  # (page, top, kind, payload)
        lines: list[_Line] = []
        n_tables = 0
        for pno, page in enumerate(pages):
            boxes = []
            for t in page.find_tables():
                rows = [r for r in t.extract() if any(r)]
                if not rows or max(len(r) for r in rows) < 2:
                    continue
                prev_tables = [it for it in items if it[2] == "table" and it[0] == pno - 1]
                last = prev_tables[-1] if prev_tables else None
                # the rest of a table that ran off the bottom of the previous page
                if (last and last[3]["bottom"] > float(pages[pno - 1].height) * 0.75 and t.bbox[1] < page.height * 0.2
                        and len(rows[0]) == last[3]["cols"]):
                    last[3]["rows"].extend(rows)
                    boxes.append(t.bbox)
                    continue
                if len(rows) >= 2 and sum(1 for r in rows for c in r if c) >= 4:
                    boxes.append(t.bbox)
                    items.append((pno, t.bbox[1], "table", {"rows": rows, "cols": len(rows[0]), "bottom": t.bbox[3]}))
                    n_tables += 1
            page_lines = _pdf_lines(page, pno, boxes)
            lines += page_lines
            area = float(page.width * page.height)
            for im in page.images:
                x0, top = max(im["x0"], 0), max(im["top"], 0)
                x1, bottom = min(im["x1"], page.width), min(im["bottom"], page.height)
                w, h = x1 - x0, bottom - top
                if w < 70 or h < 50:
                    continue
                in_margin = (bottom < page.height * 0.1 or top > page.height * 0.9) and h < page.height * 0.15
                if in_margin:  # running logos in headers/footers
                    continue
                if w * h > area * 0.85 and page_lines:  # full-page background behind real text
                    continue
                try:
                    pic = page.crop((x0, top, x1, bottom)).to_image(resolution=150).original
                except Exception:
                    store.skipped += 1
                    continue
                url = store.save(pic)
                if url:
                    items.append((pno, top, "image", url))
        if not lines and store.count:
            warnings.append("This PDF is made of scanned images, so its text couldn't be read. "
                            "The pages were added as pictures — ask for the original Word file to get editable text.")

        # running headers/footers: the same text in the page margins on many pages, and bare page numbers
        heights = {i: float(p.height) for i, p in enumerate(pages)}
        def norm(s): return re.sub(r"\d+", "#", s.strip().lower())
        margin = [ln for ln in lines if ln.top < heights[ln.page] * 0.08 or ln.bottom > heights[ln.page] * 0.92]
        repeats = Counter(norm(ln.text) for ln in margin)
        limit = max(2, int(len(pages) * 0.4))
        lines = [ln for ln in lines if not (ln in margin and (repeats[norm(ln.text)] >= limit
                                                              or re.fullmatch(r"(page\s*)?#(\s*(of|/)\s*#)?", norm(ln.text))))]

    if not lines and not items:
        raise ImportFailed("No text or images were found in this PDF.")

    # body text size = the size most characters use; bigger text is a heading
    sizes = Counter()
    for ln in lines:
        sizes[ln.size] += len(ln.text)
    body = sizes.most_common(1)[0][0] if sizes else 11
    head_sizes = sorted({ln.size for ln in lines if ln.size >= body * 1.15}, reverse=True)
    title = None
    first_page = [ln for ln in lines if ln.page == 0]
    if head_sizes and first_page:
        biggest = max(ln.size for ln in first_page)
        if biggest >= body * 1.35:
            title_lines = [ln for ln in first_page if ln.size == biggest]
            if len(title_lines) <= 3:
                title = " ".join(ln.text for ln in title_lines)
                lines = [ln for ln in lines if ln not in title_lines]
                head_sizes = [s for s in head_sizes if s != biggest or any(ln.size == s for ln in lines)]
    level = {s: min(2 + i, 4) for i, s in enumerate(head_sizes)}
    bold_level = min(2 + len(head_sizes), 4) if head_sizes else 2

    for ln in lines:
        items.append((ln.page, ln.top, "line", ln))
    items.sort(key=lambda t: (t[0], t[1], {"image": 0, "table": 1, "line": 2}[t[2]]))

    widths = sorted(ln.x1 - ln.x0 for ln in lines if ln.size == body)
    full = widths[int(len(widths) * 0.8)] if widths else 400

    out: list[str] = []
    para: list[str] = []
    kind = None          # "p", "li", "h"
    prev: _Line | None = None

    def flush():
        nonlocal para, kind
        if para:
            text = para[0]
            for nxt in para[1:]:
                if re.search(r"[A-Za-z]-$", text) and nxt[:1].islower():
                    text = text[:-1] + nxt
                else:
                    text += " " + nxt
            out.append(text)
        para, kind = [], None

    for pno, top, k, payload in items:
        if k != "line":
            flush()
            out.append(_table_md(payload["rows"]) if k == "table" else f"![]({payload})")
            prev = None
            continue
        ln: _Line = payload
        is_head = ln.size in level and len(ln.text) < 160
        is_bold_head = (not is_head and ln.bold and len(ln.text) < 100 and abs(ln.size - body) < 1
                        and not ln.text.rstrip().endswith((".", ",", ";")))
        bullet = BULLET_RE.match(ln.text) or ln.marker
        number = NUMBER_RE.match(ln.text)
        gap = (ln.top - prev.bottom) if prev and prev.page == ln.page else None
        line_h = (prev.bottom - prev.top) if prev else ln.bottom - ln.top
        new_block = (
            prev is None or kind is None
            or (gap is not None and gap > line_h * 0.65)
            or (gap is None and prev.page != ln.page and para and para[-1].rstrip()[-1:] in ".!?:")
            or bullet or number
            or (is_head != (kind == "h")) or (is_bold_head and kind != "hb")
            or (kind == "hb" and not ln.bold)
            or (prev and prev.x1 - prev.x0 < full * 0.7 and para and para[-1].rstrip()[-1:] in ".!?:" and kind == "p")
            or (kind == "li" and prev and ln.x0 < prev.x0 - 2 and not (bullet or number) and gap is not None
                and gap > line_h * 0.3)
        )
        # a heading that wraps over two lines stays one heading
        if kind == "h" and is_head and prev and ln.size == prev.size and gap is not None and gap < line_h * 0.8:
            new_block = False
        if new_block:
            flush()
            if is_head:
                kind, para = "h", ["#" * level[ln.size] + " " + ln.text]
            elif is_bold_head:
                kind, para = "hb", ["#" * bold_level + " " + ln.text]
            elif bullet:
                m = BULLET_RE.match(ln.md)
                kind, para = "li", ["- " + (ln.md[m.end():] if m else ln.md)]
            elif number:
                kind, para = "li", [f"{number.group(1)}. " + re.sub(NUMBER_RE, "", ln.md, count=1)]
            else:
                kind, para = "p", [ln.md]
        else:
            para.append(ln.text if kind in ("h", "hb") else ln.md)
        prev = ln
    flush()

    # list items are separated by single newlines so they render as one list
    md = ""
    for block in out:
        is_item = bool(re.match(r"^(-|\d+\.) ", block))
        if md:
            md += "\n" if is_item and re.search(r"(^|\n)(-|\d+\.) [^\n]*$", md) else "\n\n"
        md += block
    source = f"PDF · {len(pages)} page{'s' if len(pages) != 1 else ''}"
    return _finish(md, Path(filename).stem.replace("-", " ").replace("_", " "), title, source, store, warnings,
                   n_tables)


# ───────────── plain text & Markdown ─────────────
def from_text(data: bytes, filename: str, markdown: bool) -> Draft:
    try:
        text = data.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = data.decode("cp1252", errors="replace")
    title = None
    m = re.match(r"\s*# (.+)\n", text)
    if m:
        title, text = m.group(1), text[m.end():]
    if not markdown:
        text = re.sub(r"\n(?!\n)", "\n", text)
    return _finish(text, Path(filename).stem.replace("-", " ").replace("_", " "), title,
                   "Markdown file" if markdown else "Text file", ImageStore(), [], text.count("\n| ---"))


def convert(filename: str, data: bytes) -> Draft:
    ext = Path(filename).suffix.lower()
    if ext == ".docx" or data[:2] == b"PK" and ext not in (".pdf", ".md", ".txt"):
        return from_docx(data, filename)
    if ext == ".pdf" or data[:5] == b"%PDF-":
        return from_pdf(data, filename)
    if ext in (".md", ".markdown"):
        return from_text(data, filename, markdown=True)
    if ext == ".txt":
        return from_text(data, filename, markdown=False)
    if ext == ".doc":
        raise ImportFailed("Old .doc files aren't supported. Open it in Word and choose File → Save As → .docx.")
    raise ImportFailed("Upload a Word (.docx), PDF, Markdown (.md) or text (.txt) file.")
