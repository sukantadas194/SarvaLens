"""AI calls with automatic fallback. If a model is slow, the next one starts alongside it and the first good answer wins."""
import json
import re
import threading
import time
from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait

import requests

from .config import env, gemini_keys, log
from .leads import count

HTTP = requests.Session()
HTTP.mount("https://", requests.adapters.HTTPAdapter(pool_maxsize=16))
POOL = ThreadPoolExecutor(16, thread_name_prefix="ai")
HEDGE_AFTER = 5.0
_lock = threading.Lock()
_paused = {}
PROBLEM = {}  # service -> why it is paused
LIMITS = {}  # service -> what the provider itself says is left


class AIError(RuntimeError):
    pass


def _groq(model, prompt, as_json, images):
    body = {"model": model, "messages": [{"role": "user", "content": prompt}], "temperature": 0.1, "max_completion_tokens": 2500}
    if "gpt-oss" in model:
        body["reasoning_effort"] = "low"
    if as_json:
        body["response_format"] = {"type": "json_object"}
    r = HTTP.post("https://api.groq.com/openai/v1/chat/completions", json=body, timeout=30,
                  headers={"Authorization": "Bearer " + env("GROQ_API_KEY")})
    return r, lambda d: d["choices"][0]["message"]["content"]


def _gemini(model, key, prompt, as_json, images):
    parts = [{"text": prompt}] + [{"inlineData": {"mimeType": i["mime"], "data": i["data"]}} for i in images]
    cfg = {"temperature": 0.1, "maxOutputTokens": 6000}
    if as_json:
        cfg["responseMimeType"] = "application/json"
    r = HTTP.post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                  json={"contents": [{"parts": parts}], "generationConfig": cfg}, timeout=40, headers={"x-goog-api-key": key})
    return r, lambda d: "".join(p.get("text", "") for p in d["candidates"][0]["content"]["parts"] if not p.get("thought"))


def _cohere(model, prompt, as_json, images):
    body = {"model": model, "messages": [{"role": "user", "content": prompt}], "temperature": 0.1}
    if as_json:
        body["response_format"] = {"type": "json_object"}
    r = HTTP.post("https://api.cohere.com/v2/chat", json=body, timeout=40, headers={"Authorization": "Bearer " + env("COHERE_API_KEY")})
    return r, lambda d: "".join(c.get("text", "") for c in d["message"]["content"])


def _routes(prefer, vision):
    out = []
    if env("GROQ_API_KEY") and not vision:
        models = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"]
        for m in sorted(models, key=lambda m: m != prefer):
            out.append((m, "groq:" + m, lambda *a, m=m: _groq(m, *a)))
    for m in ("gemini-3.1-flash-lite", "gemini-2.5-flash"):
        for i, k in enumerate(gemini_keys()):
            out.append((m, f"gemini{i + 1}:{m}", lambda *a, m=m, k=k: _gemini(m, k, *a)))
    if env("COHERE_API_KEY") and not vision:
        out.append(("command-a-03-2025", "cohere", lambda *a: _cohere("command-a-03-2025", *a)))
    return [r for r in out if _paused.get(r[1], 0) < time.time() and _paused.get(r[1].split(":")[0], 0) < time.time()]


def _call(route, prompt, as_json, images):
    name, rid, fn = route
    service = rid.split(":")[0]
    t0 = time.perf_counter()
    try:
        r, read = fn(prompt, as_json, images)
    except requests.RequestException:
        count(service, False, 0)
        raise
    h = getattr(r, "headers", {})
    if h.get("x-ratelimit-limit-requests"):
        LIMITS[rid] = {"requests": [h.get("x-ratelimit-remaining-requests"), h["x-ratelimit-limit-requests"]],
                       "tokens": [h.get("x-ratelimit-remaining-tokens"), h.get("x-ratelimit-limit-tokens")]}
    count(service, r.status_code == 200, (time.perf_counter() - t0) * 1000)
    if r.status_code != 200:
        bad_key = r.status_code in (401, 402, 403) or "API key not valid" in r.text
        with _lock:
            _paused[service if bad_key else rid] = time.time() + (3600 if bad_key else 60)
            PROBLEM[service] = "Key not accepted" if bad_key else "Busy, retrying in a minute" if r.status_code in (429, 503) else f"Error {r.status_code}"
        raise AIError(f"{rid} returned {r.status_code}")
    text = (read(r.json()) or "").strip()
    if not text:
        raise AIError(f"{rid} returned nothing")
    out = text
    if as_json:
        m = re.search(r"\{[\s\S]*\}", text)
        out = json.loads(m.group(0)) if m else None
        if not isinstance(out, dict):
            raise AIError(f"{rid} did not return JSON")
    PROBLEM.pop(service, None)
    return out, name


def ask(prompt, as_json=True, images=(), prefer=None, big=False):
    """Return (answer, model name). big=True puts the model with the most room first."""
    routes = sorted(_routes(prefer, bool(images)), key=lambda r: big and not r[1].startswith("gemini"))
    if not routes:
        raise AIError("No AI key is working right now. Check the keys in .env.")
    running, errors = set(), []
    while routes or running:
        if routes:
            running.add(POOL.submit(_call, routes.pop(0), prompt, as_json, list(images)))
        done, running = wait(running, timeout=HEDGE_AFTER * (3 if big else 1) if routes else None, return_when=FIRST_COMPLETED)
        for f in done:
            try:
                return f.result()
            except Exception as e:
                # Only the type for unexpected errors: request errors can carry private details.
                errors.append(str(e) if isinstance(e, AIError) else type(e).__name__)
                log.warning("AI fallback: %s", errors[-1])
    raise AIError("Every AI model failed: " + "; ".join(errors[-4:]))
