# -*- coding: utf-8 -*-
"""Titulli i ikonës së ditës nga fjalia e parë e Sinaksarit.
I vetmi vend i rregullit: e lexojnë edhe PC-ja (tools/auto_sinkronizo.py), edhe GitHub-i (cloud/ikonat.py),
që titujt të dalin njësoj. Teksti është ai i burimit; vetëm rasa kalon nga kallëzorja në emërore
(«nderojmë kujtimin e profetit Naum» → «Kujtimi i profetit Naum»), si te «Sot» në aplikacion."""
import re

RASA = (
    ("kujtimin e ", "Kujtimi i "),
    ("Rrethprerjen në mish të ", "Rrethprerja në mish e "),
    ("Theofaninë e Shenjtë, Pagëzimin e ", "Theofania e Shenjtë, Pagëzimi i "),
    ("profetin e ", "Profeti i "), ("dëshmoren e ", "Dëshmorja e "),
    ("transferimin e ", "Transferimi i "), ("Lartësimin e ", "Lartësimi i "), ("Shpërfytyrimin e ", "Shpërfytyrimi i "),
    ("Ungjillëzimin e ", "Ungjillëzimi i "),
    ("Mbledhjen e ", "Mbledhja e "), ("mbledhjen për ", "Mbledhja për "), ("Vigjiljen e ", "Vigjilja e "),
    ("Paraqitjen e ", "Paraqitja e "), ("gjetjen e parë dhe të dytë të ", "Gjetja e parë dhe e dytë e "), ("gjetjen e tretë të ", "Gjetja e tretë e "),
    ("gjetjen e ", "Gjetja e "), ("Parafestën e ", "Parafesta e "),
    ("shfaqjen e ", "Shfaqja e "), ("Parakremten e ", "Parakremtja e "), ("Fjetjen e ", "Fjetja e "),
    ("mbylljen e ", "Mbyllja e "), ("Lindjen e ", "Lindja e "), ("Lindjen Trupore të ", "Lindja Trupore e "),
    ("Zënien e ", "Zënia e "),
)


def titulli(x, gjatesia=140):
    x = re.sub(r"\s+", " ", x or "").strip()
    x = re.sub(r"^Më \d+ të këtij muaji,?\s*", "", x)
    x = re.sub(r"^(gjithë sot,\s*)?(nderojmë|kremtojmë|kujtojmë)\s+", "", x, flags=re.I)
    x = re.split(r"(?<=[a-zëç\)])\.\s|;\s|, (?:i cili|e cila|të cilët|të cilat|që|këtë ditë) ?", x)[0].rstrip(" .,")
    for kal, em in RASA:
        if x.lower().startswith(kal.lower()):
            x = em + x[len(kal):]
            break
    if len(x) > gjatesia:   # pritet te presja (ose te fjala), jo në mes të fjalës
        # lista e emrave s'do të dilte e plotë: titulli ndalet para saj, kur ka tashmë një emër
        if ": " in x[25:gjatesia] and re.search(r"[A-ZËÇ]", x[1:x.index(": ", 25)]):
            x = re.sub(r",? emrat e të cilëve janë$", "", x[:x.index(": ", 25)])
        else:
            x = x[:gjatesia + 1]
            k = x.rfind(", ")
            x = x[:k] if k >= 60 else x.rsplit(" ", 1)[0]
    if x.count("(") > x.count(")"):   # kllapë që mbeti hapur nga prerja
        x = x[:x.rfind("(")]
    x = x.rstrip(" ,;:(")
    while re.search(r"\s(dhe|si|në|me|nga|i|e|të|së|për|u|një)$", x):
        x = x.rsplit(" ", 1)[0].rstrip(" ,;:(")
    return x[:1].upper() + x[1:]


def nga_dita(day):
    """dita e Sinaksarit ({"d":…, "blocks":[…]}) → titulli i ikonës"""
    for b in (day or {}).get("blocks", []):
        x = (b.get("x") or "").strip()
        if b.get("t") in ("intro", "li") and x and not x.startswith("Muaji "):
            return titulli(x)
    return ""
