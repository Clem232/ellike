"""Range tous les sprites dans des atlas WebP et ecrit js/art.js (base64 : le jeu marche en file://)."""
import os, sys, glob, json, base64, io
import numpy as np
from PIL import Image
from scipy import ndimage as nd
TMP, JEU = sys.argv[1], sys.argv[2]; N = 4096; PAD = 5
EXCLUS = {'sirene_00', 'sirene_01', 'sirene_02', 'sirene_03', 'sirene_04', 'reine_05', 'reine_06', 'vie_00', 'vie_01', 'vie_05', 'corail_19', 'etoile_09', 'etoile_10', 'etoile_12', 'etoile_00', 'coquille_verte', 'animal_00', 'animal_05', 'bete_04', 'bete_12', 'bete_16'}
spr = []
for d in ('cut', 'peint', 'decor'):
    for f in sorted(glob.glob(os.path.join(TMP, d, '*.png'))):
        n = os.path.basename(f)[:-4]
        if n in EXCLUS or (d == 'cut' and n == 'phare'): continue  # phare : version repeinte (phare.py)
        a = np.asarray(Image.open(f).convert('RGBA')).astype(np.float32)
        if d == 'cut': a[..., 3] = np.clip((a[..., 3] - 70) / 185 * 255, 0, 255)
        core = a[..., 3] > 90
        if core.any():
            i = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); a[..., :3] = np.where(core[..., None], a[..., :3], a[i[0], i[1], :3])
        spr.append((n, a.astype(np.uint8)))
spr.sort(key=lambda s: (-s[1].shape[0], -s[1].shape[1]))
pages = []; pos = {}
def place(h, w):
    for k, p in enumerate(pages):
        for sh in p['sh']:  # etageres
            if h <= sh[1] and h > sh[1] * .62 and sh[2] + w <= N: x = sh[2]; sh[2] += w; return k, x, sh[0]
        if p['y'] + h <= N: p['sh'].append([p['y'], h, w]); y = p['y']; p['y'] += h; return k, 0, y
    pages.append({'y': h, 'sh': [[0, h, w]], 'im': np.zeros((N, N, 4), np.uint8)}); return len(pages) - 1, 0, 0
for n, a in spr:
    h, w = a.shape[:2]; k, x, y = place(h + PAD * 2, w + PAD * 2); im = pages[k]['im']
    im[y:y + h + 2 * PAD, x:x + w + 2 * PAD, :3] = np.pad(a[..., :3], ((PAD, PAD), (PAD, PAD), (0, 0)), 'edge'); im[y + PAD:y + PAD + h, x + PAD:x + PAD + w, 3] = a[..., 3]; pos[n] = [k, x + PAD, y + PAD, w, h]
def uri(im, q):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6, exact=False); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(), len(b.getvalue())
at = []; dims = []
for p in pages:
    H = int(np.ceil(p['y'] / 256) * 256); u, s = uri(Image.fromarray(p['im'][:H], 'RGBA'), 90); at.append(u); dims.append([N, H]); print('atlas', N, H, s // 1024, 'Ko')
tex = {n: 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(TMP, 'tex', f'tex_{n}.webp'), 'rb').read()).decode() for n in ('bruit', 'matiere')}
with open(os.path.join(JEU, 'js', 'art.js'), 'w', encoding='utf-8') as f: f.write('/* Genere par atelier/atlas.py : ne pas modifier a la main. */\nwindow.ART=' + json.dumps({'atlas': at, 'dims': dims, 'tex': tex, 'spr': pos}, separators=(',', ':')) + ';\n')
print(len(pos), 'sprites', os.path.getsize(os.path.join(JEU, 'js', 'art.js')) // 1024, 'Ko')
