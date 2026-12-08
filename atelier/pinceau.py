"""Petit moteur d'aquarelle : transforme des formes vectorielles en lavis (bords fonces, aureoles, grain du papier)."""
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
ICI = os.path.dirname(os.path.abspath(__file__))
SS = 2  # surechantillonnage

def bruit(h, w, scale, seed, octaves=4, wrap=False):
    r = np.random.default_rng(seed); out = np.zeros((h, w)); amp = 1; tot = 0
    for o in range(octaves):
        s = max(scale / 2 ** o, .7)
        n = nd.gaussian_filter(r.standard_normal((h, w)), s, mode='wrap' if wrap else 'reflect'); n /= n.std() + 1e-9
        out += n * amp; tot += amp * amp; amp *= .55
    return out / np.sqrt(tot)

_pap = None
def papier(h, w, seed=0):
    global _pap
    if _pap is None:
        im = Image.open(os.path.join(ICI, '..', 'assets', '2d', 'textures', 'paper', 'paper_texture_light.jpg')).convert('L')
        a = np.asarray(im).astype(np.float32); a = a - nd.gaussian_filter(a, 14); _pap = a / a.std()
    r = np.random.default_rng(seed); H, W = _pap.shape
    ys = (np.arange(h) + r.integers(H)) % H; xs = (np.arange(w) + r.integers(W)) % W
    ys = np.where((np.arange(h) // H) % 2, H - 1 - ys, ys); return _pap[ys][:, xs]

def spline(pts, n=14, closed=True):
    p = np.array(pts, float); N = len(p); out = []
    rng = range(N) if closed else range(N - 1)
    for i in rng:
        a, b, c, d = (p[(i - 1) % N], p[i], p[(i + 1) % N], p[(i + 2) % N]) if closed else (p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, N - 1)])
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed: out.append(p[-1])
    return np.array(out)

class Feuille:
    """Masques en coordonnees logiques ; rendu x SS puis reduit."""
    def __init__(s, w, h): s.w, s.h = w, h
    def vide(s): return np.zeros((s.h * SS, s.w * SS), np.float32)
    def _img(s): return Image.new('L', (s.w * SS * 2, s.h * SS * 2), 0)
    def _fin(s, im): return np.asarray(im.resize((s.w * SS, s.h * SS), Image.BOX)).astype(np.float32) / 255
    def forme(s, pts, smooth=True):
        im = s._img(); P = spline(pts) if smooth else np.array(pts, float)
        ImageDraw.Draw(im).polygon([tuple(q * SS * 2) for q in P], fill=255); return s._fin(im)
    def ellipse(s, x, y, rx, ry, rot=0):
        t = np.linspace(0, 2 * np.pi, 90); c, n = np.cos(rot), np.sin(rot); X = rx * np.cos(t); Y = ry * np.sin(t)
        return s.forme(np.stack([x + X * c - Y * n, y + X * n + Y * c], 1), False)
    def trait(s, pts, larg, smooth=True, closed=False):
        """Trait a largeur variable : larg = nombre, liste ou fonction(t)."""
        P = spline(pts, 18, closed) if smooth else np.array(pts, float); im = s._img(); d = ImageDraw.Draw(im); n = len(P)
        f = larg if callable(larg) else (lambda t, L=np.atleast_1d(np.array(larg, float)): np.interp(t, np.linspace(0, 1, len(L)), L))
        q = [(P[i], f(i / max(n - 1, 1))) for i in range(n)]
        for i in range(n):
            (x, y), r = q[i][0] * SS * 2, q[i][1] * SS
            d.ellipse([x - r, y - r, x + r, y + r], fill=255)
            if i < n - 1:
                (x2, y2), r2 = q[i + 1][0] * SS * 2, q[i + 1][1] * SS; dx, dy = x2 - x, y2 - y; L = np.hypot(dx, dy) + 1e-6; nx, ny = -dy / L, dx / L
                d.polygon([(x + nx * r, y + ny * r), (x2 + nx * r2, y2 + ny * r2), (x2 - nx * r2, y2 - ny * r2), (x - nx * r, y - ny * r)], fill=255)
        return s._fin(im)

def deforme(m, amp, scale, seed):
    h, w = m.shape
    if amp <= 0: return m
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    return nd.map_coordinates(m, [yy + bruit(h, w, scale, seed, 3) * amp, xx + bruit(h, w, scale, seed + 1, 3) * amp], order=1, mode='constant')

def hexa(c):
    c = c.lstrip('#'); return np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)])

def lavis(m, pig, seed=1, bord=.55, bord_l=3.2, densite=.85, varie=.42, aureole=.35, grain=.07, tremble=1.1, grad=None, opaque=.97, lum=None, ombre=None):
    """m masque 0..1 ; pig = liste de couleurs (clair -> fonce) ; grad = tableau 0..1 melange de pigments ; renvoie RGBA premelange droit."""
    m = deforme(m, tremble * SS, 9 * SS, seed); h, w = m.shape
    ins = m > .5; d = nd.distance_transform_edt(ins) / SS
    turb = bruit(h, w, 26 * SS, seed + 5); turb2 = bruit(h, w, 8 * SS, seed + 6)
    # aureoles : lignes de niveau du bruit, comme un retour d'eau
    b = bruit(h, w, 20 * SS, seed + 9, 3); aur = np.exp(-((b - .55) / .10) ** 2) * (b < .62) - .5 * np.clip(b - .62, 0, 1)
    dens = densite + varie * .35 * turb + varie * .14 * turb2 + aureole * .5 * aur
    dens += bord * np.exp(-(d / bord_l) ** 1.3) - .16 * np.exp(-((d - bord_l * 2.8) / (bord_l * 1.6)) ** 2)
    if ombre is not None: dens += ombre
    if lum is not None: dens -= lum
    dens += grain * papier(h, w, seed) * (.6 + .6 * np.clip(dens, 0, 1.6))
    dens = np.clip(dens, .04, 2.2)
    P = [hexa(c) for c in pig]
    g = np.clip((grad if grad is not None else .5) + .16 * turb + .05 * turb2, 0, 1) * (len(P) - 1) if len(P) > 1 else np.zeros((h, w))
    i0 = np.clip(g.astype(int), 0, max(len(P) - 2, 0)); f = (g - i0)[..., None]; A = np.array(P)
    col = A[i0] * (1 - f) + A[np.minimum(i0 + 1, len(P) - 1)] * f
    pap = np.array([.985, .97, .94]); absb = -np.log(np.clip(col, .012, .985))
    rgb = pap * np.exp(-absb * dens[..., None])
    al = np.clip(m * 1.15 - .05, 0, 1) * opaque
    return np.dstack([rgb, al])

def encre(m, seed=1, teinte=('#31435f', '#0d1220'), sec=.35, tremble=1.6, reflet=None):
    """Encre de Chine : presque noire, bords secs, fibres claires."""
    m = deforme(m, tremble * SS, 5 * SS, seed); h, w = m.shape; ins = m > .5; d = nd.distance_transform_edt(ins) / SS
    fib = bruit(h, w, 3 * SS, seed + 2, 3); big = bruit(h, w, 22 * SS, seed + 3)
    k = np.clip(.72 + .22 * big + .1 * fib + .35 * np.exp(-(d / 2.5) ** 1.4), 0, 1)
    if reflet is not None: k = np.clip(k - reflet, 0, 1)
    a, b = hexa(teinte[0]), hexa(teinte[1]); rgb = a * (1 - k[..., None]) + b * k[..., None]
    rgb *= (1 + .05 * papier(h, w, seed))[..., None]
    bite = np.clip((d - 1.0 + fib * sec * 2.2) / 1.2, 0, 1)
    return np.dstack([np.clip(rgb, 0, 1), np.clip(m * 1.2 - .1, 0, 1) * np.where(d < 4, bite, 1)])

def pose(fond, calque, mode='normal'):
    """calque au-dessus de fond (RGBA droit)."""
    fa, ca = fond[..., 3:], calque[..., 3:]
    if mode == 'glacis':  # glacis transparent : multiplie, garde l'alpha du fond
        rgb = fond[..., :3] * (1 - ca + ca * calque[..., :3]); return np.dstack([rgb, fond[..., 3]])
    if mode == 'dedans':
        return np.dstack([fond[..., :3] * (1 - ca) + calque[..., :3] * ca, fond[..., 3]])
    oa = ca + fa * (1 - ca); rgb = (calque[..., :3] * ca + fond[..., :3] * fa * (1 - ca)) / np.maximum(oa, 1e-5)
    return np.dstack([rgb, oa[..., 0]])

def reduit(x, k=1.0):
    h, w = x.shape[:2]; pm = x.copy(); pm[..., :3] *= pm[..., 3:]
    W, H = max(1, round(w / SS * k)), max(1, round(h / SS * k))
    ch = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32), 'F').resize((W, H), Image.LANCZOS if k < 1 else Image.BOX)) for i in range(4)]
    y = np.dstack(ch); a = np.clip(y[..., 3:], 1e-4, 1); rgb = np.clip(y[..., :3] / a, 0, 1)
    # couleur etendue hors du masque : pas de lisere au filtrage
    al = np.clip(y[..., 3], 0, 1); core = al > .25
    if core.any():
        idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); rgb = np.where(core[..., None], rgb, rgb[idx[0], idx[1]])
    return np.dstack([rgb, al])

def enregistre(x, chemin, k=1.0):
    y = reduit(x, k); Image.fromarray((np.clip(y, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(chemin); return y.shape[1], y.shape[0]
