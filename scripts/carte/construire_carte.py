#!/usr/bin/env python3
"""Prépare les données de la carte du site : côtes, rivières, relief et tracé.

Le site ne contacte aucun serveur de tuiles. Ce script est lancé à la main, une
fois, et écrit des fichiers légers dans `src/carte/`. Il n'est pas exécuté au build.

Sources (données ouvertes) :
  - côtes, rivières, routes, noms de lieux : © contributeurs OpenStreetMap (ODbL),
    distribués par Overture Maps Foundation ;
  - relief : Copernicus DEM GLO-90 et GLO-30.

Usage :
    python3 -m venv .cache/venv && . .cache/venv/bin/activate
    pip install -r scripts/carte/requirements.txt
    python scripts/carte/construire_carte.py            # télécharge puis exporte

Le premier lancement télécharge environ 300 Mo dans `.cache/carte/`.
"""

from __future__ import annotations

import glob
import gzip
import json
import os
import time
import urllib.request
from pathlib import Path

import contourpy
import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as pafs
import pyarrow.parquet as pq
import rasterio
import shapely
from pyproj import Transformer
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Polygon, box
from shapely.ops import linemerge, substring, unary_union

RACINE = Path(__file__).resolve().parents[2]
CACHE = RACINE / ".cache" / "carte"
SORTIE = RACINE / "src" / "carte"
OVERTURE = "2026-12-16.0"

# Projection locale, conforme, en mètres, centrée sur la Bretagne.
PROJ = "+proj=tmerc +lat_0=48 +lon_0=-2.8 +k=1 +ellps=WGS84 +units=m +no_defs"
VERS_METRES = Transformer.from_crs("EPSG:4326", PROJ, always_xy=True)

# Centres des communes du parcours (longitude, latitude).
LIEUX = {
    "ploemeur": (-3.4278, 47.7364),
    "vannes": (-2.7608, 47.6582),
    "chapelle": (-1.5519, 47.2999),
    "nantes": (-1.5536, 47.2184),
}
# Le trait touche la côte nord ici, au port du Légué (baie de Saint-Brieuc).
DEBARQUEMENT = (-2.7440, 48.5322)

# Repères écrits sur la carte : les noms sont cherchés dans les données.
REPERES_REGION = [
    "Brest", "Quimper", "Lorient", "Saint-Brieuc", "Rennes", "Saint-Malo",
    "Redon", "Saint-Nazaire", "Pontivy", "Auray", "Cherbourg-en-Cotentin",
]
REPERES_VALLEE = [
    "Sucé-sur-Erdre", "Carquefou", "Orvault", "Rezé", "Saint-Herblain",
    "Treillières", "Sainte-Luce-sur-Loire", "Vertou", "Couëron",
]

UNITE_REGION = 50.0  # mètres par unité de dessin
UNITE_VALLEE = 10.0


# --------------------------------------------------------------------------- outils


def projeter(g):
    return shapely.transform(
        g, lambda c: np.column_stack(VERS_METRES.transform(c[:, 0], c[:, 1]))
    )


def point(lon: float, lat: float) -> np.ndarray:
    return np.array(VERS_METRES.transform(lon, lat))


def chemin_svg(c: np.ndarray, unite: float, ferme: bool = False) -> str:
    """Tracé SVG en entiers relatifs, sans points consécutifs identiques."""
    if len(c) < 2:
        return ""
    q = np.round(np.column_stack([c[:, 0] / unite, -c[:, 1] / unite])).astype(int)
    garde = np.r_[True, (np.diff(q, axis=0) != 0).any(axis=1)]
    q = q[garde]
    if ferme and len(q) > 1 and (q[0] == q[-1]).all():
        q = q[:-1]
    if len(q) < 2:
        return ""
    pas = " ".join(f"{a} {b}" for a, b in np.diff(q, axis=0)).replace(" -", "-")
    return f"M{q[0][0]} {q[0][1]}l{pas}{'z' if ferme else ''}"


def lignes_svg(lignes, unite: float) -> str:
    return "".join(chemin_svg(np.array(l.coords), unite) for l in lignes)


def surfaces_svg(g, unite: float) -> str:
    d = ""
    for p in shapely.get_parts(g):
        if p.geom_type != "Polygon":
            continue
        d += chemin_svg(np.array(p.exterior.coords), unite, True)
        for trou in p.interiors:
            d += chemin_svg(np.array(trou.coords), unite, True)
    return d


def lignes_de(g):
    return [x for x in shapely.get_parts(g) if x.geom_type == "LineString"]


# --------------------------------------------------------------------- téléchargements


def overture(theme: str, type_: str, emprise, colonnes, filtre=None, nom=None) -> pa.Table:
    fichier = CACHE / f"{nom or type_}.parquet"
    if fichier.exists():
        return pq.read_table(fichier)
    options = {}
    if os.environ.get("HTTPS_PROXY"):
        options["proxy_options"] = os.environ["HTTPS_PROXY"]
    if os.environ.get("SSL_CERT_FILE"):
        options["tls_ca_file_path"] = os.environ["SSL_CERT_FILE"]
    s3 = pafs.S3FileSystem(anonymous=True, region="us-west-2", **options)
    jeu = ds.dataset(
        f"overturemaps-us-west-2/release/{OVERTURE}/theme={theme}/type={type_}/",
        filesystem=s3,
        format="parquet",
    )
    x0, y0, x1, y1 = emprise
    f = (
        (pc.field("bbox", "xmin") < x1)
        & (pc.field("bbox", "xmax") > x0)
        & (pc.field("bbox", "ymin") < y1)
        & (pc.field("bbox", "ymax") > y0)
    )
    table = jeu.to_table(columns=colonnes, filter=f if filtre is None else f & filtre)
    pq.write_table(table, fichier)
    return table


def relief(resolution: int, lats, lons) -> list[str]:
    code = {90: "30", 30: "10"}[resolution]
    dossier = CACHE / f"mnt{resolution}"
    dossier.mkdir(exist_ok=True)
    for la in lats:
        for lo in lons:
            nom = f"Copernicus_DSM_COG_{code}_N{la}_00_W{lo:03d}_00_DEM"
            cible = dossier / f"{nom}.tif"
            absent = dossier / f"{nom}.absent"
            if cible.exists() or absent.exists():
                continue
            url = f"https://copernicus-dem-{resolution}m.s3.amazonaws.com/{nom}/{nom}.tif"
            try:
                urllib.request.urlretrieve(url, cible)
            except urllib.error.HTTPError:
                absent.touch()  # pleine mer : la tuile n'existe pas
    return sorted(glob.glob(str(dossier / "*.tif")))


def grille(fichiers, x0, y0, x1, y1, pas) -> np.ndarray:
    l, h = int((x1 - x0) / pas), int((y1 - y0) / pas)
    z = np.zeros((h, l), "float32")
    cible = from_origin(x0, y1, pas, pas)
    for f in fichiers:
        a = np.full((h, l), -9999, "float32")
        with rasterio.open(f) as src:
            reproject(
                rasterio.band(src, 1), a, dst_transform=cible, dst_crs=PROJ,
                resampling=Resampling.average, dst_nodata=-9999,
            )
        z = np.where(a > -9000, a, z)
    return np.clip(z, 0, None)


def courbes(z, x0, y1, pas, niveaux, zone, tolerance, longueur_min, morceau_min):
    """Courbes de niveau lissées, découpées par `zone`, puis simplifiées."""
    h, l = z.shape
    xs = x0 + pas / 2 + np.arange(l) * pas
    ys = y1 - pas / 2 - np.arange(h) * pas
    gen = contourpy.contour_generator(xs, ys[::-1], z[::-1])
    sortie = {}
    for niveau in niveaux:
        morceaux = []
        for c in gen.lines(niveau):
            if len(c) < 8 or LineString(c).length < longueur_min:
                continue
            for m in lignes_de(LineString(c).intersection(zone)):
                if m.length > morceau_min:
                    morceaux.append(shapely.simplify(m, tolerance))
        sortie[niveau] = morceaux
    return sortie


# ------------------------------------------------------------------------------ étapes


def carte_region(eau: pa.Table) -> dict:
    x0, y0, x1, y1 = -175e3, -175e3, 125e3, 205e3
    cadre = box(x0, y0, x1, y1)
    ocean = eau.filter(pc.equal(eau["subtype"], "ocean"))
    mer = unary_union([
        shapely.make_valid(g)
        for g in projeter(shapely.from_wkb(ocean["geometry"].to_numpy(zero_copy_only=False)))
    ])
    terre = cadre.difference(shapely.make_valid(shapely.simplify(mer, 60)))
    aire, garde = 1.2e6, []
    for p in shapely.get_parts(terre):
        if p.geom_type != "Polygon" or p.area < aire:
            continue
        q = Polygon(p.exterior, [r for r in p.interiors if Polygon(r).area > aire])
        q = q.buffer(-60).buffer(120).buffer(-60)  # efface les détails sous 150 m
        garde += [shapely.simplify(r, 140) for r in shapely.get_parts(q) if r.area > aire]
    terre = unary_union(garde)

    z = grille(relief(90, range(46, 50), range(1, 7)), x0, y0, x1, y1, 250.0)
    c = courbes(gaussian_filter(z, 3.0), x0, y1, 250.0, range(25, 375, 25),
                terre.buffer(-250), 110, 9000, 5000)

    fleuves = {
        "La Loire", "La Vilaine", "Le Blavet", "L'Oust", "L'Erdre", "Erdre", "Le Scorff",
        "L'Aulne", "L'Odet", "La Rance", "Le Couesnon", "Le Trieux", "L'Aven", "L'Ellé",
        "L'Isole", "La Sèvre Nantaise", "Le Don", "La Chère",
    }
    noms = [(n or {}).get("primary") for n in eau["names"].to_pylist()]
    masque = pa.array([n in fleuves for n in noms])
    lignes = [
        g for g in projeter(shapely.from_wkb(
            eau.filter(masque)["geometry"].to_numpy(zero_copy_only=False)))
        if g.geom_type in ("LineString", "MultiLineString")
    ]
    cours = linemerge(unary_union(lignes)).intersection(terre)
    cours = [shapely.simplify(x, 130) for x in lignes_de(cours) if x.length > 1500]
    return {
        "unite": UNITE_REGION,
        "terre": surfaces_svg(terre, UNITE_REGION),
        "rivieres": lignes_svg(cours, UNITE_REGION),
        "courbes": lignes_svg([l for n, ls in c.items() if n % 100 for l in ls], UNITE_REGION),
        "maitresses": lignes_svg([l for n, ls in c.items() if n % 100 == 0 for l in ls], UNITE_REGION),
    }


def cadre_vallee():
    m = (point(*LIEUX["chapelle"]) + point(*LIEUX["nantes"])) / 2
    return m[0] - 20e3, m[1] - 11.5e3, m[0] + 20e3, m[1] + 11.5e3


def carte_vallee(eau: pa.Table) -> dict:
    x0, y0, x1, y1 = cadre_vallee()
    cadre = box(x0, y0, x1, y1)
    b = eau["bbox"].combine_chunks()
    champ = lambda k: np.array(b.field(k))
    pres = (champ("xmin") < -1.2) & (champ("xmax") > -1.92) & (champ("ymin") < 47.42) & (champ("ymax") > 47.10)
    t = eau.filter(pa.array(pres))
    g = projeter(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)))
    genre = t["subtype"].to_pylist()
    noms = [(n or {}).get("primary") or "" for n in t["names"].to_pylist()]
    plans = {"river", "lake", "water", "reservoir", "ocean", "canal", "pond"}
    s = unary_union([
        shapely.make_valid(x) for x, k in zip(g, genre)
        if k in plans and x.geom_type.endswith("Polygon") and x.area > 2500
    ]).intersection(cadre)
    s = s.buffer(18).buffer(-26).buffer(8)
    s = unary_union([
        shapely.make_valid(shapely.simplify(
            Polygon(p.exterior, [i for i in p.interiors if Polygon(i).area > 25000]), 16))
        for p in shapely.get_parts(s) if p.area > 30000
    ])
    ruisseaux = [
        x for x, k, n in zip(g, genre, noms)
        if x.geom_type.endswith("LineString")
        and (k == "river" or n in ("Le Gesvres", "Le Cens", "La Chézine", "L'Hocmard"))
    ]
    r = linemerge(unary_union(ruisseaux)).intersection(cadre).difference(s.buffer(20))
    r = [shapely.simplify(x, 25) for x in lignes_de(r) if x.length > 700]

    pas, marge = 60.0, 30 * 60.0
    z = grille(relief(30, [47], [2]), x0 - marge, y0 - marge, x1 + marge, y1 + marge, pas)
    c = courbes(gaussian_filter(z, 2.4), x0 - marge, y1 + marge, pas, range(5, 95, 5),
                cadre.difference(s.buffer(25)), 22, 2200, 700)
    return {
        "unite": UNITE_VALLEE,
        "eau": surfaces_svg(s, UNITE_VALLEE),
        "rivieres": lignes_svg(r, UNITE_VALLEE),
        "courbes": lignes_svg([l for n, ls in c.items() if n % 25 for l in ls], UNITE_VALLEE),
        "maitresses": lignes_svg([l for n, ls in c.items() if n % 25 == 0 for l in ls], UNITE_VALLEE),
    }


class Reseau:
    """Graphe des routes et chemins, avec un coût par type de voie."""

    # Un itinéraire de vélo : petites routes d'abord, jamais l'autoroute.
    COUT = dict(trunk=8, primary=2.2, secondary=1.12, tertiary=1.0, unclassified=1.08,
                residential=1.3, living_street=1.3, cycleway=.75, track=1.7, path=1.5,
                footway=2.6, pedestrian=2.0, service=2.4)

    def __init__(self, table: pa.Table):
        ids = table["id"].to_pylist()
        table = table.take(list({x: i for i, x in reversed(list(enumerate(ids)))}.values()))
        self.classe = np.array(table["class"].to_pylist())
        self.geo = projeter(shapely.from_wkb(table["geometry"].to_numpy(zero_copy_only=False)))
        longueur = shapely.length(self.geo)
        noeuds, xy, a, b, seg, f0, f1, d = {}, [], [], [], [], [], [], []
        for i, liens in enumerate(table["connectors"].to_pylist()):
            avant = None
            for c in sorted(liens or [], key=lambda c: c["at"]):
                n = noeuds.get(c["connector_id"])
                if n is None:
                    n = noeuds[c["connector_id"]] = len(xy)
                    p = shapely.line_interpolate_point(self.geo[i], c["at"] * longueur[i])
                    xy.append((p.x, p.y))
                if avant and avant[0] != n:
                    a.append(avant[0]); b.append(n); seg.append(i)
                    f0.append(avant[1]); f1.append(c["at"])
                    d.append(max(.5, (c["at"] - avant[1]) * longueur[i]))
                avant = (n, c["at"])
        self.xy = np.array(xy)
        self.a, self.b, self.seg = np.array(a), np.array(b), np.array(seg)
        self.f0, self.f1, self.d = np.array(f0), np.array(f1), np.array(d)
        self.milieu = (self.xy[self.a] + self.xy[self.b]) / 2
        n = len(self.xy)
        _, lot = connected_components(
            coo_matrix((np.ones(len(a)), (self.a, self.b)), shape=(n, n)), directed=False)
        self.ok = np.where(lot == np.bincount(lot).argmax())[0]
        self.arbre = cKDTree(self.xy[self.ok])

    def proche(self, lon, lat) -> int:
        return int(self.ok[self.arbre.query(point(lon, lat))[1]])

    def cout(self, table=None):
        t = table or self.COUT
        return self.d * np.array([t.get(c, 60) for c in self.classe])[self.seg]

    def chemin(self, cout, depart, arrivee):
        n = len(self.xy)
        a = np.minimum(self.a, self.b).astype(np.int64)
        b = np.maximum(self.a, self.b).astype(np.int64)
        cle = a * n + b
        ordre = np.lexsort((cout, cle))
        premier = np.r_[True, np.diff(cle[ordre]) != 0]  # la moins chère des voies parallèles
        e = ordre[premier]
        cles = cle[e]
        m = coo_matrix((cout[e], (a[e], b[e])), shape=(n, n)).tocsr()
        i0, i1 = self.proche(*depart), self.proche(*arrivee)
        _, avant = dijkstra(m, directed=False, indices=i0, return_predecessors=True)
        suite = [i1]
        while suite[-1] != i0:
            suite.append(int(avant[suite[-1]]))
        suite.reverse()
        points, total = [], 0.0
        for i, j in zip(suite[:-1], suite[1:]):
            k = e[np.searchsorted(cles, min(i, j) * n + max(i, j))]
            ligne = self.geo[self.seg[k]]
            q = np.array(substring(ligne, self.f0[k] * ligne.length, self.f1[k] * ligne.length).coords)
            points.append((q if self.a[k] == i else q[::-1])[1 if points else 0:])
            total += self.d[k]
        return LineString(np.vstack(points)), total


def traces(eau: pa.Table) -> dict:
    colonnes = ["id", "class", "connectors", "geometry"]
    voies = lambda *c: (pc.field("subtype") == "road") & pc.field("class").isin(list(c))
    sud = overture("transportation", "segment", (-3.60, 47.12, -1.38, 47.90), colonnes,
                   voies(*Reseau.COUT), "routes-sud")
    centre = overture("transportation", "segment", (-3.72, 47.70, -2.40, 48.62), colonnes,
                      voies("trunk", "primary", "secondary", "tertiary", "unclassified",
                            "residential", "living_street", "cycleway", "path", "track"),
                      "routes-centre")
    r = Reseau(pa.concat_tables([sud, centre]))
    base = r.cout()
    brut = {
        "approche": r.chemin(base, DEBARQUEMENT, LIEUX["ploemeur"]),
        "ploemeurVannes": r.chemin(base, LIEUX["ploemeur"], LIEUX["vannes"]),
        "vannesChapelle": r.chemin(base, LIEUX["vannes"], LIEUX["chapelle"]),
    }

    # Aller à Nantes au bord de l'Erdre : les chemins proches de l'eau coûtent moins.
    noms = [(n or {}).get("primary") for n in eau["names"].to_pylist()]
    erdre = shapely.simplify(unary_union([
        g for g in projeter(shapely.from_wkb(eau.filter(
            pa.array([n in ("L'Erdre", "Erdre") for n in noms])
        )["geometry"].to_numpy(zero_copy_only=False))) if g.geom_type.endswith("Polygon")
    ]), 10)
    shapely.prepare(erdre)
    c, n = point(*LIEUX["chapelle"]), point(*LIEUX["nantes"])
    x, y = r.milieu[:, 0], r.milieu[:, 1]
    dans = (abs(x - c[0]) < 7000) & (y > n[1] - 3500) & (y < c[1] + 4000)
    pts = shapely.points(r.milieu[dans])
    eau_a = np.full(len(x), 9e9)
    eau_a[dans] = shapely.distance(pts, erdre)
    rive = r.cout({**Reseau.COUT, "path": .9, "footway": 1.0, "track": 1.0, "cycleway": .7,
                   "service": 1.4, "pedestrian": 1.0})
    rive = rive * np.where(eau_a < 130, .32, np.where(eau_a < 350, .8, 1.25))
    rive[~dans] = 1e9
    brut["chapelleNantes"] = r.chemin(rive, LIEUX["chapelle"], LIEUX["nantes"])

    # Retour par l'ouest : on renchérit l'aller et le bord de l'eau.
    aller_a = np.full(len(x), 9e9)
    aller_a[dans] = shapely.distance(pts, brut["chapelleNantes"][0])
    ouest = base * np.where(aller_a < 700, 4, 1) * np.where(eau_a < 900, 2.2, 1) * np.where(x > c[0] - 900, 1.5, 1)
    bouts = (np.hypot(x - c[0], y - c[1]) < 900) | (np.hypot(x - n[0], y - n[1]) < 900)
    ouest = np.where(bouts, base, ouest)
    ouest[~dans] = 1e9
    brut["nantesChapelle"] = r.chemin(ouest, LIEUX["nantes"], LIEUX["chapelle"])

    # Tracé fin dans la vallée, plus sobre à l'échelle de la région.
    cadre = box(*cadre_vallee())
    sortie = {"km": {}, "points": {}}
    for nom, (ligne, longueur) in brut.items():
        fin = np.array(shapely.simplify(ligne, 14).coords)
        gros = np.array(shapely.simplify(ligne, 70).coords)
        dedans = shapely.contains_xy(cadre, fin[:, 0], fin[:, 1])
        if dedans.all():
            pts = fin
        elif dedans.any():
            coupe = int(np.argmax(dedans))
            seuil = ligne.project(shapely.Point(fin[coupe]))
            avant = [p for p in gros if ligne.project(shapely.Point(p)) < seuil]
            pts = np.vstack([avant, fin[coupe:]])
        else:
            pts = gros
        q = np.round(pts / 10).astype(int)  # décamètres
        q = q[np.r_[True, (np.diff(q, axis=0) != 0).any(axis=1)]]
        sortie["points"][nom] = np.vstack([q[:1], np.diff(q, axis=0)]).ravel().tolist()
        sortie["km"][nom] = round(longueur / 1000, 1)
        print(f"  {nom:16s} {longueur / 1000:6.1f} km  {len(q)} points")
    return sortie


def profil(trace: dict) -> dict:
    """Altitude tous les 500 m, de Ploemeur à la dernière étape, le long du tracé dessiné."""
    x, y, km, total = [], [], [], 0.0
    for nom in ["ploemeurVannes", "vannesChapelle", "chapelleNantes", "nantesChapelle"]:
        p = np.array(trace["points"][nom]).reshape(-1, 2).cumsum(0) * 10.0
        d = np.r_[0, np.hypot(*np.diff(p, axis=0).T).cumsum()]
        longueur = trace["km"][nom]
        n = int(longueur * 10) + 1  # un point tous les 100 m
        s = np.linspace(0, d[-1], n)
        x.append(np.interp(s, d, p[:, 0]))
        y.append(np.interp(s, d, p[:, 1]))
        km.append(total + np.linspace(0, longueur, n))
        total += longueur
    x, y, km = map(np.concatenate, (x, y, km))
    lon, lat = VERS_METRES.transform(x, y, direction="INVERSE")
    z = np.zeros(len(x))
    for f in relief(90, range(46, 50), range(1, 7)):
        with rasterio.open(f) as src:
            b = src.bounds
            ici = (lon >= b.left) & (lon < b.right) & (lat >= b.bottom) & (lat < b.top)
            if ici.any():
                z[ici] = [v[0] for v in src.sample(zip(lon[ici], lat[ici]))]
    # Le modèle compte les toits et les arbres : on lisse, peu pour lire le point haut, plus pour dessiner.
    z = np.clip(z, 0, None)
    haut = round(float(gaussian_filter1d(z, 4).max()))
    pas = 0.5
    alt = np.interp(np.arange(0, total + pas / 2, pas), km, gaussian_filter1d(z, 8)).round(1)
    print(f"  profil : {len(alt)} points, point haut {haut} m vers le km {alt.argmax() * pas}")
    return {"pas": pas, "haut": haut, "altitudes": alt.tolist()}


def reperes() -> dict:
    t = overture("divisions", "division", (-5.2, 46.9, -1.0, 49.8),
                 ["names", "subtype", "class", "geometry", "population"],
                 pc.field("subtype") == "locality", "lieux")
    geo = projeter(shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)))
    pop = t["population"].to_pylist()
    noms = [(n or {}).get("primary") for n in t["names"].to_pylist()]

    def trouver(liste, zone=None):
        sortie = {}
        for nom in liste:
            c = [(pop[i] or 0, geo[i]) for i, n in enumerate(noms)
                 if n == nom and (zone is None or zone.contains(geo[i]))]
            if c:
                p = max(c, key=lambda x: x[0])[1]
                sortie[nom] = [round(p.x / 10), round(p.y / 10)]
            else:
                print("  repère introuvable :", nom)
        return sortie

    return {
        "region": trouver(REPERES_REGION),
        "vallee": trouver(REPERES_VALLEE, box(*cadre_vallee())),
    }


def ecrire(nom: str, contenu: dict):
    texte = json.dumps(contenu, ensure_ascii=False, separators=(",", ":"))
    (SORTIE / nom).write_text(texte + "\n", encoding="utf-8")
    print(f"  {nom:14s} {len(texte) / 1024:6.1f} Ko, {len(gzip.compress(texte.encode(), 9)) / 1024:5.1f} Ko compressés")


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    SORTIE.mkdir(parents=True, exist_ok=True)
    debut = time.time()
    eau = overture("base", "water", (-5.6, 46.4, -0.9, 50.0),
                   ["id", "names", "subtype", "class", "geometry", "bbox"], None, "eau")
    print("Tracé")
    t = traces(eau)
    t["lieux"] = {k: [round(v / 10) for v in point(*c)] for k, c in LIEUX.items()}
    t["reperes"] = reperes()
    t["profil"] = profil(t)
    print("Fichiers")
    ecrire("trace.json", t)
    ecrire("region.json", carte_region(eau))
    ecrire("vallee.json", carte_vallee(eau))
    print(f"Terminé en {time.time() - debut:.0f} s")


if __name__ == "__main__":
    main()
