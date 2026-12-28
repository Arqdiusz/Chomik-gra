# Wycina ikonę z magentowego tła: python3 ikony/wytnij.py obrazek.png ikony/ui/nazwa.png
import sys
import numpy as np
from PIL import Image

a = np.asarray(Image.open(sys.argv[1]).convert("RGB"), np.float32)
tlo = a[2, 2].copy()
ile = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 12) / (min(tlo[0], tlo[2]) - tlo[1] - 24), 0, 1)
alfa = 1 - ile
# zdejmuje różową poświatę z krawędzi
kolor = np.clip((a - (1 - alfa)[..., None] * tlo) / np.maximum(alfa, 0.05)[..., None], 0, 255)
o = Image.fromarray(np.dstack([kolor, alfa * 255]).astype(np.uint8), "RGBA")
o = o.crop(o.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox())
bok = int(max(o.size) * 1.02)
k = Image.new("RGBA", (bok, bok))
k.paste(o, ((bok - o.width) // 2, (bok - o.height) // 2))
k.resize((192, 192), Image.LANCZOS).save(sys.argv[2])
