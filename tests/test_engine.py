import json
import os
import tempfile

os.environ["SARVALENS_DATA"] = tempfile.mkdtemp()
import pytest

import app as server
from engine import ai, analyze, config, enrich, extract, leads, research, workspace

@pytest.fixture(autouse=True)
def account():
    """A fresh signed-in seller for every test."""
    workspace.sign_in("me@seller.example", "Test Seller", "Sales")
    ws = workspace.update("company", {"name": "Seller Ltd", "offerings": [
        {"name": "ACME MTS Series MCCB", "type": "product", "category": "MCCB", "details": "100A to 630A"},
        {"name": "LED Flood Lights", "type": "product", "category": "Light", "details": "30W to 200W"}]})
    return ws


EXT = {"Origin": "chrome-extension://" + "a" * 32}
MAIL = "Hi,\nPlease quote 20 nos 63A 4P MCCB.\n\nThanks & Regards\nParveen Kumar\nPurchase Manager\nTestwell Industries Pvt Ltd\n+91 98765 43210 | 01795-271646\n\nOn Mon, 1 Dec 2026 at 10:00, Someone <a@b.com> wrote:\n> old text 9111111111"


def test_reads_signature_without_mixing_person_and_company():
    s = extract.signature(extract.latest_message(MAIL))
    assert s == {"name": "Parveen Kumar", "designation": "Purchase Manager", "company": "Testwell Industries Pvt Ltd"}


def test_quoted_history_is_dropped_and_numbers_are_told_apart():
    c = extract.contacts(extract.latest_message(MAIL))
    assert c["mobiles"] == ["9876543210"] and c["landlines"] == ["01795-271646"]


def test_gstin_checksum():
    assert extract.gstin_ok("27AAPFU0939F1ZV")
    assert not extract.gstin_ok("27AAPFU0939F1ZA")


def test_invented_facts_are_rejected():
    text = "Call 01795-271646. Incorporated on 29 September 2003. 51-200 employees. Plot 5, Baddi"
    assert analyze.supported("telephone", "01795-271646", text)
    assert not analyze.supported("telephone", "01795-999999", text)
    assert analyze.supported("dateOfIncorporation", "29 September 2003", text)
    assert not analyze.supported("dateOfIncorporation", "29 September 2008", text)
    assert not analyze.supported("companySize", "201-500 employees", text)


def test_score_is_calculated_not_guessed():
    best = {f: max(o, key=o.get) for part in analyze.RUBRIC.values() for f, o in part.items()}
    for mode in ("inbound", "outbound"):
        assert analyze.score(best, mode, True, "NO")["score"] == 10
        assert analyze.score(best, mode, True, "YES")["score"] == 2
        assert analyze.score({**best, "excluded": "yes"}, mode, True, "NO")["score"] == 3
    assert [b["name"] for b in analyze.score(best, "outbound", False, "NO")["breakdown"]] == ["fit", "person"]
    assert analyze.score({"industry_match": "invented"}, "inbound", False, "NO")["score"] < 3


@pytest.mark.parametrize("page,expected", [
    ({"kind": "email", "sender_email": "a@client.example"}, "inbound"),
    ({"kind": "email", "sender_email": "me@seller.example", "recipients": ["buyer@client.example"]}, "outbound"),
    ({"kind": "email", "sender_email": "colleague@seller.example", "recipients": ["me@seller.example", "buyer@client.example"]}, "outbound"),
    ({"kind": "linkedin"}, "outbound"), ({"kind": "website", "url": "https://client.example"}, "outbound"),
    ({"kind": "linkedin", "mode": "inbound"}, "inbound")])
def test_direction_is_detected(account, page, expected):
    kind, mode, _, facts, domain, _ = analyze.prepare(dict(page, text="Hello there, a message body"), account)
    assert mode == expected
    if facts["ours"]:
        assert facts["email"] == "buyer@client.example" and domain == "client.example"


@pytest.mark.parametrize("url", ["http://127.0.0.1/", "http://localhost/", "http://192.168.1.1/", "http://169.254.169.254/", "file:///etc/passwd"])
def test_private_addresses_are_blocked(url):
    assert not research.is_public(url)


def test_only_the_extension_gets_in():
    c = server.app.test_client()
    assert c.get("/health").status_code == 200
    assert c.post("/leads/list").status_code == 403
    assert c.post("/leads/list", headers={"Origin": "https://evil.example"}).status_code == 403
    assert c.post("/leads/list", headers=EXT).status_code == 200


class R:
    def __init__(self, code, text="", data=None):
        self.status_code, self.text, self._d = code, text, data

    def json(self):
        return self._d


def test_falls_back_past_a_bad_key_and_a_busy_model(monkeypatch):
    ai._paused.clear()
    calls = []

    def fake(name, code):
        return (name, name, lambda *a: (calls.append(name) or R(code, "x", {"t": '{"ok":1}'}), lambda d: d["t"]))
    monkeypatch.setattr(ai, "_routes", lambda *a: [fake("bad", 401), fake("busy", 503), fake("good", 200)])
    assert ai.ask("hi") == ({"ok": 1}, "good")
    assert calls == ["bad", "busy", "good"]
    assert ai._paused["bad"] > ai._paused["busy"]


def test_pipeline_streams_and_removes_unsupported_facts(monkeypatch):
    lead = {"promotional": "NO", "clientName": "Parveen Kumar", "designation": "CEO of Mars", "mobile": "9000000000", "companyName": "Testwell Industries Pvt Ltd",
            "recommendedSolution": {"matchType": "CLOSEST MATCH", "products": ["MTS Series MCCB", "ACME LED Flood Light", "Warp Drive"]}, "ratings": {"intent": "high"}}
    comp = {"companyName": "Testwell Industries Pvt Ltd", "gstin": "27AAPFU0939F1ZA", "telephone": "022-1234567", "from": {"companyName": 1}}
    monkeypatch.setattr(ai, "ask", lambda prompt, **k: (comp, "m2") if "SOURCES" in prompt else (lead, "m1"))
    monkeypatch.setattr(research, "company", lambda *a: [{"title": "T", "url": "https://x.example", "text": "Testwell Industries Pvt Ltd"}])
    body = {"kind": "email", "text": MAIL, "sender_email": "p@testwell.example"}
    r = server.app.test_client().post("/analyze", json=body, headers=EXT)
    ev = [json.loads(l) for l in r.text.splitlines()]
    assert [e["stage"] for e in ev] == ["local", "lead", "company", "final"]
    d = ev[-1]["data"]
    assert d["designation"] == "Purchase Manager" and d["mobile"] == "9876543210"
    assert [p["name"] for p in d["recommendedSolution"]["products"]] == ["ACME MTS Series MCCB", "LED Flood Lights"]
    assert d["mode"] == "inbound" and d["companyProfile"]["confidence"].startswith("Low, 1 of 8")
    assert d["companyProfile"]["gstin"] == "" and d["companyProfile"]["telephone"] == ""
    again = [json.loads(l) for l in server.app.test_client().post("/analyze", json=body, headers=EXT).text.splitlines()]
    assert again[-1]["data"]["cached"] is True


def test_saving_twice_updates_and_csv_is_formula_safe():
    d = {"clientName": "=HYPERLINK(1)", "clientEmail": "x@y.example", "companyProfile": {}}
    assert leads.save(d)["updated"] is False
    assert leads.save(d)["updated"] is True
    assert sum(r["clientEmail"] == "x@y.example" for r in leads.all_leads()) == 1
    assert "'=HYPERLINK" in leads.as_csv()
    with pytest.raises(ValueError):
        leads.save({})


@pytest.mark.parametrize("raw", ["Sep 07, 2021", "7 September 2021", "07-Sep-2021", "7th Sept 2021"])
def test_dates_are_written_one_way(raw):
    assert analyze.full_date(raw) == "7 September 2021"


def test_personal_email_needs_a_company_website():
    with pytest.raises(ValueError):
        workspace.sign_in("someone@gmail.com")
    assert workspace.sign_in("someone@gmail.com", website="https://www.acme.example/about")["id"] == "acme.example"


def test_nothing_runs_before_sign_in():
    leads.workspace_off()
    c = server.app.test_client()
    ev = json.loads(c.post("/analyze", json={"kind": "email", "text": MAIL}, headers=EXT).text)
    assert ev["stage"] == "error" and "Sign in" in ev["data"]["message"]
    assert c.post("/workspace/save", json={"part": "icp", "data": {}}, headers=EXT).status_code == 400


def test_research_fills_profile_and_icp_but_keeps_your_edits(monkeypatch):
    workspace.sign_in("a@fresh.example")
    workspace.update("company", {"tagline": "My own words"})
    page = {"title": "Fresh", "url": "https://fresh.example", "text": "Fresh Labs, Pune, Maharashtra, India. We offer Cloud Audits."}
    monkeypatch.setattr(research, "site", lambda *a, **k: [page])
    monkeypatch.setattr(research, "search", lambda q: [])
    own = {"name": "Fresh Labs", "tagline": "AI words", "telephone": "020-1234567", "gstin": "27AAPFU0939F1ZV", "headquarters": "Pune, Maharashtra, India",
           "offerings": [{"name": "Cloud Audits"}, {"name": "Invented Rockets"}]}
    icp = {"positions": ["CTO", "CTO", "IT Head"], "industries": ["Fintech"], "domesticLocations": ["Mumbai"], "internationalLocations": ["UAE"], "summary": "S"}
    monkeypatch.setattr(ai, "ask", lambda prompt, **k: (icp if "sales strategist" in prompt else own, "m"))
    ev = [json.loads(x) for x in server.app.test_client().post("/workspace/build", json={}, headers=EXT).text.splitlines()]
    assert [e["stage"] for e in ev] == ["site", "profile", "market", "icp", "done"]
    ws = ev[-1]["workspace"]
    assert ws["company"]["tagline"] == "My own words" and ws["company"]["name"] == "Fresh Labs"
    assert ws["company"]["telephone"] == "" and ws["company"]["gstin"] == ""
    assert [o["name"] for o in ws["company"]["offerings"]] == ["Cloud Audits"]
    assert ws["icp"]["positions"] == ["CTO", "IT Head"]
    workspace.update("icp", dict(ws["icp"], positions=["Founder"]))
    list(workspace.build("icp"))
    assert workspace.current()["icp"]["positions"] == ["Founder"]
    list(workspace.build("icp", replace=True))
    assert workspace.current()["icp"]["positions"] == ["CTO", "IT Head"]


def test_usage_counts_real_calls_and_never_shows_keys(monkeypatch):
    before = leads.usage().get("groq", {}).get("today", 0)
    leads.count("groq", True, 900)
    assert leads.usage()["groq"]["today"] == before + 1
    monkeypatch.setenv("GROQ_API_KEY", "gsk_secretsecret")
    text = server.app.test_client().post("/usage", headers=EXT).text
    assert "secret" not in text and json.loads(text)["services"][0]["state"] == "working"


LEAD = {"clientName": "Ms. Asha Demo", "companyName": "Demo Ltd", "kind": "linkedin", "url": "https://www.linkedin.com/in/asha-demo", "companyProfile": {"website": "https://www.demo.example"}}


@pytest.fixture
def services(monkeypatch):
    """Two services with keys and recorded calls; nothing leaves the machine."""
    enrich.save({"order": ["apollo", "selling", "hunter"], "off": []})
    monkeypatch.setenv("APOLLO_API_KEY", "a-key")
    monkeypatch.setenv("SELLING_API_KEY", "s-key")
    calls, answers = [], {"api.apollo.io": R(200, "", {"person": {"name": "Asha Demo", "title": "COO", "email": "asha@demo.example", "organization": {"industry": "retail", "estimated_num_employees": 120}}}),
                          "api.selling.com": R(200, "", {"contact": {"first_name": "Asha", "last_name": "Demo", "title": "Other", "mobile_phone": "+91 98765 43210", "company": {"name": "Demo Ltd"}}, "remaining_credits": 9})}

    def go(url, **k):
        calls.append((url.split("/")[2], k))
        return answers[url.split("/")[2]]
    monkeypatch.setattr(enrich.HTTP, "post", go)
    monkeypatch.setattr(enrich.HTTP, "get", go)
    monkeypatch.setattr(leads, "cache_get", lambda *a: None)
    return calls, answers


def test_enrichment_merges_in_order_and_names_the_source(services):
    calls, _ = services
    out = enrich.run(LEAD)
    assert out["data"]["title"] == "COO" and out["data"]["phone"] == "+91 98765 43210"
    assert out["from"] == {**out["from"], "email": "Apollo.io", "phone": "Selling.com"}
    assert calls[0][1]["params"]["linkedin_url"].endswith("asha-demo") and calls[0][1]["params"]["first_name"] == "Asha"
    assert "a-key" not in json.dumps(out) and "s-key" not in json.dumps(out)


def test_enrichment_stops_when_complete_to_save_credits(services):
    calls, _ = services
    enrich.run(dict(LEAD, mobile="9876543210"))
    assert [c[0] for c in calls] == ["api.apollo.io"]
    enrich.save({"order": ["apollo", "selling"], "all": True})
    calls.clear()
    enrich.run(dict(LEAD, mobile="9876543210"))
    assert len(calls) == 2


def test_enrichment_explains_a_bad_key(services):
    services[1]["api.apollo.io"] = R(401, "")
    out = enrich.run(LEAD)
    assert out["tried"][0]["note"] == "Key not accepted" and out["data"]["phone"]


@pytest.mark.parametrize("fn,data,want", [
    (enrich.hunter, {"data": {"email": "a@b.example", "position": "CTO", "phone_number": None}}, {"email": "a@b.example", "title": "CTO"}),
    (enrich.pdl, {"data": {"full_name": "asha demo", "work_email": True, "job_company_size": "51-200"}}, {"name": "Asha Demo", "email": "", "size": "51-200"}),
    (enrich.prospeo, {"person": {"email": {"revealed": False, "email": "a***"}, "mobile": {"revealed": True, "mobile": "1", "mobile_international": "+1 555"}}, "company": None}, {"email": "", "phone": "+1 555"}),
    (enrich.rocketreach, {"current_title": "CTO", "emails": [{"email": "x@me.example", "type": "personal"}, {"email": "x@w.example", "type": "professional"}], "phones": []}, {"email": "x@w.example", "phone": None}),
    (enrich.contactout, {"profile": {"work_email": ["x@w.example"], "phone": ["+1"], "company": {"name": "W"}}}, {"email": "x@w.example", "company": "W"}),
    (enrich.lusha, {"contact": {"data": {"fullName": "Asha", "emailAddresses": [{"email": "x@w.example"}], "phoneNumbers": [{"number": "+1"}], "company": {"companySize": [51, 200]}}}}, {"email": "x@w.example", "phone": "+1", "size": "51-200"})])
def test_each_service_is_read_correctly(monkeypatch, fn, data, want):
    monkeypatch.setattr(enrich.HTTP, "get", lambda *a, **k: None)
    monkeypatch.setattr(enrich.HTTP, "post", lambda *a, **k: None)
    got = fn("k", enrich.identity(LEAD))[1](data)
    assert {k: got.get(k) for k in want} == want


def test_own_service_cannot_reach_this_computer():
    call = enrich.custom({"url": "https://127.0.0.1/x?e={email}", "header": ""})
    with pytest.raises(ValueError):
        call("k", enrich.identity(LEAD))


def test_keys_are_saved_but_never_returned(monkeypatch, tmp_path):
    monkeypatch.setattr(config, "ROOT", tmp_path)
    monkeypatch.delenv("LUSHA_API_KEY", raising=False)
    c = server.app.test_client()
    r = c.post("/keys/save", json={"service": "lusha", "key": "sk-very-private-1"}, headers=EXT)
    assert r.status_code == 200 and "very-private" not in r.text
    assert "sk-very-private-1" in (tmp_path / ".env").read_text()
    assert next(s for s in r.get_json()["status"]["services"] if s["id"] == "lusha")["hasKey"]
    assert c.post("/keys/save", json={"name": "PATH", "key": "x"}, headers=EXT).status_code == 400
    assert c.post("/keys/save", json={"service": "lusha", "key": "bad\nPATH=1"}, headers=EXT).status_code == 400
    c.post("/keys/save", json={"service": "lusha", "key": ""}, headers=EXT)
    assert "private" not in (tmp_path / ".env").read_text()
