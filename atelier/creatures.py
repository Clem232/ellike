"""Peint Ellike, les veilleuses, les creatures d'encre, le boss, les effets."""
import os, sys
import numpy as np
from pinceau import *
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
def S(x, n, k=1.0): return enregistre(x, os.path.join(OUT, n + '.png'), k)
def grille(F):
    yy, xx = np.mgrid[0:F.h * SS, 0:F.w * SS].astype(np.float32) / SS; return xx, yy

# ---------------------------------------------------------------- veilleuses
TEINTES = {  # tete (clair->fonce), manteau
 'safran': (['#ffeab0', '#f2c057', '#cf8a2c'], ['#f4cf72', '#d9922c', '#8f5523']),
 'mauve': (['#eadcf6', '#b99ad6', '#8262a8'], ['#cdb2e6', '#8c66b4', '#4d3a7c']),
 'menthe': (['#dff5e6', '#8fd0b4', '#4a9a8c'], ['#a9e0c4', '#4ba394', '#236070']),
 'azur': (['#dcecf8', '#8fbbe0', '#4a7cb4'], ['#a8cdea', '#4f86bf', '#2a4a86']),
}
F = Feuille(170, 160); x, y = grille(F)
tete_m = F.forme([(85, 10), (126, 20), (152, 54), (154, 92), (130, 132), (86, 146), (42, 134), (16, 96), (17, 56), (44, 20)])
Fc = Feuille(170, 190); cx, cy = grille(Fc)
corps_m = Fc.forme([(85, 8), (112, 18), (130, 52), (146, 96), (160, 140), (151, 160), (136, 150), (126, 168), (110, 178), (97, 160), (85, 172), (72, 182), (58, 166), (46, 172), (32, 160), (20, 166), (12, 142), (26, 96), (40, 52), (58, 18)])
Fn = Feuille(84, 54)
nag_m = Fn.forme([(6, 24), (24, 10), (52, 5), (76, 14), (79, 26), (66, 40), (44, 49), (22, 42)])
Fr = Feuille(44, 240); rx, ry = grille(Fr)
ruban_m = Fr.trait([(22, 4), (22, 80), (22, 160), (22, 234)], lambda t: 26 * (1 - t) ** .7 * (.75 + .25 * np.sin(t * 16)) + 3)
for nom, (pt, pc) in TEINTES.items():
    g = np.clip((y - 20) / 130 * .75 + (x - 85) ** 2 / 14000, 0, 1)
    lum = .28 * np.exp(-((x - 66) ** 2 + (y - 46) ** 2) / 900)
    t = lavis(tete_m, pt, 11, bord=.5, varie=.34, grad=g, lum=lum, aureole=.28)
    # collerette de taches pales
    for i, (a, b, r) in enumerate([(120, 34, 5), (134, 50, 4), (108, 24, 3.4), (141, 66, 3)]):
        z = F.ellipse(a, b, r, r * .85); t[..., :3] = t[..., :3] * (1 - .55 * z[..., None]) + np.array([1, .97, .9]) * .55 * z[..., None]
    S(t, f'el_tete_{nom}')
    g = np.clip((cy - 10) / 165, 0, 1)
    c = lavis(corps_m, pc, 23, bord=.6, varie=.45, grad=g, densite=.82, aureole=.45)
    for i, (a, b) in enumerate([((85, 40), (97, 158)), ((72, 46), (58, 160)), ((100, 46), (126, 150)), ((60, 52), (32, 146))]):  # plis
        z = Fc.trait([a, ((a[0] + b[0]) / 2 + (i - 1.5) * 4, (a[1] + b[1]) / 2), b], [1, 3, 2]); c[..., :3] *= (1 - .22 * z)[..., None]
    S(c, f'el_corps_{nom}')
    S(lavis(nag_m, pc, 31, bord=.5, grad=np.full(nag_m.shape, .35)), f'el_nageoire_{nom}')
    S(lavis(ruban_m, pc, 37, bord=.4, bord_l=2, grad=np.clip(ry / 220, 0, 1), opaque=.9), f'el_ruban_{nom}')
Ft = Feuille(20, 120); S(lavis(Ft.trait([(10, 4), (10, 116)], [9, 6, 5]), ['#b79a86', '#7b5a5c'], 41, bord=.4, bord_l=1.5), 'el_tige')
Fa = Feuille(96, 96); ax, ay = grille(Fa)
an = np.clip(Fa.ellipse(48, 48, 40, 40) - Fa.ellipse(48, 48, 29.5, 29.5), 0, 1)
S(lavis(an, ['#f7e7bd', '#d7a95c', '#8d5a33'], 43, bord=.55, bord_l=2, grad=np.clip((ax + ay) / 190, 0, 1), tremble=.6), 'el_anneau')
Fo = Feuille(30, 40)
o = encre(Fo.ellipse(15, 20, 9.5, 14), 51, ('#3a2c4a', '#1b1226'), tremble=.4); z = Fo.ellipse(11.5, 13.5, 3.4, 4.2); o[..., :3] = o[..., :3] * (1 - z[..., None]) + z[..., None]
z = Fo.ellipse(18, 26, 1.8, 2.1); o[..., :3] = o[..., :3] * (1 - .7 * z[..., None]) + .7 * z[..., None]; S(o, 'el_oeil')
Fz = Feuille(40, 24); S(encre(np.clip(Fz.trait([(4, 7), (12, 15), (22, 17), (36, 9)], [1.5, 6, 6.5, 1.5]), 0, 1), 52, ('#3a2c4a', '#1b1226'), tremble=.3), 'el_oeil_clos')
S(encre(Fz.trait([(5, 17), (14, 9), (25, 8), (35, 15)], [1.5, 5, 5, 1.5]), 53, ('#3a2c4a', '#1b1226'), tremble=.3), 'el_oeil_joie')
Fb = Feuille(20, 20); S(encre(np.clip(Fb.ellipse(10, 10, 6, 6.6) - Fb.ellipse(10, 10, 2.6, 3), 0, 1), 54, ('#5a3848', '#2b1830'), tremble=.2), 'el_bouche')
Fj = Feuille(40, 28); j = lavis(Fj.ellipse(20, 14, 15, 9), ['#ff9d8c'], 55, bord=.1); j[..., 3] = nd.gaussian_filter(j[..., 3], 5) * .75; S(j, 'el_joue')

# ---------------------------------------------------------------- encre : barbouille
F = Feuille(210, 160); x, y = grille(F)
m = F.forme([(18, 84), (30, 54), (58, 34), (72, 12), (92, 30), (112, 18), (124, 32), (150, 30), (160, 48), (184, 62), (196, 84), (182, 104), (166, 116), (150, 136), (128, 126), (108, 146), (92, 128), (64, 132), (36, 114)])
b = encre(m, 61, reflet=.28 * np.exp(-((x - 88) ** 2 + (y - 52) ** 2) / 1300)); 
gueule = F.trait([(19, 92), (40, 97), (60, 92)], [2, 5, 1.5]); b[..., :3] = b[..., :3] * (1 - .75 * gueule[..., None]) + hexa('#a8b6c9') * .75 * gueule[..., None]
S(b, 'barb_corps')
Fq = Feuille(120, 130); S(encre(Fq.forme([(8, 62), (34, 48), (66, 22), (104, 6), (92, 40), (110, 62), (88, 80), (106, 120), (66, 104), (32, 78)]), 62, sec=.8), 'barb_queue')
Fe = Feuille(50, 50); e = Fe.ellipse(25, 25, 18, 18); ee = np.dstack([np.ones(e.shape + (3,)) * hexa('#eef3f0'), e]); z = Fe.ellipse(21, 26, 7, 8); ee[..., :3] = ee[..., :3] * (1 - z[..., None]) + hexa('#0d1220') * z[..., None]
an = np.clip(Fe.ellipse(25, 25, 19, 19) - Fe.ellipse(25, 25, 15, 15), 0, 1)[..., None]; ee[..., :3] = ee[..., :3] * (1 - an * .7) + hexa('#5d7391') * an * .7; S(ee, 'encre_oeil')

# ---------------------------------------------------------------- plume (poisson a bec de plume)
F = Feuille(330, 110); x, y = grille(F)
m = F.forme([(120, 36), (164, 24), (214, 22), (262, 36), (302, 52), (318, 56), (300, 64), (260, 80), (212, 90), (162, 84), (120, 72), (112, 54)])
b = encre(m, 71, reflet=.3 * np.exp(-((y - 38) / 10) ** 2) * (x > 120))
bec = F.forme([(6, 54), (44, 46), (84, 30), (120, 32), (132, 54), (120, 76), (84, 78), (44, 62)])
b = pose(b, lavis(bec, ['#e9d9a8', '#b98a45', '#6b4226'], 72, bord=.8, bord_l=2.5, grad=np.clip((y - 30) / 46, 0, 1), tremble=.5))
fente = F.trait([(8, 54), (84, 54)], [1.2, 2.6]); trou = F.ellipse(88, 54, 5, 5); z = np.maximum(fente, trou)[..., None]; b[..., :3] = b[..., :3] * (1 - z) + hexa('#0d1220') * z
d = F.trait([(170, 26), (196, 6), (236, 2), (222, 24)], [2, 10, 6, 3]); b = pose(encre(d, 73, sec=.8), b); S(b, 'plume_corps')
Fq = Feuille(110, 130); S(encre(Fq.forme([(6, 64), (30, 54), (60, 18), (98, 4), (78, 44), (70, 64), (80, 88), (100, 126), (58, 110), (30, 76)]), 74, sec=.8), 'plume_queue')

# ---------------------------------------------------------------- pleureuse (meduse)
F = Feuille(210, 160); x, y = grille(F)
m = F.forme([(16, 110), (20, 66), (52, 24), (104, 8), (158, 24), (190, 66), (194, 110), (182, 128), (166, 114), (148, 134), (128, 118), (106, 138), (84, 118), (62, 134), (46, 114), (28, 130)])
b = encre(m, 81, ('#4c5f86', '#10162a'), reflet=.35 * np.exp(-((x - 76) ** 2 / 1500 + (y - 48) ** 2 / 500)))
for i in range(5):
    z = F.trait([(104 + (i - 2) * 8, 14), (104 + (i - 2) * 26, 60), (104 + (i - 2) * 36, 116)], [1, 2.4, 1.4])[..., None]; b[..., :3] = b[..., :3] * (1 - .35 * z) + hexa('#8fa3c9') * .35 * z
for a in (72, 136):  # yeux tristes
    z = F.trait([(a - 14, 86), (a, 92 if a < 100 else 92), (a + 14, 86)], [2, 6, 2])[..., None]; b[..., :3] = b[..., :3] * (1 - z) + hexa('#e8eeea') * z
S(b, 'pleur_cloche')
Ft = Feuille(34, 230); S(encre(Ft.trait([(17, 4), (17, 70), (17, 150), (17, 226)], lambda t: 16 * (1 - t) ** .6 * (.7 + .3 * np.sin(t * 30)) + 2), 82, sec=.9), 'encre_fil')

# ---------------------------------------------------------------- pate (oursin)
F = Feuille(120, 120); x, y = grille(F)
S(encre(F.ellipse(60, 60, 46, 44), 91, reflet=.35 * np.exp(-((x - 46) ** 2 + (y - 42) ** 2) / 260)), 'pate_corps')
F = Feuille(26, 130); S(encre(F.trait([(13, 126), (13, 60), (13, 4)], [13, 8, 1.2]), 92, sec=.5), 'pate_pique')

# ---------------------------------------------------------------- Loupiote, le faux phare
def loupiote(mode):
    enc = mode == 'encre'
    def P(m, pig, seed, g, **k): return encre(m, seed, ('#3b4d70', '#0a0e1b'), sec=.4, tremble=2.4, reflet=k.get('lum')) if enc else lavis(m, pig, seed, grad=g, bord_l=6, bord=.6, tremble=2, lum=k.get('lum'), varie=.55)
    peau = ['#ffd58a', '#ee9440', '#b4502f', '#6c2b38']
    F = Feuille(800, 640); x, y = grille(F)
    m = F.forme([(96, 250), (130, 176), (206, 108), (310, 66), (420, 60), (530, 92), (622, 154), (690, 224), (758, 266), (770, 306), (712, 336), (668, 396), (594, 462), (500, 508), (404, 522), (330, 506), (300, 452), (262, 396), (196, 356), (122, 336), (70, 312)])
    L = .34 * np.exp(-((x - 330) ** 2 / 26000 + (y - 150) ** 2 / 5000)); b = P(m, peau, 101, np.clip((y - 60) / 430, 0, 1), lum=L)
    r = np.random.default_rng(5)
    for i in range(60):  # verrues et taches
        a, c = r.uniform(170, 690), r.uniform(90, 470); s = r.uniform(3, 13); z = F.ellipse(a, c, s, s * .8)[..., None]
        if enc: b[..., :3] = b[..., :3] * (1 - .3 * z) + hexa('#5a6f98') * .3 * z
        else: b[..., :3] = b[..., :3] * (1 - .28 * z) + hexa('#7a2c34' if i % 3 else '#fff0c4') * .28 * z
    # gencive et dents hautes
    g = F.trait([(84, 306), (150, 322), (220, 350), (290, 400), (322, 452)], [10, 22, 26, 22, 8])
    b = pose(b, encre(g, 102, ('#4a2f4c', '#1b0f22')) if enc else lavis(g, ['#d98a8a', '#8c3a4e'], 102, bord_l=4), 'dedans')
    dents = [((96, 308), 12, 62, -4), ((130, 316), 13, 92, 0), ((166, 326), 12, 70, 4), ((202, 340), 14, 104, 8), ((240, 362), 12, 72, 10), ((274, 388), 12, 84, 12), ((304, 420), 9, 46, 12)]
    Fb = Feuille(800, 640)
    for i, ((a, c), l, h, k) in enumerate(dents):
        t = Fb.forme([(a - l, c), (a + l, c + 4), (a + k + 2, c + h), (a + k - 2, c + h)], False); b = pose(lavis(t, ['#fbf4dc', '#cdb98c'], 110 + i, bord=.5, grad=np.clip((c + h - y) / h, 0, 1), tremble=.8), b)
    for i in range(5):  # epines dorsales
        a = 360 + i * 62; c = 62 + (i ** 1.8) * 9; t = F.trait([(a, c + 34), (a + 30, c - 16), (a + 74, c - 44 + i * 4)], [64, 34, 3]); b = pose(P(t, peau[1:], 120 + i, np.full(t.shape, .6)), b)
    S(b, f'loup_corps_{mode}')
    F = Feuille(420, 300); x, y = grille(F)
    m = F.forme([(34, 92), (96, 120), (176, 128), (262, 116), (336, 84), (392, 58), (404, 110), (376, 190), (306, 250), (210, 268), (120, 238), (52, 170)])
    b = P(m, peau, 131, np.clip((y - 60) / 200, 0, 1))
    g = F.trait([(40, 100), (100, 128), (180, 136), (266, 122), (340, 90)], [12, 20, 22, 18, 6]); b = pose(b, encre(g, 132, ('#4a2f4c', '#1b0f22')) if enc else lavis(g, ['#d98a8a', '#8c3a4e'], 132, bord_l=4), 'dedans')
    for i, (a, c, l, h, k) in enumerate([(58, 112, 11, 74, -6), (94, 126, 13, 100, -4), (134, 132, 11, 66, 0), (174, 134, 13, 92, 2), (216, 130, 11, 60, 2), (256, 122, 12, 78, 6), (296, 106, 9, 44, 6)]):
        t = F.forme([(a - l, c), (a + l, c), (a + k + 2, c - h), (a + k - 2, c - h)], False); b = pose(lavis(t, ['#fbf4dc', '#cdb98c'], 140 + i, bord=.5, grad=np.clip((y - c + h) / h, 0, 1), tremble=.8), b)
    S(b, f'loup_machoire_{mode}')
    F = Feuille(260, 320); x, y = grille(F)
    S(P(F.forme([(14, 160), (60, 140), (120, 80), (190, 22), (246, 12), (228, 74), (242, 124), (214, 162), (240, 214), (222, 262), (244, 310), (180, 296), (112, 238), (60, 184)]), peau[1:], 151, np.clip(x / 240, 0, 1)), f'loup_queue_{mode}')
    F = Feuille(220, 200); x, y = grille(F)
    S(P(F.forme([(12, 60), (50, 30), (110, 20), (176, 34), (208, 76), (190, 92), (200, 124), (168, 130), (166, 164), (130, 152), (112, 182), (84, 150), (44, 116)]), peau[1:], 161, np.clip(x / 200, 0, 1)), f'loup_nageoire_{mode}')
    F = Feuille(110, 110)
    e = F.ellipse(55, 55, 44, 44); o = lavis(e, ['#fdf6da', '#e6cf8e'] if not enc else ['#f2f6ec', '#b9c8c4'], 171, bord=.8, bord_l=5); z = F.ellipse(44, 56, 15 if enc else 24, 17 if enc else 26)[..., None]; o[..., :3] = o[..., :3] * (1 - z) + hexa('#140d1c') * z
    z = F.ellipse(36, 46, 5, 6)[..., None]; o[..., :3] = o[..., :3] * (1 - z) + z; S(o, f'loup_oeil_{mode}')
loupiote('encre'); loupiote('couleur')
Ft = Feuille(30, 300); S(encre(Ft.trait([(15, 4), (15, 296)], [24, 14, 8]), 181, sec=.4), 'loup_tige_encre'); S(lavis(Ft.trait([(15, 4), (15, 296)], [24, 14, 8]), ['#ee9440', '#8a3a33'], 181, bord_l=2), 'loup_tige_couleur')
F = Feuille(130, 160); x, y = grille(F)  # leurre : une minuscule lanterne de phare
g = F.forme([(34, 50), (96, 50), (104, 112), (26, 112)], False); b = lavis(g, ['#fff6cf', '#ffd978'], 191, bord=.4, bord_l=4)
for m in [F.forme([(20, 112), (110, 112), (104, 128), (26, 128)], False), F.forme([(24, 50), (106, 50), (88, 26), (65, 8), (42, 26)], False), F.trait([(50, 50), (48, 112)], 3), F.trait([(80, 50), (82, 112)], 3), F.trait([(65, 128), (65, 152)], [10, 4])]: b = pose(b, encre(m, 192, tremble=.8))
S(b, 'loup_leurre')
print('creatures ok')
