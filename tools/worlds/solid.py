"""Geometry container with baked light, written as a compact model file for the browser."""

import sys, os, json, zlib, base64, math
from contextlib import contextmanager
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("OUT", os.path.join(HERE, "..", "..", "models", ""))
WORK = os.path.join(HERE, ".work", "")  # places and geometry for the still pictures
os.makedirs(WORK, exist_ok=True)
MATTE, BLOCK, WATER, CUT, FALL = 0, 1, 2, 3, 7
TRAVEL = ("walk", "skate", "fly", "leap")


def rd(v):
    return (
        [rd(x) for x in v]
        if isinstance(v, (list, tuple, np.ndarray))
        else (
            round(float(v), 3)
            if isinstance(v, (float, np.floating))
            else int(v) if isinstance(v, np.integer) else v
        )
    )


def lin(c):
    v = np.array([int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(v > 0.04045, ((v + 0.055) / 1.055) ** 2.4, v / 12.92)


class Solid:
    def __init__(s):
        s.q = []
        s.c = []
        s.pal = []
        s.ix = {}
        s.lamps = []
        s.glows = []
        s.pt = []
        s.motions = []
        s.now = 0
        s.particles = []
        s.fires = []
        s.flick = {}

    def col(s, c, emit=0, kind=MATTE):
        k = (c, emit, kind)
        if k not in s.ix:
            s.ix[k] = len(s.pal)
            s.pal.append(k)
        return s.ix[k]

    @contextmanager
    def anim(s, motion, **k):
        "all faces made inside move together"
        if s.now:
            yield
            return
        m = dict(motion=motion, **{a: rd(v) for a, v in k.items()})
        s.motions[-1:] == [m] or s.motions.append(m)
        s.now = len(s.motions)
        yield
        s.now = 0

    def emit(s, kind, **k):
        if "color" in k:
            k["color"] = [int(k["color"][i : i + 2], 16) / 255 for i in (1, 3, 5)]
        s.particles.append(dict(kind=kind, **{a: rd(v) for a, v in k.items()}))

    def quad(s, a, b, c, d, m):
        s.q.append((a, b, c, d))
        s.c.append(m)
        s.pt.append(s.now)

    def tri(s, a, b, c, m):
        s.q.append((a, b, c, c))
        s.c.append(m)
        s.pt.append(s.now)

    def box(s, x0, y0, z0, x1, y1, z1, m, bottom=False):
        A, B, C, D = (x0, y0), (x1, y0), (x1, y1), (x0, y1)
        q = s.quad
        for p, r in ((A, B), (B, C), (C, D), (D, A)):
            q((*p, z0), (*r, z0), (*r, z1), (*p, z1), m)
        q((*A, z1), (*B, z1), (*C, z1), (*D, z1), m)
        if bottom:
            q((*D, z0), (*C, z0), (*B, z0), (*A, z0), m)

    def lamp(s, x, y, z, power=20, c="#ffb45c", size=3.0, glow=True):
        s.lamps.append((x, y, z, power, c))
        if glow:
            s.glows.append((x, y, z, size, c))


W = None


def _init(tri):
    global W
    W = EmbreeScene()
    TriangleMesh(W, tri)


def _gather(a):
    "mean incoming light for points; R = radiance of every triangle"
    P, N, rays, R, sky, lamps, seed = a
    n = len(P)
    r = np.random.default_rng(seed)
    out = np.zeros((n, 3), np.float32)
    t = np.where(abs(N[:, [2]]) < 0.9, [[0, 0, 1.0]], [[1.0, 0, 0]])
    T = np.cross(t, N)
    T /= np.linalg.norm(T, axis=1)[:, None]
    B = np.cross(N, T)
    rot = r.random(n)
    for k in range(rays):
        u = (k + 0.5) / rays
        ph = 2 * np.pi * ((k * 0.61803398875 + rot) % 1)
        q = math.sqrt(u)
        d = (
            T * (q * np.cos(ph))[:, None] + B * (q * np.sin(ph))[:, None] + N * math.sqrt(1 - u)
        ).astype(np.float32)
        h = W.run(P, d)
        m = h >= 0
        out[m] += R[h[m]]
        z = d[~m, 2]
        w = np.clip(z * 1.6 + 0.35, 0, 1)[:, None]
        out[~m] += sky[1] * (1 - w) + sky[0] * w
    out /= rays
    for L, E, S in lamps:
        for j in range(4):
            v = L + r.normal(size=(n, 3)) * S - P
            D = np.linalg.norm(v, axis=1)
            d = v / D[:, None]
            nl = np.clip((d * N).sum(1), 0, 1) * 1.0
            m = (nl > 0) & (D < S * 60)
            if m.any():
                o = (
                    W.run(P[m], (d[m]).astype(np.float32), distance=True, query="DISTANCE")
                    if 0
                    else W.run(P[m], d[m].astype(np.float32), query="DISTANCE")
                )
                f = np.zeros(n)
                f[m] = o >= D[m] * 0.97
                out += ((nl * f / (D**2 + (S * 3) ** 2))[:, None] * E / 4).astype(np.float32)
    return out


def _vis(a):
    P, d = a
    return W.run(P, np.broadcast_to(d.astype(np.float32), P.shape).copy()) < 0


def bake(s, sun, sunc, sky, rays=192, unit=1.0):
    rays = int(os.environ.get("RAYS", rays))
    """sun: direction to the sun, sunc: its light (linear), sky: (upper, lower) light. Returns light per vertex"""
    Q = np.array(s.q, np.float32)
    C = np.array(s.c)
    n = len(Q)
    N = np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0])
    l = np.linalg.norm(N, axis=1)
    ok = l > 1e-9
    Q, C, N, l = Q[ok], C[ok], N[ok], l[ok]
    N = N / l[:, None]
    n = len(Q)
    s.ptf = np.array(s.pt)[ok]
    go = np.array([False] + [m["motion"] in TRAVEL for m in s.motions])[s.ptf]
    oc = np.flatnonzero(~go)
    tr = np.empty((2 * len(oc), 3, 3), np.float32)
    tr[::2] = Q[oc][:, [0, 1, 2]]
    tr[1::2] = Q[oc][:, [0, 2, 3]]
    sun = np.array(sun, float)
    sun /= np.linalg.norm(sun)
    al = np.array([lin(c) for c, _, _ in s.pal])[C]
    em = np.array([lin(c) * e for c, e, _ in s.pal])[C]
    cen = (
        Q[:, 0] + Q[:, 1] + Q[:, 2] + np.where((Q[:, 2] == Q[:, 3]).all(1)[:, None], 0, Q[:, 3])
    ) / np.where((Q[:, 2] == Q[:, 3]).all(1), 3, 4)[:, None]
    eps = 0.004 * unit
    lamps = [(np.array(L[:3]), lin(L[4]) * L[3] * unit**2, 0.12 * unit * 2) for L in s.lamps]
    with ProcessPoolExecutor(4, initializer=_init, initargs=(tr,)) as ex:

        def run(P, NN, k, R, L):
            ch = np.array_split(np.arange(len(P)), 16)
            return np.concatenate(
                list(
                    ex.map(
                        _gather,
                        [
                            (P[i].astype(np.float32), NN[i], k, R, sky, L, j)
                            for j, i in enumerate(ch)
                        ],
                    )
                )
            )

        P = (cen + N * eps).astype(np.float32)
        v = np.concatenate(list(ex.map(_vis, [(p, sun) for p in np.array_split(P, 8)])))
        S = (np.clip(N @ sun, 0, 1) * v)[:, None] * sunc
        I = np.zeros((n, 3))
        for _ in range(2):
            R = np.repeat((em + al * (S + I))[oc], 2, 0).astype(np.float32)
            I = run(P, N, 48, R, lamps)
        R = np.repeat((em + al * (S + I))[oc], 2, 0).astype(np.float32)
        VP = (Q + (cen[:, None] - Q) * 0.14 + N[:, None] * eps).reshape(-1, 3)
        VN = np.repeat(N, 4, 0)
        E = run(VP, VN, rays, R, lamps)
    key = np.round(np.c_[Q.reshape(-1, 3) / unit * 50, VN * 20]).astype(np.int64)
    _, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    inv = inv.ravel()
    E = np.stack([np.bincount(inv, E[:, k]) / cnt for k in range(3)], 1)[inv]
    return Q, C, N, E


rk = lambda g: tuple(round(float(v), 3) for v in g[:3])


def delta(a, b=8):
    d = np.diff(a.astype(np.int64), prepend=0) % (1 << b)
    return (
        d.astype(np.uint8).tobytes()
        if b == 8
        else (d >> 8).astype(np.uint8).tobytes() + (d & 255).astype(np.uint8).tobytes()
    )


def export(name, s, B, meta):
    if "route" in meta:
        np.save(
            WORK + name + ".geo.npy", np.array(s.q, np.float32)[(np.array(s.pt) == 0)[: len(s.q)]]
        )
    Q, C, N, E = B
    core0 = meta.get("core")
    Q0 = Q
    od = np.argsort(s.ptf, kind="stable")
    Q, C, N, E = Q[od], C[od], N[od], E.reshape(-1, 4, 3)[od].reshape(-1, 3)
    cnt = np.bincount(s.ptf, minlength=len(s.motions) + 1)
    lo, hi = Q.reshape(-1, 3).min(0), Q.reshape(-1, 3).max(0)
    k = float((hi - lo).max()) / 65535
    g = meta.pop("grid", 1)
    q = np.minimum(np.round((Q - lo) / k / g).astype(int) * g, 65535)
    top = float(np.quantile(E, 0.9995))
    L = (
        np.round(np.sqrt(np.clip(E / top, 0, 1)) * 127).astype(int) * 2
        if g > 1
        else np.round(np.sqrt(np.clip(E / top, 0, 1)) * 255).astype(int)
    )
    b = (
        b"".join(delta(q[:, j, a], 16) for a in range(3) for j in range(4))
        + b"".join(delta(np.round(N[:, a] * 127).astype(int)) for a in range(3))
        + C.astype(np.uint8).tobytes()
        + b"".join(delta(L.reshape(-1, 4, 3)[:, j, a]) for a in range(3) for j in range(4))
    )
    assert len(s.pal) < 256
    z = zlib.compress(b, 9)
    f = lambda v, d=3: [round(float(x), d) for x in v]
    core = meta.pop("core", None)
    V = Q0.reshape(-1, 3) - np.array(meta["center"])
    rad = float(np.linalg.norm(V, axis=1).max())
    V = V[: core * 4 if core else None]
    V = np.vstack([V, ballpts(meta["globe"]) - np.array(meta["center"])]) if "globe" in meta else V
    re = np.hypot(V[:, 0], V[:, 1])
    ed = np.linspace(V[:, 2].min(), V[:, 2].max(), 13)
    ol = []
    for a, b_ in zip(ed, ed[1:]):
        i = (V[:, 2] >= a - 1e-6) & (V[:, 2] <= b_ + 1e-6)
        if i.any():
            ol += [
                dict(reach=round(float(re[i].max()), 2), height=round(float(h), 2)) for h in (a, b_)
            ]
    meta = {**meta, "radius": round(rad, 2), "outline": ol}
    m = dict(
        faces=len(Q),
        origin=f(lo),
        scale=k,
        lightRange=round(top, 4),
        palette=[
            dict(
                color=f(lin(c), 4),
                glow=e,
                kind=[
                    "matte",
                    "block",
                    "water",
                    "wallLeft",
                    "wallRight",
                    "wallFront",
                    "wallBack",
                    "waterfall",
                ][t],
            )
            for c, e, t in s.pal
        ],
        glows=[
            dict(
                at=f(g[:3], 2),
                size=round(g[3], 2),
                color=f(lin(g[4])),
                **({"flicker": s.flick[rk(g)]} if rk(g) in s.flick else {}),
            )
            for g in s.glows
        ],
        **(
            {"fires": [dict(at=f(a[:3], 2), reach=round(a[3], 2)) for a in s.fires]}
            if s.fires
            else {}
        ),
        **(
            {"parts": [dict(faces=int(k), **m) for k, m in zip(cnt[1:], s.motions) if k]}
            if s.motions
            else {}
        ),
        **({"particles": s.particles} if s.particles else {}),
        **meta,
    )
    os.makedirs(OUT, exist_ok=True)
    body = "\n".join(
        (
            f"  {a}: {json.dumps(v)},"
            if a not in ("parts", "particles", "fires")
            else f"  {a}: [\n" + "".join(f"    {json.dumps(x)},\n" for x in v) + "  ],"
        )
        for a, v in m.items()
    )
    open(OUT + name + ".js", "w").write(
        f"/* Generated 3D model of the scene. `data` holds the compressed geometry, see js/scene3d/model.js. */\n\nregisterModel('{name}', {{\n{body}\n  data:\n    '{base64.b64encode(z).decode()}',\n}});\n"
    )
    print(name, len(Q), "faces", round(len(z) / 1e3), "kB", len(s.pal), "colours")


def ballpts(g):
    a, b = np.meshgrid(np.linspace(0, 6.28, 24), np.linspace(-0.6, 1.57, 20))
    return np.c_[
        (np.cos(b) * np.cos(a)).ravel(), (np.cos(b) * np.sin(a)).ravel(), np.sin(b).ravel()
    ] * g["radius"] + np.array(g["at"])


def midheight(S, c, pitch=30, t=math.tan(math.radians(10))):
    "height of the camera target at which the object leaves equal space above and below, from all sides"
    V = np.array(S.q)[: getattr(S, "core", None)].reshape(-1, 3)
    V = np.vstack([V, ballpts(S.ball_)]) if hasattr(S, "ball_") else V
    r = np.hypot(V[:, 0] - c[0], V[:, 1] - c[1])
    C, Q = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
    best = None
    for z in np.linspace(V[:, 2].min(), V[:, 2].max(), 60):
        h = V[:, 2] - z
        up = np.maximum(
            (h * C + r * Q) / t - r * C + h * Q, (h * C - r * Q) / t + r * C + h * Q
        ).max()
        dn = ((r * Q - h * C) / t + r * C + h * Q).max()
        if best is None or max(up, dn) < best[0]:
            best = (max(up, dn), z)
    return round(float(best[1]), 2)


def resample(p, n=200):
    p = np.asarray(p, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    t = np.linspace(0, d[-1], n)
    return np.stack([np.interp(t, d, p[:, i]) for i in range(3)], 1), d / d[-1]


def orb(c, x, y, r, cr=False):
    return dict(colour=c, x=round(1100 + x / 2), y=y, radius=r, isCrescent=cr)
