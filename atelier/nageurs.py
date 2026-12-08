"""Grands animaux articules : chaque aquarelle est demontee en bandes droites (corps, nageoires, lobes de queue, bras).
Une bande est la peinture depliee le long d'une ligne dessinee a la main : le jeu la recourbe ensuite sur une ligne vivante (faune.js).
Sortie : js/art_vie.js, troisieme page d'atlas, independante de js/art.js.   python nageurs.py [dossier_apercu]"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
APERCU = sys.argv[1] if len(sys.argv) > 1 else None
ICI = os.path.dirname(os.path.abspath(__file__)); sys.argv = ['x', os.path.join(APERCU or ICI, 'tmp_nageurs')]
from decoupe import cutout, crop, largest, load, pieces
from pinceau import spline
try: os.rmdir(sys.argv[1])
except OSError: pass
SPR = {}

def ligne(pts, pas=1.):
    """ligne lisse, un point par pixel de longueur"""
    P = spline(pts, 30, False); l = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = int(round(l[-1] / pas)) + 1; s = np.linspace(0, l[-1], n)
    X, Y = np.interp(s, l, P[:, 0]), np.interp(s, l, P[:, 1]); k = max(2, n // 40); X, Y = nd.gaussian_filter1d(X, k, mode='nearest'), nd.gaussian_filter1d(Y, k, mode='nearest'); return X, Y

def lit(a, y, x):
    pm = a.copy(); pm[..., :3] *= pm[..., 3:]
    return np.dstack([nd.map_coordinates(pm[..., i], [y, x], order=1, mode='constant') for i in range(4)])

def masque(a, poly, flou=0):
    im = Image.new('L', (a.shape[1], a.shape[0]), 0); ImageDraw.Draw(im).polygon([tuple(p) for p in poly], fill=255); m = np.asarray(im).astype(np.float32) / 255
    return nd.gaussian_filter(m, flou) if flou else m

def bande(a, pts, demi, ote=(), garde=None, pas=1., fondu=(0, 0), dorsal=1):
    """deplie l'image : lignes = le long du corps, colonnes = en travers (colonne 0 : dos si dorsal=1). ote : polygones effaces puis repeints d'apres leurs voisins"""
    X, Y = ligne(pts, pas); dx, dy = np.gradient(X), np.gradient(Y); l = np.hypot(dx, dy); nx, ny = dy / l * dorsal, -dx / l * dorsal; w = int(2 * demi / pas)
    d = (np.arange(w) - (w - 1) / 2) * pas; gx, gy = X[:, None] + nx[:, None] * d, Y[:, None] + ny[:, None] * d
    if garde is not None: a = a.copy(); a[..., 3] *= masque(a, garde, 1.2)
    r = lit(a, gy, gx)
    if len(ote):
        m = np.zeros(a.shape[:2], np.float32)
        for p in ote: m = np.maximum(m, masque(a, p))
        e = nd.map_coordinates(m, [gy, gx], order=1) > .02; e = nd.binary_dilation(e, iterations=2); H = r.shape[0]; s = np.arange(H); mi = w // 2; o = r.copy()
        for cote in (1, -1):  # chaque moitie : contour prolonge d'une courbe, motif etire entre les deux rives du trou
            col = np.arange(mi, w) if cote > 0 else np.arange(mi - 1, -1, -1); R, E = r[:, col], e[:, col]; tr = E.any(1)
            if not tr.any(): continue
            bord = np.array([(np.nonzero(q[:, 3] > .5)[0].max() + 1.) if (q[:, 3] > .5).any() else 0. for q in R]); ok = ~tr
            if ok.sum() < 8: ok = s < H // 3
            lisse = np.interp(s, s[ok], nd.gaussian_filter1d(bord[ok], 2)); lisse = np.where(tr, nd.gaussian_filter1d(lisse, 14), lisse); lisse = np.maximum(lisse, 3); M = len(col); u = np.linspace(0, 1, M); ii = np.arange(M)
            X = np.clip(u[None] * (lisse[:, None] - 1.5), 0, M - 1); Yl = np.repeat(s[:, None], M, 1); C = np.where(R[..., 3:] > .5, R[..., :3] / np.maximum(R[..., 3:], .5), np.nan)
            q = np.stack([nd.map_coordinates(np.nan_to_num(C[..., k], nan=-9), [Yl, X], order=0) for k in range(3)], 2); qe = (nd.map_coordinates(E.astype(np.float32), [Yl, X], order=1) > .02) | (q[..., 0] < 0)  # on travaille dans un corps aux bords droits
            for c in range(M):
                k = ~qe[:, c]
                if k.any() and not k.all():
                    v = np.stack([nd.gaussian_filter1d(q[k, c, i], 1.2) for i in range(3)], 1)
                    for i in range(3): q[~k, c, i] = np.interp(s[~k], s[k], v[:, i])
            U = np.clip(ii[None] / lisse[:, None], 0, 1) * (M - 1); re = np.stack([nd.map_coordinates(q[..., i], [Yl, U], order=1) for i in range(3)], 2); al = np.clip(lisse[:, None] - ii[None] + .5, 0, 1) * (lisse[:, None] > 3.2)
            z = np.zeros(E.shape, bool); z[:, :] = E; f = nd.gaussian_filter(z.astype(np.float32), 1.6)[..., None]; f = np.where(z[..., None], np.maximum(f, .6), f * tr[:, None, None]); o[:, col] = R * (1 - f) + np.dstack([np.clip(re, 0, 1) * al[..., None], al]) * f
        r = o
    t = np.arange(r.shape[0]) * pas
    if fondu[0]: r *= np.clip(t / fondu[0], 0, 1)[:, None, None]
    if fondu[1]: r *= np.clip((t[-1] - t) / fondu[1], 0, 1)[:, None, None]
    al = np.clip(r[..., 3:], 0, 1); return np.dstack([np.clip(r[..., :3] / np.maximum(al, 1e-4), 0, 1), al[..., 0]])

def range_(n, x, k=1., net=.16):
    """net : seuil d'alpha, retire le lisere clair du papier"""
    x = x.copy(); x[..., 3] = np.clip((x[..., 3] - net) / (1 - net), 0, 1); h, w = x.shape[:2]; pm = x.copy(); pm[..., :3] *= pm[..., 3:]
    if k != 1: pm = np.dstack([np.asarray(Image.fromarray(pm[..., i].astype(np.float32), 'F').resize((max(2, round(w * k)), max(2, round(h * k))), Image.LANCZOS if k < 1 else Image.BICUBIC)) for i in range(4)])
    a = np.clip(pm[..., 3:], 0, 1); SPR[n] = np.dstack([np.clip(pm[..., :3] / np.maximum(a, 1e-3), 0, 1), a[..., 0]])

def ventre(x, s=9):
    """contour du ventre (bord droit) repris d'un seul trait"""
    H, W = x.shape[:2]; c = np.arange(W); a = x[..., 3] > .5; b = np.array([c[q].max() + 1. if q.any() else 0. for q in a]); l = nd.gaussian_filter1d(nd.median_filter(b, 2 * s + 1), s); y = x.copy(); l = np.where(b < 1, 0, l)
    for i in np.nonzero(b)[0][H // 20:]:
        e = int(min(b[i], l[i])) - 2; m = c >= e
        if e > W // 2 - 4: y[i, m, :3] = x[i, max(e - 1, 0), :3]; y[i, m, 3] = np.clip(l[i] - c[m] + .5, 0, 1)
    return y

def ronge(x, n=1.5):
    """mange le bord : les detourages gardent un lisere de papier blanc"""
    g = nd.gaussian_filter(x[..., 3], 1.3); d = nd.distance_transform_edt(g > .5); y = x.copy(); y[..., 3] = np.clip(nd.gaussian_filter(np.clip(d / n - .6, 0, 1), .8) * 1.15 - .05, 0, 1)
    c = d > n + 1.5; i = nd.distance_transform_edt(~c, return_distances=False, return_indices=True); t = np.clip((n + 2.5 - d) / 2.5, 0, 1)[..., None]; y[..., :3] = x[..., :3] * (1 - t) + x[i[0], i[1], :3] * t; return y

# ------------------------------------------------------------------ rorqual : grande baleine de l'anse
feuille = cutout(load('sprite-sheets/mermaid_reef_illustration_sheet.jpg'), hole=400, thr=.09); r = ronge(pieces(feuille, 0, 700)[2])
nag = [(214, 196), (236, 180), (264, 166), (264, 196), (252, 222), (238, 246), (206, 284), (150, 304), (150, 290), (192, 262), (206, 236)]
loin = [(283, 206), (300, 194), (320, 182), (324, 240), (300, 276), (276, 292)]
queue = [(0, 0), (150, 0), (150, 70), (100, 86), (66, 106), (59, 98), (52, 92), (47, 101), (0, 78)]
range_('rorqual_corps', ventre(bande(r, [(428, -2), (378, 42), (330, 85), (290, 125), (250, 160), (200, 186), (155, 192), (113, 187), (82, 169), (63, 140), (55, 108), (56, 84)], 66, [nag, loin, queue])))
range_('rorqual_nage', bande(r, [(240, 160), (234, 190), (222, 222), (202, 252), (178, 280), (154, 300)], 27, garde=[(210, 160), (272, 150), (266, 190), (256, 222), (240, 250), (206, 290), (150, 304), (148, 288), (192, 260), (205, 236), (213, 200)], fondu=(34, 0)))
range_('rorqual_lobe', bande(r, [(52, 92), (74, 76), (100, 62), (124, 44), (141, 12)], 25, garde=[(44, 70), (66, 54), (100, 34), (130, 10), (146, 10), (146, 60), (110, 84), (66, 108), (50, 100)], fondu=(10, 0), dorsal=-1))

# ------------------------------------------------------------------ baleine a bosse : la geante du tombant
b = ronge(largest(cutout(load('sprites/creatures/dolphin_watercolor.jpg'), hole=99999))[0], 2)
nag = [(258, 356), (268, 336), (290, 344), (330, 384), (366, 418), (392, 450), (414, 500), (422, 570), (412, 632), (398, 626), (376, 584), (352, 548), (322, 510), (296, 470), (272, 420)]
loin = [(346, 190), (364, 232), (376, 290), (520, 320), (520, 180)]
queue = [(0, 760), (100, 764), (141, 795), (126, 815), (140, 823), (170, 815), (205, 840), (215, 988), (0, 988)]
range_('bosse_corps', ventre(bande(b, [(170, -8), (198, 90), (236, 180), (260, 270), (270, 360), (268, 440), (260, 520), (249, 600), (231, 680), (203, 740), (170, 788), (150, 810)], 136, [nag, loin, queue])), .92)
range_('bosse_nage', bande(b, [(256, 300), (276, 350), (306, 402), (346, 462), (382, 530), (402, 590), (411, 634)], 50, garde=[(240, 300), (272, 296), (280, 340), (320, 383), (363, 426), (387, 458), (405, 510), (413, 560), (408, 630), (402, 624), (381, 590), (359, 554), (338, 520), (314, 485), (292, 446), (268, 404), (248, 362)], fondu=(64, 0)), .9)
range_('bosse_lobe', bande(b, [(142, 806), (110, 802), (74, 796), (38, 796), (4, 814)], 36, garde=[(148, 798), (140, 792), (110, 764), (40, 764), (0, 800), (0, 820), (60, 818), (110, 838), (134, 828)], fondu=(12, 0), dorsal=-1), .9)

# ------------------------------------------------------------------ cachalot : passe derriere l'epave
c = ronge(largest(cutout(load('sprites/creatures/whale_blue_watercolor.jpg'), hole=99999, thr=.035, soft=.1))[0], 2.6); c[..., :3] = np.clip(c[..., :3] * .93, 0, 1) ** 1.18
nag = [(108, 224), (124, 219), (143, 217), (149, 232), (154, 242), (152, 292), (110, 292)]
queue = [(288, 0), (384, 0), (384, 80), (348, 88), (344, 70), (343, 40), (337, 40), (334, 62), (327, 84), (318, 84)]
range_('cachalot_corps', bande(c, [(18, 62), (75, 113), (115, 148), (155, 179), (200, 198), (245, 202), (285, 186), (313, 155), (330, 115), (337, 80), (340, 46)], 82, [nag, queue], dorsal=-1), 1.1)
range_('cachalot_nage', bande(c, [(128, 208), (130, 236), (135, 262), (140, 290)], 23, garde=[(112, 214), (138, 220), (147, 236), (150, 246), (143, 288), (136, 288), (116, 250)], fondu=(24, 0), dorsal=-1), 1.1)
range_('cachalot_lobe', bande(c, [(334, 86), (324, 62), (312, 36), (296, 6)], 22, garde=[(328, 88), (300, 60), (290, 4), (310, 4), (336, 34), (340, 80)], fondu=(8, 0)), 1.1)

# ------------------------------------------------------------------ dauphin : ventre repeint (le detourage l'avait mordu)
d = pieces(cutout(load('sprite-sheets/marine_creatures_sheet.jpg'), hole=9999), 1, 700)[7]
v = masque(d, [(30, 52), (62, 49), (100, 50), (118, 60), (112, 84), (86, 73), (70, 66), (50, 59)], .8); k = v * (1 - d[..., 3]); d[..., :3] = d[..., :3] * (1 - k[..., None]) + np.array([.95, .96, .97]) * k[..., None]; d[..., 3] = np.maximum(d[..., 3], v); d = ronge(d, 1.4)
nag = [(82, 58), (90, 54), (97, 58), (105, 76), (107, 102), (98, 100), (84, 72)]; loin = [(62, 86), (73, 67), (84, 70), (80, 80)]
queue = [(180, 170), (204, 143), (209, 147), (216, 143), (228, 160), (228, 183), (180, 183)]
range_('dauphin_corps', ventre(bande(d, [(0, 51), (30, 45), (60, 36), (90, 35), (125, 49), (152, 65), (174, 84), (193, 107), (205, 130), (211, 150)], 44, [nag, loin, queue], pas=.75, dorsal=-1)))
range_('dauphin_nage', bande(d, [(89, 52), (93, 68), (99, 86), (104, 102)], 13, garde=[(85, 62), (90, 57), (96, 60), (103, 78), (104, 99), (98, 96)], pas=.6, fondu=(5, 0), dorsal=-1))
range_('dauphin_lobe', bande(d, [(209, 141), (213, 154), (219, 167), (227, 182)], 12, garde=[(206, 138), (215, 140), (224, 158), (228, 183), (220, 180), (208, 158)], pas=.6, fondu=(3, 0), dorsal=-1))

# ------------------------------------------------------------------ calmar : manteau d'un bloc, bras libres
q = ronge(pieces(feuille, 0, 700)[4], 1.4)
bras = [(132, 222), (120, 226), (0, 262), (0, 420), (258, 420), (258, 280), (206, 244), (197, 228), (190, 240), (172, 252), (150, 254), (136, 240)]
range_('calmar_corps', bande(q, [(210, -4), (197, 60), (185, 120), (176, 180), (166, 252)], 66, [bras], fondu=(0, 14)))
range_('calmar_bras_0', bande(q, [(141, 238), (143, 290), (141, 335), (120, 376), (80, 411)], 9, garde=[(134, 236), (150, 236), (152, 340), (126, 388), (80, 414), (76, 404), (112, 370), (134, 330)], fondu=(12, 0)), 1.2)
range_('calmar_bras_1', bande(q, [(126, 262), (92, 303), (73, 335), (69, 365), (76, 396)], 9, garde=[(118, 258), (134, 268), (100, 306), (82, 340), (78, 366), (80, 398), (64, 396), (60, 350), (72, 316)], fondu=(14, 0)), 1.2)

# ------------------------------------------------------------------ raie manta : ailes d'un bloc, queue libre
m = ronge(largest(cutout(load('sprites/creatures/stingray_watercolor.jpg'), hole=99999))[0], 1.6); co = m.copy(); co[278:, 218:236, 3] = 0; co[290:] = 0; range_('manta_corps', crop(co), .9)
range_('manta_queue', bande(m, [(227, 270), (226, 340), (210, 380), (176, 450), (172, 520), (196, 580), (250, 604), (300, 574), (312, 552)], 8), .7)

# ------------------------------------------------------------------ meduse : cloche, bras volants, filaments
j = cutout(load('sprites/creatures/jellyfish_watercolor.jpg'), hole=200, thr=.07); j = crop(j); j = j[:, 152:] if j.shape[1] > 400 else j
# le fond de papier gris laisse des points : on ne garde que la meduse
lab, n = nd.label(nd.binary_dilation(j[..., 3] > .3, iterations=1)); s = nd.sum(j[..., 3], lab, np.arange(n + 1)); j[..., 3] *= (s > 160)[lab]; gris = (j[..., :3].max(2) - j[..., :3].min(2) < .07) & (j[..., :3].min(2) > .62); j[..., 3] *= 1 - nd.gaussian_filter(gris.astype(np.float32), .7) * (np.arange(j.shape[0])[:, None] > 305); j = ronge(j, 1)
O = np.array([152, 0])
def J(*p): return [tuple(np.array(x) - O) for x in p]
cl = j.copy(); cl[..., 3] *= masque(j, J((150, 90), (450, 90), (450, 298), (436, 304), (404, 303), (372, 300), (340, 304), (300, 302), (270, 296), (240, 302), (206, 306), (172, 304), (150, 290)), .8); range_('meduse_cloche', crop(cl), .8)
range_('meduse_bras_0', bande(j, J((268, 292), (242, 350), (222, 410), (228, 470), (252, 530), (262, 590), (286, 650), (292, 710), (286, 770), (290, 822)), 46, garde=J((250, 290), (296, 296), (282, 344), (268, 380), (270, 430), (268, 490), (284, 560), (292, 600), (306, 640), (304, 700), (298, 760), (296, 824), (280, 820), (274, 740), (270, 680), (262, 640), (240, 612), (250, 570), (220, 510), (196, 470), (196, 360)), fondu=(10, 0)), .7)
range_('meduse_bras_1', bande(j, J((372, 290), (382, 340), (376, 390), (392, 440), (406, 490), (390, 550), (390, 610), (380, 670), (366, 730), (378, 792)), 52, garde=J((356, 290), (410, 290), (400, 380), (424, 440), (446, 480), (434, 548), (406, 580), (402, 620), (398, 670), (376, 740), (386, 794), (362, 750), (358, 690), (370, 620), (356, 580), (368, 540), (362, 500), (380, 480), (364, 446), (340, 400), (336, 390)), fondu=(10, 0)), .7)
range_('meduse_fil', bande(j, J((196, 500), (200, 530), (176, 560), (200, 596), (178, 640), (180, 660), (206, 700), (210, 732)), 22, garde=J((150, 490), (214, 490), (216, 740), (150, 740)), fondu=(12, 10)), .6)

# ------------------------------------------------------------------ flore : aquarelles qui remplacent des dessins trop plats
from decoupe import singles
for n, h in (('algue_pastel', 720), ('corail_rouge_or', 640)):
    p, kw, _ = singles[n]; x = ronge(largest(cutout(load(p), **kw))[0], 1.2); range_(n, x, min(1, h / max(x.shape[:2])))
for n, p, h, kw in (('algue_pourpre', 'flora/seaweed_red_watercolor', 520, {'hole': 40}), ('corail_aurore', 'coral/reef_coral_cluster_watercolor', 620, {'thr': .06, 'hole': 5}), ('corail_peche', 'coral/coral_branch_peach_blue_watercolor', 600, {'hole': 60}), ('recif_sauge', 'coral/reef_coral_plant_cluster', 470, {'hole': 5, 'thr': .06})):
    x = ronge(largest(cutout(load(f'sprites/{p}.jpg'), **kw))[0], 1.2); range_(n, x, min(1, h / max(x.shape[:2])))
g = load('sprites/flora/seaweed_coral_watercolor_sheet.jpg'); sombre = np.clip((.80 - g[..., 0]) / .22, 0, 1) * (g[..., 1] > g[..., 0] + .03); x = np.dstack([g, sombre]); L = [p for p in pieces(x, 2, 1500)]; L.sort(key=lambda p: -p[..., 3].sum())
# la planche porte deux laminaires qui se touchent : on les separe, puis on redresse la grande ; le pied reste au milieu du bas
K = L[0]; k = 1 / 1.4; petit = masque(K, [(v[0] * k, v[1] * k) for v in ((-9, -9), (186, -9), (172, 240), (162, 306), (140, 336), (137, 386), (113, 402), (111, 470), (116, 660), (-9, 660))], .6)
def pied(x, px):
    x = crop(x); w = x.shape[1]; d = max(px, w - px); y = np.zeros((x.shape[0], 2 * d, 4), np.float32); y[:, d - px:d - px + w] = x; return y
def base(x): c = np.where(x[-6:, :, 3].max(0) > .4)[0]; return int(c.mean())
x = K.copy(); x[..., 3] *= petit; x = crop(x); range_('laminaire_0', pied(x, base(x)), 1.4)
x = K.copy(); x[..., 3] *= 1 - petit; x[..., :3] *= x[..., 3:]; x = nd.rotate(np.pad(x, ((20, 20), (20, 20), (0, 0))), 34, axes=(1, 0), reshape=True, order=1); x[..., :3] /= np.maximum(x[..., 3:], 1e-3); x = crop(np.clip(x, 0, 1)); range_('laminaire_1', pied(x, base(x)), 1.4)

# ------------------------------------------------------------------ La Constance vue de loin : l'image d'origine coule en surface, on lui ote la mer et on la repeint en lavis
e = np.asarray(Image.open(os.path.join(ICI, '..', 'assets', '2d', 'sprites', 'props', 'sinking_shipwreck_cutout.png')).convert('RGBA')).astype(np.float32) / 255; e[..., 3] *= e[..., :3].min(2) < .8; e = largest(e)[0]
alea = np.random.default_rng(7)
def tache(h, w, *g): x = sum(nd.gaussian_filter(alea.standard_normal((h + 80, w + 80)), s, mode='wrap')[40:-40, 40:-40] / k for s, k in g); x -= x.mean(); return (x / x.std()).astype(np.float32)
h, w = e.shape[:2]; yy, xx = np.mgrid[:h, :w].astype(np.float32); c = e[..., :3] * e[..., 3:]; p = e[..., 3]
f = np.dstack([nd.median_filter(c[..., i], 3) for i in range(3)]); f = nd.gaussian_filter(f, (.7, .7, 0)) / np.maximum(nd.gaussian_filter(p, .7), .02)[..., None]  # le grain d'imprimerie s'efface, les mats restent
gros, fin = tache(h, w, ((26, 26), .02), ((9, 9), .09)), tache(h, w, ((1.1, 1.1), 1.),); coul = tache(h, w, ((34, 2.2), 1.), ((14, 5), 1.))
l = np.clip(f @ np.array([.3, .59, .11], np.float32), 0, 1); rouge = np.clip((f[..., 0] - f[..., 2] - .06) * 5, 0, 1) * (l < .34)
t = np.clip(l * 1.25 + .05 + gros * .035 + coul * .03, 0, 1)[..., None]; A, B, C, D = [np.array([int(q[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32) for q in ('2b2350', '5f4a80', 'b98aa0', 'ecd3c6')]
g = np.where(t < .3, A + (B - A) * t / .3, np.where(t < .62, B + (C - B) * (t - .3) / .32, C + (D - C) * (t - .62) / .38)); g = g + (np.array([.50, .19, .30], np.float32) - g) * (rouge * .62)[..., None]
d = nd.distance_transform_edt(p > .5); g *= (1 - .2 * np.exp(-d / 1.6) + .02 * fin)[..., None]  # lisere de pigment au bord du lavis
pied_ = yy + gros * 20 + tache(h, w, ((11, 13), 1.)) * 9 + (xx - 300) * .04; v = np.clip((592 - pied_) / 84, 0, 1); al = p * v * v * (3 - 2 * v) * np.clip(.95 + gros * .05, .8, 1); al[592:] = 0
range_('epave_fond', crop(np.dstack([np.clip(g, 0, 1), al])), 1.)

# ------------------------------------------------------------------ page d'atlas
N, PAD = 2048, 6; noms = sorted(SPR, key=lambda n: (-SPR[n].shape[0], -SPR[n].shape[1])); et = []; y0 = 0; pos = {}
for n in noms:
    h, w = SPR[n].shape[0] + 2 * PAD, SPR[n].shape[1] + 2 * PAD
    for e in et:
        if h <= e[1] and e[2] + w <= N: break
    else: e = [y0, h, 0]; et.append(e); y0 += h
    pos[n] = [2, e[2] + PAD, e[0] + PAD, w - 2 * PAD, h - 2 * PAD]; e[2] += w
H = int(np.ceil(y0 / 128) * 128); P = np.zeros((H, N, 4), np.float32)
for n, (k, x, y, w, h) in pos.items(): P[y:y + h, x:x + w] = SPR[n]
i = nd.distance_transform_edt(P[..., 3] < .35, return_distances=False, return_indices=True); coul = P[i[0], i[1], :3]; P[..., :3] = np.where(P[..., 3:] < .35, coul, P[..., :3])
im = Image.fromarray((P * 255 + .5).astype(np.uint8), 'RGBA'); o = io.BytesIO(); im.save(o, 'WEBP', quality=90, method=6, exact=True)
js = 'window.ART.atlas.push("data:image/webp;base64,' + base64.b64encode(o.getvalue()).decode() + f'");ART.dims.push([{N},{H}]);Object.assign(ART.spr,' + json.dumps(pos, separators=(',', ':')) + ');\n'
open(os.path.join(ICI, '..', 'js', 'art_vie.js'), 'w', encoding='utf-8').write('/* Genere par atelier/nageurs.py : ne pas modifier a la main. */\n' + js); print(len(pos), 'bandes', N, H, len(js) // 1024, 'Ko')
if APERCU: f = Image.new('RGBA', im.size, (120, 165, 175, 255)); f.alpha_composite(im); f.convert('RGB').save(os.path.join(APERCU, 'nageurs.png')); [Image.fromarray((v * 255).astype(np.uint8), 'RGBA').save(os.path.join(APERCU, 'n_' + n + '.png')) for n, v in SPR.items()]
