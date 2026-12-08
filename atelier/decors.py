"""Effets (blancs, teintes en jeu), accessoires peints, images d'interface et titre."""
import os, sys
import numpy as np
from PIL import ImageFont
from pinceau import *
OUT = sys.argv[1]; IMG = sys.argv[2]; FONTS = sys.argv[3]
os.makedirs(OUT, exist_ok=True); os.makedirs(IMG, exist_ok=True)
def S(x, n, k=1.0): return enregistre(x, os.path.join(OUT, n + '.png'), k)
def grille(F):
    yy, xx = np.mgrid[0:F.h * SS, 0:F.w * SS].astype(np.float32) / SS; return xx, yy
def blanc(a): return np.dstack([np.ones(a.shape + (3,), np.float32), np.clip(a, 0, 1)])

# ---- lumieres et particules
F = Feuille(128, 128); x, y = grille(F); r = np.hypot(x - 64, y - 64) / 64
S(blanc(np.clip(1 - r, 0, 1) ** 2.2), 'fx_halo')
S(blanc(np.clip((1 - r) * 3, 0, 1) ** 1.5 * .55 + np.clip(1 - r * 2.2, 0, 1)), 'fx_point', .25)
F = Feuille(128, 128)
b = np.exp(-((r - .86) / .045) ** 2) * .95 + np.clip((r - .45), 0, 1) ** 2 * (r < .9) * 1.1 + .07 * (r < .86)
an = np.arctan2(y - 64, x - 64); b += np.exp(-((r - .66) / .05) ** 2) * np.exp(-((an + 2.3) / .42) ** 2) * 1.1 + np.exp(-((r - .7) / .035) ** 2) * np.exp(-((an - .8) / .25) ** 2) * .6
S(blanc(b * (r < .97)), 'fx_bulle')
# ---- arcs de pinceau
for i, (a0, a1, seed) in enumerate([(-2.1, .95, 3), (-.95, 2.1, 4), (-2.7, 2.3, 5)]):
    F = Feuille(360, 360); x, y = grille(F); rr = np.hypot(x - 180, y - 180); th = np.arctan2(y - 180, x - 180)
    t = (th - a0) / (a1 - a0); lar = 46 * np.clip(np.sin(np.clip(t, 0, 1) * np.pi), 0, 1) ** .55 * (.35 + .65 * np.clip(t if i != 1 else 1 - t, 0, 1))
    R = 138; dd = np.abs(rr - R + lar * .25) ; m = np.clip((lar - dd) / 2.5, 0, 1) * ((t > 0) & (t < 1))
    n = np.random.default_rng(seed).standard_normal((1, 360 * SS)); n = nd.gaussian_filter1d(n, 2.4, axis=1); n /= n.std()
    poil = np.interp((rr - 60) / 130 * 300 + 8 * bruit(360 * SS, 360 * SS, 30, seed, 2), np.arange(360 * SS), n[0])
    sec = np.clip(1.25 - np.abs(t - (.66 if i != 1 else .34)) * 1.5, 0, 1.2)
    S(blanc(m * np.clip(sec + .42 * poil * (1.2 - sec) , 0, 1) * np.clip(.55 + .45 * (rr - R + 40) / 60, .3, 1)), f'fx_arc_{i}')
# ---- taches d'aquarelle (aureoles) et eclaboussures
for i in range(4):
    F = Feuille(300, 300); x, y = grille(F); rr = np.hypot(x - 150, y - 150); th = np.arctan2(y - 150, x - 150)
    R = 104 + 9 * np.sin(th * 3 + i) + 6 * np.sin(th * 7 + i * 2) + 5 * bruit(600, 600, 22, 40 + i); d = R - rr
    m = np.clip(d / 2, 0, 1); k = .34 + .52 * np.exp(-(np.clip(d, 0, 999) / 5) ** 1.2) + .16 * bruit(600, 600, 50, 50 + i) + .1 * papier(600, 600, i) + .22 * np.exp(-((d - 34 - 8 * bruit(600, 600, 30, 60 + i)) / 3) ** 2)
    S(blanc(m * k), f'fx_tache_{i}')
    F = Feuille(240, 240); r_ = np.random.default_rng(70 + i); m = F.ellipse(120, 120, 40 + 8 * (i % 2), 36)
    for j in range(16):
        a = r_.uniform(0, 6.28); L = r_.uniform(40, 108); s = r_.uniform(2, 9) * (1.3 - L / 120)
        m = np.maximum(m, F.trait([(120, 120), (120 + np.cos(a) * L * .6, 120 + np.sin(a) * L * .6), (120 + np.cos(a) * L, 120 + np.sin(a) * L)], [26 * r_.uniform(.3, 1), 5, 1.5] if j % 2 else [1, 1, 1]) if j % 2 else F.ellipse(120 + np.cos(a) * L, 120 + np.sin(a) * L, s, s))
    m = deforme(m, 3, 10, 80 + i); S(blanc(m), f'fx_eclat_{i}')
for i in range(2):
    F = Feuille(440, 70); x, y = grille(F); n = np.random.default_rng(90 + i).standard_normal(70 * SS); n = nd.gaussian_filter1d(n, 2); n /= n.std()
    m = np.clip((30 * np.clip(np.sin(np.clip(x / 440, 0, 1) ** .6 * np.pi), 0, 1) ** .5 - np.abs(y - 35 - 4 * np.sin(x / 60))) / 2, 0, 1)
    sec = 1.2 - x / 440 * 1.1; S(blanc(m * np.clip(sec + .5 * n[np.clip((y * SS).astype(int), 0, 139)] * (1.1 - sec * .6) + .2 * bruit(140, 880, 4, 92 + i, 2), 0, 1)), f'fx_trait_{i}')
F = Feuille(256, 256); x, y = grille(F); rr = np.hypot(x - 128, y - 128) + 2.5 * bruit(512, 512, 24, 99)
S(blanc(np.exp(-((rr - 110) / 5) ** 2) * .9 + np.clip((rr - 60) / 50, 0, 1) ** 3 * (rr < 110) * .4), 'fx_onde')
F = Feuille(40, 24); S(blanc(F.forme([(3, 12), (14, 4), (30, 5), (38, 12), (28, 18), (12, 19)])), 'fx_ecaille')

# ---- fanal : grande tige recourbee portant un anneau, echo de la silhouette d'Ellike
F = Feuille(260, 420); x, y = grille(F)
tige = F.trait([(112, 404), (104, 330), (96, 250), (84, 170), (92, 92), (132, 48), (176, 56)], [46, 32, 24, 20, 16, 13, 10])
f = lavis(tige, ['#cfc4b4', '#8d8296', '#4a4864'], 201, bord=.6, grad=np.clip(x / 190, 0, 1))
roc = F.forme([(28, 412), (40, 372), (74, 350), (112, 358), (148, 344), (186, 368), (206, 412)]); f = pose(f, lavis(roc, ['#b9b4bc', '#736f88', '#3b3d58'], 202, bord_l=4, grad=np.clip((y - 340) / 70, 0, 1)))
for i, (a, b_, s) in enumerate([(92, 300, 7), (99, 262, 5), (88, 210, 6), (84, 160, 4.5), (108, 330, 5)]): f = pose(f, lavis(F.ellipse(a, b_, s, s), ['#f3e9d4', '#c4a98f'], 210 + i, bord=.5, bord_l=2, tremble=.5))
S(f, 'fanal_pied')
F = Feuille(150, 150); x, y = grille(F); an = np.clip(F.ellipse(75, 75, 62, 62) - F.ellipse(75, 75, 48, 48), 0, 1)
S(lavis(an, ['#f7e7bd', '#d7a95c', '#8d5a33'], 203, bord=.6, bord_l=2.4, grad=np.clip((x + y) / 280, 0, 1), tremble=.8), 'fanal_anneau')
# ---- campanule
F = Feuille(150, 170); x, y = grille(F)
c = F.forme([(75, 8), (100, 22), (112, 64), (122, 112), (142, 142), (118, 138), (104, 158), (88, 140), (75, 162), (62, 140), (46, 158), (32, 138), (8, 142), (28, 112), (38, 64), (50, 22)])
S(lavis(c, ['#f7e4f1', '#d795c8', '#7c4c9c'], 221, bord=.6, grad=np.clip(1 - y / 160, 0, 1), aureole=.5), 'campanule')
F = Feuille(26, 240); S(lavis(F.trait([(13, 4), (13, 236)], [8, 10, 14]), ['#9cc7a2', '#3f7a74'], 222, bord_l=2), 'tige_verte')
# ---- ronce d'encre
F = Feuille(90, 340); m = F.trait([(45, 4), (36, 90), (54, 180), (38, 260), (45, 336)], [14, 24, 20, 26, 14]); r_ = np.random.default_rng(8)
for i in range(13): yy = 24 + i * 24; s = 1 if i % 2 else -1; m = np.maximum(m, F.trait([(45, yy), (45 + s * 22, yy - 8), (45 + s * r_.uniform(32, 43), yy - 22)], [14, 8, 1]))
S(encre(m, 231, sec=.4), 'ronce')
# ---- epave : ancre, hublot, barre, caisse, madrier
bois = ['#c9a27a', '#8a5f4a', '#46303c']; fer = ['#a7b0b4', '#5f6a7a', '#2a3147']; rouille = ['#e0a070', '#a4583c', '#4d2a36']
F = Feuille(260, 330); x, y = grille(F)
m = np.maximum.reduce([F.trait([(130, 60), (130, 290)], [18, 24]), np.clip(F.ellipse(130, 36, 26, 26) - F.ellipse(130, 36, 14, 14), 0, 1), F.trait([(70, 84), (190, 84)], [14, 18, 14]), F.trait([(22, 206), (44, 266), (130, 306), (216, 266), (238, 206)], [8, 22, 32, 22, 8]), F.forme([(22, 182), (48, 222), (6, 226)], False), F.forme([(238, 182), (254, 226), (212, 222)], False)])
S(lavis(m, rouille, 241, bord_l=4, grad=np.clip(y / 320, 0, 1), varie=.8), 'ancre')
F = Feuille(170, 170); x, y = grille(F); v = lavis(F.ellipse(85, 85, 58, 58), ['#bfe3df', '#4f93a4', '#1d3f60'], 242, grad=np.clip((x + y) / 280, 0, 1), opaque=.85)
an = np.clip(F.ellipse(85, 85, 78, 78) - F.ellipse(85, 85, 54, 54), 0, 1); h_ = lavis(an, rouille, 243, bord_l=3)
for i in range(8): a = i * np.pi / 4 + .3; z = F.ellipse(85 + 66 * np.cos(a), 85 + 66 * np.sin(a), 5, 5)[..., None]; h_[..., :3] = h_[..., :3] * (1 - z * .6) + hexa('#f0c79a') * z * .6
S(pose(v, h_), 'hublot')
F = Feuille(280, 280); m = np.clip(F.ellipse(140, 140, 96, 96) - F.ellipse(140, 140, 76, 76), 0, 1)
for i in range(8): a = i * np.pi / 4; m = np.maximum(m, F.trait([(140, 140), (140 + 92 * np.cos(a), 140 + 92 * np.sin(a)), (140 + 132 * np.cos(a), 140 + 132 * np.sin(a))], [13, 11, 13]))
m = np.maximum(m, F.ellipse(140, 140, 26, 26)); S(lavis(m, bois, 244, bord_l=3, varie=.7), 'barre')
F = Feuille(220, 200); x, y = grille(F); c = lavis(F.forme([(14, 22), (204, 14), (208, 184), (20, 190)], False), bois, 245, bord_l=4, varie=.8)
for p, l in [([(16, 62), (206, 58)], 3), ([(16, 106), (206, 102)], 3), ([(18, 148), (208, 146)], 3), ([(46, 22), (48, 188)], 4), ([(176, 16), (178, 186)], 4), ([(48, 186), (176, 18)], 5)]: c[..., :3] *= (1 - .5 * F.trait(p, l, False))[..., None]
S(c, 'caisse')
F = Feuille(520, 90); x, y = grille(F); c = lavis(F.forme([(6, 20), (160, 12), (340, 18), (500, 10), (488, 34), (512, 48), (494, 78), (330, 72), (150, 80), (18, 74), (26, 50)], False), bois, 246, bord_l=4, varie=.9, tremble=2)
for yy in (30, 46, 60): c[..., :3] *= (1 - .4 * F.trait([(16, yy), (180, yy - 3), (350, yy + 3), (500, yy - 2)], [1, 3, 1.5, 2]))[..., None]
S(c, 'madrier')
F = Feuille(150, 300); x, y = grille(F); c = lavis(F.forme([(10, 8), (140, 4), (146, 292), (6, 296)], False), bois, 247, bord_l=5, varie=.9, tremble=1.6)  # porte etanche
for xx in (42, 76, 110): c[..., :3] *= (1 - .55 * F.trait([(xx, 8), (xx + 2, 292)], 4, False))[..., None]
for yy in (54, 240): c = pose(c, lavis(F.trait([(4, yy), (146, yy - 3)], 22, False), rouille, 248 + yy, bord_l=3))
S(c, 'porte')
# ---- larme de lampe (eclat collecte) et coeur de corail
F = Feuille(90, 110); x, y = grille(F); m = F.forme([(45, 4), (66, 40), (80, 70), (66, 98), (45, 106), (24, 98), (10, 70), (24, 40)])
S(lavis(m, ['#ffe7dc', '#f4785e', '#b02b45'], 251, bord=.7, grad=np.clip((y - 20) / 90, 0, 1), lum=.3 * np.exp(-((x - 34) ** 2 + (y - 60) ** 2) / 160)), 'goutte_corail')

# ---------------------------------------------------------------- interface (fichiers simples)
def U(x_, n): y_ = reduit(x_); Image.fromarray((np.clip(y_, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(IMG, n + '.webp'), quality=92, method=6)
F = Feuille(72, 88); x, y = grille(F); m = F.forme([(36, 5), (50, 32), (63, 55), (54, 76), (36, 83), (18, 76), (9, 55), (22, 32)])
U(lavis(m, ['#ffb79e', '#ee5a48', '#a82342'], 261, bord=.75, bord_l=3, grad=np.clip((y - 10) / 80, 0, 1), lum=.35 * np.exp(-((x - 26) ** 2 + (y - 48) ** 2) / 90), aureole=.5), 'goutte')
v = lavis(m, ['#8f8a94'], 262, bord=1.1, bord_l=1.6, densite=.1, varie=.1); d_ = nd.distance_transform_edt(m > .5) / SS; v[..., 3] *= np.clip(.14 + .6 * np.exp(-(d_ / 2) ** 2), 0, 1); v[..., :3] = hexa('#6f6b7a'); U(v, 'goutte_vide')
# titre peint : le point du i devient l'anneau
fnt = ImageFont.truetype(os.path.join(FONTS, 'Almendra-Regular.ttf'), 1500)
F = Feuille(1500, 620); im = Image.new('L', (1500 * SS, 620 * SS), 0); d = ImageDraw.Draw(im); f2 = ImageFont.truetype(os.path.join(FONTS, 'Almendra-Regular.ttf'), 560 * SS)
L = 0; X = []
for ch in 'Ellıke': X.append(L); L += f2.getlength(ch) + 8 * SS
x0 = (1500 * SS - L) / 2
for ch, a in zip('Ellıke', X): d.text((x0 + a, 470 * SS), ch, font=f2, fill=255, anchor='ls')
m = np.asarray(im).astype(np.float32) / 255; x, y = grille(F)
ci = (x0 + X[3] + f2.getlength('ı') / 2) / SS; print('i', ci)
for nom, pig in (('titre', ['#4fb0b4', '#1f6f93', '#233a78', '#2a1f4d']), ('titre_clair', ['#eaf6ee', '#a9dcd8', '#6db3cf', '#8d93d6'])):
    g = np.clip((y - 60) / 430 * .55 + (x / 1500) * .4 + .08 * bruit(F.h * SS, F.w * SS, 90, 5), 0, 1)
    t = lavis(m, pig, 271, bord=.7, bord_l=4, varie=.6, aureole=.9, grad=g, tremble=.8)
    an = np.clip(F.ellipse(ci + 6, 118, 43, 43) - F.ellipse(ci + 6, 118, 30, 30), 0, 1)
    t = pose(t, lavis(an, ['#ffcf7a', '#ee6a48', '#a82342'], 272, bord=.6, grad=np.clip((y - 70) / 100, 0, 1), tremble=1)); U(t, nom)
# filet d'encre (separateur), et motifs
F = Feuille(420, 26); U(encre(np.maximum(F.trait([(8, 14), (130, 11), (190, 13)], [.8, 3, 1]), np.maximum(F.trait([(230, 13), (300, 15), (412, 12)], [1, 3, .8]), np.clip(F.ellipse(210, 13, 8, 8) - F.ellipse(210, 13, 5, 5), 0, 1))), 281, tremble=.4, sec=.2), 'filet')
print('decors ok')
