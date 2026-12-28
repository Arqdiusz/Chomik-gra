"""Druga próba: chomik zbudowany w Blenderze (ciałko, szkielet, ruchy) i zapisany do blender/chomik.glb.
Kształt według siedmiu obrazków, które autor zrobił w Meshy; umaszczenie to wybrane wcześniej przez autora.

Uruchomienie:  pip install bpy numpy scipy   (Python 3.13)   →   python3 blender/chomik.py
Osie jak w grze: x = bok, y = góra, z = przód, ziemia y = 0, chomik ma ok. 20 wysokości.
"""
import math
import sys
from pathlib import Path

import bpy  # musi być pierwszy, bo dopiero on udostępnia bmesh
import bmesh
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree

TU = Path(__file__).resolve().parent
KLATKI = 30  # klatek na sekundę


def B(p):
    """Punkt z osi gry na osie Blendera (z w górę, przód -y)."""
    return Vector((p[0], -p[2], p[1]))


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def srgb(h):
    c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# ── 1. Bryły ─────────────────────────────────────────────────────────────────
bpy.ops.wm.read_factory_settings(use_empty=True)
scena = bpy.context.scene
scena.render.fps = KLATKI
czesci = []


def owal(srodek, r, obrot=(0, 0, 0), wklesly=0.0):
    """Elipsoida; obrot w stopniach wokół osi gry, wklesly robi miseczkę od przodu (uszy)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1)
    R = (Matrix.Rotation(math.radians(obrot[1]), 3, "Y") @ Matrix.Rotation(math.radians(obrot[0]), 3, "X") @ Matrix.Rotation(math.radians(obrot[2]), 3, "Z"))
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        if wklesly and z > 0:
            z -= wklesly * max(0, 1 - (x * x + y * y) / 0.72) ** 0.7
        p = R @ Vector((x * r[0], y * r[1], z * r[2]))
        v.co = B((p.x + srodek[0], p.y + srodek[1], p.z + srodek[2]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("bryla")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("bryla", me)
    scena.collection.objects.link(o)
    czesci.append(o)


def walek(a, b, ra, rb, n=9):
    for i in range(n):
        t = i / (n - 1)
        owal([a[k] + (b[k] - a[k]) * t for k in range(3)], [ra + (rb - ra) * t] * 3)


def para(f):
    f(1)
    f(-1)


# tułów: krótki i okrągły, grzbiet idzie jedną linią od pupy do główki
owal((0, 8.8, -4.4), (7.9, 6.9, 7.4))
owal((0, 7.0, -5.0), (7.7, 4.8, 6.3))
owal((0, 9.4, -0.6), (7.0, 6.5, 6.0))
owal((0, 9.4, 1.6), (5.9, 6.2, 4.9))
owal((0, 12.6, 1.8), (5.6, 4.9, 5.0))
owal((0, 7.4, 3.0), (4.9, 4.7, 3.7))
# główka: klin od szerokich policzków do noska
owal((0, 14.2, 4.3), (6.3, 5.1, 5.1))
owal((0, 13.4, 7.4), (4.1, 3.6, 4.0))
owal((0, 12.6, 9.6), (2.7, 2.1, 2.8))
owal((0, 10.9, 7.4), (3.5, 2.1, 3.5))
for s in (1, -1):
    owal((s * 4.2, 11.6, 4.8), (4.0, 3.7, 4.3))
    owal((s * 2.8, 11.5, 7.5), (2.6, 2.4, 2.9))
    owal((s * 1.05, 11.55, 11.0), (1.4, 1.15, 1.45))
    owal((s * 5.3, 17.9, 3.0), (2.05, 2.45, 1.0), (-6, s * 30, s * -24), 1.1)
    # przednia łapka
    owal((s * 3.7, 7.4, 2.6), (2.5, 3.4, 2.7))
    walek((s * 3.7, 6.4, 2.6), (s * 3.75, 3.9, 2.5), 2.1, 1.6)
    walek((s * 3.75, 3.9, 2.5), (s * 3.5, 1.4, 3.5), 1.55, 1.05)
    owal((s * 3.5, 0.8, 4.2), (1.25, 0.75, 1.3))
    for dx, dz in ((-1.35, 5.15), (-0.48, 6.0), (0.5, 6.0), (1.4, 5.05)):
        walek((s * (3.5 + dx * 0.62), 0.72, 4.5), (s * (3.5 + dx * 1.05), 0.46, dz), 0.47, 0.36, 6)
    # tylna łapka: duże udo i długa stopa
    owal((s * 4.9, 5.6, -4.6), (3.3, 4.6, 4.2), (14, 0, 0))
    walek((s * 4.9, 3.6, -3.6), (s * 4.9, 1.6, -5.9), 1.9, 1.25)
    walek((s * 4.9, 0.95, -6.2), (s * 5.05, 0.8, -3.6), 0.9, 1.15)
    for dx, dz in ((-1.3, -2.35), (-0.46, -1.6), (0.46, -1.6), (1.3, -2.35)):
        walek((s * (5.05 + dx * 0.66), 0.72, -3.3), (s * (5.05 + dx * 1.05), 0.46, dz), 0.48, 0.37, 6)
# czubek na główce i ogonek
for x0, z0, x1, y1, z1 in ((0.0, 5.2, 0.55, 20.7, 4.3), (0.6, 5.8, 1.6, 20.1, 5.6), (-0.5, 4.9, -0.95, 20.1, 3.7)):
    walek((x0, 18.6, z0), (x1, y1, z1), 0.7, 0.18, 9)
walek((0, 6.4, -10.4), (0, 6.2, -13.4), 1.6, 1.0, 8)


def aktywny(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


for o in czesci:
    o.select_set(True)
bpy.context.view_layer.objects.active = czesci[0]
bpy.ops.object.join()
cialko = bpy.context.object
cialko.name = "chomik"

# ── 2. Jedna skóra: zlanie brył i wygładzenie (paluszki, uszy i pyszczek mniej) ──
mod = cialko.modifiers.new("zlanie", "REMESH")
mod.mode, mod.voxel_size, mod.use_smooth_shade = "VOXEL", 0.27, True
bpy.ops.object.modifier_apply(modifier="zlanie")


def punkty(me):
    a = np.empty(len(me.vertices) * 3, "f4")
    me.vertices.foreach_get("co", a)
    a = a.reshape(-1, 3)
    return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)  # z powrotem w osiach gry


def wygladz(waga, ile, sila=(0.6, -0.58)):
    """Wygładzanie Laplace'a z wagą na punkt; objętość wraca po każdym kroku (Taubin)."""
    me = cialko.data
    kr = np.empty(len(me.edges) * 2, "i4")
    me.edges.foreach_get("vertices", kr)
    kr = kr.reshape(-1, 2)
    P = punkty(me).astype("f8")
    st = np.bincount(kr.ravel(), minlength=len(P))[:, None]
    for _ in range(ile):
        for f in sila:
            s = np.stack([np.bincount(kr[:, 0], P[kr[:, 1], k], len(P)) + np.bincount(kr[:, 1], P[kr[:, 0], k], len(P)) for k in range(3)], 1)
            P += (s / st - P) * f * waga[:, None]
    me.vertices.foreach_set("co", np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype("f4").ravel())
    me.update()


def maska():
    P = punkty(cialko.data)
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    lapki = 1 - smooth(y, 1.2, 2.4)
    uszy = smooth(np.hypot(np.hypot(x - 5.3, y - 18.1), z - 3.0), 3.1, 2.2)
    czub = smooth(y, 19.1, 19.6) * (x < 2.6)
    return np.clip(1 - 0.93 * np.maximum(np.maximum(lapki, uszy), czub), 0, 1)


m = maska()
P0 = punkty(cialko.data)
tulow = smooth(P0[:, 1], 4.5, 7) * (1 - smooth(P0[:, 2], 2.0, 4.5)) * smooth(P0[:, 2], -11, -9.5) * (1 - smooth(P0[:, 1], 14.5, 16.5))
wygladz(tulow, 120, (0.6, 0.0))
glowa_m = smooth(P0[:, 2], 3, 5) * smooth(P0[:, 1], 9, 10.5) * (1 - smooth(P0[:, 1], 18, 19)) * (1 - smooth(np.hypot(np.hypot(np.abs(P0[:, 0]) - 5.3, P0[:, 1] - 18.1), P0[:, 2] - 3.0), 3.2, 2.2))
wygladz(glowa_m, 24, (0.6, 0.0))
wygladz(m, 130)
wygladz(np.ones_like(m), 5)
for p in cialko.data.polygons:
    p.use_smooth = True
P = punkty(cialko.data)
P[:, 1] = np.maximum(P[:, 1], 0.02)
cialko.data.vertices.foreach_set("co", np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).ravel())
print("punkty:", len(P), "trójkąty:", sum(len(p.vertices) - 2 for p in cialko.data.polygons))

# ── 3. Kolory: umaszczenie wybrane przez autora + miękkie cienie w zagłębieniach (Cycles) ──
FUTRO, GRZBIET, BIEL, ROZ, KROPKA = (srgb(h) for h in (0xF9A54A, 0xE0832F, 0xFFFAF0, 0xFFA3B5, 0xFF9AAE))


def mieszaj(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[:, None]


def umaszczenie(P, N):
    """Kolor futerka w każdym punkcie: biała strzałka, biały pyszczek i brzuszek, pomarańczowy grzbiet, różowe kropki."""
    x, y, z, bok = P[:, 0], P[:, 1], P[:, 2], np.abs(P[:, 0])
    jeden = np.ones(len(P))[:, None]
    granica = 5.9 + 0.45 * np.sin(z * 0.8 + 2.0) + 2.0 * smooth(z, 0, 3.5) + 3.0 * smooth(z, 2.8, 5.4)
    kol = mieszaj(jeden * FUTRO, GRZBIET, smooth(y, 8.5, 15) * 0.85 * (1 - 0.5 * smooth(z, 1, 5)))
    kol = mieszaj(kol, BIEL, np.maximum(smooth(granica - y, -0.45, 0.45), smooth(6.6 - y, -0.4, 0.5) * smooth(z, -1, 1)))
    glowka = smooth(z + (y - 12) * 0.35, 0.6, 3.4) * smooth(y, 8.4, 9.8)
    gy, gz = y - 13.7, z - 4.9
    g = mieszaj(jeden * FUTRO, GRZBIET, 0.85 * smooth(gy, 0.6, 4.8) * (1 - 0.35 * smooth(gz, 1.5, 4)))
    szer = 0.35 + 1.75 * (1 - smooth(gy, -0.6, 5.2))
    strzalka = smooth(szer - bok, -0.22, 0.22) * smooth(gz, -1.6, 0.4) * (1 - smooth(gy, 5.0, 6.0))
    linia = -0.95 + 0.7 * np.exp(-(((bok - 5.4) / 1.8) ** 2)) + 2.2 * smooth(gz, 3.0, 5.0) - 3.4 * smooth(-gz, 0.2, 3.6)
    g = mieszaj(g, BIEL, np.maximum(strzalka, smooth(linia - gy, -0.22, 0.26) * smooth(gz, -4.2, -2.0)))
    g = mieszaj(g, KROPKA, 0.7 * smooth(1.3 - np.hypot((bok - 5.6) / 1.25, (gy + 2.0) / 1.0), 0, 0.8) * smooth(gz, -0.8, 0.8))
    kol = mieszaj(kol, g, glowka)
    Ru = np.array(Matrix.Rotation(math.radians(30), 3, "Y") @ Matrix.Rotation(math.radians(-6), 3, "X") @ Matrix.Rotation(math.radians(-24), 3, "Z"))
    u = np.stack([bok - 5.3, y - 17.9, z - 3.0], 1) @ Ru
    nu = np.stack([N[:, 0] * np.sign(x), N[:, 1], N[:, 2]], 1) @ Ru
    ucho = smooth(np.hypot(u[:, 0] / 2.05, u[:, 1] / 2.45), 0.92, 0.74) * smooth(nu[:, 2], 0.0, 0.4) * smooth(np.abs(u[:, 2] + 0.1), 1.0, 0.7)
    kol = mieszaj(kol, ROZ, ucho)
    kol = mieszaj(kol, ROZ, smooth(1.7 - y, -0.2, 0.25) * smooth(bok, 1.4, 1.9) * np.maximum(smooth(z, 2.0, 2.5), smooth(bok, 3.0, 3.4)))
    return mieszaj(kol, mieszaj(ROZ[None], BIEL, np.array([0.35])), smooth(-11.8 - z, -0.3, 0.3) * smooth(2.2 - np.hypot(x, y - 6.3), 0, 0.4))


def normalne(me):
    a = np.empty(len(me.vertices) * 3, "f4")
    me.vertices.foreach_get("normal", a)
    a = a.reshape(-1, 3).astype("f8")
    return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)


def krawedzie(me):
    a = np.empty(len(me.edges) * 2, "i4")
    me.edges.foreach_get("vertices", a)
    return a.reshape(-1, 2)


def zapisz_punkty(me, P):
    me.vertices.foreach_set("co", np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).astype("f4").ravel())
    me.update()


# oczodoły: miękki wałeczek wokół oka, jak na wzorze
OKO_KIER, R_OKA = (0.68, 0.17, 1), 1.65
GLOWA = Vector((0, 13.9, 4.6))


def rzut_na(drz, z_punktu, kier):
    k = Vector(kier).normalized()
    p, n, *_ = drz.ray_cast(B(Vector(z_punktu) + k * 14), B(-k))
    return Vector((p.x, p.z, -p.y)), Vector((n.x, n.z, -n.y))


drzewo = BVHTree.FromObject(cialko, bpy.context.evaluated_depsgraph_get())
N = normalne(cialko.data)
OCZY = {}
for sg, zn in ((1, "L"), (-1, "P")):
    p, n = rzut_na(drzewo, GLOWA, (sg * OKO_KIER[0], OKO_KIER[1], OKO_KIER[2]))
    n = (n + Vector((sg * 0.35, 0.05, 1)) * 0.6).normalized()
    c = p - n * R_OKA * 0.62
    OCZY[zn] = (c, n)
    d = P - np.array(c)
    wzdluz = d @ np.array(n)
    odl = np.sqrt(np.maximum(0, (d * d).sum(1) - wzdluz ** 2))
    P += N * (0.24 * np.exp(-(((odl - R_OKA * 1.02) / 0.34) ** 2)) * (wzdluz > 0))[:, None]
zapisz_punkty(cialko.data, P)
N = normalne(cialko.data)

# miękkie cienie w zagłębieniach (Cycles), zapisane w punktach
warstwa = cialko.data.color_attributes.new("ao", "FLOAT_COLOR", "POINT")
cialko.data.color_attributes.active_color = warstwa
scena.render.engine = "CYCLES"
scena.cycles.samples = 48
scena.cycles.device = "CPU"
if scena.world is None:
    scena.world = bpy.data.worlds.new("w")
scena.world.light_settings.distance = 7
aktywny(cialko)
bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
ao = np.empty(len(P) * 4, "f4")
cialko.data.color_attributes["ao"].data.foreach_get("color", ao)
ao = ao.reshape(-1, 4)[:, 0].astype("f8")
kr = krawedzie(cialko.data)
st = np.bincount(kr.ravel(), minlength=len(P))
for _ in range(10):
    ao = 0.4 * ao + 0.6 * (np.bincount(kr[:, 0], ao[kr[:, 1]], len(P)) + np.bincount(kr[:, 1], ao[kr[:, 0]], len(P))) / st
ao = np.clip(ao / np.percentile(ao, 90), 0, 1)
cialko.data.color_attributes["ao"].data.foreach_set("color", np.repeat(ao[:, None], 4, 1).astype("f4").ravel())

# ── 3b. Dokładna rzeźba: gęsta kopia ciałka z pasemkami futerka i uśmiechem; trafia na zwykłą siatkę jako obrazek ──
rzezba = cialko.copy()
rzezba.data = cialko.data.copy()
rzezba.name = "rzezba"
scena.collection.objects.link(rzezba)
aktywny(rzezba)
g_ = rzezba.modifiers.new("gesto", "SUBSURF")
g_.levels = 2
bpy.ops.object.modifier_apply(modifier="gesto")
Q, QN = punkty(rzezba.data).astype("f8"), normalne(rzezba.data)
print("rzeźba, punkty:", len(Q))
kdt = cKDTree(Q)
wgl = np.zeros(len(Q))
los = np.random.default_rng(7)


def kierunek(p, n):
    """W którą stronę leży futerko: od noska do tyłu i w dół, na piersi w dół i do środka."""
    if p[2] > 3 and p[1] < 9.2:
        k = np.array([-0.25 * np.sign(p[0]), -1, 0.1])
    elif p[2] > 1.5:
        k = np.array([0.35 * np.sign(p[0]), -0.35, -1])
    else:
        k = np.array([0, -0.75, -0.75])
    k = k - n * (k @ n)
    return k / (np.linalg.norm(k) + 1e-9)


def pasemko(p, n, k, dl, szer, gleb):
    global wgl
    i = np.array(kdt.query_ball_point(p, dl * 0.6 + 0.4))
    if not len(i):
        return
    d = Q[i] - p
    b = np.cross(n, k)
    u, v, w = d @ k / (dl / 2), d @ b, d @ n
    t = np.clip(1 - u * u, 0, 1) ** 1.5 * (np.abs(w) < 0.9)
    wgl[i] += gleb * t * (0.55 * np.exp(-(((v - 1.9 * szer) / (1.5 * szer)) ** 2)) - np.exp(-((v / szer) ** 2)))


# kępki po kilka pasemek obok siebie, z gładkimi miejscami pomiędzy
moze = np.nonzero((Q[:, 1] > 3.2) & (Q[:, 2] < 6.6) & (QN[:, 1] > -0.75) & (Q[:, 0] > 0.2)
                  & ~((Q[:, 2] > 2) & (Q[:, 1] > 13.2)) & ~((Q[:, 1] > 15.8) & (np.abs(Q[:, 0]) > 2.6)) & (Q[:, 2] > -10.6))[0]
srodki = []
for i in los.permutation(moze):
    if all(np.linalg.norm(Q[i] - q) > 2.6 for q in srodki):
        srodki.append(Q[i])
    if len(srodki) > 80:
        break
for q in srodki:
    n = QN[kdt.query(q)[1]]
    k = kierunek(q, n)
    b = np.cross(n, k)
    ile = los.integers(3, 7)
    for j in range(ile):
        cel = q + b * (j - ile / 2) * 0.62 + k * los.uniform(-0.35, 0.35)
        m_ = kdt.query(cel)[1]
        for lustro in (1, -1):
            L = np.array([lustro, 1, 1])
            nn = QN[m_] * L
            kk = kierunek(Q[m_] * L, nn)
            pasemko(Q[m_] * L, nn, kk, los.uniform(1.9, 3.2), los.uniform(0.10, 0.14), los.uniform(0.03, 0.05))
# uśmiech: rowek pod noskiem i dwa łuki z podniesionymi kącikami
drz = BVHTree.FromObject(rzezba, bpy.context.evaluated_depsgraph_get())
NOS, NOS_N = rzut_na(drz, (0, 12.75, 6), (0, 0.02, 1))
usta = [rzut_na(drz, (0, yy, 6), (0, 0, 1))[0] for yy in np.linspace(NOS.y - 0.4, NOS.y - 1.25, 14)]
for sg in (1, -1):
    for t in np.linspace(0, 1, 60):
        usta.append(rzut_na(drz, (sg * 2.55 * t, NOS.y - 1.25 - 0.55 * math.sin(math.pi * min(1, t * 1.05)) + 0.75 * t ** 2.6, 6), (sg * 0.25 * t, 0, 1))[0])
usta = np.array([tuple(u) for u in usta])
du, iu = cKDTree(usta).query(Q)
konce = 1 - 0.55 * smooth(np.abs(usta[iu][:, 0]), 1.9, 2.55)
kreska = np.exp(-((du / (0.105 * konce)) ** 2))
wgl += -0.10 * kreska + 0.05 * np.exp(-(((du - 0.32) / 0.2) ** 2)) * konce
Q2 = Q + QN * wgl[:, None]
zapisz_punkty(rzezba.data, Q2)
aoq = np.empty(len(Q) * 4, "f4")
rzezba.data.color_attributes["ao"].data.foreach_get("color", aoq)
aoq = aoq.reshape(-1, 4)[:, 0].astype("f8")
kol = umaszczenie(Q, QN)
cien = (1 - 0.42 * (1 - aoq)) * (1 + np.clip(wgl * 1.5, -0.10, 0.04))
kol = kol * np.stack([cien ** 0.55, cien, cien ** 1.25], 1)
kol = mieszaj(kol, srgb(0x7A3B2E), 0.92 * smooth(kreska, 0.25, 0.7))
rzezba.data.color_attributes.remove(rzezba.data.color_attributes["ao"])
wk = rzezba.data.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
wk.data.foreach_set("color", np.concatenate([np.clip(kol, 0, 1), np.ones((len(Q), 1))], 1).astype("f4").ravel())
cialko.data.color_attributes.remove(cialko.data.color_attributes["ao"])
wk = cialko.data.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
wk.data.foreach_set("color", np.ones(len(P) * 4, "f4"))
cialko.data.color_attributes.active_color = wk
cialko.data.color_attributes.render_color_index = 0

swieci = bpy.data.materials.new("swieci")
swieci.use_nodes = True
w_ = swieci.node_tree
w_.nodes.clear()
at, em, ou = w_.nodes.new("ShaderNodeVertexColor"), w_.nodes.new("ShaderNodeEmission"), w_.nodes.new("ShaderNodeOutputMaterial")
at.layer_name = "Color"
w_.links.new(at.outputs[0], em.inputs[0])
w_.links.new(em.outputs[0], ou.inputs[0])
rzezba.data.materials.clear()
rzezba.data.materials.append(swieci)

aktywny(cialko)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
bpy.ops.object.mode_set(mode="OBJECT")
SKORA = bpy.data.materials.new("skora")
SKORA.use_nodes = True
sn = SKORA.node_tree
bsdf = next(n for n in sn.nodes if n.type == "BSDF_PRINCIPLED")
bsdf.inputs["Roughness"].default_value = 0.78
obrazki = {}
for nazwa in ("kolor", "rzezba"):
    im = bpy.data.images.new("skora-" + nazwa, 2048, 2048, is_data=nazwa == "rzezba")
    no = sn.nodes.new("ShaderNodeTexImage")
    no.image = im
    obrazki[nazwa] = no
cialko.data.materials.append(SKORA)
bpy.ops.object.select_all(action="DESELECT")
rzezba.select_set(True)
cialko.select_set(True)
bpy.context.view_layer.objects.active = cialko
scena.cycles.samples = 4
for nazwa, typ in (("kolor", "EMIT"), ("rzezba", "NORMAL")):
    sn.nodes.active = obrazki[nazwa]
    bpy.ops.object.bake(type=typ, use_selected_to_active=True, cage_extrusion=0.25, max_ray_distance=0.6, margin=8)
    obrazki[nazwa].image.pack()
nm = sn.nodes.new("ShaderNodeNormalMap")
sn.links.new(obrazki["kolor"].outputs[0], bsdf.inputs["Base Color"])
sn.links.new(obrazki["rzezba"].outputs[0], nm.inputs["Color"])
sn.links.new(nm.outputs[0], bsdf.inputs["Normal"])
bpy.data.objects.remove(rzezba)
x, y, z = P[:, 0], P[:, 1], P[:, 2]


def material(nazwa, szorstkosc, kolor=None):
    mat = bpy.data.materials.new(nazwa)
    mat.use_nodes = True
    w = mat.node_tree.nodes
    bsdf = next(n for n in w if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = szorstkosc
    if kolor is None:
        a = w.new("ShaderNodeVertexColor")
        a.layer_name = "Color"
        mat.node_tree.links.new(a.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = (*kolor, 1)
    return mat


OKO, POWIEKA = material("oko", 0.08), material("powieka", 0.78)

# ── 4. Oczy, powieki, nosek, uśmiech, wąsy: leżą na skórze (rzut na siatkę) ──
drzewo = BVHTree.FromObject(cialko, bpy.context.evaluated_depsgraph_get())


def na_skorze(z_punktu, kier):
    """Punkt skóry widziany z `z_punktu` w kierunku `kier`, licząc od zewnątrz (osie gry)."""
    k = Vector(kier).normalized()
    start = Vector(z_punktu) + k * 14
    p, n, *_ = drzewo.ray_cast(B(start), B(-k))
    return Vector((p.x, p.z, -p.y)), Vector((n.x, n.z, -n.y))


dodatki = []


def dodaj(nazwa, wierzch, sciany, barwy, mat, kosc):
    me = bpy.data.meshes.new(nazwa)
    me.from_pydata([B(p) for p in wierzch], [], sciany)
    me.materials.append(mat)
    w = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    w.data.foreach_set("color", np.concatenate([np.asarray(barwy, "f4"), np.ones((len(wierzch), 1), "f4")], 1).ravel())
    for p in me.polygons:
        p.use_smooth = True
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nazwa, me)
    scena.collection.objects.link(o)
    o.vertex_groups.new(name=kosc).add(range(len(wierzch)), 1, "REPLACE")
    dodatki.append(o)


def kula(nu, nv, od=0.0, do=math.pi):
    """Kula o biegunie w +z (przód): kąt od bieguna w zakresie od..do."""
    w = [(math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)) for i in range(nv + 1) for a in [od + (do - od) * i / nv] for b in [2 * math.pi * j / nu for j in range(nu)]]
    s = [(i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j) for i in range(nv) for j in range(nu)]
    return w, s


def baza(n):
    """Obrót, który kieruje +z na normalną, a +y zostawia możliwie w górę."""
    f = Vector(n).normalized()
    r = Vector((0, 1, 0)).cross(f).normalized()
    return Matrix((r, f.cross(r), f)).transposed()


for s, zn in ((1, "L"), (-1, "P")):
    c, n = OCZY[zn]
    M = baza(n)
    w, sc = kula(48, 40)
    barwy = []
    for v in w:
        kat = math.degrees(math.acos(max(-1, min(1, v[2]))))
        zrenica, brzeg = smooth(np.float64(kat), 27, 33), smooth(np.float64(kat), 52, 60)
        ciepla = srgb(0x5E2C12) + (srgb(0xB0692F) - srgb(0x5E2C12)) * float(smooth(np.float64(-v[1]), -0.3, 0.7))
        k = srgb(0x120A0A) * (1 - zrenica) + ciepla * zrenica
        barwy.append(k * (1 - brzeg) + srgb(0x1A0E0C) * brzeg)
    dodaj("oko" + zn, [c + M @ (Vector(v) * R_OKA) for v in w], sc, barwy, OKO, "glowa")
    # błyski w oku: dwa białe krążki tuż nad powierzchnią, zawsze po tej samej stronie
    for (bx, by, br) in ((-0.36, 0.42, 0.40), (0.34, -0.36, 0.17)):
        d = Vector((bx, by, math.sqrt(1 - bx * bx - by * by)))
        w2, s2 = kula(20, 5, 0, math.pi / 2)
        Mb = baza(d)
        dodaj("blysk", [c + M @ (d * R_OKA * 0.985 + Mb @ Vector((v[0] * br, v[1] * br, v[2] * 0.06))) for v in w2], s2, [[1, 1, 1]] * len(w2), material("blysk", 0.4, (1, 1, 1)) if "blysk" not in bpy.data.materials else bpy.data.materials["blysk"], "glowa")
    # powieka: połówka kuli nad okiem, obraca ją kość „powieka”; otwarta chowa się w główce
    w3, s3 = kula(40, 16, 0, math.pi / 2)
    M3 = M @ Matrix.Rotation(math.radians(-160), 3, "X")
    kf = srgb(0xF39A42)
    dodaj("powieka" + zn, [c + M3 @ (Vector(v) * (R_OKA * 1.055)) for v in w3], s3, [srgb(0x4A2015) if v[2] < 0.05 else kf for v in w3], POWIEKA, "powieka." + zn)

w, sc = kula(40, 28)
Mn = baza((NOS_N + Vector((0, 0.45, 1))).normalized())
nosek = [Vector((v[0] * 0.92 * (1 + 0.28 * v[1]), v[1] * 0.62, v[2] * 0.55)) for v in w]
dziurka = [math.exp(-(((abs(v[0]) - 0.52) / 0.17) ** 2 + ((v[1] + 0.28) / 0.15) ** 2)) * (v[2] > 0) for v in w]
nosek = [q * (1 - 0.16 * d) for q, d in zip(nosek, dziurka)]
dodaj("nosek", [NOS + Mn @ v for v in nosek], sc, [srgb(0xFF8FA3) * (1 - 0.72 * d) for d in dziurka], material("nosek", 0.42), "nosek")


def rurka(pkt, r, kolor, kosc, mat):
    """Cienka kreska z punktów; końce zwężone."""
    w, s, n = [], [], 8
    for i, q in enumerate(pkt):
        t = (Vector(pkt[min(i + 1, len(pkt) - 1)]) - Vector(pkt[max(i - 1, 0)])).normalized()
        a = t.cross(Vector((0.1, 0.2, 1))).normalized()
        b = t.cross(a)
        rr = r * (0.25 + 0.75 * math.sin(math.pi * min(1, max(0.0, 0.12 + 0.76 * i / (len(pkt) - 1)))))
        w += [Vector(q) + (a * math.cos(k * math.tau / n) + b * math.sin(k * math.tau / n)) * rr for k in range(n)]
    for i in range(len(pkt) - 1):
        s += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    dodaj("kreska", w, s, [kolor] * len(w), mat, kosc)


KRESKA = material("kreska", 0.7)


for s in (1, -1):
    for dy, kat in ((0.35, 13), (0, 1), (-0.35, -12)):
        q, nn = na_skorze((s * 1.6, NOS.y - 0.6 + dy, 6), (s * 0.25, 0, 1))
        k = Vector((s * math.cos(math.radians(kat)), math.sin(math.radians(kat)), -0.1))
        rurka([q + k * 4.6 * t + Vector((0, -0.55 * t * t, -1.6 * t * t)) for t in np.linspace(0, 1, 9)], 0.035, srgb(0xFFF1DC), "glowa", KRESKA)

# ── 5. Szkielet ──────────────────────────────────────────────────────────────
KOSCI = {  # nazwa: (początek, koniec, rodzic, czy rusza skórą)
    "root": ((0, 0, 0), (0, 0, 3), None, False),
    "miednica": ((0, 8.4, -7.6), (0, 9.4, -3.8), "root", True),
    "ledzwie": ((0, 9.4, -3.8), (0, 10.0, -0.6), "miednica", True),
    "piers": ((0, 10.0, -0.6), (0, 11.0, 2.3), "ledzwie", True),
    "szyja": ((0, 11.0, 2.3), (0, 12.4, 3.4), "piers", True),
    "glowa": ((0, 12.4, 3.4), (0, 13.4, 8.6), "szyja", True),
    "nosek": (tuple(NOS), tuple(NOS + Vector((0, 0, 1))), "glowa", False),
    "ogon": ((0, 6.5, -10.6), (0, 6.3, -13.0), "miednica", True),
}
for s, zn in ((1, "L"), (-1, "P")):
    c, n = OCZY[zn]
    KOSCI |= {
        "powieka." + zn: (tuple(c), tuple(c + n), "glowa", False),
        "ucho." + zn: ((s * 4.5, 16.3, 3.1), (s * 6.0, 20.0, 3.0), "glowa", True),
        "policzek." + zn: ((s * 3.0, 12.0, 5.0), (s * 5.8, 11.2, 6.2), "glowa", True),
        "lopatka." + zn: ((s * 2.2, 11.2, 0.6), (s * 3.4, 9.2, 2.6), "piers", True),
        "ramie." + zn: ((s * 3.4, 9.2, 2.6), (s * 3.9, 4.9, 1.5), "lopatka." + zn, True),
        "przedramie." + zn: ((s * 3.9, 4.9, 1.5), (s * 3.5, 1.3, 3.5), "ramie." + zn, True),
        "dlon." + zn: ((s * 3.5, 1.3, 3.5), (s * 3.5, 0.5, 5.6), "przedramie." + zn, True),
        "udo." + zn: ((s * 3.6, 8.2, -6.0), (s * 4.9, 4.0, -2.4), "miednica", True),
        "golen." + zn: ((s * 4.9, 4.0, -2.4), (s * 4.9, 1.4, -6.2), "udo." + zn, True),
        "stopa." + zn: ((s * 4.9, 1.4, -6.2), (s * 5.05, 0.6, -3.0), "golen." + zn, True),
        "palce." + zn: ((s * 5.05, 0.6, -3.0), (s * 5.05, 0.45, -1.6), "stopa." + zn, True),
        "cel_dlon." + zn: ((s * 3.5, 1.3, 3.5), (s * 3.5, 0.5, 5.6), "root", False),
        "cel_stopa." + zn: ((s * 4.9, 1.4, -6.2), (s * 5.05, 0.6, -3.0), "root", False),
    }
arm = bpy.data.objects.new("szkielet", bpy.data.armatures.new("szkielet"))
scena.collection.objects.link(arm)
aktywny(arm)
bpy.ops.object.mode_set(mode="EDIT")
for nazwa, (a, b, rodzic, skora) in KOSCI.items():
    e = arm.data.edit_bones.new(nazwa)
    e.head, e.tail, e.use_deform = B(a), B(b), skora
    if rodzic:
        e.parent = arm.data.edit_bones[rodzic]
bpy.ops.object.mode_set(mode="OBJECT")

# wagi skóry: Blender rozprowadza je jak ciepło od kości
bpy.ops.object.select_all(action="DESELECT")
cialko.select_set(True)
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
grupy = {g.index: g.name for g in cialko.vertex_groups}
W = {n: np.zeros(len(P)) for n in grupy.values()}
for v in cialko.data.vertices:
    for g in v.groups:
        W[grupy[g.group]][v.index] = g.weight
bez = sum(W.values()) < 1e-4
print("punkty bez wagi:", int(bez.sum()))
# buzia ma być sztywna (oczy i uśmiech nie mogą pływać po skórze), policzki i uszy tylko lekko sprężynują
buzia = smooth(z + (y - 12) * 0.35, 4.4, 7.0) * smooth(y, 8.6, 10.2)
W["glowa"] = np.maximum(W["glowa"], 1e-3)
for zn in "LP":
    s = 1 if zn == "L" else -1
    W["policzek." + zn] = 0.75 * np.exp(-(((x * s - 6.2) / 2.3) ** 2 + ((y - 11.0) / 2.2) ** 2 + ((z - 5.2) / 2.8) ** 2)) * (x * s > 0)
reszta = [n for n in W if n not in ("glowa", "policzek.L", "policzek.P")]
for n in reszta:
    W[n] *= 1 - buzia
# grzbiet: szerokie, zachodzące na siebie przejścia między stawami, żeby zginał się w łuk, a nie łamał
KREG = ["miednica", "ledzwie", "piers", "szyja", "glowa"]
os_z = z + (y - 9) * 0.30 * smooth(z, -1, 3)  # przy karku granice pochylone jak szyja
kreg, zostalo = {}, np.ones(len(P))
for n, (od, do) in zip(KREG[:-1], ((-8.0, 0.6), (-4.0, 2.8), (-0.4, 5.0), (1.6, 6.2))):
    kreg[n] = zostalo * (1 - smooth(os_z, od, do))
    zostalo = zostalo - kreg[n]
kreg["glowa"] = zostalo
wgl = buzia  # buzia sztywno z główką
for n in KREG:
    kreg[n] = kreg[n] * (1 - wgl) + (wgl if n == "glowa" else 0)
KONCZYNY = [n for n in reszta if n not in KREG]
for zn in "LP":
    W["lopatka." + zn] *= 0.6
    # uniesione ramię i udo nie mogą ciągnąć za sobą pleców
    W["ramie." + zn] *= (1 - smooth(y, 8.6, 11.0)) * smooth(np.abs(x), 1.2, 3.0)
    W["udo." + zn] *= (1 - smooth(y, 8.6, 11.5)) * smooth(np.abs(x), 1.0, 2.8)
suma = sum(W[n] for n in KREG) + sum(W[n] for n in KONCZYNY)
for n in KONCZYNY:
    W[n] = W[n] / suma
mieksze = 0.92 * smooth(y, 2.4, 4.5)
for _ in range(110):
    for n in KONCZYNY:
        a = W[n]
        W[n] = a + (((np.bincount(kr[:, 0], a[kr[:, 1]], len(P)) + np.bincount(kr[:, 1], a[kr[:, 0]], len(P))) / st) - a) * mieksze * (1 - buzia)
wolne = np.clip(1 - W["policzek.L"] - W["policzek.P"], 0, 1)
kon = sum(W[n] for n in KONCZYNY)
for n in KONCZYNY:
    W[n] = W[n] * wolne
for n in KREG:
    W[n] = kreg[n] * np.clip(1 - kon, 0, 1) * wolne
# najwyżej 4 kości na punkt (tyle liczy karta graficzna); odejmujemy piątą wagę, więc nic nie przeskakuje
nazwy = list(W)
A = np.stack([W[n] for n in nazwy], 1)
prog = np.sort(A, 1)[:, -5][:, None]
A = np.maximum(A - prog, 0)
A /= A.sum(1, keepdims=True)
cialko.vertex_groups.clear()
for j, n in enumerate(nazwy):
    vg = cialko.vertex_groups.new(name=n)
    for i in np.nonzero(A[:, j] > 1e-3)[0]:
        vg.add([int(i)], float(A[i, j]), "REPLACE")

# oczy, nosek itd. dołączone do tej samej siatki
bpy.ops.object.select_all(action="DESELECT")
for o in dodatki:
    o.select_set(True)
cialko.select_set(True)
bpy.context.view_layer.objects.active = cialko
bpy.ops.object.join()

aktywny(arm)
bpy.ops.object.mode_set(mode="POSE")
PB = arm.pose.bones
for b in PB:
    b.rotation_mode = "QUATERNION"
for zn in "LP":
    for koniec, cel in (("przedramie.", "cel_dlon."), ("golen.", "cel_stopa.")):
        k = PB[koniec + zn].constraints.new("IK")
        k.target, k.subtarget, k.chain_count, k.iterations = arm, cel + zn, 2, 200
    for koniec, cel in (("dlon.", "cel_dlon."), ("stopa.", "cel_stopa.")):
        k = PB[koniec + zn].constraints.new("COPY_ROTATION")
        k.target, k.subtarget = arm, cel + zn

# ── 6. Ruchy ─────────────────────────────────────────────────────────────────
OSIE = {"x": B((1, 0, 0)), "y": B((0, 1, 0)), "z": B((0, 0, 1))}


def obrot(**k):
    """Obrót w stopniach wokół osi gry: x = pochylenie w dół, y = w bok, z = przechył."""
    q = Quaternion()
    for os in ("y", "x", "z"):
        if k.get(os):
            q = q @ Quaternion(OSIE[os], math.radians(k[os]))
    return q


def ustaw(kosc, klatka, obr=None, przes=None, skala=None):
    b = PB[kosc]
    R = b.bone.matrix_local.to_quaternion()
    if obr is not None:
        b.rotation_quaternion = R.inverted() @ obr @ R
        b.keyframe_insert("rotation_quaternion", frame=klatka)
    if przes is not None:
        b.location = R.inverted() @ B(przes)
        b.keyframe_insert("location", frame=klatka)
    if skala is not None:
        b.scale = skala
        b.keyframe_insert("scale", frame=klatka)


def stopa(cel, klatka, przes, pochyl, palec, piety):
    """Stawia łapkę; przy odbiciu obraca się na palcach (`palec`), nie wokół kostki."""
    q = obrot(x=pochyl)
    d = B(piety) - B(palec)
    v = q @ d - d
    ustaw(cel, klatka, q, (przes[0] + v.x, przes[1] + v.z, przes[2] - v.y))


def nowy_ruch(nazwa, klatek):
    arm.animation_data_create()
    a = bpy.data.actions.new(nazwa)
    arm.animation_data.action = a
    a.use_fake_user = True
    for b in PB:
        b.location, b.rotation_quaternion, b.scale = (0, 0, 0), (1, 0, 0, 0), (1, 1, 1)
        for co in ("location", "rotation_quaternion", "scale"):
            b.keyframe_insert(co, frame=0)
    return a


# Chód: cztery takty (tylna, przednia z tej samej strony, druga tylna, druga przednia), łapka stoi 64% czasu.
CYKL, KROK, STOI = 24, 9.2, 0.64
FAZA = {"cel_stopa.L": 0.0, "cel_dlon.L": 0.25, "cel_stopa.P": 0.5, "cel_dlon.P": 0.75}


def lagodnie(t):
    return t * t * (3 - 2 * t)


chod = nowy_ruch("chod", CYKL)
for f in range(CYKL + 1):
    p = f / CYKL
    fala = lambda przes=0.0, razy=1: math.sin(math.tau * razy * (p + przes))
    for cel, przes in FAZA.items():
        t = (p + 1 - przes) % 1
        tyl = "stopa" in cel
        s = 1 if cel.endswith("L") else -1
        zasieg = KROK * STOI
        if t < STOI:  # stoi: jedzie do tyłu dokładnie tak szybko, jak chomik idzie
            u = t / STOI
            dz, dy = zasieg * (0.5 - u), 0
            pochyl = (38 if tyl else 26) * max(0, (u - 0.68) / 0.32) ** 1.6
        else:  # w powietrzu: odrywa się od palców, zgina i miękko sięga do przodu
            u = (t - STOI) / (1 - STOI)
            dz = zasieg * (-0.5 + lagodnie(u))
            dy = (1.7 if tyl else 2.1) * math.sin(math.pi * u ** 0.85)
            pochyl = (38 if tyl else 26) * (1 - lagodnie(min(1, u * 1.5))) + (30 if not tyl else 8) * math.sin(math.pi * u) - 12 * max(0, (u - 0.6) / 0.4) * (1 - max(0, (u - 0.85) / 0.15))
        palec, pieta = ((s * 5.05, 0.45, -2.2), (s * 4.9, 1.4, -6.2)) if tyl else ((s * 3.5, 0.4, 5.0), (s * 3.5, 1.3, 3.5))
        stopa(cel, f, (-s * 0.55, dy, dz + (0.6 if tyl else 0.2)), pochyl, palec, pieta)
        if tyl:
            ustaw("palce." + cel[-1], f, obrot(x=-min(pochyl, 38) * (1 if t < STOI else 0.35)))
    # miednica idzie za tylnymi łapkami, pierś za przednimi, więc grzbiet faluje na boki
    bieg = lambda faza: math.cos(math.tau * (p - faza) - 0.35)  # +1, gdy łapka z tej fazy sięga najdalej w przód
    mied, klat = -8.5 * bieg(0.0), -7.5 * bieg(0.25)
    ustaw("miednica", f, obrot(y=mied, z=4.5 * fala(0.08), x=1.3 * fala(0.1, 2)), (0.55 * fala(0.2), -0.25 + 0.32 * fala(0.12, 2), 0.18 * fala(0.3, 2)))
    ustaw("ledzwie", f, obrot(y=(klat - mied) * 0.5, z=-3.2 * fala(0.08), x=-1.6 * fala(0.16, 2)))
    ustaw("piers", f, obrot(y=(klat - mied) * 0.5, z=-1.3 * fala(0.08) + 3.0 * fala(-0.17), x=1.4 * fala(0.2, 2)))
    ustaw("szyja", f, obrot(y=-klat * 0.45, z=-1.6 * fala(-0.17), x=-1.6 * fala(0.24, 2)))
    ustaw("glowa", f, obrot(y=-klat * 0.4 + 1.2 * fala(0.1), z=-1.0 * fala(-0.12), x=2.4 * fala(0.3, 2)))
    ustaw("nosek", f, None, (0, 0.05 * fala(0, 4), 0), (1 + 0.05 * fala(0, 4), 1, 1 - 0.05 * fala(0, 4)))
    ustaw("ogon", f, obrot(y=16 * fala(0.02), x=5 * fala(0.2, 2)))
    for s, zn in ((1, "L"), (-1, "P")):
        ustaw("lopatka." + zn, f, obrot(x=-9 * math.cos(math.tau * (p - FAZA["cel_dlon." + zn]) - 0.35)), (0, 0.22 * math.cos(math.tau * (p - FAZA["cel_dlon." + zn] - 0.35)), 0))
        ustaw("ucho." + zn, f, obrot(x=5.5 * fala(0.42, 2), z=s * 2.5 * fala(0.48, 2)))  # uszka i policzki spóźniają się za główką
        ustaw("policzek." + zn, f, None, (s * 0.06 * fala(0.45, 2), 0.2 * fala(0.42, 2), 0))

# Słupek: przystaje, węszy, staje na tylnych łapkach, rozgląda się, mruga i wraca na cztery łapki.
def krzywa(klucze):
    ts = [k[0] for k in klucze]
    vs = np.array([np.atleast_1d(k[1]) for k in klucze], float)

    def f(t):
        i = max(0, min(len(ts) - 2, int(np.searchsorted(ts, t, "right")) - 1))
        u = min(1, max(0, (t - ts[i]) / (ts[i + 1] - ts[i])))
        u = u * u * u * (u * (6 * u - 15) + 10)
        w = vs[i] + (vs[i + 1] - vs[i]) * u
        return w if len(w) > 1 else float(w[0])

    return f


CZAS = 8.0
slup = krzywa([(0, 0), (0.9, 0), (1.12, -0.07), (1.7, 1.04), (1.95, 0.985), (2.2, 1), (6.5, 1), (6.7, 1.02), (7.3, -0.04), (7.6, 0), (8, 0)])
patrzy = krzywa([(0, 0), (0.25, 10), (0.55, 10), (0.85, 0), (2.4, 0), (2.62, 28), (3.15, 28), (3.4, -26), (3.95, -26), (4.25, 0), (8, 0)])
glowa_x = krzywa([(0, 0), (0.25, -7), (0.7, -4), (1.0, 4), (1.6, -6), (2.1, 0), (2.4, 14), (4.0, 14), (4.5, 1), (6.1, 1), (6.6, 10), (7.2, -3), (7.6, 0), (8, 0)])
siega = {"L": krzywa([(0, 0), (4.2, 0), (4.6, 1), (5.0, 0.95), (5.35, 0.35), (5.75, 0.9), (6.3, 0), (8, 0)]), "P": krzywa([(0, 0), (4.35, 0), (4.8, 0.4), (5.0, 0.4), (5.35, 1), (5.65, 0.95), (6.25, 0), (8, 0)])}
mruga = lambda t: max(0.0, *(1 - abs(t - m) / 0.1 for m in (0.62, 2.5, 3.28, 3.47, 6.5)))
KLATEK = round(CZAS * KLATKI)
ruch2 = nowy_ruch("slupek", KLATEK)
for f in range(KLATEK + 1):
    t = f / KLATKI
    a, o = slup(t), patrzy(t)
    oddech = math.sin(math.tau * t / 1.0)
    wech = math.sin(math.tau * t * 5) * (0.5 + 0.5 * math.sin(math.tau * t / 3 + 0.6))
    sp = slup(max(0, t - 0.09))  # opóźnienie dla uszu, policzków i łapek
    pol = max(0, min(1, a))
    sL, sP = siega["L"](t), siega["P"](t)
    si = max(sL, sP)
    ustaw("miednica", f, obrot(x=-56 * a, y=o * 0.06), (0, -4.0 * a - 0.12 * oddech * (1 - pol), 1.3 * a))
    ustaw("ledzwie", f, obrot(x=-11 * a - 3 * si, y=o * 0.1), None, (1 + 0.012 * oddech, 1, 1 + 0.012 * oddech))
    ustaw("piers", f, obrot(x=-6 * a - 4 * si, y=o * 0.12, z=5 * (sL - sP)), None, (1 + 0.018 * oddech, 1, 1 + 0.018 * oddech))
    ustaw("szyja", f, obrot(x=16 * a, y=o * 0.3))
    ustaw("glowa", f, obrot(x=30 * a + glowa_x(t) + 1.2 * wech, y=o * 0.55, z=-o * 0.16))
    ustaw("nosek", f, None, (0, 0.09 * wech, 0), (1 + 0.07 * wech, 1, 1 - 0.07 * wech))
    ustaw("ogon", f, obrot(x=62 * a, y=6 * math.sin(t * 5)))
    m = lagodnie(min(1, mruga(t)))
    for s, zn in ((1, "L"), (-1, "P")):
        c, n = OCZY[zn]
        ustaw("powieka." + zn, f, Quaternion(B(baza(n) @ Vector((1, 0, 0))), math.radians(166 * m)))
        ustaw("ucho." + zn, f, obrot(x=16 * (sp - a) + 2.5 * wech, z=s * (10 * (a - sp) + 1.5 * math.sin(t * 3 + s))))
        ustaw("policzek." + zn, f, None, (0, 1.6 * (sp - a) + 0.04 * wech, 0))
        # tylne łapki stoją, przednie składa na brzuszku
        stopa("cel_stopa." + zn, f, (s * 0.45 * pol, 0, 1.6 * pol), 0, (s * 5.05, 0.45, -2.2), (s * 4.9, 1.4, -6.2))
        gora = max(0, min(1.05, sp))
        luk = math.sin(math.pi * min(1, gora))
        g2 = siega[zn](max(0, t - 0.03))
        ustaw("cel_dlon." + zn, f, obrot(x=-52 * gora - 26 * g2, y=-s * 14 * gora), (-s * (0.7 * gora - 0.5 * g2), 12.0 * gora + 6.8 * g2 + 0.12 * oddech * gora, 0.2 * gora - 2.2 * g2 + 2.2 * luk))

for a in (chod, ruch2):
    s = arm.animation_data.nla_tracks.new()
    s.name = a.name
    s.strips.new(a.name, 0, a)
arm.animation_data.action = None
bpy.ops.object.mode_set(mode="OBJECT")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=str(TU / "chomik.glb"), export_format="GLB", export_yup=True, export_animations=True,
    export_animation_mode="NLA_TRACKS", export_force_sampling=True, export_def_bones=False, export_optimize_animation_size=True,
    export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=True, export_image_format="WEBP", export_image_quality=88, export_tangents=False, export_materials="EXPORT", export_skins=True,
)
if "--blend" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath="/tmp/chomik.blend")
print("zapisano", (TU / "chomik.glb").stat().st_size // 1024, "KB")
