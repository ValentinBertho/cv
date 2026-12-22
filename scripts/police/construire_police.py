#!/usr/bin/env python3
"""Réduit Archivo aux caractères du site et produit les graisses fixes du PDF.

Archivo est sous licence SIL Open Font License (voir src/polices/OFL.txt).

    pip install fonttools brotli
    python scripts/police/construire_police.py chemin/vers/Archivo[wdth,wght].ttf
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SORTIE = Path(__file__).resolve().parents[2] / "src" / "polices"
CARACTERES = (
    "".join(chr(c) for c in range(0x20, 0x7F))
    + "\u00a0\u202f°²·×½«»€"
    + "ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŒÆàâäçéèêëîïôöùûüÿœæ"
    + "–—‘’“”•…−≈≥≤→←↑↓′″"
)
FONCTIONS = ["kern", "mark", "mkmk", "liga", "tnum", "lnum", "case", "ccmp", "locl", "rvrn", "sups"]


def reduire(police: TTFont, fichier: str, format_: str | None):
    o = subset.Options()
    o.layout_features = FONCTIONS
    o.flavor = format_
    o.hinting = False
    o.desubroutinize = True
    o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    s = subset.Subsetter(o)
    s.populate(text=CARACTERES)
    s.subset(police)
    police.flavor = format_
    police.save(SORTIE / fichier)
    print(f"{fichier:32s} {(SORTIE / fichier).stat().st_size / 1024:6.1f} Ko")


def main(source: str):
    SORTIE.mkdir(parents=True, exist_ok=True)
    f = instancer.instantiateVariableFont(TTFont(source), {"wght": (400, 400, 800)})
    reduire(f, "archivo.woff2", "woff2")
    for nom, graisse, largeur in (
        ("ArchivoPdf-Texte", 400, 100),
        ("ArchivoPdf-Fort", 650, 100),
        ("ArchivoPdf-Titre", 750, 125),
    ):
        f = instancer.instantiateVariableFont(
            TTFont(source), {"wght": graisse, "wdth": largeur}, updateFontNames=False
        )
        for e in f["name"].names:
            if e.nameID in (1, 4, 16):
                e.string = nom.replace("-", " ")
            elif e.nameID in (3, 6):
                e.string = nom
        reduire(f, nom + ".ttf", None)


if __name__ == "__main__":
    main(sys.argv[1])
