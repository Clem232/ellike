"""La Lampe : le phare gris est repeint (pierre creme, bandes terre cuite, rocher prune) et debarrasse de son halo."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from pinceau import bruit
E, S = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(os.path.join(E, 'phare.png')).convert('RGBA')).astype(np.float32) / 255; H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
m = a[..., 3] > .5; lab, n = nd.label(m); t = nd.sum(m, lab, range(1, n + 1)); m = lab == 1 + int(np.argmax(t)); d = nd.distance_transform_edt(m)
n1, n2 = bruit(H, W, 70, 1, 4), bruit(H, W, 16, 2, 4); tour = yy < 505 + 40 * np.sin(xx * .05)
er = np.where(yy < 190, 3.2, np.where(tour, 5.5, 9)) + np.where(tour, .4, 2.5) * n2; al = np.clip((d - er) / 1.6, 0, 1)
L = a[..., :3].mean(2); hexa = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def rampe(L, cs):  # (niveau, couleur)
    o = np.zeros((H, W, 3), np.float32); p = [c[0] for c in cs]; c = np.array([hexa(x[1]) for x in cs])
    for k in range(3): o[..., k] = np.interp(L, p, c[:, k])
    return o
Lt = np.clip((L - .08) / .72, 0, 1); pierre = rampe(Lt, [(0, '#232447'), (.3, '#5f5c86'), (.62, '#d9b9a6'), (.82, '#f8e6c8'), (1, '#fff8e6')])
brique = rampe(Lt, [(0, '#3a1230'), (.35, '#9a3340'), (.7, '#e0684e'), (1, '#f6a47c')]); fer = rampe(np.clip(L / .6, 0, 1), [(0, '#1b1c3c'), (.4, '#3a4276'), (1, '#b9c4dd')])
roc = rampe(np.clip((L - .07) / .62, 0, 1), [(0, '#2a1f45'), (.28, '#5a3a5c'), (.55, '#a9706a'), (.8, '#e9b98f'), (1, '#fbe9cb')])
b = np.zeros((H, W), np.float32)
for y0, y1 in ((218, 282), (348, 408), (448, 512)): q = yy + 4.5 * n2 + (xx - 270) ** 2 * .0011; b = np.maximum(b, np.clip((q - y0) / 2.5, 0, 1) * np.clip((y1 - q) / 2.5, 0, 1))
c = pierre * (1 - b[..., None]) + brique * b[..., None]; h = np.clip((yy - 190) / 8, 0, 1)[..., None]; c = fer * (1 - h) + c * h
toit = ((yy < 82) & (yy > 44)).astype(np.float32); toit = nd.gaussian_filter(toit, 1.5)[..., None]; c = c * (1 - toit) + rampe(np.clip(L / .5, 0, 1), [(0, '#4a1730'), (.4, '#b84a44'), (1, '#f39a74')]) * toit
v = nd.gaussian_filter(((yy > 82) & (yy < 120)).astype(np.float32), 1)[..., None]; c = c * (1 - v) + rampe(L, [(0, '#33264a'), (.35, '#c98650'), (.7, '#ffd98c'), (1, '#fffbe8')]) * v
r = nd.gaussian_filter((~tour).astype(np.float32), 5)[..., None]; c = c * (1 - r) + roc * r
den = 1 + .22 * n1 + .16 * n2 + .55 * np.exp(-np.clip(d - er, 0, 99) / 3); c = np.clip(c, .004, .996) ** den[..., None]
bas = np.clip((yy - 790 - 24 * n1) / 80, 0, 1); al *= 1 - bas * .0
o = np.dstack([c, al]); Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8), 'RGBA').save(os.path.join(S, 'phare.png'))
