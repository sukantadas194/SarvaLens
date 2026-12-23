"""Saved leads and short-term cache, in one SQLite file on this computer. Optional copy to Google Sheets."""
import csv
import io
import json
import sqlite3
import threading
import time
from contextlib import closing
from datetime import datetime

import requests

from .config import DATA, env, log

DB = DATA / "sarvalens.db"
COLUMNS = {  # same column titles as the original sheet
    "Generated On": "savedAt", "Source": "kind", "Direction": "mode", "Client Name": "clientName", "Designation": "designation", "Mobile Number": "mobile",
    "Client Email": "clientEmail", "Location": "location", "Company Name (Official)": "companyName", "Industry / Sector": "industry",
    "Website": "website", "GSTIN": "gstin", "Complete Address": "address", "Enquiry For": "enquiryFor",
    "Recommended Solution": "ourProduct", "Score": "score", "AI Summary": "conclusion", "Page": "url",
}
_write = threading.Lock()


def _db():
    db = sqlite3.connect(DB, timeout=10)
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("CREATE TABLE IF NOT EXISTS cache(key TEXT PRIMARY KEY, at REAL, value TEXT)")
    db.execute("CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY, ident TEXT UNIQUE, at TEXT, value TEXT, synced INTEGER DEFAULT 0)")
    db.execute("CREATE TABLE IF NOT EXISTS workspaces(id TEXT PRIMARY KEY, active INTEGER, value TEXT)")
    db.execute("CREATE TABLE IF NOT EXISTS usage(day TEXT, service TEXT, ok INTEGER DEFAULT 0, failed INTEGER DEFAULT 0, ms INTEGER DEFAULT 0, PRIMARY KEY(day,service))")
    return db


def count(service, ok, ms):
    """One line per service per day, so the usage page shows real calls."""
    with _write, closing(_db()) as db, db:
        db.execute("INSERT INTO usage VALUES(?,?,?,?,?) ON CONFLICT(day,service) DO UPDATE SET ok=ok+excluded.ok,failed=failed+excluded.failed,ms=ms+excluded.ms",
                   (datetime.now().strftime("%Y-%m-%d"), service, int(ok), int(not ok), int(ms) if ok else 0))


def usage():
    now = datetime.now()
    with closing(_db()) as db:
        rows = db.execute("SELECT day,service,ok,failed,ms FROM usage WHERE day>=?", (now.strftime("%Y-%m-01"),)).fetchall()
    out = {}
    for day, service, ok, bad, ms in rows:
        s = out.setdefault(service, {"today": 0, "month": 0, "failed": 0, "ms": 0})
        s["month"] += ok
        s["failed"] += bad
        s["ms"] += ms
        if day == now.strftime("%Y-%m-%d"):
            s["today"] += ok
    for s in out.values():
        s["ms"] = round(s["ms"] / s["month"]) if s["month"] else 0
    return out


def storage():
    with closing(_db()) as db:
        n = lambda t: db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        return {"leads": n("leads"), "cached": n("cache"), "kb": round(DB.stat().st_size / 1024)}


def workspace_get():
    with closing(_db()) as db:
        row = db.execute("SELECT value FROM workspaces WHERE active=1").fetchone()
    return json.loads(row[0]) if row else None


def workspace_find(wid):
    with closing(_db()) as db:
        row = db.execute("SELECT value FROM workspaces WHERE id=?", (wid,)).fetchone()
    return json.loads(row[0]) if row else None


def workspace_put(ws):
    with _write, closing(_db()) as db, db:
        db.execute("UPDATE workspaces SET active=0")
        db.execute("REPLACE INTO workspaces VALUES(?,1,?)", (ws["id"], json.dumps(ws)))


def workspace_off():
    with _write, closing(_db()) as db, db:
        db.execute("UPDATE workspaces SET active=0")


def cache_get(key, ttl):
    with closing(_db()) as db:
        row = db.execute("SELECT value FROM cache WHERE key=? AND at>?", (key, time.time() - ttl)).fetchone()
    return json.loads(row[0]) if row else None


def cache_put(key, value):
    with _write, closing(_db()) as db, db:
        db.execute("DELETE FROM cache WHERE at<?", (time.time() - 7 * 86400,))
        db.execute("REPLACE INTO cache VALUES(?,?,?)", (key, time.time(), json.dumps(value)))


def flatten(d):
    cp, rs = d.get("companyProfile") or {}, d.get("recommendedSolution") or {}
    row = {k: str(d.get(k) or "") for k in ("kind", "mode", "clientName", "designation", "mobile", "clientEmail", "location", "enquiryFor", "conclusion", "url")}
    row.update({k: str(cp.get(k) or "") for k in ("industry", "website", "gstin")})
    row.update(companyName=cp.get("companyName") or d.get("companyName") or "", address=cp.get("address") or d.get("address") or "",
               ourProduct=rs.get("ourProduct") or "", score=str((d.get("customerSuitability") or {}).get("score", "")),
               savedAt=datetime.now().strftime("%Y-%m-%d %H:%M"))
    return row


def _safe(v):
    """Text starting with = + - @ would run as a formula in a spreadsheet."""
    v = str(v)
    return "'" + v if v[:1] in "=+-@\t\r" else v


def save(data):
    row = flatten(data)
    ident = (row["clientEmail"] or row["mobile"] or f"{row['clientName']}|{row['companyName']}").lower()
    if ident == "|":
        raise ValueError("This result has no name, email, phone or company to save.")
    with _write, closing(_db()) as db, db:
        updated = db.execute("SELECT 1 FROM leads WHERE ident=?", (ident,)).fetchone() is not None
        db.execute("INSERT INTO leads(ident,at,value) VALUES(?,?,?) ON CONFLICT(ident) DO UPDATE SET at=excluded.at,value=excluded.value,synced=0",
                   (ident, row["savedAt"], json.dumps(row)))
    sheet = "off"
    if env("SHEET_WEBHOOK_URL"):
        sheet = "failed"
        try:
            r = requests.post(env("SHEET_WEBHOOK_URL"), timeout=15, json={
                "secret": env("SHEET_WEBHOOK_SECRET"), "ident": ident, "headers": ["Lead ID", *COLUMNS], "row": [_safe(ident), *(_safe(row[c]) for c in COLUMNS.values())]})
            if r.ok and r.json().get("ok"):
                sheet = "saved"
                with _write, closing(_db()) as db, db:
                    db.execute("UPDATE leads SET synced=1 WHERE ident=?", (ident,))
        except (requests.RequestException, ValueError) as e:
            log.warning("sheet sync failed: %s", type(e).__name__)
    return {"updated": updated, "sheet": sheet}


def all_leads():
    with closing(_db()) as db:
        return [dict(json.loads(v), id=i, synced=bool(s)) for i, v, s in db.execute("SELECT id,value,synced FROM leads ORDER BY at DESC, id DESC")]


def as_csv():
    out = io.StringIO()
    w = csv.writer(out)
    w.writerow(COLUMNS)
    w.writerows([[_safe(r.get(c, "")) for c in COLUMNS.values()] for r in all_leads()])
    return "\ufeff" + out.getvalue()
