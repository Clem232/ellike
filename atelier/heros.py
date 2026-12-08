"""heros.py <dossier peint> : Ellike, guerriere a carapace (deux etats : cendre, feu), son anneau-lame et les effets de ses coups.
Pieces tournees vers la droite ; bandes : haut de l'image = racine, bas = pointe."""
import os, sys
import numpy as np
from pinceau import *
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
def S(x, n, k=1.0): return enregistre(x, os.path.join(OUT, n + '.png'), k)
def grille(F):
    yy, xx = np.mgrid[0:F.h * SS, 0:F.w * SS].astype(np.float32) / SS; return xx, yy
def blanc(a): return np.dstack([np.ones(a.shape + (3,), np.float32), np.clip(a, 0, 1)])
ETATS = {
    'feu': dict(c=['#ff9450', '#b3262c', '#571029', '#1f0820'], or_='#ffd98a', ns=['#3a1836', '#12071c'], v=['#ffd070', '#fb7433', '#d42f3a', '#6d1540'], f=['#fff3b8', '#ffc04d', '#ff7a2c', '#d8322f'], l=['#ffe9a6', '#f0662c', '#7c1c30', '#240c28'], fil='#fffbe6', trait='#22091f'),
    'cendre': dict(c=['#8fb0c8', '#3f5a80', '#22304f', '#0f1630'], or_='#e6d9b4', ns=['#2c3552', '#0d1226'], v=['#e8687a', '#b8243f', '#7a1232', '#3c0a28'], f=['#f6fbff', '#bcd6e8', '#6f96bd', '#33507f'], l=['#f2f4ee', '#8fa3ad', '#465c70', '#1b2740'], fil='#ffffff', trait='#080c1c'),
}
def contour(x, m, coul, seed, l=2.0, f=.9):
    """trait d'encre a epaisseur vivante, pose a l'interieur du bord"""
    h, w = m.shape; d = nd.distance_transform_edt(m > .5) / SS; e = l * (1 + .5 * bruit(h, w, 16 * SS, seed, 2)); k = np.clip((e - d) / .9, 0, 1) * (m > .3) * f
    return np.dstack([x[..., :3] * (1 - k[..., None]) + hexa(coul) * k[..., None], x[..., 3]])
def ligne(x, m, coul, a=1.0):
    k = (m * a)[..., None]; return np.dstack([x[..., :3] * (1 - k) + hexa(coul) * k, x[..., 3]])
def plaque(F, pts, E, seed, g, fil=None, smooth=True, pig=None, l=2.0, lum=None, fl=2.6):
    m = F.forme(pts, smooth); p = lavis(m, pig or E['c'], seed, bord=.5, bord_l=4, varie=.36, aureole=.25, grad=g, tremble=.5, lum=lum)
    if fil: p = ligne(p, F.trait(fil, [.8, fl, fl, .8]) * m, E['or_'], .95)
    return contour(p, m, E['trait'], seed + 1, l)

for nom, E in ETATS.items():
    # ------------------------------------------------ casque
    F = Feuille(300, 240); x, y = grille(F); gy = np.clip((y - 60) / 130 + (x - 170) ** 2 / 90000, 0, 1)
    # couvre-nuque : trois lames evasees
    t = plaque(F, [(96, 150), (58, 168), (18, 206), (46, 206), (92, 196), (124, 178)], E, 5, np.full(x.shape, .85), [(24, 203), (60, 200), (96, 190), (122, 176)])
    t = pose(t, plaque(F, [(90, 128), (48, 142), (6, 172), (36, 178), (84, 172), (122, 158)], E, 7, np.full(x.shape, .7), [(12, 171), (46, 174), (84, 167), (118, 156)]))
    t = pose(t, plaque(F, [(86, 106), (44, 114), (2, 136), (32, 146), (82, 146), (120, 136)], E, 9, np.full(x.shape, .5), [(8, 136), (40, 142), (80, 141), (116, 133)]))
    # visage dans l'ombre + mandibules
    v = F.forme([(108, 130), (160, 124), (222, 138), (224, 160), (206, 188), (176, 206), (142, 200), (114, 176)]); t = pose(t, contour(encre(v, 11, tuple(E['ns']), sec=.1, tremble=.5), v, E['trait'], 12, 2))
    t = pose(t, plaque(F, [(118, 158), (140, 182), (172, 196), (206, 190), (236, 196), (214, 212), (176, 220), (138, 206), (114, 182)], E, 13, np.clip((x - 110) / 110, 0, 1) * .5 + .3, [(120, 164), (142, 188), (174, 202), (230, 197)]))
    # arete dentelee : rostre devant, longues lames derriere
    for i, (a, b, c, d, s) in enumerate([((104, 76), (58, 40), (8, 30), (62, 72), 1), ((126, 62), (92, 22), (46, -2), (90, 58), 1), ((150, 56), (126, 18), (94, -6), (118, 50), 1), ((176, 58), (160, 26), (138, 6), (148, 54), 1)]):
        t = pose(plaque(F, [a, ((a[0] + b[0]) / 2 + 2, (a[1] + b[1]) / 2 - 3), b, (c[0], c[1] + 8), ((b[0] + d[0]) / 2 - 8, (b[1] + d[1]) / 2 + 8), d, (d[0] + 10, d[1] + 16), (a[0] + 4, a[1] + 14)], E, 17 + i * 2, np.clip((x - c[0]) / 70, 0, 1) * .65, l=1.8), t)
    # dome et visiere pointue
    dome = [(252, 140), (234, 112), (206, 80), (170, 58), (130, 54), (96, 72), (76, 104), (80, 134), (104, 146), (134, 136), (168, 128), (210, 132)]
    lum = .34 * np.exp(-((x - 150) ** 2 / 1500 + (y - 80) ** 2 / 160)) + .12 * np.exp(-((y - 70) / 8) ** 2)
    t = pose(t, plaque(F, dome, E, 31, gy, [(88, 138), (106, 141), (134, 131), (168, 123), (210, 127), (246, 138)], lum=lum, l=2.4, fl=4.4))
    t = ligne(t, F.trait([(112, 66), (150, 74), (196, 92), (236, 122)], [.6, 2.2, 2, .6]), E['trait'], .55); t = ligne(t, F.trait([(86, 98), (118, 92), (160, 100), (214, 122)], [.6, 2, 1.8, .5]), E['trait'], .45)
    # rostre
    t = pose(t, plaque(F, [(196, 78), (226, 72), (258, 52), (292, 22), (276, 62), (250, 92), (222, 104)], E, 35, np.clip((292 - x) / 90, 0, 1) * .7, [(206, 86), (236, 80), (266, 58), (288, 28)], l=1.8))
    S(t, 'he_tete_' + nom)
    # ------------------------------------------------ corps : plastron puis anneaux de carapace
    F = Feuille(130, 270); x, y = grille(F); g = np.clip((y - 10) / 250 * .75 + np.abs(x - 65) / 110, 0, 1)
    base = F.forme([(65, 4), (96, 14), (104, 60), (88, 112), (84, 170), (74, 230), (66, 264), (58, 230), (48, 170), (42, 112), (28, 60), (36, 14)]); c = encre(base, 41, tuple(E['ns']), sec=.1, tremble=.6)
    larg = [(236, 15, 30), (208, 22, 34), (178, 28, 38), (148, 33, 40), (116, 34, 40)]
    for i, (yy, w, h) in enumerate(larg):
        c = pose(c, plaque(F, [(65 - w, yy - 6), (65 - w * .6, yy - h * .5), (65, yy - h * .62), (65 + w * .6, yy - h * .5), (65 + w, yy - 6), (65 + w * 1.12, yy + 10), (65 + w * .5, yy + 4), (65, yy + 10), (65 - w * .5, yy + 4), (65 - w * 1.12, yy + 10)], E, 43 + i, np.clip(np.abs(x - 58) / 50 + .12 + i * .02, 0, 1), [(65 - w * 1.05, yy + 7), (65 - w * .5, yy), (65, yy + 6), (65 + w * .5, yy), (65 + w * 1.05, yy + 7)], l=1.8, fl=3))
    pl = [(65, 4), (98, 10), (118, 30), (114, 62), (98, 92), (78, 102), (65, 110), (52, 102), (32, 92), (16, 62), (12, 30), (32, 10)]
    c = pose(c, plaque(F, pl, E, 53, np.clip(np.abs(x - 56) / 64 + (y - 20) / 260, 0, 1), [(18, 66), (34, 88), (65, 104), (96, 88), (112, 66)], lum=.3 * np.exp(-((x - 46) ** 2 / 260 + (y - 34) ** 2 / 420)), l=2.2, fl=4))
    c = ligne(c, F.trait([(65, 12), (66, 50), (65, 104)], [1, 2.4, 1]), E['trait'], .6); c = ligne(c, F.trait([(24, 44), (44, 60), (65, 64), (86, 60), (108, 44)], [.8, 2.2, 2.6, 2.2, .8]), E['trait'], .5)
    S(c, 'he_corps_' + nom)
    # ------------------------------------------------ voile de cape : membrane nervuree, bord dechire
    F = Feuille(130, 330); x, y = grille(F); r = np.random.default_rng(3)
    G, D = [(56, 4)], [(74, 4)]
    for i, yy in enumerate([50, 100, 150, 200, 244]):
        w = [22, 38, 48, 54, 56][i]; G += [(65 - w - 5, yy), (65 - w + 9 * (i > 1), yy + 17)]; D += [(65 + w + 4, yy + 8), (65 + w - 11 * (i > 1), yy + 25)]
    bas = [(14, 296), (27, 268), (40, 318), (54, 276), (70, 328), (82, 282), (98, 312), (106, 270), (118, 288)]
    m = F.forme(G + bas + D[::-1]); vo = lavis(m, E['v'], 61, bord=.5, bord_l=3, varie=.5, aureole=.5, grad=np.clip((y - 10) / 290, 0, 1), opaque=.9, tremble=1.2)
    for i in range(7):
        s = (i - 3) / 3; z = F.trait([(65 + s * 4, 6), (65 + s * 30, 110), (65 + s * 48, 210), (65 + s * 50, 300)], [2.4, 2.4, 1.6, .5]) * m; vo = ligne(vo, z, E['v'][3], .5)
    S(contour(vo, m, E['v'][3], 63, 1.4, .7), 'he_voile_' + nom)
    # ------------------------------------------------ eventail de queue, criniere, antenne
    F = Feuille(80, 190); x, y = grille(F); pts = [(40, 6), (54, 40), (70, 100), (66, 150), (42, 186), (20, 152), (10, 100), (26, 40)]; q = plaque(F, pts, E, 71, np.clip(y / 190, 0, 1) * .9, [(40, 12), (42, 90), (42, 176)])
    for s in (-1, 1): q = ligne(q, F.trait([(40, 30), (40 + s * 12, 100), (40 + s * 10, 160)], [.6, 1.8, .6]), E['trait'], .4)
    S(q, 'he_queue_' + nom)
    F = Feuille(90, 300); x, y = grille(F)
    m = F.trait([(45, 6), (48, 80), (40, 170), (46, 292)], lambda t: 56 * (np.sin(np.clip(t * 1.25 + .12, 0, 1) * np.pi) ** .7 * (1 - t * .55)) * (.82 + .18 * np.sin(t * 19)) + 2 * (1 - t)); m2 = F.trait([(45, 6), (46, 70), (42, 140), (46, 220)], lambda t: 26 * np.sin(np.clip(t * 1.2 + .1, 0, 1) * np.pi) ** .8 * (1 - t * .5))
    fl = lavis(m, E['f'], 81, bord=.3, bord_l=4, varie=.5, aureole=.4, grad=np.clip(y / 290 + np.abs(x - 45) / 70 - .1, 0, 1), opaque=.96, tremble=2.4); fl = pose(fl, lavis(m2, E['f'][:2], 83, bord=.05, varie=.3, grad=np.clip(y / 220, 0, 1), opaque=.9, tremble=2)); fl[..., 3] *= np.clip((300 - y) / 130, 0, 1) ** .6
    S(fl, 'he_flamme_' + nom)
    F = Feuille(18, 300); S(lavis(F.trait([(9, 4), (9, 150), (9, 296)], [10, 6, 1.4]), [E['c'][1], E['c'][3]], 87, bord=.5, bord_l=1.5, tremble=.4), 'he_antenne_' + nom)
    # ------------------------------------------------ bras, gantelet, epauliere
    F = Feuille(44, 120); m = F.trait([(22, 6), (22, 60), (22, 114)], [26, 22, 18]); S(contour(encre(m, 91, tuple(E['ns']), sec=.05, tremble=.4), m, E['trait'], 92, 2), 'he_bras_' + nom)
    F = Feuille(150, 100); x, y = grille(F)  # avant-bras : coude a gauche, poing a droite
    gt = plaque(F, [(60, 40), (34, 20), (2, 8), (24, 40), (54, 58)], E, 95, np.clip(x / 60, 0, 1) * .5, l=1.6); gt = pose(gt, plaque(F, [(86, 34), (62, 14), (32, -2), (50, 34), (76, 52)], E, 97, np.clip((x - 30) / 60, 0, 1) * .5, l=1.6))
    p = F.forme([(104, 40), (128, 36), (144, 50), (142, 68), (124, 78), (102, 72)]); gt = pose(gt, contour(encre(p, 99, tuple(E['ns']), sec=.05, tremble=.4), p, E['trait'], 100, 2))
    for k in range(3): gt = ligne(gt, F.trait([(128, 46 + k * 9), (143, 48 + k * 9)], [1, 2]), E['trait'], .8)
    gt = pose(gt, plaque(F, [(18, 50), (44, 34), (92, 30), (112, 38), (114, 70), (92, 78), (44, 74), (18, 64)], E, 101, np.clip((y - 30) / 50, 0, 1), [(108, 38), (111, 54), (108, 72)], fl=4)); S(gt, 'he_gant_' + nom)
    F = Feuille(150, 130); x, y = grille(F); ep = None
    for i, pts in enumerate([[(30, 92), (66, 76), (112, 84), (132, 112), (92, 106), (60, 112), (24, 124)], [(28, 70), (64, 52), (112, 58), (138, 86), (100, 88), (62, 92), (14, 100)]]):
        q = plaque(F, pts, E, 111 + i, np.full(x.shape, .75 - i * .2), [pts[-1], pts[-2], pts[-3], pts[-4]]); ep = q if ep is None else pose(ep, q)
    for i, (a, b) in enumerate([((52, 46), (18, 8)), ((76, 36), (58, -6)), ((100, 40), (104, 2))]): ep = pose(ep, plaque(F, [(a[0] - 13, a[1] + 10), ((a[0] + b[0]) / 2 - 7, (a[1] + b[1]) / 2 + 2), (b[0], b[1] + 8), ((a[0] + b[0]) / 2 + 7, (a[1] + b[1]) / 2 + 4), (a[0] + 13, a[1] + 12)], E, 115 + i, np.clip((46 - y) / 46, 0, 1) * -.4 + .5, l=1.6))
    ep = pose(ep, plaque(F, [(24, 66), (36, 42), (72, 30), (112, 38), (134, 66), (104, 70), (64, 70)], E, 121, np.clip((y - 30) / 50, 0, 1) * .6, [(28, 65), (64, 66), (104, 66), (130, 64)], lum=.4 * np.exp(-((x - 66) ** 2 / 400 + (y - 44) ** 2 / 50)), fl=4)); S(ep, 'he_epaule_' + nom)
    # ------------------------------------------------ l'anneau-lame : dos epais vers la droite, ouverture a gauche, poignee en corde
    F = Feuille(360, 360); x, y = grille(F); X, Y = x - 180, y - 180; R = np.hypot(X, Y); th = np.arctan2(Y, X); ath = np.abs(th)
    ouv = 2.55; ep_ = 58 * np.clip(np.cos(np.clip(ath / ouv, 0, 1) * np.pi / 2), 0, 1) ** .72; dents = sum(13 * np.clip(1 - (ath - a) / .17, 0, 1) * (ath >= a) for a in (1.42, 1.74, 2.04))  # ergots
    Rb = 163 - 10 * (ath / ouv) ** 2; Rext = Rb + dents; m = np.clip((Rext - R) * SS, 0, 1) * np.clip((R - (Rb - ep_)) * SS, 0, 1) * (ath < ouv); pr = np.clip((Rext - R) / np.maximum(ep_, 1), 0, 1)
    la = lavis(m, E['l'], 131, bord=.35, bord_l=4, varie=.4, aureole=.4, grad=np.clip(.25 + pr * .75, 0, 1), tremble=0, lum=.22 * np.exp(-((th + .7) / .5) ** 2))
    k = np.clip((15 - (Rext - R)) / 1.5, 0, 1) * m * np.clip(ep_ / 24, 0, 1); la = np.dstack([la[..., :3] * (1 - .88 * k[..., None]) + hexa(E['fil']) * .88 * k[..., None], la[..., 3]])  # fil affute
    k = np.exp(-((Rext - R - 17) / 1.5) ** 2) * m; la = ligne(la, k, E['trait'], .7)
    for j in range(-4, 5): la = ligne(la, np.exp(-((th - j * .3 - .12 * np.sin((R - 110) / 7)) / .016) ** 2) * m * (pr > .42) * (pr < .88), E['trait'], .6)  # vagues gravees
    la = contour(la, m, E['trait'], 133, 2.2); po = F.trait([(222, 64), (206, 120), (200, 180), (206, 240), (222, 296)], [13, 11, 14, 11, 13]); pm = contour(lavis(po, E['l'][1:], 135, bord=.6, bord_l=3, tremble=.3), po, E['trait'], 136, 2)
    for j in range(7): pm = ligne(pm, F.trait([(190, 150 + j * 10), (212, 144 + j * 10)], 3), E['c'][2], .85)
    la = pose(pm, la); S(la, 'he_lame_' + nom)
# yeux : fentes blanches, teintees en jeu
F = Feuille(64, 34); S(blanc(F.forme([(4, 8), (24, 12), (46, 18), (60, 26), (40, 28), (18, 24)])), 'he_oeil'); F = Feuille(64, 20); S(blanc(F.trait([(6, 8), (32, 13), (58, 12)], [1, 4.5, 1])), 'he_oeil_clos')
# regards au choix dans le menu (meme cadre, meme ancrage) ; joie : utilise par l'histoire
F = Feuille(64, 34); C = lambda m: np.clip(m, 0, 1); S(blanc(F.trait([(6, 26), (18, 12), (32, 7), (46, 12), (58, 26)], [1, 7, 9, 7, 1])), 'he_oeil_joie')
S(blanc(C(F.ellipse(33, 12, 25, 20, .12) - 1.2 * F.ellipse(35, 3, 25, 18, .2))), 'he_oeil_croissant')
S(blanc(F.forme([(2, 14), (16, 5), (34, 4), (52, 13), (62, 25), (44, 30), (24, 29), (10, 23)]) * (1 - F.forme([(34, 1), (39, 17), (34, 33), (29, 17)]))), 'he_oeil_fente')
S(blanc(F.forme([(1, 17), (24, 12), (32, 0), (40, 12), (63, 17), (40, 22), (32, 34), (24, 22)], False)), 'he_oeil_eclat')
F = Feuille(64, 44); S(blanc(F.ellipse(32, 22, 19, 20)), 'he_oeil_lune'); S(blanc(C(F.ellipse(32, 22, 20, 20) - F.ellipse(32, 22, 13, 13)) + F.ellipse(32, 22, 5.5, 5.5)), 'he_oeil_anneau')
S(blanc(C(F.ellipse(13, 14, 8, 8.5) + F.ellipse(33, 11, 10, 10.5) + F.ellipse(53, 18, 7, 7.5) + F.ellipse(23, 33, 6, 6) + F.ellipse(42, 34, 7, 7))), 'he_oeil_essaim')
F = Feuille(118, 34); S(blanc(F.forme([(2, 6), (30, 8), (66, 12), (98, 15), (116, 20), (100, 27), (66, 27), (30, 23), (10, 16)]) * (1 - F.trait([(80, 2), (76, 34)], 4))), 'he_oeil_visiere')

# ---------------------------------------------------------------- effets (blancs)
H, W = 520, 150; F = Feuille(W, H); x, y = grille(F); u = x / W; t = y / H  # trainee de lame : bas = tranchant en mouvement, gauche/droite = interieur/exterieur
n = nd.gaussian_filter1d(np.random.default_rng(5).standard_normal(W * SS), 2.0); n /= n.std(); poil = np.interp(x * SS + 10 * bruit(H * SS, W * SS, 60, 6, 2), np.arange(W * SS), n)
bord = np.clip((u - .03) / .1, 0, 1) * np.clip((.985 - u) / .02, 0, 1); corps = .25 + .75 * np.clip(u, 0, 1) ** 1.3
S(blanc(bord * np.clip(corps * (t * 1.5) + .5 * poil * (1.15 - t) * np.clip(t * 4, 0, 1) * corps, 0, 1) * np.clip(t * 3, 0, 1)), 'fx_lame')
S(blanc(np.exp(-((u - .93) / .035) ** 2) * t ** 1.2 + .5 * np.exp(-((u - .8) / .12) ** 2) * t ** 2.5), 'fx_fil')  # liseret brulant
for i in range(2):  # choc : eclat de pinceau
    F = Feuille(340, 340); r = np.random.default_rng(20 + i); m = F.ellipse(170, 170, 26, 26); N = 13
    for j in range(N):
        a = j / N * 6.283 + r.uniform(-.16, .16) + i; L = r.uniform(70, 165) * (1 if j % 2 else .62); l = r.uniform(11, 22); m = np.maximum(m, F.trait([(170, 170), (170 + np.cos(a) * L * .5, 170 + np.sin(a) * L * .5), (170 + np.cos(a) * L, 170 + np.sin(a) * L)], [l, l * .7, .6]))
    S(blanc(deforme(m, 2.2, 12, 30 + i)), f'fx_choc_{i}')
F = Feuille(640, 60); x, y = grille(F); e = 24 * np.clip(np.sin(np.clip(x / 640, 0, 1) * np.pi), 0, 1) ** 1.6; S(blanc(np.clip((e - np.abs(y - 30)) / 2 + .2, 0, 1) * (e > .4)), 'fx_fente')
F = Feuille(200, 320); x, y = grille(F); X, Y = x - 40, y - 160; R = np.hypot(X, Y); th = np.abs(np.arctan2(Y, X)); e = 62 * np.clip(np.cos(np.clip(th / 1.5, 0, 1) * np.pi / 2), 0, 1) ** .8; d = 150 - R
n = nd.gaussian_filter1d(np.random.default_rng(9).standard_normal(400), 2.2); n /= n.std(); S(blanc(np.clip(d * 1.2, 0, 1) * np.clip((e - d) / 8, 0, 1) * (th < 1.5) * np.clip(1.1 - d / 62 + .3 * np.interp(R * 2, np.arange(400), n) * np.clip(d / 20, 0, 1), 0, 1)), 'fx_vague')
print('heros ok')
