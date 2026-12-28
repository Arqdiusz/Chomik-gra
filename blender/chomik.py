"""Próba: chomik zbudowany w Blenderze (ciałko, szkielet, ruchy) i zapisany do blender/chomik.glb.

Uruchomienie:  pip install bpy numpy   (Python 3.13)   →   python3 blender/chomik.py
Osie jak w grze: x = bok, y = góra, z = przód, ziemia y = 0, chomik ma ok. 20 wysokości.
"""
import math
import sys
from pathlib import Path

import bpy  # musi być pierwszy, bo dopiero on udostępnia bmesh
import bmesh
import numpy as np
from mathutils import Matrix, Quaternion, Vector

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


# tułów: jedna linia grzbietu od karku po okrągłą pupę
owal((0, 8.5, -7.4), (7.3, 6.7, 7.0))
owal((0, 6.8, -8.4), (6.2, 4.4, 5.6))
owal((0, 8.4, -2.0), (6.9, 6.3, 7.2))
owal((0, 8.8, -4.9), (7.0, 6.5, 6.0))
owal((0, 8.9, 0.6), (6.3, 6.4, 6.0))
owal((0, 8.7, 3.2), (5.8, 6.5, 5.6))
owal((0, 10.6, 2.6), (5.3, 5.0, 5.4))
owal((0, 11.2, 4.2), (5.1, 4.8, 5.0))
owal((0, 8.9, 6.6), (4.2, 3.9, 3.9))  # gładkie przejście pyszczka w pierś
# główka
owal((0, 13.9, 8.2), (6.2, 5.5, 5.4))
owal((0, 12.4, 12.0), (2.9, 2.4, 2.9))
owal((0, 10.3, 11.9), (2.2, 1.3, 2.2))
for s in (1, -1):
    owal((s * 3.7, 11.3, 8.9), (3.5, 3.1, 3.6))
    owal((s * 1.0, 11.35, 13.5), (1.45, 1.2, 1.35))
    owal((s * 4.7, 18.3, 6.4), (2.5, 2.7, 0.95), (-8, s * 26, s * -24), 0.95)
    # przednia łapka
    owal((s * 3.8, 7.6, 4.4), (2.6, 3.4, 2.9))
    walek((s * 4.0, 7.0, 4.5), (s * 4.15, 4.1, 3.5), 2.1, 1.65)
    walek((s * 4.15, 4.1, 3.5), (s * 3.75, 1.4, 5.2), 1.6, 1.05)
    owal((s * 3.7, 0.85, 5.9), (1.2, 0.8, 1.35))
    for i, (dx, dz) in enumerate(((-1.12, 6.9), (-0.39, 7.55), (0.42, 7.55), (1.15, 6.85))):
        walek((s * (3.7 + dx * 0.8), 0.72, 6.2), (s * (3.7 + dx * 1.12), 0.5, dz), 0.4, 0.34, 5)
    # tylna łapka
    owal((s * 4.6, 5.8, -7.0), (3.2, 4.5, 4.9), (18, 0, 0))
    walek((s * 5.2, 4.1, -4.2), (s * 5.3, 1.7, -7.8), 1.9, 1.2)
    walek((s * 5.3, 1.0, -7.8), (s * 5.4, 0.8, -4.6), 0.95, 1.1)
    for i, (dx, dz) in enumerate(((-1.2, -3.35), (-0.42, -2.6), (0.42, -2.6), (1.2, -3.35))):
        walek((s * (5.4 + dx * 0.85), 0.72, -4.3), (s * (5.4 + dx * 1.15), 0.5, dz), 0.42, 0.36, 5)
# loczki i ogonek
walek((0.0, 18.8, 7.6), (0.5, 20.4, 8.6), 0.75, 0.3, 7)
walek((0.5, 18.8, 8.2), (1.9, 19.8, 9.3), 0.65, 0.28, 7)
walek((0, 7.4, -13.6), (0, 8.2, -15.2), 1.2, 0.95, 5)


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
    lapki = 1 - smooth(y, 1.3, 2.6)
    uszy = smooth(np.hypot(np.hypot(x - 4.7, y - 18.6), z - 6.4), 3.4, 2.4)
    czub = smooth(y, 18.9, 19.5) * (x < 2.6)
    return np.clip(1 - 0.93 * np.maximum(np.maximum(lapki, uszy), czub), 0, 1)


m = maska()
P0 = punkty(cialko.data)
tulow = smooth(P0[:, 1], 4.5, 7) * np.maximum(1 - smooth(P0[:, 2], 5.5, 8.5), (1 - smooth(P0[:, 2], 8.5, 11)) * (1 - smooth(P0[:, 1], 8.6, 10))) * smooth(P0[:, 2], -13.4, -11.5) * (1 - smooth(P0[:, 1], 14, 15.5))
wygladz(tulow, 260, (0.6, 0.0))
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


cialko.data.calc_loop_triangles()
N = np.empty(len(P) * 3, "f4")
cialko.data.vertices.foreach_get("normal", N)
N = N.reshape(-1, 3)
N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1)
x, y, z, bok = P[:, 0], P[:, 1], P[:, 2], np.abs(P[:, 0])
jeden = np.ones(len(P))
granica = 5.7 + 0.5 * np.sin(z * 0.75 + 0.6) + 2.4 * smooth(z, 2, 6) + 3.2 * smooth(z, 4.6, 7.4)
kol = mieszaj(jeden[:, None] * FUTRO, GRZBIET, smooth(y, 8.5, 14) * 0.85 * (1 - 0.5 * smooth(z, 4, 9)))
biale = np.maximum(smooth(granica - y, -0.6, 0.6), smooth(6.8 - y, -0.5, 0.6) * smooth(z, 0, 2))
kol = mieszaj(kol, BIEL, biale)
glowka = smooth(z + (y - 12) * 0.35, 3.6, 6.4) * smooth(y, 8.2, 9.6)
gy, gz = y - 13.2, z - 8.4
g = mieszaj(jeden[:, None] * FUTRO, GRZBIET, 0.85 * smooth(gy, 0.6, 4.8) * (1 - 0.35 * smooth(gz, 1.5, 4)))
szer = 0.4 + 1.7 * (1 - smooth(gy, -0.4, 5.2))
strzalka = smooth(szer - bok, -0.3, 0.3) * smooth(gz, -1.2, 0.8) * (1 - smooth(gy, 4.9, 5.9))
linia = -1.05 + 0.8 * np.exp(-(((bok - 5.2) / 1.7) ** 2)) + 2.3 * smooth(gz, 3.0, 4.6) - 3.2 * smooth(-gz, 0.6, 4.2)
g = mieszaj(g, BIEL, np.maximum(strzalka, smooth(linia - gy, -0.3, 0.35) * smooth(gz, -4.6, -2.2)))
g = mieszaj(g, KROPKA, 0.75 * smooth(1.3 - np.hypot((bok - 5.0) / 1.15, (gy + 1.75) / 0.9), 0, 0.8) * smooth(gz, 0, 1.4))
kol = mieszaj(kol, g, glowka)
# uszka różowe w środku, łapki i ogonek różowe
ucho = smooth(np.hypot(np.hypot(bok - 4.75, y - 18.6), z - 6.6), 2.35, 1.7) * smooth(N[:, 2], 0.15, 0.55)
kol = mieszaj(kol, ROZ, ucho)
kol = mieszaj(kol, ROZ, smooth(1.75 - y, -0.25, 0.3) * smooth(bok, 1.6, 2.2) * np.maximum(smooth(z, 3.6, 4.2), smooth(bok, 3.4, 3.9)))
kol = mieszaj(kol, mieszaj(ROZ[None], BIEL, np.array([0.4])), smooth(-14.3 - z, 0, 0.5) * smooth(1.9 - np.hypot(x, y - 8.0), 0, 0.5))

warstwa = cialko.data.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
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
warstwa.data.foreach_get("color", ao)
ao = ao.reshape(-1, 4)[:, 0].astype("f8")
kr = np.empty(len(cialko.data.edges) * 2, "i4")
cialko.data.edges.foreach_get("vertices", kr)
kr = kr.reshape(-1, 2)
st = np.bincount(kr.ravel(), minlength=len(P))
for _ in range(12):
    ao = 0.4 * ao + 0.6 * (np.bincount(kr[:, 0], ao[kr[:, 1]], len(P)) + np.bincount(kr[:, 1], ao[kr[:, 0]], len(P))) / st
cien = 1 - 0.45 * (1 - np.clip(ao / np.percentile(ao, 90), 0, 1))
# cień na futerku jest cieplejszy, nie szary
kol = kol * np.stack([cien ** 0.6, cien, cien ** 1.25], 1)
warstwa.data.foreach_set("color", np.concatenate([kol, jeden[:, None]], 1).astype("f4").ravel())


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


SKORA, OKO = material("skora", 0.78), material("oko", 0.08)
cialko.data.materials.append(SKORA)

# ── 4. Oczy, powieki, nosek, uśmiech, wąsy: leżą na skórze (rzut na siatkę) ──
from mathutils.bvhtree import BVHTree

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


GLOWA = Vector((0, 13.6, 7.6))
R_OKA = 1.74
OCZY = {}
for s, zn in ((1, "L"), (-1, "P")):
    p, n = na_skorze(GLOWA, (s * 0.6, 0.12, 1))
    n = (n + Vector((s * 0.25, 0.05, 1)) * 0.6).normalized()
    M, c = baza(n), p - n * R_OKA * 0.52
    OCZY[zn] = (c, n)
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
    dodaj("powieka" + zn, [c + M3 @ (Vector(v) * (R_OKA * 1.03)) for v in w3], s3, [srgb(0x4A2015) if v[2] < 0.05 else kf for v in w3], SKORA, "powieka." + zn)

p, n = na_skorze((0, 12.6, 9), (0, 0.02, 1))
NOS = p
w, sc = kula(32, 20)
Mn = baza((n + Vector((0, 0.35, 1))).normalized())
nosek = [Vector((v[0] * 0.98 * (1 + 0.22 * v[1]), v[1] * 0.66, v[2] * 0.6)) for v in w]
dodaj("nosek", [p + Mn @ v for v in nosek], sc, [srgb(0xFF8FA3) * (1 if v[1] > -0.5 else 0.86) for v in w], material("nosek", 0.42), "nosek")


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


BRAZ = srgb(0x7A3B2E)
KRESKA = material("kreska", 0.7)


def rzut(px, py):
    q, nn = na_skorze((px, py, 9), (0, 0, 1))
    return q + nn * 0.02


rurka([rzut(0, yy) for yy in np.linspace(NOS.y - 0.5, NOS.y - 1.35, 8)], 0.085, BRAZ, "glowa", KRESKA)
for s in (1, -1):
    rurka([rzut(s * 2.15 * t, NOS.y - 1.35 - 0.55 * math.sin(math.pi * min(1, t * 1.05)) + 0.42 * t ** 3) for t in np.linspace(0, 1, 18)], 0.095, BRAZ, "glowa", KRESKA)
    for i, (dy, kat) in enumerate(((0.35, 14), (0, 2), (-0.35, -10))):
        q, nn = na_skorze((s * 1.55, NOS.y - 0.55 + dy, 9), (s * 0.25, 0, 1))
        k = Vector((s * math.cos(math.radians(kat)), math.sin(math.radians(kat)), 0.1))
        rurka([q + k * 4.6 * t + Vector((0, -0.55 * t * t, -1.6 * t * t)) for t in np.linspace(0, 1, 9)], 0.035, srgb(0xFFF1DC), "glowa", KRESKA)

# ── 5. Szkielet ──────────────────────────────────────────────────────────────
KOSCI = {  # nazwa: (początek, koniec, rodzic, czy rusza skórą)
    "root": ((0, 0, 0), (0, 0, 3), None, False),
    "miednica": ((0, 8.0, -7.6), (0, 8.4, -3.6), "root", True),
    "ledzwie": ((0, 8.4, -3.6), (0, 8.9, 0.6), "miednica", True),
    "piers": ((0, 8.9, 0.6), (0, 10.0, 4.8), "ledzwie", True),
    "szyja": ((0, 10.0, 4.8), (0, 12.2, 7.0), "piers", True),
    "glowa": ((0, 12.2, 7.0), (0, 13.6, 12.0), "szyja", True),
    "nosek": (tuple(NOS), tuple(NOS + Vector((0, 0, 1))), "glowa", False),
    "ogon": ((0, 7.4, -13.4), (0, 8.4, -15.6), "miednica", True),
}
for s, zn in ((1, "L"), (-1, "P")):
    c, n = OCZY[zn]
    KOSCI |= {
        "powieka." + zn: (tuple(c), tuple(c + n), "glowa", False),
        "ucho." + zn: ((s * 4.1, 16.9, 6.3), (s * 5.4, 20.6, 6.5), "glowa", True),
        "policzek." + zn: ((s * 3.0, 11.6, 8.6), (s * 5.6, 10.8, 10.2), "glowa", True),
        "lopatka." + zn: ((s * 2.8, 10.0, 3.6), (s * 3.9, 7.2, 4.5), "piers", True),
        "ramie." + zn: ((s * 3.9, 7.2, 4.5), (s * 4.15, 4.0, 3.3), "lopatka." + zn, True),
        "przedramie." + zn: ((s * 4.15, 4.0, 3.3), (s * 3.75, 1.35, 5.2), "ramie." + zn, True),
        "dlon." + zn: ((s * 3.75, 1.35, 5.2), (s * 3.7, 0.5, 7.2), "przedramie." + zn, True),
        "udo." + zn: ((s * 4.2, 7.2, -8.0), (s * 5.2, 4.1, -3.9), "miednica", True),
        "golen." + zn: ((s * 5.2, 4.1, -3.9), (s * 5.3, 1.5, -7.9), "udo." + zn, True),
        "stopa." + zn: ((s * 5.3, 1.5, -7.9), (s * 5.4, 0.6, -4.3), "golen." + zn, True),
        "palce." + zn: ((s * 5.4, 0.6, -4.3), (s * 5.4, 0.45, -2.7), "stopa." + zn, True),
        "cel_dlon." + zn: ((s * 3.75, 1.35, 5.2), (s * 3.7, 0.5, 7.2), "root", False),
        "cel_stopa." + zn: ((s * 5.3, 1.5, -7.9), (s * 5.4, 0.6, -4.3), "root", False),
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
buzia = smooth(z + (y - 12) * 0.35, 8.2, 11.0) * smooth(y, 8.6, 10.2)
W["glowa"] = np.maximum(W["glowa"], 1e-3)
for zn in "LP":
    s = 1 if zn == "L" else -1
    W["policzek." + zn] = 0.75 * np.exp(-(((x * s - 5.4) / 2.2) ** 2 + ((y - 10.9) / 2.2) ** 2 + ((z - 9.4) / 2.6) ** 2)) * (x * s > 0)
reszta = [n for n in W if n not in ("glowa", "policzek.L", "policzek.P")]
for n in reszta:
    W[n] *= 1 - buzia
# grzbiet: szerokie, zachodzące na siebie przejścia między stawami, żeby zginał się w łuk, a nie łamał
KREG = ["miednica", "ledzwie", "piers", "szyja", "glowa"]
os_z = z + (y - 9) * 0.30 * smooth(z, 0, 5)  # przy karku granice pochylone jak szyja
kreg, zostalo = {}, np.ones(len(P))
for n, (od, do) in zip(KREG[:-1], ((-9.6, 1.4), (-4.4, 4.6), (1.2, 7.4), (4.4, 9.4))):
    kreg[n] = zostalo * (1 - smooth(os_z, od, do))
    zostalo = zostalo - kreg[n]
kreg["glowa"] = zostalo
wgl = buzia  # buzia sztywno z główką
for n in KREG:
    kreg[n] = kreg[n] * (1 - wgl) + (wgl if n == "glowa" else 0)
KONCZYNY = [n for n in reszta if n not in KREG]
for zn in "LP":
    W["lopatka." + zn] *= 0.6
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
CYKL, KROK, STOI = 24, 11.2, 0.64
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
        palec, pieta = ((s * 5.4, 0.45, -3.4), (s * 5.3, 1.5, -7.9)) if tyl else ((s * 3.7, 0.4, 6.7), (s * 3.75, 1.35, 5.2))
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


CZAS = 6.0
slup = krzywa([(0, 0), (0.9, 0), (1.12, -0.10), (1.62, 1.06), (1.85, 0.98), (2.05, 1), (4.7, 1), (4.95, 1.04), (5.45, -0.05), (5.7, 0), (6, 0)])
patrzy = krzywa([(0, 0), (0.25, 10), (0.55, 10), (0.85, 0), (2.4, 0), (2.62, 30), (3.2, 30), (3.45, -28), (4.0, -28), (4.3, 0), (6, 0)])
glowa_x = krzywa([(0, 0), (0.25, -7), (0.7, -4), (1.0, 4), (1.6, -6), (2.0, 0), (4.4, 0), (4.7, 9), (5.3, -4), (5.7, 0), (6, 0)])
mruga = lambda t: max(0.0, *(1 - abs(t - m) / 0.1 for m in (0.62, 2.5, 3.33, 3.52, 4.6)))
KLATEK = round(CZAS * KLATKI)
ruch2 = nowy_ruch("slupek", KLATEK)
for f in range(KLATEK + 1):
    t = f / KLATKI
    a, o = slup(t), patrzy(t)
    oddech = math.sin(math.tau * t / 1.0)
    wech = math.sin(math.tau * t * 5) * (0.5 + 0.5 * math.sin(math.tau * t / 3 + 0.6))
    sp = slup(max(0, t - 0.09))  # opóźnienie dla uszu, policzków i łapek
    pol = max(0, min(1, a))
    ustaw("miednica", f, obrot(x=-31 * a, y=o * 0.06), (0, -0.9 * a - 0.12 * oddech * (1 - pol), -0.6 * a))
    ustaw("ledzwie", f, obrot(x=-15 * a, y=o * 0.1), None, (1 + 0.012 * oddech, 1, 1 + 0.012 * oddech))
    ustaw("piers", f, obrot(x=-11 * a, y=o * 0.12), None, (1 + 0.018 * oddech, 1, 1 + 0.018 * oddech))
    ustaw("szyja", f, obrot(x=22 * a, y=o * 0.3))
    ustaw("glowa", f, obrot(x=31 * a + glowa_x(t) + 1.2 * wech, y=o * 0.55, z=-o * 0.16))
    ustaw("nosek", f, None, (0, 0.09 * wech, 0), (1 + 0.07 * wech, 1, 1 - 0.07 * wech))
    ustaw("ogon", f, obrot(x=18 * a, y=6 * math.sin(t * 5)))
    m = lagodnie(min(1, mruga(t)))
    for s, zn in ((1, "L"), (-1, "P")):
        c, n = OCZY[zn]
        ustaw("powieka." + zn, f, Quaternion(B(baza(n) @ Vector((1, 0, 0))), math.radians(166 * m)))
        ustaw("ucho." + zn, f, obrot(x=16 * (sp - a) + 2.5 * wech, z=s * (10 * (a - sp) + 1.5 * math.sin(t * 3 + s))))
        ustaw("policzek." + zn, f, None, (0, 1.6 * (sp - a) + 0.04 * wech, 0))
        # tylne łapki stoją, przednie składa na brzuszku
        stopa("cel_stopa." + zn, f, (s * 0.35 * pol, 0, 0.8 * pol), 0, (s * 5.4, 0.45, -3.4), (s * 5.3, 1.5, -7.9))
        gora = max(0, min(1.05, sp))
        luk = math.sin(math.pi * min(1, gora))
        ustaw("cel_dlon." + zn, f, obrot(x=48 * gora, y=-s * 24 * gora), (-s * 1.7 * gora, 10.2 * gora + 0.12 * oddech * gora, -1.6 * gora + 1.4 * luk))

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
    export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=False, export_materials="EXPORT", export_skins=True,
)
if "--blend" in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath="/tmp/chomik.blend")
print("zapisano", (TU / "chomik.glb").stat().st_size // 1024, "KB")
