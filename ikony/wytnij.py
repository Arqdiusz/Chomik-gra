# Tnie arkusz 3×3 ikon na magentowym tle: python3 ikony/wytnij.py arkusz.jpg 1|2|3|4
# Numer to arkusz autora; kolejność ikon w każdym jest w ARKUSZE.
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ARKUSZE = {
    "1": ["serce", "dzwiek", "cisza", "koszyk", "karma", "woda", "czysto", "zamknij", "gotowe"],
    "2": ["domek", "trociny", "miska", "kolowrotek", "kuweta", "wanienka", "tlo", "miotla", "raczka"],
    "3": ["serduszko", "skrzydlate", "gwiazdka", "iskierka", "zzz", "piasek", "babelki", "nasionko", "korona"],
    "4": ["slonecznik", "dynia", "kukurydza", "owies", "orzeszek", "laskowy", "marchew", "groszek", "jablko"],
}
NAZWY = ARKUSZE[sys.argv[2]]
arkusz = Image.open(sys.argv[1]).convert("RGB")
k = arkusz.width // 3
for i, nazwa in enumerate(NAZWY):
    pole = arkusz.crop((i % 3 * k, i // 3 * k, (i % 3 + 1) * k, (i // 3 + 1) * k))
    a = np.asarray(pole, np.float32)
    nie_tlo = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) < 130
    maska = Image.fromarray((nie_tlo * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
    ramka = maska.getbbox()
    if sys.argv[2] in ("3", "4") or nazwa in ("serce", "raczka"):  # kształt z koloru, o 3 px ciaśniej, żeby nie została różowa obwódka
        alfa = maska.filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1))
    else:  # przyciski są okrągłe: gładkie koło tuż wewnątrz zewnętrznego rantu
        duza = Image.new("L", (k * 2, k * 2))
        ImageDraw.Draw(duza).ellipse([v * 2 + d for v, d in zip(ramka, (8, 8, -8, -8))], fill=255)
        alfa = duza.resize((k, k), Image.LANCZOS)
    o = pole.convert("RGBA")
    o.putalpha(alfa)
    o = o.crop(ramka)
    bok = max(o.size)
    kw = Image.new("RGBA", (bok, bok))
    kw.paste(o, ((bok - o.width) // 2, (bok - o.height) // 2))
    kw.resize((192, 192), Image.LANCZOS).save(f"ikony/ui/{nazwa}.webp", quality=90, method=6)
