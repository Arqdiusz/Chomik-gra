"""Wycina z okrągłych przycisków sam rysunek (bez kółka i rantu) do chmurki z myślą chomika.
Użycie: python3 ikony/mysli.py   (potrzebne: pillow, numpy, scipy)"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

UI = Path(__file__).parent / "ui"
# nazwa: (promień środka przycisku, próg różnicy od tła, czy czyścić też dziury w środku rysunku)
IKONY = {
    "trociny": (0.385, 20, False), "wanienka": (0.385, 26, False), "kolowrotek": (0.385, 26, True),
    "domek": (0.385, 26, False), "kuweta": (0.385, 26, False), "karma": (0.385, 62, False), "woda": (0.385, 30, False),
}

for nazwa, (r, prog, dziury) in IKONY.items():
    a = np.asarray(Image.open(UI / f"{nazwa}.webp").convert("RGBA")).astype(float)
    n = a.shape[0]
    y, x = (np.mgrid[0:n, 0:n] + 0.5) / n - 0.5
    odl = np.hypot(x, y)
    # tło przycisku to łagodne przejście barw: dopasowane do pierścienia przy brzegu, bez odblasków
    cechy = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1)
    pas = (odl < r) & (odl > r - 0.06)
    for _ in range(4):
        wsp = np.linalg.lstsq(cechy[pas], a[pas][:, :3], rcond=None)[0]
        roz = np.abs(a[..., :3] - cechy @ wsp).max(-1)
        pas &= roz < 14
    tlo = (roz < prog) & (odl < r)
    zewn, _ = nd.label(tlo | (odl >= r))
    if not dziury:
        tlo = zewn == zewn[0, 0]
    rys = ~tlo & (odl < r)
    czesci, ile = nd.label(rys)
    pola = nd.sum(rys, czesci, range(1, ile + 1))
    rys = np.isin(czesci, [i + 1 for i, p in enumerate(pola) if p > pola.max() * 0.12])
    alfa = nd.gaussian_filter(rys.astype(float), 0.7)
    alfa = np.clip((alfa - 0.35) / 0.5, 0, 1)
    ys, xs = np.nonzero(alfa > 0)
    m = Image.fromarray(np.dstack([a[..., :3], alfa * 255]).astype("uint8")).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    m.save(UI / f"mysl-{nazwa}.webp", quality=92)
    print(nazwa, m.size)
