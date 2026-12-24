#!/usr/bin/env python3
"""Measure smiles, outdoor photos and black-and-white photos the same way on every page.

A person's eye drifts over a long night of coding (docs/insights.md), so these three are read by small programs that learned from
the hours when it was steady. Everything stays in the private folder; only tools/crowd.py writes totals into the repo.

Usage: python3 tools/photos.py PRIVATE_DIR
Needs: pip install ultralytics insightface onnxruntime opencv-python numpy, and the npm packages named in tools/smiles.mjs
Reads  PRIVATE_DIR/sheets/index.json   [{"file","set","start","n","cols","tile"}]  screenshots of IG.sheet(), cut to the browser page
Writes PRIVATE_DIR/uniform.json        {page: {"out": "01-…", "smile": "…", "bw": "…"}}, one character per photo, - = cannot tell
"""
import json, subprocess, sys, pathlib, collections
import cv2, numpy as np, torch
from ultralytics import YOLO
from insightface.app import FaceAnalysis
HERE = pathlib.Path(__file__).parent

def tiles(src):
    done = set()
    for r in json.loads((src / 'sheets/index.json').read_text()):
        im = cv2.imread(str(src / 'sheets' / r['file'])); t = r['tile']
        for i in range(r['n']):
            x, y = i % r['cols'] * (t + 2) + 1, i // r['cols'] * (t + 13) + 1; p = im[y:y + t, x:x + t]; k = (r['set'], r['start'] + i)
            if p.shape[:2] == (t, t) and k not in done: done.add(k); yield (*k, cv2.resize(p, (83, 83), interpolation=cv2.INTER_CUBIC) if t != 83 else p)

class Features:
    """The last hidden layer of a general picture model: 1,280 numbers that describe a scene."""
    def __init__(self): self.m = YOLO('yolo11m-cls.pt').model.eval().float(); self.f = None; self.m.model[-1].linear.register_forward_hook(lambda _, i, o: setattr(self, 'f', i[0].detach().flatten(1).numpy()))
    def __call__(self, im):
        x = torch.from_numpy(im[..., ::-1].astype(np.float32).copy() / 255).permute(2, 0, 1)[None]
        with torch.inference_mode(): self.m(x)
        return self.f[0]
def outdoors(f): z = np.load(HERE / 'readers/outdoors.npz'); return float(z['w'] @ ((f - z['mean']) / z['scale']) + z['b']) > float(z['cut'])
def face(app, im):
    """The largest face, cut to 112 x 112, or None."""
    F = app.get(cv2.copyMakeBorder(cv2.resize(im, (280, 280), interpolation=cv2.INTER_CUBIC), 20, 20, 20, 20, cv2.BORDER_REPLICATE))
    if not F: return None
    x0, y0, x1, y1 = (max(F, key=lambda q: np.prod(q.bbox[2:] - q.bbox[:2])).bbox - 20) / 280 * 83; k = 112 / (max(x1 - x0, y1 - y0) * 1.1)
    return cv2.warpAffine(im, np.float32([[k, 0, 56 - (x0 + x1) / 2 * k], [0, k, 56 - (y0 + y1) / 2 * k]]), (112, 112), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def smiles(src, faces):
    if not faces: return []
    np.array(faces, np.uint8)[..., ::-1].tofile(src / 'faces.bin'); r = json.loads((HERE / 'readers/smile.json').read_text())
    lines = subprocess.run(['node', str(HERE / 'smiles.mjs'), str(src), str(src / 'faces.bin')], capture_output=True, text=True, check=True).stdout.split('\n'); (src / 'faces.bin').unlink()
    p = np.array([json.loads(l) for l in lines if l]); return list(np.log((p + 1e-3) / (1 - p + 1e-3)) @ np.array(r['weight']) + r['bias'] > r['cut'])

if __name__ == '__main__':
    src = pathlib.Path(sys.argv[1]); feat = Features(); app = FaceAnalysis(name='buffalo_l', allowed_modules=['detection'], providers=['CPUExecutionProvider']); app.prepare(ctx_id=-1, det_size=(320, 320), det_thresh=.4)
    out = collections.defaultdict(lambda: collections.defaultdict(dict)); faces, who = [], []
    for page, i, im in tiles(src):
        o = out[page]; o['bw'][i] = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)[..., 1].mean() < 10
        o['out'][i] = outdoors(feat(cv2.resize(im, (224, 224), interpolation=cv2.INTER_CUBIC))); o['smile'][i] = None; c = face(app, im)
        if c is not None: faces.append(c); who.append((page, i))
    for (page, i), s in zip(who, smiles(src, faces)): out[page]['smile'][i] = s
    res = {p: {k: ''.join('-' if v.get(i) is None else str(int(v[i])) for i in range(max(o['bw']) + 1)) for k, v in o.items()} for p, o in out.items()}
    old = src / 'uniform.json'; old.write_text(json.dumps({**(json.loads(old.read_text()) if old.exists() else {}), **res})); print({p: {k: f"{v.count('1')} of {len(v) - v.count('-')}" for k, v in o.items()} for p, o in res.items()})
