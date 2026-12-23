"""Facts read directly from text and files. No AI and no network, so this takes milliseconds."""
import base64
import io
import re

FREE_MAIL = {
    "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "ymail.com", "hotmail.com", "outlook.com",
    "live.com", "msn.com", "aol.com", "proton.me", "protonmail.com", "icloud.com", "me.com", "zoho.com",
    "zohomail.in", "rediffmail.com", "gmx.com", "mail.com", "yandex.com",
}
EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
GSTIN = re.compile(r"\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b")
MOBILE = re.compile(r"(?<!\d)(?:\+?91[\s-]?|0)?([6-9]\d{4}[\s-]?\d{5})(?!\d)")
LANDLINE = re.compile(r"(?<!\d)(?:\+91[\s-]?)?\(?(0\d{2,4})\)?[\s-]?(\d{6,8})(?!\d)")
SIGN_OFF = re.compile(r"^\s*(?:thanks|thank you|warm|best|kind|with)?[\s,&]*(?:and\s+)?(?:regards|sincerely|yours\s+\w+|thanks|cheers)[\s,.!-]*$", re.I)
COMPANY = re.compile(r"\b(?:pvt|private|ltd|limited|llp|inc|llc|corp|gmbh|industries|enterprises|technologies|solutions|traders|electricals?)\b", re.I)
ROLE = re.compile(r"\b(?:manager|director|engineer|executive|head|officer|owner|founder|partner|ceo|cto|cfo|md|gm|president|lead|purchase|procurement|consultant|coordinator|hr)\b", re.I)
QUOTED = re.compile(r"^(?:On .{5,200}wrote:|-{3,}\s*Original Message\s*-{3,}|_{10,})\s*$", re.I | re.M | re.S)
B36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"


def gstin_ok(code):
    """The 15th character of a GSTIN is a checksum, so mistyped or invented numbers fail here."""
    if not GSTIN.fullmatch(code or ""):
        return False
    total = 0
    for i, ch in enumerate(code[:14]):
        n = B36.index(ch) * (1 + i % 2)
        total += n // 36 + n % 36
    return B36[(36 - total % 36) % 36] == code[14]


def latest_message(body):
    """Drop quoted history. In a forwarded mail, keep the forwarded part, which holds the enquiry."""
    body = (body or "").replace("\r", "")
    m = re.search(r"-{5,}\s*Forwarded message\s*-{5,}", body, re.I)
    if m:
        body = body[m.end():]
    m = QUOTED.search(body)
    if m and body[:m.start()].strip():
        body = body[:m.start()]
    return "\n".join(l for l in body.split("\n") if not l.startswith(">")).strip()


def forwarded_sender(body):
    m = re.search(r"Forwarded message[\s\S]{0,60}?From:\s*(.*?)<?([\w.+-]+@[\w.-]+\w)>?", body or "", re.I)
    return (m.group(1).strip(' "<'), m.group(2).lower()) if m else ("", "")


def signature(text):
    """Name, role and company from the lines under 'Regards'. Each is told apart, so a person is never the company."""
    lines = [l.strip(" *|,\t") for l in text.split("\n")]
    start = next((i for i in range(len(lines) - 1, -1, -1) if SIGN_OFF.match(lines[i])), None)
    out = {"name": "", "designation": "", "company": ""}
    if start is None:
        return out
    for line in [l for l in lines[start + 1:start + 9] if l]:
        if EMAIL.search(line) or re.search(r"\d{5}|https?:|www\.", line):
            continue
        if not out["company"] and COMPANY.search(line) and not (ROLE.search(line) and not re.search(r"pvt|ltd|limited|llp", line, re.I)):
            out["company"] = line
        elif not out["designation"] and ROLE.search(line):
            out["designation"] = line
        elif not out["name"] and re.fullmatch(r"(?:(?:Mr|Ms|Mrs|Dr|Er)\.?\s+)?[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*){0,3}", line):
            out["name"] = line
    return out


def contacts(text):
    seen = lambda items: list(dict.fromkeys(items))
    mobiles = seen(re.sub(r"\D", "", m) for m in MOBILE.findall(text))
    lands = seen(f"{a}-{b}" for a, b in LANDLINE.findall(text) if (a + b)[-10:] not in mobiles)
    return {
        "mobiles": mobiles, "landlines": lands,
        "emails": seen(e.lower().rstrip(".") for e in EMAIL.findall(text)),
        "gstins": seen(g for g in GSTIN.findall(text.upper()) if gstin_ok(g)),
    }


def domain_of(email):
    d = email.rsplit("@", 1)[-1].lower().strip() if "@" in (email or "") else ""
    return "" if d in FREE_MAIL else d


def attachment_text(att):
    """Return (text, image). Images go to the vision model; documents are read here."""
    raw = base64.b64decode(att.get("data", ""))
    name, mime = att.get("name", "file"), att.get("content_type", "")
    low = name.lower()
    if mime.startswith("image/"):
        return "", {"mime": mime, "data": att["data"]}
    if low.endswith(".pdf") or mime == "application/pdf":
        from pypdf import PdfReader
        text = "\n".join((p.extract_text() or "") for p in PdfReader(io.BytesIO(raw)).pages[:10])
    elif low.endswith(".docx"):
        from docx import Document
        d = Document(io.BytesIO(raw))
        text = "\n".join([p.text for p in d.paragraphs] + [" | ".join(c.text for c in r.cells) for t in d.tables for r in t.rows])
    elif low.endswith(".xlsx"):
        from openpyxl import load_workbook
        wb = load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
        text = "\n".join(" | ".join(str(c) for c in row if c is not None)
                         for ws in wb.worksheets[:3] for row in ws.iter_rows(max_row=200, values_only=True))
    elif low.endswith((".txt", ".csv")):
        text = raw.decode("utf-8", "replace")
    else:
        return "", None
    return f"[{name}]\n{text[:5000]}", None
