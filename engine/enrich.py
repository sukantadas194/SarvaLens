"""Contact enrichment with your own accounts (Apollo, Lusha and others). Runs only for services you add a key for."""
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote, urlparse

import requests

from . import extract, leads, research
from .config import DATA, env, log

HTTP = requests.Session()
FILE = DATA / "enrichment.json"
PERSON = ("name", "title", "email", "phone", "location", "linkedin")
COMPANY = ("company", "website", "industry", "size", "founded", "headquarters", "revenue")


def _g(d, *path):
    """Walk into nested JSON without caring what is missing."""
    for p in path:
        if isinstance(d, list):
            d = d[p] if isinstance(p, int) and len(d) > p else None
        else:
            d = d.get(p) if isinstance(d, dict) else None
    return d


def _place(d, *keys):
    return ", ".join(dict.fromkeys(str(d[k]) for k in keys if isinstance(d, dict) and d.get(k)))


def _drop(d):
    return {k: v for k, v in d.items() if v}


def _names(w):
    return _drop({"first_name": w["first"], "last_name": w["last"]})


# Each service: build the request, then map its answer to our field names.
def apollo(k, w):
    q = _drop({"email": w["email"], "linkedin_url": w["linkedin"], **_names(w), "organization_name": w["company"], "domain": w["domain"]})
    r = HTTP.post("https://api.apollo.io/api/v1/people/match", params=q, headers={"x-api-key": k, "Cache-Control": "no-cache"}, timeout=15)

    def read(d):
        p, o = _g(d, "person") or {}, _g(d, "person", "organization") or {}
        mail = p.get("email") or ""
        return {"name": p.get("name"), "title": p.get("title"), "email": "" if "not_unlocked" in mail else mail, "phone": _g(d, "contact", "phone_numbers", 0, "sanitized_number"),
                "location": _place(p, "city", "state", "country"), "linkedin": p.get("linkedin_url"), "company": o.get("name"), "website": o.get("website_url"), "industry": o.get("industry"),
                "size": o.get("estimated_num_employees"), "founded": o.get("founded_year"), "companyPhone": o.get("phone")}
    return r, read


def lusha(k, w):
    q = {"email": w["email"]} if w["email"] else {"linkedinUrl": w["linkedin"]} if w["linkedin"] else _drop({"firstName": w["first"], "lastName": w["last"], "companyDomain": w["domain"], "companyName": w["company"]})
    r = HTTP.get("https://api.lusha.com/v2/person", params=q, headers={"api_key": k}, timeout=15)

    def read(d):
        c = _g(d, "contact", "data") or _g(d, "data") or {}
        o, size = c.get("company") if isinstance(c.get("company"), dict) else {}, _g(c, "company", "companySize")
        return {**_any_shape(d), **_drop({"name": c.get("fullName") or " ".join(filter(None, (c.get("firstName"), c.get("lastName")))), "title": _g(c, "jobTitle", "title"),
                "email": _g(c, "emailAddresses", 0, "email"), "phone": _g(c, "phoneNumbers", 0, "number"), "location": _place(c.get("location"), "city", "state", "country"),
                "linkedin": _g(c, "socialLinks", "linkedin"), "company": o.get("name"), "website": _g(o, "domains", "homepage"), "industry": o.get("mainIndustry"),
                "size": "-".join(str(x) for x in size) if isinstance(size, list) else size, "founded": o.get("yearFounded") or o.get("founded")})}
    return r, read


def selling(k, w):
    body = _drop({"business_email": w["email"], "linkedin_url": w["linkedin"], **_names(w), "company_domain": w["domain"], "company_name": w["company"]})
    r = HTTP.post("https://api.selling.com/contact", json=body, headers={"Authorization": "Bearer " + k}, timeout=20)

    def read(d):
        c = d.get("contact") or {}
        o = c.get("company") or {}
        return {"name": " ".join(filter(None, (c.get("first_name"), c.get("last_name")))), "title": c.get("title"), "email": c.get("email"), "phone": c.get("mobile_phone") or c.get("office_phone"),
                "location": _place(c.get("location"), "state", "country"), "linkedin": c.get("linkedin"), "company": o.get("name"), "website": o.get("website"),
                "size": o.get("employees_category"), "revenue": o.get("revenue_category"), "headquarters": _place(o.get("location"), "state", "country"), "left": d.get("remaining_credits")}
    return r, read


def hunter(k, w):
    h = {"X-API-KEY": k}
    if w["email"]:
        r = HTTP.get("https://api.hunter.io/v2/people/find", params={"email": w["email"]}, headers=h, timeout=15)
        return r, lambda d: {"name": _g(d, "data", "name", "fullName"), "title": _g(d, "data", "employment", "title"), "email": _g(d, "data", "email"), "phone": _g(d, "data", "phone"),
                             "location": _g(d, "data", "location"), "company": _g(d, "data", "employment", "name"), "website": _g(d, "data", "employment", "domain")}
    r = HTTP.get("https://api.hunter.io/v2/email-finder", params=_drop({**_names(w), "domain": w["domain"], "company": "" if w["domain"] else w["company"]}), headers=h, timeout=20)
    return r, lambda d: {"title": _g(d, "data", "position"), "email": _g(d, "data", "email"), "phone": _g(d, "data", "phone_number"), "linkedin": _g(d, "data", "linkedin_url"),
                         "company": _g(d, "data", "company"), "website": _g(d, "data", "domain")}


def pdl(k, w):
    q = _drop({"email": w["email"], "profile": w["linkedin"], "name": w["name"], "company": w["domain"] or w["company"], "min_likelihood": 6})
    r = HTTP.get("https://api.peopledatalabs.com/v5/person/enrich", params=q, headers={"X-Api-Key": k}, timeout=15)
    text = lambda v: v if isinstance(v, (str, int)) and not isinstance(v, bool) else ""  # free plans return true instead of the value

    def read(d):
        p = d.get("data") or {}
        t = lambda f: text(p.get(f))
        return {"name": str(t("full_name")).title(), "title": str(t("job_title")).title(), "email": t("work_email"), "phone": t("mobile_phone"), "location": str(t("location_name")).title(), "linkedin": t("linkedin_url"),
                "company": str(t("job_company_name")).title(), "website": t("job_company_website"), "industry": str(t("job_company_industry")).title(), "size": t("job_company_size"), "founded": t("job_company_founded")}
    return r, read


def prospeo(k, w):
    data = _drop({"email": w["email"], "linkedin_url": w["linkedin"], **_names(w), "company_website": w["domain"], "company_name": w["company"]})
    r = HTTP.post("https://api.prospeo.io/enrich-person", json={"data": data}, headers={"X-KEY": k}, timeout=20)

    def read(d):
        p, o = d.get("person") or {}, d.get("company") or {}
        shown = lambda f: _g(p, f, f) if _g(p, f, "revealed") else ""
        return {"name": p.get("full_name"), "title": p.get("current_job_title"), "email": shown("email"), "phone": _g(p, "mobile", "mobile_international") if shown("mobile") else "",
                "location": _place(p.get("location"), "city", "state", "country"), "linkedin": p.get("linkedin_url"), "company": o.get("name"), "website": o.get("website"), "industry": o.get("industry"),
                "size": o.get("employee_range") or o.get("employee_count"), "founded": o.get("founded"), "headquarters": _place(o.get("location"), "city", "state", "country"), "revenue": o.get("revenue_range_printed")}
    return r, read


def rocketreach(k, w):
    q = {"linkedin_url": w["linkedin"]} if w["linkedin"] else {"email": w["email"]} if w["email"] else _drop({"name": w["name"], "current_employer": w["company"] or w["domain"]})
    r = HTTP.get("https://api.rocketreach.co/api/v2/person/lookup", params=q, headers={"Api-Key": k}, timeout=20)

    def read(d):
        mails = [m for m in d.get("emails") or [] if isinstance(m, dict) and m.get("email")]
        best = next((m for m in mails if m.get("type") == "professional"), mails[0] if mails else {})
        return {"name": d.get("name"), "title": d.get("current_title"), "email": d.get("current_work_email") or best.get("email"), "phone": _g(d, "phones", 0, "number"),
                "location": d.get("location") or _place(d, "city", "region"), "linkedin": d.get("linkedin_url"), "company": d.get("current_employer"), "website": d.get("current_employer_domain")}
    return r, read


def contactout(k, w):
    body = _drop({"linkedin_url": w["linkedin"], "email": w["email"], "full_name": w["name"], "company": [w["company"]] if w["company"] else None,
                  "company_domain": [w["domain"]] if w["domain"] else None, "include": ["work_email", "phone"]})
    r = HTTP.post("https://api.contactout.com/v1/people/enrich", json=body, headers={"token": k, "Accept": "application/json"}, timeout=20)
    one = lambda v: v[0] if isinstance(v, list) and v else v if isinstance(v, str) else ""

    def read(d):
        p = d.get("profile") if isinstance(d.get("profile"), dict) else {}
        o = p.get("company") if isinstance(p.get("company"), dict) else {}
        return {"name": p.get("full_name") or p.get("fullName"), "title": p.get("headline"), "email": one(p.get("work_email") or p.get("workEmail") or p.get("email")), "phone": one(p.get("phone")),
                "location": p.get("location"), "linkedin": p.get("url"), "company": o.get("name"), "website": o.get("domain") or o.get("website"), "industry": o.get("industry"), "size": o.get("size"), "founded": o.get("founded_at")}
    return r, read


SERVICES = {
    "apollo": ("Apollo.io", "APOLLO_API_KEY", apollo, "https://app.apollo.io/#/settings/integrations/api", ("GET", "https://api.apollo.io/api/v1/auth/health", "x-api-key")),
    "lusha": ("Lusha", "LUSHA_API_KEY", lusha, "https://dashboard.lusha.com/enrich/api", None),
    "selling": ("Selling.com", "SELLING_API_KEY", selling, "https://selling.com/documentation/web-api/authentication", None),
    "hunter": ("Hunter", "HUNTER_API_KEY", hunter, "https://hunter.io/api-keys", ("GET", "https://api.hunter.io/v2/account", "X-API-KEY")),
    "pdl": ("People Data Labs", "PDL_API_KEY", pdl, "https://dashboard.peopledatalabs.com/api-keys", None),
    "prospeo": ("Prospeo", "PROSPEO_API_KEY", prospeo, "https://app.prospeo.io/api", None),
    "rocketreach": ("RocketReach", "ROCKETREACH_API_KEY", rocketreach, "https://rocketreach.co/api", ("GET", "https://api.rocketreach.co/api/v2/account/", "Api-Key")),
    "contactout": ("ContactOut", "CONTACTOUT_API_KEY", contactout, "https://contactout.com/dashboard/api", None),
}
ALIAS = {"name": ("full_name", "fullname", "name"), "title": ("job_title", "jobtitle", "title", "position", "headline"), "email": ("work_email", "workemail", "business_email", "email"),
         "phone": ("mobile_phone", "mobile", "phone_number", "phonenumber", "phone"), "location": ("location", "city", "country"), "linkedin": ("linkedin_url", "linkedinurl", "linkedin"),
         "company": ("company_name", "companyname", "organization_name", "company", "employer"), "website": ("company_domain", "website", "domain"), "industry": ("industry",), "size": ("employee_count", "employees", "company_size")}


def _any_shape(d):
    """For services added by the user: find the usual field names wherever they are."""
    flat = {}

    def walk(x, depth=0):
        if depth > 6:
            return
        if isinstance(x, dict):
            for k, v in x.items():
                if isinstance(v, (str, int)) and not isinstance(v, bool) and str(v).strip():
                    flat.setdefault(k.lower().replace("-", "_"), str(v))
                walk(v, depth + 1)
        elif isinstance(x, list):
            for v in x[:3]:
                walk(v, depth + 1)
    walk(d)
    return {f: next((flat[a] for a in names if a in flat), "") for f, names in ALIAS.items()}


def custom(c):
    def call(k, w):
        url = re.sub(r"\{(\w+)\}", lambda m: quote(str(w.get(m.group(1), "")), safe=""), c["url"])
        if not url.startswith("https://") or not research.is_public(url):
            raise ValueError("The address must be a public https link")
        header = c.get("header") or "Authorization"
        r = HTTP.get(url, headers={header: ("Bearer " + k) if header.lower() == "authorization" else k, "Accept": "application/json"}, timeout=20, allow_redirects=False)
        return r, _any_shape
    return call


def settings():
    s = json.loads(FILE.read_text(encoding="utf-8")) if FILE.exists() else {}
    own = [c for c in s.get("custom", []) if c.get("id")]
    known = [*SERVICES, *(c["id"] for c in own)]
    order = [i for i in s.get("order", []) if i in known]
    return {"auto": bool(s.get("auto")), "all": bool(s.get("all")), "off": [i for i in s.get("off", []) if i in known], "custom": own, "order": order + [i for i in known if i not in order]}


def save(d):
    own = []
    for c in (d.get("custom") or [])[:10]:
        cid = c.get("id") if re.fullmatch(r"own\d{1,14}", str(c.get("id"))) else None
        if cid:
            own.append({"id": cid, "name": str(c.get("name") or "My service")[:40], "url": str(c.get("url") or "")[:500], "header": re.sub(r"[^\w-]", "", str(c.get("header") or ""))[:40]})
    FILE.write_text(json.dumps({"auto": bool(d.get("auto")), "all": bool(d.get("all")), "off": list(d.get("off") or []), "order": list(d.get("order") or []), "custom": own}), encoding="utf-8")
    return status()


def key_name(sid):
    return SERVICES[sid][1] if sid in SERVICES else "ENRICH_" + sid.upper()


def status():
    s, used = settings(), leads.usage()
    own = {c["id"]: c for c in s["custom"]}
    rows = [{"id": i, "name": SERVICES[i][0] if i in SERVICES else own[i]["name"], "getKey": SERVICES[i][3] if i in SERVICES else "", "canCheck": i in SERVICES and bool(SERVICES[i][4]),
             "hasKey": bool(env(key_name(i))), "on": i not in s["off"], **used.get(i, {"today": 0, "month": 0, "failed": 0, "ms": 0}), "own": own.get(i)} for i in s["order"]]
    return {"auto": s["auto"], "all": s["all"], "services": rows}


def check(sid):
    """Free endpoints only. Services without one are checked the first time you enrich a lead."""
    probe = SERVICES.get(sid, (0,) * 5)[4]
    if not probe or not env(key_name(sid)):
        return {"ok": None}
    try:
        r = HTTP.request(probe[0], probe[1], headers={probe[2]: env(key_name(sid))}, timeout=10)
        return {"ok": r.status_code == 200 and not (sid == "apollo" and r.json().get("is_logged_in") is False)}
    except (requests.RequestException, ValueError):
        return {"ok": None}


def identity(d):
    cp = d.get("companyProfile") or {}
    name = str(d.get("clientName") or "").strip()
    bits = re.sub(r"^(mr|ms|mrs|dr|er)\.?\s+", "", name, flags=re.I).split()
    email = str(d.get("clientEmail") or "").lower()
    site = cp.get("website") or extract.domain_of(email)
    host = (urlparse(site if "//" in site else "//" + site).hostname or "").removeprefix("www.") if site else ""
    page = str(d.get("url") or "")
    return {"name": " ".join(bits), "first": bits[0] if bits else "", "last": bits[-1] if len(bits) > 1 else "", "email": email, "domain": host, "company": str(d.get("companyName") or ""),
            "linkedin": page if re.match(r"https://([\w-]+\.)?linkedin\.com/in/", page) else ""}


WHY = {400: "Not enough details to search", 401: "Key not accepted", 402: "Out of credits", 403: "Not included in your plan, or key not accepted", 404: "No match", 422: "Not enough details to search", 429: "Limit reached, try later"}


def _one(sid, fn, w):
    key = "enrich:" + sid + ":" + json.dumps(w, sort_keys=True)
    hit = leads.cache_get(key, 7 * 86400)
    if hit:
        return dict(hit, cached=True)
    t0 = time.perf_counter()
    try:
        r, read = fn(env(key_name(sid)), w)
        ok = r.status_code in (200, 201, 404)
        leads.count(sid, ok, (time.perf_counter() - t0) * 1000)
        if r.status_code not in (200, 201):
            return {"id": sid, "found": {}, "note": WHY.get(r.status_code, f"Error {r.status_code}")}
        raw = read(r.json()) or {}
    except (requests.RequestException, ValueError, KeyError, TypeError, AttributeError) as e:
        log.warning("enrichment %s: %s", sid, type(e).__name__)
        if isinstance(e, requests.RequestException):
            leads.count(sid, False, 0)
        return {"id": sid, "found": {}, "note": str(e) if type(e) is ValueError and "https" in str(e) else "No usable answer"}
    left = raw.pop("left", None)
    found = {k: re.sub(r"\s+", " ", str(v)).strip()[:300] for k, v in raw.items() if v not in (None, "", [], {}, "None")}
    if found.get("email") and not extract.EMAIL.fullmatch(found["email"]):
        found.pop("email")
    out = {"id": sid, "found": found, "note": "" if found else "No match", "left": left}
    if found:
        leads.cache_put(key, out)
    return out


def run(d):
    """Ask services in your order. Stops once an email and a phone are known, unless you chose to ask all."""
    s, w = settings(), identity(d)
    fns = {**{i: v[2] for i, v in SERVICES.items()}, **{c["id"]: custom(c) for c in s["custom"]}}
    names = {**{i: v[0] for i, v in SERVICES.items()}, **{c["id"]: c["name"] for c in s["custom"]}}
    use = [i for i in s["order"] if i not in s["off"] and env(key_name(i))]
    if not use:
        raise ValueError("Add a key under Settings, Enrichment first.")
    if not (w["email"] or w["linkedin"] or (w["last"] and (w["domain"] or w["company"]))):
        raise ValueError("Enrichment needs an email, a LinkedIn profile, or a full name with a company.")
    results = []
    if s["all"]:
        with ThreadPoolExecutor(8) as ex:
            results = list(ex.map(lambda i: _one(i, fns[i], w), use))
    else:
        have = {"email": bool(w["email"]), "phone": bool(d.get("mobile"))}
        for i in use:
            results.append(_one(i, fns[i], w))
            for f in have:
                have[f] = have[f] or bool(results[-1]["found"].get(f))
            if all(have.values()):
                break
    merged, source = {}, {}
    for r in results:
        for f in (*PERSON, *COMPANY, "companyPhone"):
            if r["found"].get(f) and f not in merged:
                merged[f], source[f] = r["found"][f], names[r["id"]]
    return {"data": merged, "from": source, "tried": [{"name": names[r["id"]], "fields": len(r["found"]), "note": r["note"], "left": r.get("left"), "cached": bool(r.get("cached"))} for r in results]}
