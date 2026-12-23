"""Live checks for each key in .env. These use free endpoints, so checking costs nothing."""
import time
from concurrent.futures import ThreadPoolExecutor

import requests

from . import ai, leads
from .config import env, gemini_keys

STARTED = time.time()
_checked = {}


def _get(url, method="GET", **headers):
    t0 = time.perf_counter()
    r = requests.request(method, url, headers=headers, timeout=8)
    return r, round((time.perf_counter() - t0) * 1000)


def _services():
    out = [("groq", "Groq", "AI", env("GROQ_API_KEY"), lambda k: _get("https://api.groq.com/openai/v1/models", Authorization="Bearer " + k))]
    for i, key in enumerate(gemini_keys() or [""]):
        out.append((f"gemini{i + 1}", f"Gemini key {i + 1}" if len(gemini_keys()) > 1 else "Gemini", "AI", key,
                    lambda k: _get("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", **{"x-goog-api-key": k})))
    out += [("cohere", "Cohere", "AI", env("COHERE_API_KEY"), lambda k: _get("https://api.cohere.com/v1/models?page_size=1", Authorization="Bearer " + k)),
            ("tavily", "Tavily", "Search", env("TAVILY_API_KEY"), lambda k: _get("https://api.tavily.com/usage", Authorization="Bearer " + k)),
            ("serper", "Serper", "Search", env("SERPER_API_KEY"), lambda k: _get("https://google.serper.dev/account", **{"X-API-KEY": k}))]
    return out


def _quota(sid, r):
    """What the provider reports as left. Blank when it does not say, never a guess."""
    try:
        d = r.json()
        if sid == "tavily":
            a, k = d.get("account") or {}, d.get("key") or {}
            used, limit = (a.get("plan_usage"), a.get("plan_limit")) if a.get("plan_limit") else (k.get("usage"), k.get("limit"))
            return {"used": used, "limit": limit, "unit": "credits this month"} if used is not None and limit else None
        if sid == "serper" and d.get("balance") is not None:
            return {"left": d["balance"], "unit": "credits left"}
    except (ValueError, AttributeError):
        pass
    return None


def check():
    def one(s):
        sid, _, _, key, probe = s
        if not key:
            return
        try:
            r, ms = probe(key)
            _checked[sid] = {"ok": r.status_code == 200, "ms": ms, "at": time.time(), "quota": _quota(sid, r) if r.ok else None,
                             "why": "" if r.status_code == 200 else "Key not accepted" if r.status_code in (400, 401, 403) else f"Error {r.status_code}"}
        except requests.RequestException:
            _checked[sid] = {"ok": False, "ms": 0, "at": time.time(), "quota": None, "why": "Could not connect"}
    with ThreadPoolExecutor(8) as ex:
        list(ex.map(one, _services()))
    return report()


def report():
    used, rows = leads.usage(), []
    for sid, name, kind, key, _ in _services():
        c = _checked.get(sid)
        problem = ai.PROBLEM.get(sid) if ai.PROBLEM.get(sid) and any(k.split(":")[0] == sid and t > time.time() for k, t in ai._paused.items()) else ""
        state = "missing" if not key else "problem" if problem or (c and not c["ok"]) else "working" if c or used.get(sid, {}).get("month") else "unchecked"
        quota = (c or {}).get("quota")
        if sid == "groq":
            left = [v["requests"] for v in ai.LIMITS.values() if str(v["requests"][0]).isdigit() and str(v["requests"][1]).isdigit()]
            if left:
                quota = {"used": sum(int(b) - int(a) for a, b in left), "limit": sum(int(b) for _, b in left), "unit": "requests today, all models"}
        rows.append({"id": sid, "keyName": {"groq": "GROQ_API_KEY", "cohere": "COHERE_API_KEY", "tavily": "TAVILY_API_KEY", "serper": "SERPER_API_KEY"}.get(sid, "GEMINI_API_KEYS"), "name": name, "kind": kind, "state": state, "why": problem or (c or {}).get("why", ""), "quota": quota,
                     "checkedMs": (c or {}).get("ms"), **used.get(sid, {"today": 0, "month": 0, "failed": 0, "ms": 0})})
    spare = [n for n, k in (("Mistral", "MISTRAL_API_KEY"), ("Cloudflare", "CLOUDFLARE_API_TOKEN"), ("Hugging Face", "HF_TOKEN"), ("OCR.space", "OCR_API_KEY")) if env(k)]
    return {"services": rows, "unused": spare, "sheet": bool(env("SHEET_WEBHOOK_URL")), "uptime": round(time.time() - STARTED), "storage": leads.storage()}
