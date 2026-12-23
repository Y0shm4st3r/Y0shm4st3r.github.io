# Copyright Joshua Garcia Nieves (Y0shm4st3r). Escrito con Claude.
"""Saca los trazos de una imagen para dibujarla con luz en el navegador.
Uso: uv run --no-project --with opencv-python-headless,numpy,scikit-image python tools/trazos.py assets/img/inicio-m.webp assets/img/torre-trazos.json
Salida: {"w","h","t":[[x0,y0,x1,y1,...],...]}, ordenados de arriba hacia abajo. Con un tercer argumento guarda ahí una vista previa PNG."""
import json, sys
import cv2, numpy as np
from skimage.morphology import skeletonize

img = cv2.imread(sys.argv[1]); h, w = img.shape[:2]
suave = cv2.bilateralFilter(img, 7, 45, 5)
bordes = np.zeros((h, w), np.uint8)
for canal in (cv2.cvtColor(suave, cv2.COLOR_BGR2GRAY), suave[:, :, 0]):   # gris y azul (los cables)
    bordes |= cv2.Canny(cv2.createCLAHE(2.0, (8, 8)).apply(canal), 70, 170)
bordes[cv2.cvtColor(cv2.dilate(img, np.ones((9, 9))), cv2.COLOR_BGR2GRAY) < 38] = 0
# une los dos bordes de cada línea fina en uno solo
fino = skeletonize(cv2.morphologyEx(bordes, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) > 0)
pix = set(zip(*np.nonzero(fino)[::-1]))
VEC = [(1, 0), (0, 1), (-1, 0), (0, -1), (1, 1), (-1, 1), (-1, -1), (1, -1)]
grado = {p: sum((p[0] + a, p[1] + b) in pix for a, b in VEC) for p in pix}
def camino(p):
    linea, giro = [p], None; pix.discard(p)
    while True:
        x, y = linea[-1]; op = [(x + a, y + b) for a, b in VEC if (x + a, y + b) in pix]
        if not op: return linea
        if len(linea) > 4:   # en los cruces sigue lo más recto posible
            dx, dy = x - linea[-5][0], y - linea[-5][1]
            op.sort(key=lambda q: -((q[0] - x) * dx + (q[1] - y) * dy) / np.hypot(q[0] - x, q[1] - y))
        linea.append(op[0]); pix.discard(op[0])
trazos = []
for p in sorted(pix, key=lambda q: (grado[q] != 1, q[1])):
    if p not in pix: continue
    c = camino(p)
    if len(c) < 20: continue
    for i in range(0, len(c), 150):
        parte = c[i:i + 151]
        if len(parte) < 8: continue
        s = cv2.approxPolyDP(np.array(parte, np.int32).reshape(-1, 1, 2), .9, False).reshape(-1, 2)
        if len(s) > 1: trazos.append(s if s[0][1] <= s[-1][1] else s[::-1])
trazos.sort(key=lambda s: int(s[:, 1].min()))
json.dump({"w": w, "h": h, "t": [s.ravel().tolist() for s in trazos]}, open(sys.argv[2], "w"), separators=(",", ":"))
prev = np.zeros((h, w, 3), np.uint8); cv2.polylines(prev, [s.reshape(-1, 1, 2) for s in trazos], False, (255, 200, 140), 1, cv2.LINE_AA)
if len(sys.argv) > 3: cv2.imwrite(sys.argv[3], prev)
print(len(trazos), "trazos")
