"""Run with: python -m pytest test_app.py  (needs pytest and pypdf)"""
import io

import pytest
from pypdf import PdfReader

from app import app

client = app.test_client()
CHECK = {"lang": "en", "scheme": "Test Scheme", "department": "Dept", "prepared": False, "is_demo": True, "apply_url": "https://example.gov.in",
         "details": [{"label": "Full name", "value": "Asha"}, {"label": "District", "value": ""}],
         "documents": [{"label": "Photo", "optional": False, "status": "missing", "note": ""}, {"label": "Voter ID", "optional": True, "status": "confirmed", "note": ""}],
         "steps": ["Open the portal."], "conditions": ["Check the date."], "sources": ["https://example.gov.in/a"], "last_verified": "2026-12-25"}


def text(res):
    assert res.status_code == 200 and res.data[:5] == b"%PDF-"
    return "\n".join(p.extract_text() for p in PdfReader(io.BytesIO(res.data)).pages)


def test_health():
    assert client.get("/").status_code == 200 or client.get("/health").status_code == 200


def test_checklist_says_what_it_is_not():
    t = text(client.post("/checklist", json=CHECK))
    assert "Test Scheme" in t and "Asha" in t and "example.gov.in" in t
    assert "not" in t.lower() and "government" in t.lower() and "demo" in t.lower()


def test_checklist_hindi_embeds_a_devanagari_font():
    res = client.post("/checklist", json={**CHECK, "lang": "hi", "scheme": "मुख्यमंत्री वृद्धजन पेंशन योजना PMS-2"})
    assert res.status_code == 200 and b"NotoSansDevanagari" in res.data


def test_checklist_long_and_hostile_text():
    long = {**CHECK, "steps": ["<b>x</b> & <font name='nope'>y</font> " * 40] * 30, "scheme": "<script>" * 20}
    assert len(PdfReader(io.BytesIO(client.post("/checklist", json=long).data)).pages) > 1


@pytest.mark.parametrize("body", [None, [], {}, {"scheme": None}, {"details": "x", "documents": 5}])
def test_checklist_bad_input_never_leaks_details(body):
    res = client.post("/checklist", json=body)
    assert res.status_code in (200, 400)
    assert b"Traceback" not in res.data and b"Error:" not in res.data


def test_fill_keeps_the_telegram_contract_without_fake_numbers():
    t = text(client.post("/fill", json={"scheme_id": "rj_widow_pension", "profile": {"name": "Meena", "age": 45}}))
    assert "Meena" in t and "Not an official government form" in t and "Form No" not in t


def test_fill_unknown_scheme_is_a_clean_answer():
    res = client.post("/fill", json={"scheme_id": "../../etc/passwd", "profile": {}})
    assert res.status_code in (200, 400, 404) and b"Traceback" not in res.data
