"""
LOKSATHI — PDF service (originally the Haq Tier-3 PDF service)

POST /fill       { scheme_id, template, profile }  -> preparation sheet (n8n Executor, Telegram)
POST /checklist  { lang, scheme, details, documents, ... } -> application checklist (web)

Neither document is an official government form, and both say so.
Run:  gunicorn -b 0.0.0.0:3200 app:app      (or: python3 app.py for development)
"""
import io
import json
import logging
import os
import re
from datetime import datetime
from html import escape

from flask import Flask, request, send_file, jsonify
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 256 * 1024

# ---- Hindi-capable text ------------------------------------------------------
# Helvetica has no Devanagari glyphs, so Hindi used to print as black boxes.
_FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
pdfmetrics.registerFont(TTFont("Deva", os.path.join(_FONTS, "NotoSansDevanagari-Regular.ttf"), shapable=True))
pdfmetrics.registerFont(TTFont("Deva-Bold", os.path.join(_FONTS, "NotoSansDevanagari-Bold.ttf"), shapable=True))
_DEVA = re.compile(r"[\u0900-\u097F]")
# Characters the Devanagari font lacks; it does have digits, punctuation and the rupee sign.
_LATIN = re.compile(r"[A-Za-z$&@`\u2022]+")


def _hindi_markup(text, latin):
    """Pick a font per word. ReportLab shapes one word with one font, so a word that mixes
    the two scripts is split with a space; otherwise conjuncts and vowel signs break."""
    out = []
    for word in text.split():
        if not _LATIN.search(word):
            out.append(escape(word))
        elif not _DEVA.search(word):
            out.append(f'<font name="{latin}">{escape(word)}</font>')
        else:
            spaced = _LATIN.sub(lambda m: f" {m.group()} ", word).split()
            out.extend(f'<font name="{latin}">{escape(w)}</font>' if _LATIN.search(w) else escape(w)
                       for w in spaced)
    return " ".join(out)


def para(text, size=10, bold=False, color="#1A1A2E", lead=1.5, **kw):
    text = str(text if text is not None else "")
    font = "Helvetica-Bold" if bold else "Helvetica"
    hindi = bool(_DEVA.search(text))
    if hindi:
        body = _hindi_markup(text, font)
        # Shaping is only applied when the paragraph's own font is shapable.
        font = "Deva-Bold" if bold else "Deva"
    else:
        body = escape(text.replace("(\u20b9)", "(Rs.)").replace("\u20b9", "Rs. "))
    style = ParagraphStyle("p", fontName=font, fontSize=size, leading=size * lead,
                           textColor=colors.HexColor(color), shaping=1 if hindi else 0, **kw)
    return Paragraph(body, style)


def draw(c, x, y, text, size=10, bold=False, color="#1A1A2E", width=100 * mm):
    p = para(text, size, bold, color, lead=1.2)
    _, h = p.wrap(width, 100 * mm)
    p.drawOn(c, x, y - h + size)

# ---- Branding palette -------------------------------------------------------
BRAND   = colors.HexColor("#0F5C4A")
INK     = colors.HexColor("#1A1A2E")
GREY    = colors.HexColor("#6B7280")
LINE    = colors.HexColor("#D1D5DB")

# ---- Scheme display metadata (extend as you add schemes) --------------------
SCHEME_META = {
    "rj_widow_pension": {
        "title_en": "Widow Pension Scheme",
        "title_hi": "विधवा पेंशन योजना",
        "dept": "Department of Social Justice & Empowerment, Govt. of Rajasthan",
    },
    "rj_old_age_pension": {
        "title_en": "Old Age Pension Scheme",
        "title_hi": "वृद्धावस्था पेंशन योजना",
        "dept": "Department of Social Justice & Empowerment, Govt. of Rajasthan",
    },
    "pm_ujjwala": {
        "title_en": "PM Ujjwala Yojana (LPG Connection)",
        "title_hi": "पीएम उज्ज्वला योजना",
        "dept": "Ministry of Petroleum & Natural Gas, Govt. of India",
    },
}

FIELD_LABELS = [
    ("name",            "Applicant Name"),
    ("age",             "Age"),
    ("gender",          "Gender"),
    ("marital_status",  "Marital Status"),
    ("category",        "Category (GEN/OBC/SC/ST)"),
    ("annual_income",   "Annual Income (INR)"),
    ("district",        "District"),
    ("state",           "State"),
    ("occupation",      "Occupation"),
    ("aadhaar_last4",   "Aadhaar (last 4 digits)"),
]


def _val(profile, key):
    v = profile.get(key)
    if v is None or v == "":
        return ""
    if key == "aadhaar_last4":
        return "XXXX-XXXX-" + str(v)
    if key == "annual_income":
        try:
            return "Rs. {:,}".format(int(v))
        except Exception:
            return str(v)
    return str(v)


def build_pdf(scheme_id, profile):
    meta = SCHEME_META.get(scheme_id, {
        "title_en": scheme_id.replace("_", " ").title(), "title_hi": "", "dept": "",
    })
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    W, H = A4

    # ---- Header band --------------------------------------------------------
    c.setFillColor(BRAND)
    c.rect(0, H - 38 * mm, W, 38 * mm, fill=1, stroke=0)
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 22)
    c.drawString(20 * mm, H - 20 * mm, "Application Preparation Sheet")
    c.setFont("Helvetica", 11)
    title = meta["title_en"] + (" / " + meta["title_hi"] if meta["title_hi"] else "")
    draw(c, 20 * mm, H - 27 * mm, title, 11, color="#FFFFFF", width=170 * mm)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(20 * mm, H - 33 * mm, meta["dept"])

    # ---- Sub header / meta --------------------------------------------------
    y = H - 48 * mm
    c.setFillColor(GREY)
    c.setFont("Helvetica", 9)
    c.drawString(20 * mm, y, "Not an official government form")
    c.drawRightString(W - 20 * mm, y, "Prepared with LOKSATHI, " +
                      datetime.now().strftime("%d %b %Y, %H:%M"))
    c.setStrokeColor(LINE)
    c.setLineWidth(0.8)
    c.line(20 * mm, y - 3 * mm, W - 20 * mm, y - 3 * mm)

    # ---- Section: Applicant details ----------------------------------------
    y -= 14 * mm
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 13)
    c.drawString(20 * mm, y, "1.  Applicant Details")
    y -= 4 * mm
    c.setStrokeColor(BRAND)
    c.setLineWidth(2)
    c.line(20 * mm, y, 60 * mm, y)

    y -= 10 * mm
    row_h = 11 * mm
    label_x, val_x = 24 * mm, 95 * mm
    for key, label in FIELD_LABELS:
        c.setFillColor(GREY)
        c.setFont("Helvetica", 10)
        c.drawString(label_x, y, label)
        val = _val(profile, key)
        if val:
            draw(c, val_x, y, val[:80], 11, bold=True, width=W - 24 * mm - val_x)
        # underline for the value field
        c.setStrokeColor(LINE)
        c.setLineWidth(0.6)
        c.line(val_x, y - 2 * mm, W - 24 * mm, y - 2 * mm)
        y -= row_h

    # ---- Section: Declaration ----------------------------------------------
    y -= 4 * mm
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 13)
    c.drawString(20 * mm, y, "2.  Declaration")
    y -= 4 * mm
    c.setStrokeColor(BRAND)
    c.setLineWidth(2)
    c.line(20 * mm, y, 60 * mm, y)
    y -= 9 * mm
    c.setFillColor(GREY)
    c.setFont("Helvetica", 9.5)
    decl = ("I hereby declare that the information furnished above is true and correct "
            "to the best of my knowledge. I understand that any false statement may "
            "result in rejection of this application.")
    # simple wrap
    words, line = decl.split(), ""
    for w in words:
        if c.stringWidth(line + " " + w, "Helvetica", 9.5) < (W - 48 * mm):
            line = (line + " " + w).strip()
        else:
            c.drawString(24 * mm, y, line); y -= 5 * mm; line = w
    if line:
        c.drawString(24 * mm, y, line); y -= 5 * mm

    # ---- Signature blocks ---------------------------------------------------
    y -= 16 * mm
    c.setStrokeColor(INK)
    c.setLineWidth(0.8)
    c.line(24 * mm, y, 74 * mm, y)
    c.line(W - 74 * mm, y, W - 24 * mm, y)
    c.setFillColor(GREY)
    c.setFont("Helvetica", 9)
    c.drawString(24 * mm, y - 5 * mm, "Signature / Thumb impression")
    c.drawString(W - 74 * mm, y - 5 * mm, "Date & Place")

    # ---- Footer -------------------------------------------------------------
    c.setFillColor(GREY)
    c.setFont("Helvetica", 8)
    c.drawCentredString(W / 2, 8 * mm,
        "Use this sheet to copy your details into the official form. LOKSATHI is not a government service and never charges citizens.")

    c.showPage()
    c.save()
    buf.seek(0)
    return buf


T = {
    "en": {"title": "Application checklist", "draft": "Draft: preparation not finished", "done": "Reviewed by the applicant",
           "demo": "DEMO: made-up person", "official": "This is not an official form and has not been sent to the government.",
           "details": "1. Your details", "docs": "2. Documents to carry", "steps": "3. How to apply", "cond": "4. Check these yourself",
           "blank": "to be filled", "optional": "if applicable", "portal": "Official portal", "sources": "Information from",
           "verified": "Information last read on", "sign": "Date and signature",
           "status": {"confirmed": "Ready", "declared": "In hand", "missing": "Missing", "expired": "Expired"}, "check": "Check details"},
    "hi": {"title": "आवेदन की सूची", "draft": "मसौदा: तैयारी अधूरी है", "done": "आवेदक ने जाँच लिया है",
           "demo": "डेमो: काल्पनिक व्यक्ति", "official": "यह सरकारी फ़ॉर्म नहीं है और सरकार को नहीं भेजा गया है।",
           "details": "1. आपकी जानकारी", "docs": "2. साथ ले जाने वाले दस्तावेज़", "steps": "3. आवेदन कैसे करें", "cond": "4. ये ख़ुद जाँचें",
           "blank": "भरना है", "optional": "लागू हो तो", "portal": "आधिकारिक पोर्टल", "sources": "जानकारी का स्रोत",
           "verified": "जानकारी देखी गई", "sign": "तारीख़ और हस्ताक्षर",
           "status": {"confirmed": "तैयार", "declared": "पास है", "missing": "नहीं है", "expired": "वैधता ख़त्म"}, "check": "जानकारी जाँचें"},
}


def build_checklist(d):
    t = T["hi" if d.get("lang") == "hi" else "en"]
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm,
                            bottomMargin=16 * mm, title="LOKSATHI checklist", author="LOKSATHI")
    muted = "#51615B"
    rule = TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("LINEBELOW", (0, 0), (-1, -1), 0.5, LINE),
                       ("LEFTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)])
    head = lambda x: [Spacer(1, 5 * mm), para(x, 13, True, "#0F5C4A"), Spacer(1, 1.5 * mm)]
    rows = lambda k: [r for r in (d.get(k) or []) if r][:40]
    out = [para("LOKSATHI", 10, True, "#0F5C4A"), para(t["title"], 19, True), para(d.get("scheme", ""), 13, True),
           para(d.get("department", ""), 9.5, color=muted), Spacer(1, 2 * mm),
           para(" | ".join(([t["demo"]] if d.get("is_demo") else []) + [t["done"] if d.get("prepared") else t["draft"], datetime.now().strftime("%d-%m-%Y")]), 9.5, True),
           para(t["official"], 9.5, color="#A32020")]
    out += head(t["details"])
    details = [[para(r.get("label"), 10, color=muted), para(r.get("value") or "________________ (" + t["blank"] + ")", 10.5, bool(r.get("value")))] for r in rows("details")]
    if details:
        out.append(Table(details, colWidths=[72 * mm, 102 * mm], style=rule))
    out += head(t["docs"])
    docs = []
    for r in rows("documents"):
        name = str(r.get("label", "")) + (f" ({t['optional']})" if r.get("optional") else "")
        cell = [para(name, 10.5)] + ([para(r["note"], 8.5, color=muted)] if r.get("note") else [])
        docs.append([para("[   ]", 10.5), cell, para(t["status"].get(r.get("status"), t["check"]), 10, True, "#17633F" if r.get("status") in ("confirmed", "declared") else "#A32020")])
    if docs:
        out.append(Table(docs, colWidths=[12 * mm, 122 * mm, 40 * mm], style=rule))
    for key, title in (("steps", "steps"), ("conditions", "cond")):
        if rows(key):
            out += head(t[title]) + [para(f"{i}. {x}", 10.5, spaceAfter=3) for i, x in enumerate(rows(key), 1)]
    if d.get("apply_url"):
        out += [Spacer(1, 3 * mm), para(f"{t['portal']}: {d['apply_url']}", 10, True)]
    if rows("sources"):
        out += [Spacer(1, 3 * mm), para(f"{t['sources']} ({t['verified']} {d.get('last_verified', '')}):", 8.5, color=muted)]
        out += [para(x, 8, color=muted, wordWrap="CJK") for x in rows("sources")]
    out += [Spacer(1, 14 * mm), para("______________________________", 10), para(t["sign"], 9, color=muted)]
    doc.build(out)
    buf.seek(0)
    return buf


@app.route("/checklist", methods=["POST"])
def checklist():
    data = request.get_json(force=True, silent=True)
    if not isinstance(data, dict) or not data.get("scheme"):
        return jsonify({"error": "scheme is required"}), 400
    return send_file(build_checklist(data), mimetype="application/pdf", as_attachment=True, download_name="loksathi-checklist.pdf")


@app.route("/fill", methods=["POST"])
def fill():
    data = request.get_json(force=True, silent=True) or {}
    scheme_id = str(data.get("scheme_id") or "unknown")
    profile = data.get("profile") or {}
    if isinstance(profile, str):
        try:
            profile = json.loads(profile)
        except Exception:
            profile = {}
    if not isinstance(profile, dict):
        profile = {}
    try:
        pdf = build_pdf(scheme_id, profile)
        fname = f"Loksathi_{re.sub(r'[^A-Za-z0-9_-]', '', scheme_id)}_sheet.pdf"
        return send_file(pdf, mimetype="application/pdf",
                         as_attachment=True, download_name=fname)
    except Exception as e:  # never echo citizen data back in an error
        logging.error("fill failed: %s", type(e).__name__)
        return jsonify({"error": "pdf generation failed"}), 500


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"ok": True, "service": "loksathi-pdf", "schemes": list(SCHEME_META)})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=3200)
