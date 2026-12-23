"""Company research: the company's own site plus web search, all at the same time."""
import ipaddress
import json
import re
import socket
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

from .config import env, log
from .leads import count

HTTP = requests.Session()
POOL = ThreadPoolExecutor(16, thread_name_prefix="web")
UA = {"User-Agent": "SarvaLens/2.0 (company lookup)", "Accept": "text/html"}


def is_public(url):
    """Only public web addresses. Stops a crafted link from reaching this PC or the local network."""
    p = urlparse(url)
    if p.scheme not in ("http", "https") or not p.hostname or p.port not in (None, 80, 443):
        return False
    try:
        return all(ipaddress.ip_address(i[4][0]).is_global for i in socket.getaddrinfo(p.hostname, 443))
    except (OSError, ValueError):
        return False


def page(url, timeout=5):
    try:
        for _ in range(4):
            if not is_public(url):
                return None
            r = HTTP.get(url, headers=UA, timeout=timeout, allow_redirects=False, stream=True)
            if r.is_redirect:
                url = urljoin(url, r.headers["Location"])
                continue
            if r.status_code != 200 or "html" not in r.headers.get("Content-Type", ""):
                return None
            soup = BeautifulSoup(r.raw.read(1_500_000, decode_content=True), "html.parser")
            links = [urljoin(url, a["href"]) for a in soup.find_all("a", href=True)]
            for t in soup(["script", "style", "noscript", "svg"]):
                t.decompose()
            text = re.sub(r"\s*\n\s*", "\n", re.sub(r"[ \t\xa0]+", " ", soup.get_text("\n"))).strip()
            return {"title": soup.title.get_text(strip=True) if soup.title else url, "url": url, "text": text, "links": links}
    except requests.RequestException as e:
        log.info("site fetch failed: %s", type(e).__name__)
    return None


def site(domain, want=r"contact|about", limit=2):
    home = page(f"https://{domain}/") or page(f"https://www.{domain}/")
    if not home:
        return []
    host = urlparse(home["url"]).hostname
    more = [u.split("#")[0] for u in home["links"] if urlparse(u).hostname == host and re.search(want, urlparse(u).path, re.I)]
    more = sorted(dict.fromkeys(more), key=lambda u: not re.search(r"about|contact", urlparse(u).path, re.I))
    menu = ", ".join(dict.fromkeys(re.sub(r"[-_/]+", " ", urlparse(u).path).strip() for u in more))[:900]
    out = [dict(home, text=(f"Pages on this site: {menu}\n" if limit > 2 else "") + home["text"][:2500] + "\n" + home["text"][-900:])]
    for p in POOL.map(page, more[:limit]):
        if p:
            out.append(dict(p, text=p["text"][:1800] + "\n" + p["text"][-600:]))
    return out


def _tavily(q):
    r = HTTP.post("https://api.tavily.com/search", timeout=8, headers={"Authorization": "Bearer " + env("TAVILY_API_KEY")},
                  json={"query": q, "max_results": 6, "search_depth": "basic"})
    r.raise_for_status()
    return [{"title": x.get("title", ""), "url": x.get("url", ""), "text": x.get("content", "")[:900]} for x in r.json().get("results", [])]


def _serper(q):
    r = HTTP.post("https://google.serper.dev/search", timeout=8, headers={"X-API-KEY": env("SERPER_API_KEY")}, json={"q": q, "gl": "in"})
    r.raise_for_status()
    d = r.json()
    kg = d.get("knowledgeGraph") or {}
    out = [{"title": x.get("title", ""), "url": x.get("link", ""), "text": x.get("snippet", "")} for x in d.get("organic", [])[:6]]
    if kg:
        out.insert(0, {"title": kg.get("title", ""), "url": kg.get("website", ""), "text": json.dumps(kg.get("attributes", {})) + " " + kg.get("description", "")})
    return out


def search(q):
    for key, fn in (("TAVILY_API_KEY", _tavily), ("SERPER_API_KEY", _serper)):
        if env(key):
            t0, name = time.perf_counter(), key.split("_")[0].lower()
            try:
                found = fn(q)
                count(name, True, (time.perf_counter() - t0) * 1000)
                if found:
                    return found
            except (requests.RequestException, ValueError) as e:
                count(name, False, 0)
                log.warning("%s failed: %s", name, type(e).__name__)
    return []


def company(domain="", name=""):
    """Return a list of sources: title, url, text."""
    who = f'"{name}"' if name else domain
    both = f"{name} {domain}".strip()
    jobs = [POOL.submit(search, f"{who} GSTIN CIN date of incorporation registered address"),
            POOL.submit(search, f"{both} company size employees headquarters")]
    if domain:  # last, so long pages never push the search results out
        jobs.append(POOL.submit(site, domain))
    out, seen = [], set()
    for j in jobs:
        try:
            for s in j.result():
                if s["url"] not in seen and s["text"]:
                    seen.add(s["url"])
                    out.append({k: s[k] for k in ("title", "url", "text")})
        except Exception as e:
            log.warning("research step failed: %s", type(e).__name__)
    return out
