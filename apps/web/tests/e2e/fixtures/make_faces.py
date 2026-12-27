"""Generates the synthetic fixture faces for the Selfie Check e2e tests.

These are drawn programmatically (ellipses, gradients, film grain): they depict no real person and
no AI model was used. Run `python3 make_faces.py` (needs Pillow) to regenerate the PNGs.
"""

import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).parent
W, H = 480, 640
SS = 2  # supersample

def shade(c, k):
    return tuple(max(0, min(255, round(v * k))) for v in c)

def face(skin, hair, iris, bg=(205, 210, 215), *, smooth=False, seed=1):
    rnd = random.Random(seed)
    img = Image.new("RGB", (W * SS, H * SS), bg)
    d = ImageDraw.Draw(img)
    s = SS
    cx, cy = 240 * s, 330 * s
    # hair behind and above the face
    d.ellipse([cx - 155 * s, cy - 235 * s, cx + 155 * s, cy + 70 * s], fill=hair)
    d.rectangle([cx - 155 * s, cy - 80 * s, cx - 105 * s, cy + 230 * s], fill=hair)
    d.rectangle([cx + 105 * s, cy - 80 * s, cx + 155 * s, cy + 230 * s], fill=hair)
    # neck and shoulders
    d.rectangle([cx - 55 * s, cy + 120 * s, cx + 55 * s, cy + 260 * s], fill=shade(skin, 0.9))
    d.ellipse([cx - 230 * s, cy + 230 * s, cx + 230 * s, cy + 520 * s], fill=(70, 80, 110))
    # face
    d.ellipse([cx - 105 * s, cy - 140 * s, cx + 105 * s, cy + 150 * s], fill=skin)
    # fringe
    d.pieslice([cx - 115 * s, cy - 190 * s, cx + 115 * s, cy - 20 * s], 180, 360, fill=hair)
    # cheek blush and nose shadow
    for sx in (-1, 1):
        d.ellipse([cx + sx * 62 * s - 30 * s, cy + 30 * s, cx + sx * 62 * s + 30 * s, cy + 75 * s],
                  fill=shade(skin, 0.97))
    d.polygon([(cx, cy - 10 * s), (cx - 18 * s, cy + 55 * s), (cx + 18 * s, cy + 55 * s)],
              fill=shade(skin, 0.95))
    # eyes
    for sx in (-1, 1):
        ex, ey = cx + sx * 44 * s, cy - 35 * s
        d.ellipse([ex - 22 * s, ey - 11 * s, ex + 22 * s, ey + 11 * s], fill=(245, 245, 245))
        d.ellipse([ex - 10 * s, ey - 10 * s, ex + 10 * s, ey + 10 * s], fill=iris)
        d.ellipse([ex - 5 * s, ey - 5 * s, ex + 5 * s, ey + 5 * s], fill=(10, 10, 10))
        d.arc([ex - 24 * s, ey - 14 * s, ex + 24 * s, ey + 12 * s], 195, 345, fill=shade(hair, 0.6), width=3 * s)
        d.line([ex - 26 * s, ey - 30 * s, ex + 26 * s, ey - 26 * s], fill=hair, width=5 * s)
    # nostrils and mouth
    for sx in (-1, 1):
        d.ellipse([cx + sx * 9 * s - 4 * s, cy + 52 * s, cx + sx * 9 * s + 4 * s, cy + 58 * s],
                  fill=shade(skin, 0.6))
    lip = (min(255, skin[0] - 10), int(skin[1] * 0.62), int(skin[2] * 0.62))
    d.pieslice([cx - 32 * s, cy + 85 * s, cx + 32 * s, cy + 125 * s], 0, 180, fill=lip)
    d.line([cx - 32 * s, cy + 105 * s, cx + 32 * s, cy + 105 * s], fill=shade(lip, 0.7), width=2 * s)
    img = img.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    # film grain: real photos have skin texture; a beauty filter removes it
    amp = 0 if smooth else 9
    px = img.load()
    for y in range(H):
        for x in range(W):
            n = round(rnd.gauss(0, amp)) if amp else 0
            r, g, b = px[x, y]
            px[x, y] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)))
    return img

def tint(img, rgb_mult):
    return Image.eval(img, lambda v: v).point(lambda v: v) if False else Image.merge(
        "RGB", [c.point(lambda v, m=m: min(255, round(v * m))) for c, m in zip(img.split(), rgb_mult)]
    )

if __name__ == "__main__":
    skin, hair, iris = (222, 178, 150), (88, 60, 40), (96, 70, 44)
    good = face(skin, hair, iris)
    good.save(OUT / "face-good.png")
    tint(good, (0.28, 0.28, 0.28)).save(OUT / "face-dark.png")
    tint(good, (1.0, 0.82, 0.5)).save(OUT / "face-cast.png")
    face(skin, hair, iris, smooth=True).save(OUT / "face-filtered.png")
    # Dyed hair: a vivid purple the API treats as unnatural, so the Breakdown says it skipped it.
    face(skin, (150, 40, 170), iris, seed=4).save(OUT / "face-dyed-hair.png")
    face(skin, hair, iris, bg=(120, 150, 120), seed=2)  # not saved; kept for tuning
    Image.new("RGB", (W, H), (205, 210, 215)).save(OUT / "no-face.png")
    two = Image.new("RGB", (W * 2, H))
    two.paste(good, (0, 0))
    two.paste(face((190, 140, 110), (30, 20, 15), (60, 40, 30), seed=3), (W, 0))
    two.save(OUT / "two-faces.png")
