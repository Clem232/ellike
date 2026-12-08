"""Detoure les aquarelles fournies (fond clair -> transparence) et decoupe les planches en sprites."""
import os, sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', '2d')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tmp')
os.makedirs(OUT, exist_ok=True)

def load(p):
    return np.asarray(Image.open(os.path.join(ROOT, p)).convert('RGB')).astype(np.float32) / 255

def cutout(a, thr=.055, hole=420, soft=.16, bg=None):
    h, w, _ = a.shape
    if bg is None:
        b = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
        bg = np.median(b, 0)
    g = nd.gaussian_filter(a, (.6, .6, 0))
    dist = np.abs(g - bg).max(2)
    near = dist < thr
    lab, n = nd.label(near)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sizes = nd.sum(near, lab, np.arange(n + 1))
    keep = np.zeros(n + 1, bool)
    for i in range(1, n + 1):
        if i in border or sizes[i] > hole: keep[i] = True
    back = keep[lab]
    inside = ~back
    inside = nd.binary_opening(inside, iterations=1) | (inside & (dist > .25))
    d = nd.distance_transform_edt(inside)
    raw = np.abs(a - bg).max(2)
    al = np.where(d > 2.6, 1, np.clip(raw / soft, 0, 1) * np.clip(d / 1.2, 0, 1))
    al = np.where(inside, al, 0)
    k = np.clip(al, .05, 1)[..., None]
    rgb = np.clip((a - (1 - k) * bg) / k, 0, 1)
    # bords : couleur reprise vers l'interieur pour supprimer le lisere clair
    core = d > 2.2
    if core.any():
        idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
        inner = rgb[idx[0], idx[1]]
        t = np.clip((2.6 - d) / 2.6, 0, 1)[..., None] * .85
        rgb = rgb * (1 - t) + inner * t
    return np.dstack([rgb, al])

def crop(x, pad=3):
    ys, xs = np.where(x[..., 3] > .04)
    if not len(ys): return None
    y0, y1, x0, x1 = max(ys.min() - pad, 0), ys.max() + pad, max(xs.min() - pad, 0), xs.max() + pad
    return x[y0:y1, x0:x1]

def largest(x, n=1, join=3):
    m = nd.binary_dilation(x[..., 3] > .1, iterations=join)
    lab, k = nd.label(m)
    s = nd.sum(x[..., 3], lab, np.arange(1, k + 1))
    res = []
    for i in np.argsort(-s)[:n]:
        y = x.copy(); y[..., 3] *= (lab == i + 1); res.append(crop(y))
    return res

def pieces(x, join=4, minarea=900):
    m = nd.binary_dilation(x[..., 3] > .1, iterations=join) if join else x[..., 3] > .5
    lab, k = nd.label(m)
    obj = nd.find_objects(lab); res = []
    for i, sl in enumerate(obj):
        sub = x[sl].copy(); sub[..., 3] *= (lab[sl] == i + 1)
        if sub[..., 3].sum() < minarea: continue
        c = crop(sub)
        if c is not None: res.append((sl[0].start, sl[1].start, c))
    res.sort(key=lambda r: (r[0] // 70, r[1]))
    return [r[2] for r in res]

def save(x, name, maxh=None):
    im = Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8), 'RGBA')
    if maxh and max(im.size) > maxh:
        k = maxh / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.png')); return im.size

singles = {
 'corail_bleu': ('sprites/coral/coral_branch_blue.jpg', {}, 760),
 'anemone_bleue': ('sprites/coral/coral_branch_blue_watercolor.jpg', {}, 560),
 'corail_sarcelle_a': ('sprites/coral/coral_teal_watercolor_01.jpg', {}, 520),
 'corail_sarcelle_b': ('sprites/coral/coral_teal_watercolor_02.jpg', {}, 620),
 'corail_rouge_or': ('sprites/coral/coral_branch_red_gold_source.jpg', {}, 740),
 'algue_verte_a': ('sprites/flora/seaweed_green_illustration_source.jpg', {}, 720),
 'algue_verte_b': ('sprites/flora/seaweed_kelp_blue.jpg', {}, 820),
 'algue_verte_c': ('sprites/flora/seaweed_kelp_green.jpg', {}, 580),
 'algue_pastel': ('sprites/flora/seaweed_pastel_source.jpg', {}, 740),
 'algue_bleue': ('sprites/creatures/shell_scallop_blue.jpg', {}, 820),
 'etoile_bleue': ('sprites/creatures/starfish_blue.jpg', {}, 260),
 'etoile_jaune': ('sprites/creatures/starfish_yellow_watercolor.jpg', {'soft': .25}, 220),
 'coquille_eventail': ('sprites/creatures/shell_aqua.jpg', {}, 420),
 'coquille_spire': ('sprites/creatures/shell_blue_vintage.jpg', {'bg': np.array([1, 1, 1.])}, 600),
 'coquille_verte': ('sprites/creatures/shell_small_blue.jpg', {}, 240),
 'phare': ('sprites/props/lighthouse_rock_source.jpg', {'hole': 99999}, 988),
 'tortue': ('sprites/creatures/sea_turtle_blue.jpg', {'hole': 99999}, 560),
 'poisson_rouge': ('sprites/creatures/clownfish_watercolor.jpg', {'hole': 99999}, 240),
 'poisson_rose': ('sprites/creatures/fish_pink_watercolor.jpg', {'hole': 99999}, 240),
 'poisson_raye': ('sprites/creatures/tropical_fish_illustration.jpg', {'hole': 99999}, 240),
 'hippocampe': ('sprites/creatures/seahorse_dragon_illustration.jpg', {'bg': np.array([1, 1, 1.]), 'hole': 900}, 520),
 'navire_voiles': ('sprites/props/sailing_ship_illustration_01.jpg', {'hole': 160, 'thr': .07}, 900),
 'baleine': ('sprites/creatures/dolphin_watercolor.jpg', {'hole': 99999}, 800),
 'meduse_bleue': ('sprites/creatures/jellyfish_illustration_source.jpg', {'bg': np.array([1, 1, 1.]), 'hole': 60}, 413),
}
if __name__ == '__main__':
    info = {}
    for n, (p, kw, mh) in singles.items():
        info[n] = save(largest(cutout(load(p), **kw))[0], n, mh)
    for i, c in enumerate(largest(cutout(load('sprites/flora/kelp_blue_illustration_sheet.jpg')), 3)): info[f'varech_{i}'] = save(c, f'varech_{i}', 900)
    paire = cutout(load('sprites/creatures/fish_pair_watercolor.jpg'), hole=99999); yy, xx = np.mgrid[0:paire.shape[0], 0:paire.shape[1]]
    cote = (yy > 1.02 * xx - 10) | (yy > 440)  # separe les deux poissons
    for i, k in enumerate((cote, ~cote)):
        z = paire.copy(); z[..., 3] *= k; info[f'poisson_encre_{i}'] = save(largest(z, 1, 1)[0], f'poisson_encre_{i}', 300)
    for i, c in enumerate(pieces(cutout(load('sprite-sheets/mermaid_reef_illustration_sheet.jpg'), hole=400, thr=.09), 0, 700)): info[f'reine_{i:02d}'] = save(c, f'reine_{i:02d}')
    for i, c in enumerate(pieces(cutout(load('sprites/flora/seaweed_blue_illustration.jpg'), thr=.2, hole=200, soft=.4), 2, 1500)): info[f'goemon_{i}'] = save(c, f'goemon_{i}')
    for i, c in enumerate(pieces(cutout(load('sprites/creatures/octopus_tentacles_source.jpg'), thr=.08, hole=300), 1, 1500)): info[f'tentacule_{i}'] = save(c, f'tentacule_{i}')
    for sh, p, kw, j in [('recif', 'coral_reef_clipart_sheet', {'hole': 250}, 1), ('corail', 'coral_variety_sheet', {'hole': 60}, 1), ('animal', 'marine_animals_clipart_sheet', {'hole': 9999}, 1),
                  ('bete', 'marine_creatures_sheet', {'hole': 9999}, 1), ('vie', 'marine_life_clipart_sheet', {'hole': 9999}, 2), ('sirene', 'mermaid_reef_illustration_sheet', {'hole': 400}, 1), ('etoile', 'starfish_clipart_sheet', {'hole': 9999}, 1)]:
        for i, c in enumerate(pieces(cutout(load(f'sprite-sheets/{p}.jpg'), **kw), j, 700)): info[f'{sh}_{i:02d}'] = save(c, f'{sh}_{i:02d}')
    a = np.asarray(Image.open(os.path.join(ROOT, 'sprites/props/sinking_shipwreck_cutout.png')).convert('RGBA')).astype(np.float32) / 255
    a[..., 3] *= a[..., :3].min(2) < .8; info['epave'] = save(largest(a)[0], 'epave')
    print(len(info), 'sprites')
