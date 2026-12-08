"""Textures de rendu : bruit d'aquarelle, papier, roche, caustiques."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from pinceau import bruit, ICI
OUT = sys.argv[1]; T = os.path.join(ICI, '..', 'assets', '2d'); Image.MAX_IMAGE_PIXELS = None
def n01(a, k=2.4): return np.clip(a / (2 * k) + .5, 0, 1)
N = 512
R = bruit(N, N, 46, 1, 3, True)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); b = bruit(N, N, 22, 2, 5, True); w1, w2 = bruit(N, N, 40, 3, 2, True), bruit(N, N, 40, 4, 2, True)
G = nd.map_coordinates(b, [yy + 22 * w1, xx + 22 * w2], order=1, mode='grid-wrap'); G /= G.std()
c = bruit(N, N, 30, 6, 4, True); B = np.zeros((N, N))
for l in (-.9, -.2, .5, 1.15): B += np.exp(-((c - l) / .045) ** 2) + .45 * np.clip((c - l) / .35, 0, 1) * np.exp(-np.clip(c - l, 0, 9) / .25)
rgb = np.dstack([n01(R), n01(G), np.clip(B * .75, 0, 1)]); Image.fromarray((rgb * 255).astype(np.uint8)).save(os.path.join(OUT, 'tex_bruit.webp'), quality=94, method=6)
def tuile(a, n, f=.25):  # raccord par fondu
    h, w = a.shape; k = int(n * f); a = a[:n + k, :n + k]; t = np.linspace(0, 1, k); o = a[:n, :n].copy()
    o[:, :k] = a[:n, :k] * t + a[:n, n:n + k] * (1 - t); r = a[n:n + k, :n].copy(); r[:, :k] = a[n:n + k, :k] * t + a[n:n + k, n:n + k] * (1 - t); o[:k] = o[:k] * t[:, None] + r * (1 - t[:, None]); return o
def lum(p, s=None, box=None):
    im = Image.open(os.path.join(T, p)).convert('L')
    if box: im = im.crop(box)
    if s: im = im.resize(s, Image.LANCZOS)
    return np.asarray(im).astype(np.float32)
def plat(a, s): a = a - nd.gaussian_filter(a, s); return a / a.std()
pap = tuile(plat(lum('textures/paper/paper_texture_rough_ernest_karchmit_unsplash.jpg', (1290, 860)), 30), 680)
pap = np.asarray(Image.fromarray(pap).resize((N, N), Image.LANCZOS)); 
roc = plat(lum('textures/rock/rock_texture_gray_01.jpg'), 60)
ca = lum('backgrounds/watercolor/watercolor_ocean_background_vertical.jpg'); ca = tuile(plat(ca, 60), 580); ca = np.asarray(Image.fromarray(ca).resize((N, N), Image.LANCZOS)); ca = np.clip((ca - .2) / 3.2, 0, 1)
Image.fromarray((np.dstack([n01(pap, 3), n01(roc, 2.6), ca]) * 255).astype(np.uint8)).save(os.path.join(OUT, 'tex_matiere.webp'), quality=92, method=6)
# papier pour l'interface
Image.fromarray((np.clip(.955 + pap[..., None] * .016 + np.array([.012, 0, -.035]), 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'papier.webp'), quality=88)
print('textures ok')
