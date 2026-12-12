#!/usr/bin/env python3
"""Génère une lettre de motivation en PDF (A4, une page), sans aucune dépendance.
Usage : python3 lettre_pdf.py lettre.json sortie.pdf
lettre.json : {"entete": [lignes], "lieu_date": "Paris, 12/12/2026", "objet": "...",
               "appel": "Madame, Monsieur,", "paragraphes": ["...", "..."],
               "formule": "Veuillez agréer...", "signature": "D. Oubouzid"}
"""
import json, sys

W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 0, 556, 1000, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 1000, 611, 1000, 1000, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 1000, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500]
WB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 0, 556, 1000, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 1000, 611, 1000, 1000, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 1000, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556]

def width(s, size, bold=False):
    t = WB if bold else W
    return sum(t[b - 32] if 32 <= b < 256 else 556 for b in s.encode("cp1252", "replace")) * size / 1000

def esc(s):
    return s.encode("cp1252", "replace").replace(b"\\", b"\\\\").replace(b"(", b"\\(").replace(b")", b"\\)")

def wrap(text, size, maxw):
    lines, cur = [], ""
    for word in text.split():
        test = (cur + " " + word).strip()
        if width(test, size) <= maxw or not cur:
            cur = test
        else:
            lines.append(cur); cur = word
    if cur: lines.append(cur)
    return lines

def build(d):
    PW, PH, L, R = 595.28, 841.89, 72, 72
    maxw = PW - L - R
    out = []
    def text(x, y, s, size=11, bold=False, ws=0):
        out.append(b"BT /%s %.2f Tf %.3f Tw %.2f %.2f Td (" % (b"F2" if bold else b"F1", size, ws, x, y) + esc(s) + b") Tj ET")
    size, lead = 11, 15.5
    y = PH - 72
    for line in d.get("entete", []):
        text(L, y, line, size); y -= lead
    y -= 4
    ld = d.get("lieu_date", "")
    if ld: text(PW - R - width(ld, size), y, ld, size); y -= lead * 1.8
    if d.get("objet"):
        o = wrap("Objet : " + d["objet"], size, maxw)
        for line in o: text(L, y, line, size); y -= lead
        y -= lead * .6
    if d.get("appel"): text(L, y, d["appel"], size); y -= lead * 1.6
    for p in d.get("paragraphes", []):
        indent = 28
        first = True
        words_lines = []
        rest = p
        # première ligne avec alinéa, puis lignes pleines
        ls = wrap(p, size, maxw - indent)
        joined = " ".join(ls)
        lines = []
        cur = ""
        for word in joined.split():
            lim = maxw - (indent if not lines else 0)
            test = (cur + " " + word).strip()
            if width(test, size) <= lim or not cur: cur = test
            else: lines.append(cur); cur = word
        if cur: lines.append(cur)
        for i, line in enumerate(lines):
            x = L + (indent if i == 0 else 0)
            lim = maxw - (indent if i == 0 else 0)
            spaces = line.count(" ")
            ws = 0
            if i < len(lines) - 1 and spaces:
                ws = (lim - width(line, size)) / spaces
            text(x, y, line, size, ws=ws); y -= lead
        y -= lead * .6
    if d.get("formule"):
        for i, line in enumerate(wrap(d["formule"], size, maxw - 28)):
            text(L + (28 if i == 0 else 0), y, line, size); y -= lead
        y -= lead
    if d.get("signature"): text(L, y, d["signature"], size)
    content = b"\n".join(out)
    objs = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2f %.2f] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>" % (PW, PH),
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
        b"<< /Length %d >>\nstream\n" % len(content) + content + b"\nendstream",
        b"<< /Title (Lettre de motivation) /Author (Djibril OUBOUZID) >>",
    ]
    pdf = b"%PDF-1.4\n"
    offs = []
    for i, o in enumerate(objs):
        offs.append(len(pdf)); pdf += b"%d 0 obj\n" % (i + 1) + o + b"\nendobj\n"
    xref = len(pdf)
    pdf += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objs) + 1) + b"".join(b"%010d 00000 n \n" % o for o in offs)
    pdf += b"trailer\n<< /Size %d /Root 1 0 R /Info 7 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(objs) + 1, xref)
    return pdf

if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as f: d = json.load(f)
    with open(sys.argv[2], "wb") as f: f.write(build(d))
