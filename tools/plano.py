# Copyright Joshua Garcia Nieves (Y0shm4st3r). Escrito con Claude.
"""Dibuja por geometría la torre de la sección de contacto: vista isométrica con las líneas ocultas quitadas.
Uso: uv run --no-project --with shapely python tools/plano.py assets/img/torre-plano.json [vista.svg]
Salida: {"w","h","t":[[x0,y0,x1,y1,...],...],"c":[...]}. c es el color de cada trazo: 0 estructura, 1 detalle, 2 red, 3 cable o luz.
El segundo argumento, opcional, guarda una vista previa SVG."""
import json, math, sys
from shapely.geometry import LineString, MultiPoint, Point, Polygon
from shapely.ops import linemerge, unary_union

W, H, CX, MX = 837, 1160, 418.5, 345
MY = 182
objs = []   # (orden, silueta o None, [(clase, puntos), ...]); el orden mayor queda delante

class Capa:
    """Plano con u hacia la derecha y v hacia la izquierda, ambos de 0 (fondo) a 1 (frente)."""
    def __init__(s, y, my=MY): s.y, s.my = y, my
    def p(s, u, v, z=0): return (CX + (u - v) * MX, s.y + (u + v) * s.my - z)
    def l(s, *q): return [s.p(*a) for a in q]

def pon(orden, sil, lineas): objs.append((orden, sil, lineas))
def caja(c, o, u0, v0, u1, v1, z0, z1, extra=(), k=0):
    a = c.l((u0, v1, z1), (u0, v0, z1), (u1, v0, z1), (u1, v1, z1), (u0, v1, z1))
    b = c.l((u0, v1, z1), (u0, v1, z0), (u1, v1, z0), (u1, v0, z0), (u1, v0, z1))
    pon(o, MultiPoint(a + b).convex_hull, [(k, a), (k, b), (k, c.l((u1, v1, z1), (u1, v1, z0)))] + list(extra))
def losa(c, o, r, alto, m=0, extra=()):
    """Placa con esquinas redondeadas."""
    q = []
    for cu, cv, a0 in ((1 - r, 1 - r, 0), (r, 1 - r, 90), (r, r, 180), (1 - r, r, 270)):
        for i in range(9):
            a = math.radians(a0 + i * 11.25); q.append((cu + r * math.cos(a), cv + r * math.sin(a)))
    esc = lambda f, z: [c.p(.5 + (u - .5) * f, .5 + (v - .5) * f, z) for u, v in q + q[:1]]
    arriba, abajo = esc(1, 0), esc(1, -alto)
    sil = MultiPoint(arriba + abajo).convex_hull
    borde = LineString(abajo).difference(Polygon(arriba))
    ls = [(0, arriba)] + [(0, list(g.coords)) for g in getattr(borde, "geoms", [borde])]
    if m: ls.append((1, esc(1 - m, 0)))
    pon(o, sil, ls + list(extra))
def aro(x, y, r, ry=None, a0=0, a1=360, n=36):
    return [(x + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), y + (ry or r) * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

# ---- 1. red: malla de nodos ----
red = Capa(44, 148); N = 4
nodo = {(i, j): red.p(.035 + .93 * i / (N - 1), .035 + .93 * j / (N - 1)) for i in range(N) for j in range(N)}
for (i, j), (x, y) in nodo.items():
    borde = i in (0, N - 1) or j in (0, N - 1); r = 15 if (i in (0, N - 1) and j in (0, N - 1)) else 11 if borde else 9
    pon(900, Point(x, y).buffer(r, 24), [(2, aro(x, y, r)), (2, aro(x, y, r * .55, a0=190, a1=260, n=8))])
pares = [((i, j), (i + a, j + b)) for i in range(N) for j in range(N) for a, b in ((1, 0), (0, 1), (1, 1), (1, -1)) if (i + a, j + b) in nodo]
pon(899, None, [(2, [nodo[a], nodo[b]]) for a, b in pares])

# ---- 2. servicios: contenedores a la izquierda y cubos a la derecha ----
ser = Capa(346); G = 6; paso = .9 / G; lado = paso * .7
plano = {(1, 3), (4, 1), (3, 4)}  # huecos con placa baja
for i in range(G):
    for j in range(G):
        u, v = .05 + paso * (i + .15), .05 + paso * (j + .15); o = 500 + (u + v) * 50
        if (i, j) in plano: caja(ser, o, u, v, u + lado, v + lado, 0, 7, [(3, ser.l((u + lado * .7, v + lado * .85, 7), (u + lado * .85, v + lado * .85, 7)))]); continue
        z = 44; ex = []
        if i < 3 and j >= 2:   # contenedor: nervaduras en las dos caras
            for n in range(1, 6):
                f = lado * n / 6; ex += [(1, ser.l((u + f, v + lado, 5), (u + f, v + lado, z - 6))), (1, ser.l((u + lado, v + f, 5), (u + lado, v + f, z - 6)))]
            ex.append((1, ser.l((u, v + lado, z - 6), (u + lado, v + lado, z - 6), (u + lado, v, z - 6))))
        else:                  # servicio: franja encendida
            ex.append((3, ser.l((u, v + lado, z - 11), (u + lado, v + lado, z - 11), (u + lado, v, z - 11))))
        caja(ser, o, u, v, u + lado, v + lado, 0, z, ex)
losa(ser, 490, .035, 17, .045)
for i, j in ((0, 3), (3, 0), (3, 3), (0, 0), (0, 1), (1, 0), (3, 2), (2, 3)):   # cables de la red a los servicios
    u, v = .035 + .31 * i, .035 + .31 * j
    x, y = nodo[(i, j)]; pon(500 + (u + v) * 50, None, [(3, [(x, y), (x, ser.p(u, v)[1])])])

# ---- 3. servidor de rack ----
srv = Capa(512); A = 104; F = lambda u, z: srv.p(u, 1, z); L = lambda v, z: srv.p(1, v, z)
def cuad(f, a, b, z0, z1): return [f(a, z0), f(b, z0), f(b, z1), f(a, z1), f(a, z0)]
ex = [(1, srv.l((.07, .93, 0), (.07, .07, 0), (.93, .07, 0), (.93, .93, 0), (.07, .93, 0)))]
ex += [(0, [F(.065, 0), F(.065, -A)]), (0, [F(.935, 0), F(.935, -A)])]
for a, b in ((.1, .33), (.7, .9)):                       # rejillas
    ex.append((1, cuad(F, a, b, -46, -14))); ex.append((1, cuad(F, a, b, -90, -54)))
    for n in range(1, 5): ex.append((1, [F(a + .012, -14 - n * 6.4), F(b - .012, -14 - n * 6.4)]))
    for n in range(1, 4): ex.append((1, [F(a + .012, -54 - n * 6.4), F(b - .012, -54 - n * 6.4)]))
    ex.append((3, cuad(F, b - .07, b - .02, -87, -78)))
for n in range(6):                                       # bahías de disco
    a = .365 + n * .052; ex += [(0, cuad(F, a, a + .042, -92, -12)), (1, [F(a + .013, -28), F(a + .013, -72)]), (1, [F(a + .029, -28), F(a + .029, -72)]), (3, [F(a + .01, -82), F(a + .032, -82)])]
for a in (.032, .968):                                   # asas
    ex.append((0, cuad(F, a - .014, a + .014, -88, -16)))
ex += [(0, cuad(L, .62, .4, -80, -26)), (0, cuad(L, .16, .07, -74, -20)), (1, [L(1, -88), L(0, -88)]), (3, [L(.88, -96), L(.84, -96)])]
ex += [(1, aro(*L(v, z), 1.8, n=10)) for v, z in ((.6, -31), (.42, -31), (.6, -75), (.42, -75))]
caja(srv, 300, 0, 0, 1, 1, -A, 0, ex)
for u, v in ((.03, .97), (.97, .03), (.965, .965), (.93, .45)):
    x, y = ser.p(u, v); pon(310, None, [(3, [(x, y), (x, srv.p(u, v)[1])])])

# ---- 4. placa ----
pla = Capa(764)
def chip(u, v, a, z=9, pin=7):
    o = 100 + (u + v + a) * 40; ex = [(1, pla.l((u + a * .18, v + a * .82, z), (u + a * .18, v + a * .18, z), (u + a * .82, v + a * .18, z), (u + a * .82, v + a * .82, z), (u + a * .18, v + a * .82, z)))]
    caja(pla, o, u, v, u + a, v + a, 0, z, ex)
    for n in range(pin):
        f = a * (n + .5) / pin
        pon(o - 1, None, [(3, pla.l((u + f, v + a, 0), (u + f, v + a + .02, 0))), (3, pla.l((u + a, v + f, 0), (u + a + .02, v + f, 0)))])
def cil(u, v, r=9, h=20):
    x, y = pla.p(u, v); ry = r * .53
    sil = unary_union([Polygon(aro(x, y, r, ry)), Polygon(aro(x, y - h, r, ry)), Polygon([(x - r, y), (x + r, y), (x + r, y - h), (x - r, y - h)])])
    pon(100 + (u + v) * 40, sil, [(0, aro(x, y - h, r, ry)), (0, [(x - r, y - h)] + aro(x, y, r, ry, 180, 0, 18) + [(x + r, y - h)])])
chip(.60, .60, .2, 11, 9); chip(.74, .22, .15); chip(.22, .74, .15); chip(.40, .40, .13)
for u, v in ((.06, .86), (.06, .92), (.90, .10), (.52, .90), (.58, .90), (.92, .62), (.92, .68)): cil(u, v)
for n in range(5): caja(pla, 100 + (1.4 + n * .05) * 40, .30 + n * .045, .945, .325 + n * .045, .97, 0, 6)
for n in range(5): caja(pla, 100 + (1.3 + n * .05) * 40, .945, .28 + n * .045, .97, .305 + n * .045, 0, 6)
pistas = []
for n in range(6):
    d = n * .02
    pistas += [((.62 + d, .82), (.62 + d, .86 + d * .5), (.44 + d * .3, .86 + d * .5)) if n < 3 else ((.62 + d, .82), (.62 + d, .93)),
               ((.82, .62 + d), (.86 + d * .5, .62 + d), (.86 + d * .5, .42 + d * .3)) if n < 3 else ((.82, .62 + d), (.90, .62 + d)),
               ((.39, .76 + d), (.50, .76 + d), (.60, .66 + d * .9)), ((.76 + d, .39), (.76 + d, .50), (.66 + d * .9, .60))]
losa(pla, 90, .035, 17, 0, [(1, pla.l(*q)) for q in pistas])
for u, v in ((.022, .978), (.978, .022), (.978, .978), (.96, .33), (.33, .96)):
    x, y = srv.p(u, v, -A); pon(95 + (u + v) * 40, None, [(3, [(x, y), (x, pla.p(u, v)[1])]), (3, aro(x, pla.p(u, v)[1], 5, 2.7, n=16))])

# ---- quita lo que queda tapado, de delante hacia atrás ----
trazos, tapa, lote = [], Polygon(), []
def corta(clase, pts):
    g = LineString(pts).difference(tapa.buffer(-.15))
    if g.geom_type == "MultiLineString": g = linemerge(g)
    for s in getattr(g, "geoms", [g]):
        if s.is_empty or s.length < 2.5: continue
        s = s.simplify(.12); c = list(s.coords)
        if c[0][1] > c[-1][1]: c.reverse()
        trazos.append((clase, [round(n, 1) for q in c for n in q]))
for orden, sil, ls in sorted(objs, key=lambda o: -o[0]):
    for clase, pts in ls: corta(clase, pts)
    if sil is not None: tapa = tapa.union(sil)
trazos.sort(key=lambda t: min(t[1][1::2]))
json.dump({"w": W, "h": H, "t": [t for _, t in trazos], "c": [c for c, _ in trazos]}, open(sys.argv[1], "w"), separators=(",", ":"))
print(len(trazos), "trazos")
if len(sys.argv) > 2:
    col = ["#8fb8ee", "#4a75b0", "#e8f1ff", "#38a0ff"]
    open(sys.argv[2], "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" fill="none" stroke-width="1.4" stroke-linecap="round"><rect width="100%" height="100%" fill="#060405"/>' + "".join(
        f'<polyline stroke="{col[c]}" points="{" ".join(map(str, t))}"/>' for c, t in trazos) + "</svg>")
