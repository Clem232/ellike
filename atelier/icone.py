"""icone.py <capture carrée du héros> <dossier du jeu> : découpe un morceau de peinture aux bords déchirés → icone.ico + icone.png"""
import sys, numpy as np
from PIL import Image, ImageEnhance, ImageFilter
src, jeu = Image.open(sys.argv[1]).convert('RGB'), sys.argv[2]
rng = np.random.default_rng(7)
def bruit(n, g):
    return np.asarray(Image.fromarray((rng.random((g, g)) * 255).astype('uint8')).resize((n, n), Image.BICUBIC), float) / 255 - .5
def morceau(boite, marge, dech, n=1024, contraste=1.12):
    a = ImageEnhance.Contrast(ImageEnhance.Color(src.crop(boite).resize((n, n), Image.LANCZOS)).enhance(1.15)).enhance(contraste)
    y, x = np.mgrid[0:n, 0:n] / (n - 1)
    d = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)) - marge + dech * (bruit(n, 9) + .6 * bruit(n, 26) + .3 * bruit(n, 80))
    al = np.clip(d * n / 3 + .5, 0, 1)
    p = np.asarray(a, float) * (1 - .55 * np.exp(-np.clip(d, 0, 1) / .014))[..., None]  # le pigment s'accumule au bord
    return Image.fromarray(np.dstack([np.clip(p, 0, 255), al * 255]).astype('uint8'), 'RGBA')
grand = morceau((66, 388, 586, 908), .03, .045)
petit = morceau((205, 405, 565, 765), .012, .022, contraste=1.25)
grand.resize((512, 512), Image.LANCZOS).save(jeu + '/icone.png')
T = [16, 20, 24, 32, 40, 48, 64, 128, 256]
I = [(petit if t < 64 else grand).resize((t, t), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6, 60 if t < 64 else 0, 0)) for t in T]
I[-1].save(jeu + '/icone.ico', sizes=[(t, t) for t in T], append_images=I[:-1])
ap = Image.new('RGB', (1100, 540), '#d9dde4'); ap.paste(grand.resize((512, 512), Image.LANCZOS), (10, 14), grand.resize((512, 512), Image.LANCZOS)); X = 540
for t, i in zip(T, I):
    if t < 256: ap.paste(i, (X, 20), i); X += t + 14
ap.paste(I[3].resize((256, 256), Image.NEAREST), (560, 200)); 
if len(sys.argv) > 3: ap.save(sys.argv[3])
