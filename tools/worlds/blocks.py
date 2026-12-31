"""Toolkit for block worlds."""

from solid import *
from elevation import *
from skimage.graph import route_through_array
from scipy.ndimage import gaussian_filter1d as gf, gaussian_filter

n = 92
BASE = dict(
    st="#8b8a8e",
    s2="#77767c",
    sn="#f6f9ff",
    sd="#e6d29a",
    di="#7b5a3c",
    wa="#3fa7d6",
    w2="#58bfe0",
    tr="#6b4a2f",
    yl="#ffd87a",
    rd="#c8432f",
    wd="#a9774a",
    wh="#f3ead8",
    pa="#f1d9a2",
    dk="#4a3328",
    or_="#ea7b45",
    bl="#3f6fb0",
    la="#ff6a2a",
    tq="#4fc3c0",
    wo="#8a5c38",
    rs="#f08a9c",
)
GLOW = {"yl": 1.5, "la": 2.2}


class Vox:
    def __init__(s, Z, C, seed=5):
        s.Z = Z.astype(int)
        s.C = {**BASE, **C}
        s.r = np.random.default_rng(seed)
        s.occ = np.zeros((n, n), bool)
        s.cells = {}
        s.parts = []
        s.S = Solid()
        s.glow = dict(GLOW)
        s.water = []
        s.path = np.zeros((n, n), bool)
        s.smokes = []

    def box(s, x, y, z0, z1, k, sz=1.0, i=0.0):
        if (
            i <= 0.05
            and sz == 1
            and float(x).is_integer()
            and float(y).is_integer()
            and float(z0).is_integer()
            and float(z1).is_integer()
        ):
            for z in range(int(z0), int(z1)):
                s.cells[(int(x), int(y), z)] = k
        else:
            s.parts.append((x + i, y + i, z0, x + sz - i, y + sz - i, z1, k, s.S.now))

    def part(s, x0, y0, z0, x1, y1, z1, k):
        s.parts.append((x0, y0, z0, x1, y1, z1, k, s.S.now))

    def lamp(s, x, y, z, p=26, c="#ffb45c", size=5.0):
        s.S.lamp(x, y, z, p, c, size)

    def level(s, x, y, w, d, pad=1, z=None):
        a = s.Z[y : y + d, x : x + w]
        z = int(np.median(a)) if z is None else z
        s.Z[max(0, y - pad) : y + d + pad, max(0, x - pad) : x + w + pad] = z
        s.occ[max(0, y - pad - 1) : y + d + pad + 1, max(0, x - pad - 1) : x + w + pad + 1] = True
        yy, xx = np.mgrid[0:n, 0:n]
        q = np.maximum(
            np.maximum(x - pad - xx, xx - (x + w + pad - 1)),
            np.maximum(y - pad - yy, yy - (y + d + pad - 1)),
        )
        m = (q > 0) & (q < 9) & (s.Z > 0)
        s.Z = np.where(
            m,
            np.clip(s.Z, z - np.floor(q * 2.6).astype(int), z + np.floor(q * 2.2).astype(int)),
            s.Z,
        )
        s.Z = np.maximum(s.Z, 1)
        return z

    flat = level

    def walk(s, way, steep=0.9, avoid=None, wide=0.8):
        Zf = s.Z.astype(float)
        cost = 1 + np.hypot(*np.gradient(Zf)) * steep + s.r.uniform(0, 0.5, Zf.shape)
        if avoid is not None:
            cost[avoid] = 90
        P = []
        for a, b in zip(way, way[1:]):
            q, _ = route_through_array(
                cost, (a[1], a[0]), (b[1], b[0]), fully_connected=False, geometric=True
            )
            P += q if not P else q[1:]
        s.P = [(i, j) for j, i in P]
        s.path = np.zeros((n, n), bool)
        for k, (i, j) in enumerate(s.P):
            s.path[j, i] = 1
            for a, b in ((0, -1), (1, 0), (1, -1)):
                if (
                    i + a < n
                    and j + b >= 0
                    and (k < len(s.P) * wide or (a, b) == (1, -1))
                    and abs(s.Z[j + b, i + a] - s.Z[j, i]) < 4
                ):
                    s.path[j + b, i + a] = 1
                    s.Z[j + b, i + a] = s.Z[j, i]
        return s.P

    def ground(s, top, under, water=None, wl=0, wc=("wa", "w2")):
        Z = s.Z
        for j in range(n):
            for i in range(n):
                z = Z[j, i]
                nb = [
                    Z[max(0, j - 1), i],
                    Z[min(n - 1, j + 1), i],
                    Z[j, max(0, i - 1)],
                    Z[j, min(n - 1, i + 1)],
                ]
                lo = 0 if i in (0, n - 1) or j in (0, n - 1) else max(0, min(nb) - 1)
                for k in range(lo, z):
                    s.cells.setdefault(
                        (i, j, k),
                        (
                            ("pa" if s.path[j, i] else top(i, j, z))
                            if k == z - 1
                            else under(i, j, k, z)
                        ),
                    )
                if water is not None and water[j, i]:
                    sh = (~water[max(0, j - 2) : j + 3, max(0, i - 2) : i + 3]).any()
                    s.water.append((i, j, z, wl - 0.25, wc[1] if sh else wc[0]))

    def tree(s, i, j, cs, p=None, kind="round", snow=None):
        z = int(s.Z[j, i])
        r = s.r
        s.occ[j, i] = True
        if kind == "pine":
            H_ = int(r.integers(4, 8))
            c = r.choice(cs, p=p)
            s.box(i, j, z, z + 1, "tr", 1, 0.3)
            for k in range(H_):
                R_ = 1 if k < H_ - 2 and k % 2 == 0 else 0
                for a in range(-R_, R_ + 1):
                    for b in range(-R_, R_ + 1):
                        if not (a and b):
                            s.box(
                                i + a,
                                j + b,
                                z + 1 + k,
                                z + 2 + k,
                                (
                                    snow
                                    if snow
                                    and k % 2 == 0
                                    and r.random() < 0.6
                                    or snow
                                    and k == H_ - 1
                                    else c
                                ),
                            )
        elif kind == "palm":
            H_ = int(r.integers(5, 8))
            s.box(i, j, z, z + H_, "tr", 1, 0.3)
            for a, b in (
                (0, 0),
                (1, 0),
                (2, 0),
                (-1, 0),
                (-2, 0),
                (0, 1),
                (0, 2),
                (0, -1),
                (0, -2),
            ):
                s.box(
                    i + a,
                    j + b,
                    z + H_ - (abs(a) + abs(b) > 1),
                    z + H_ + 1 - (abs(a) + abs(b) > 1),
                    r.choice(cs),
                )
            if r.random() < 0.5:
                s.part(i + 0.1, j - 0.25, z + H_ - 0.6, i + 0.5, j + 0.2, z + H_ - 0.1, "dk")
        elif kind == "cactus":
            H_ = int(r.integers(3, 6))
            s.box(i, j, z, z + H_, "ca", 1, 0.18)
            s.part(i + 0.8, j + 0.3, z + 1, i + 1.6, j + 0.7, z + 1.5, "ca")
            s.part(i + 1.2, j + 0.3, z + 1.5, i + 1.6, j + 0.7, z + 3, "ca")
            if r.random() < 0.4:
                s.part(i + 0.35, j + 0.35, z + H_, i + 0.65, j + 0.65, z + H_ + 0.3, "rs")
        elif kind == "mush":
            H_ = int(r.integers(3, 7))
            c = r.choice(cs, p=p)
            s.box(i, j, z, z + H_, "wh", 1, 0.22)
            for a in (-2, -1, 0, 1, 2):
                for b in (-2, -1, 0, 1, 2):
                    if abs(a) + abs(b) < 4:
                        s.box(i + a, j + b, z + H_, z + H_ + 1, c)
                        if abs(a) < 2 and abs(b) < 2:
                            s.box(
                                i + a,
                                j + b,
                                z + H_ + 1,
                                z + H_ + 2,
                                "yl" if (a, b) in ((0, 0),) else c,
                            )
        else:
            H_ = int(r.integers(2, 4))
            s.box(i, j, z, z + H_, "tr", 1, 0.3)
            c = r.choice(cs, p=p)
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    for k in range(2):
                        if not (a and b and r.random() < 0.35):
                            s.box(
                                i + a,
                                j + b,
                                z + H_ - 1 + k,
                                z + H_ + k,
                                c if r.random() < 0.8 else r.choice(cs, p=p),
                            )
            s.box(i, j, z + H_ + 1, z + H_ + 2, c)

    def scatter(s, dens, kinds, near=1):
        r = s.r
        for j in range(2, n - 2):
            for i in range(2, n - 2):
                d = dens(i, j, s.Z[j, i])
                if (
                    r.random() < d
                    and not s.path[j - near : j + near + 2, i - near - 1 : i + near + 1].any()
                    and not s.occ[j, i]
                ):
                    s.tree(i, j, **kinds(i, j, s.Z[j, i]))

    def tufts(s, dens, cs):
        "grass, flowers and stones between the trees"
        r = s.r
        for j in range(1, n - 1):
            for i in range(1, n - 1):
                z = int(s.Z[j, i])
                if (
                    r.random() < dens(i, j, z)
                    and not s.path[j, i]
                    and not s.occ[j, i]
                    and (i, j, z) not in s.cells
                ):
                    a, b = r.uniform(0.1, 0.6, 2)
                    h = r.uniform(0.2, 0.5)
                    s.part(i + a, j + b, z, i + a + 0.28, j + b + 0.28, z + h, str(r.choice(cs)))

    def house(s, x, y, w, d, h=4, wall="wd", roof="rd", snow=None, z=None, lit=True):
        z = int(s.Z[y + 1, x + 1]) if z is None else z
        for a in range(w):
            for b in range(d):
                for k in range(h):
                    e = a in (0, w - 1)
                    f = b in (0, d - 1)
                    if e or f:
                        cor = e and f
                        win = (
                            k == min(2, h - 1)
                            and h > 2
                            and not cor
                            and ((f and a % 3 == 1) or (e and b % 3 == 1))
                        )
                        door = k < 2 and b == 0 and a == w - 2 and w > 3
                        s.box(
                            x + a,
                            y + b,
                            z + k,
                            z + k + 1,
                            (
                                "yl"
                                if win
                                else "dk" if door else "tr" if cor and wall != "tr" else wall
                            ),
                        )
        k = 0
        while -1 + k <= d - k:
            for a in range(-1, w + 1):
                for b in range(-1 + k, d + 1 - k):
                    if b in (-1 + k, d - k) or a in (-1, w) or k == 0 or True:
                        s.box(x + a, y + b, z + h + k, z + h + 1 + k, snow or roof)
            k += 1
        s.part(
            x + w - 1.7,
            y + d / 2 - 0.4,
            z + h + k - 1.6,
            x + w - 0.9,
            y + d / 2 + 0.4,
            z + h + k + 1.1,
            "st",
        )
        s.smokes.append((x + w - 1.3, y + d / 2, z + h + k + 1.3))
        if lit:
            s.lamp(x + w - 1.5, y - 1.2, z + 2.6)
            s.part(x + w - 2.9, y - 0.25, z + 1.9, x + w - 2.5, y, z + 2.4, "yl")

    def tent(s, x, y, c="or_", k=3):
        z = int(s.Z[y + 1, x + 1])
        for q in range(k):
            for a in range(q, 2 * k - 1 - q):
                for b in range(4):
                    s.box(
                        x + a,
                        y + b,
                        z + q,
                        z + q + 1,
                        "dk" if b == 0 and a == k - 1 and q < k - 1 else c,
                    )
        s.fire(x + k - 1, y - 3)

    def fire(s, x, y):
        z = int(s.Z[y, x])
        s.part(x, y + 0.35, z, x + 1, y + 0.65, z + 0.25, "tr")
        s.part(x + 0.35, y, z, x + 0.65, y + 1, z + 0.25, "tr")
        s.flames(x + 0.5, y + 0.5, z + 0.25)
        s.S.fires.append((x + 0.5, y + 0.5, z + 1.6, 11))
        s.S.flick[rk((x + 0.5, y + 0.5, z + 1.6))] = "fire"
        s.S.emit("sparks", at=(x + 0.5, y + 0.5, z + 1.4), spread=0.4, count=9)
        s.lamp(x + 0.5, y + 0.5, z + 1.6, 34, "#ff9a4a", 7)
        s.occ[y - 1 : y + 2, x - 1 : x + 2] = True

    def flames(s, x, y, z):
        for i, (a, b, w, h, c) in enumerate(
            (
                (0, 0, 0.27, 0.95, "la"),
                (0.05, -0.04, 0.14, 1.35, "yl"),
                (-0.2, 0.14, 0.12, 0.7, "la"),
            )
        ):
            with s.S.anim("flame", at=(x + a, y + b, z), phase=i * 2.1 + x % 3):
                s.part(x + a - w, y + b - w, z, x + a + w, y + b + w, z + h * 0.6, c)
                s.part(
                    x + a - w * 0.55,
                    y + b - w * 0.55,
                    z + h * 0.6,
                    x + a + w * 0.55,
                    y + b + w * 0.55,
                    z + h,
                    c,
                )

    def smoke(s, k=4):
        for p in s.smokes[:k]:
            s.S.emit("smoke", at=p, count=12)

    def stroll(s, x, y, w=1.6, most=9):
        "straight way over even ground"
        best = (0, None)
        z = s.Z[y, x]
        for a in np.arange(0, 6.28, 0.262):
            L = 0
            while L < most:
                X, Y = x + 0.7 + (L + 1.4) * math.cos(a), y + 0.5 + (L + 1.4) * math.sin(a)
                i, j = int(X), int(Y)
                if not (2 < i < n - 3 and 2 < j < n - 3) or any(
                    s.Z[j + c, i + b] != z or (i + b, j + c, z) in s.cells
                    for b in (-1, 0, 1)
                    for c in (-1, 0, 1)
                ):
                    break
                L += 0.5
            if L > best[0] + 0.4:
                best = (L, a)
        L, a = best
        L = max(L, 0.4)
        a = a or 0
        return [(x + 0.7, y + 0.5, z), (x + 0.7 + L * math.cos(a), y + 0.5 + L * math.sin(a), z)]

    def flyer(s, x, y, z, k="wh", q=1.0, **p):
        p = dict(at=(x, y, z), **p)
        with s.S.anim("fly", **p):
            s.part(
                x - 0.8 * q, y - 0.2 * q, z - 0.12 * q, x + 0.7 * q, y + 0.2 * q, z + 0.14 * q, k
            )
            s.part(
                x + 0.7 * q,
                y - 0.08 * q,
                z - 0.05 * q,
                x + 1.0 * q,
                y + 0.08 * q,
                z + 0.07 * q,
                "or_",
            )
        for w in (-1, 1):
            with s.S.anim("fly", wing=w, **p):
                s.part(
                    x - 0.4 * q,
                    y + min(0.2 * w, 1.3 * w) * q,
                    z,
                    x + 0.3 * q,
                    y + max(0.2 * w, 1.3 * w) * q,
                    z + 0.1 * q,
                    k,
                )
                s.part(
                    x - 0.4 * q,
                    y + min(1.3 * w, 2.0 * w) * q,
                    z,
                    x + 0.05 * q,
                    y + max(1.3 * w, 2.0 * w) * q,
                    z + 0.09 * q,
                    k,
                )

    def flock(s, z, k=4, R=34, c="wh", seconds=52, q=1.0):
        for i in range(k):
            s.flyer(
                46 + R,
                46,
                z + i * 0.8,
                c,
                q,
                center=(46, 46, z + (i * 2.3) % 4),
                radii=(R - 3 * (i % 2), R * 0.86),
                seconds=seconds + 7 * (i // 3),
                phase=i * 0.17 + (i // 3) * 2.6,
                turn=1 if i < 3 else -1,
            )

    def lantern(s, x, y, h=2.6, c="tr", p=12):
        z = int(s.Z[y, x])
        s.part(x + 0.42, y + 0.42, z, x + 0.58, y + 0.58, z + h, c)
        s.part(x + 0.25, y + 0.25, z + h, x + 0.75, y + 0.75, z + h + 0.6, "yl")
        s.part(x + 0.15, y + 0.15, z + h + 0.6, x + 0.85, y + 0.85, z + h + 0.75, c)
        s.lamp(x + 0.5, y + 0.5, z + h + 0.3, p, size=3.2)

    def tower(s, x, y, h=9, c="wd", roof="rd"):
        z = int(s.Z[y + 1, x + 1])
        for a, b in ((0, 0), (3, 0), (0, 3), (3, 3)):
            s.box(x + a, y + b, z, z + h, "tr", 1, 0.2)
        for k in range(1, h, 3):
            for a in (0, 3):
                s.part(x + a + 0.35, y + 0.8, z + k, x + a + 0.65, y + 3.2, z + k + 0.3, "wo")
                s.part(x + 0.8, y + a + 0.35, z + k, x + 3.2, y + a + 0.65, z + k + 0.3, "wo")
        for a in range(-1, 5):
            for b in range(-1, 5):
                s.box(x + a, y + b, z + h, z + h + 1, "wo")
                if a in (0, 3) and 0 <= b <= 3 or b in (0, 3) and 0 <= a <= 3:
                    s.box(x + a, y + b, z + h + 1, z + h + 3, c if (a + b) % 2 else "yl")
                s.box(x + a, y + b, z + h + 3, z + h + 4, roof)
                if 0 <= a <= 3 and 0 <= b <= 3:
                    s.box(x + a, y + b, z + h + 4, z + h + 5, roof)
        s.lamp(x + 2, y - 2.2, z + h + 2, 30, size=7)

    def cross(s, x, y, c="tr", k=5):
        z = int(s.Z[y, x])
        s.part(x + 0.3, y + 0.3, z, x + 0.7, y + 0.7, z + k, c)
        s.part(x - 0.9, y + 0.32, z + k - 1.9, x + 1.9, y + 0.68, z + k - 1.2, c)

    def flag(s, x, y, c="or_", k=6):
        z = int(s.Z[y, x])
        s.part(x + 0.4, y + 0.4, z, x + 0.6, y + 0.6, z + k, "wh")
        with s.S.anim(
            "sway", at=(x + 0.6, y + 0.5, z + k), axis=(0, 0, 1), degrees=11, seconds=3.4
        ):
            s.part(x + 0.6, y + 0.42, z + k - 1.7, x + 3.2, y + 0.58, z + k - 0.1, c)

    def fence(s, x0, y0, x1, y1, c="wo"):
        L = max(abs(x1 - x0), abs(y1 - y0))
        for t in range(L + 1):
            x = x0 + (x1 - x0) * t // max(L, 1)
            y = y0 + (y1 - y0) * t // max(L, 1)
            z = int(s.Z[y, x])
            s.part(x + 0.4, y + 0.4, z, x + 0.6, y + 0.6, z + 1, c)
            if t < L:
                s.part(
                    x + 0.45,
                    y + 0.45,
                    z + 0.6,
                    x + 0.55 + (x1 != x0),
                    y + 0.55 + (y1 != y0),
                    z + 0.78,
                    c,
                )

    def sheep(s, x, y, c="wh", h="dk"):
        w = s.stroll(x, y, most=5)
        z = int(s.Z[y, x])
        with s.S.anim("walk", at=w[0], path=w, speed=0.8, rest=9 + x % 5, hop=0.06):
            s.part(x + 0.1, y + 0.2, z + 0.35, x + 1.1, y + 0.8, z + 1, c)
            s.part(x + 1.05, y + 0.3, z + 0.6, x + 1.45, y + 0.7, z + 1.05, h)
            [
                s.part(x + a, y + b, z, x + a + 0.15, y + b + 0.15, z + 0.4, h)
                for a in (0.2, 0.85)
                for b in (0.25, 0.6)
            ]
        s.occ[y, x] = True

    def boat(s, x, y, z, c="rd", sail="wh", k=1.0):
        with s.S.anim(
            "float",
            at=(x + 2 * k, y + 0.8 * k, z),
            height=0.12 * k,
            tilt=2.4,
            seconds=4.6 + x % 3 * 0.5,
            phase=(x + y) % 6.28,
        ):
            s._boat(x, y, z, c, sail, k)

    def _boat(s, x, y, z, c, sail, k):
        s.part(x, y, z - 0.2, x + 4 * k, y + 1.6 * k, z + 0.5 * k, c)
        s.part(x - 0.6 * k, y + 0.4 * k, z, x, y + 1.2 * k, z + 0.5 * k, c)
        s.part(x + 4 * k, y + 0.3 * k, z, x + 4.8 * k, y + 1.3 * k, z + 0.6 * k, c)
        s.part(x + 1.9 * k, y + 0.7 * k, z + 0.5 * k, x + 2.1 * k, y + 0.9 * k, z + 5.5 * k, "tr")
        for q in range(4):
            s.part(
                x + 2.15 * k,
                y + 0.74 * k,
                z + (1.2 + q) * k,
                x + (4.4 - q * 0.55) * k,
                y + 0.86 * k,
                z + (2.2 + q) * k,
                sail,
            )

    def build(s):
        S = s.S
        Z = s.Z
        col = {}

        def m(k, kind=BLOCK):
            return S.col(s.C[k], s.glow.get(k, 0), kind)

        F = (
            ((0, 0), (1, 0), 0, -1),
            ((1, 0), (1, 1), 1, 0),
            ((1, 1), (0, 1), 0, 1),
            ((0, 1), (0, 0), -1, 0),
        )
        C = s.cells
        full = lambda i, j, k: (i, j, k) in C or 0 <= i < n and 0 <= j < n and k < Z[j, i]
        for (i, j, k), c in C.items():
            if k < 0:
                continue
            q = m(c)
            for a, b, dx, dy in F:
                if not full(i + dx, j + dy, k):
                    S.quad(
                        (i + a[0], j + a[1], k),
                        (i + b[0], j + b[1], k),
                        (i + b[0], j + b[1], k + 1),
                        (i + a[0], j + a[1], k + 1),
                        q,
                    )
            if not full(i, j, k + 1):
                S.quad(
                    (i, j, k + 1), (i + 1, j, k + 1), (i + 1, j + 1, k + 1), (i, j + 1, k + 1), q
                )
            if k > 0 and not full(i, j, k - 1):
                S.quad((i, j + 1, k), (i + 1, j + 1, k), (i + 1, j, k), (i, j, k), q)
        for x0, y0, z0, x1, y1, z1, c, p in s.parts:
            S.now = p
            S.box(x0, y0, z0, x1, y1, z1, m(c, MATTE), True)
        S.now = 0
        for i, j, z, w, c in s.water:
            q = m(c, WATER)
            S.quad((i, j, w), (i + 1, j, w), (i + 1, j + 1, w), (i, j + 1, w), q)
            for a, b, dx, dy in F:
                if not (0 <= i + dx < n and 0 <= j + dy < n):
                    S.quad(
                        (i + a[0], j + a[1], z),
                        (i + b[0], j + b[1], z),
                        (i + b[0], j + b[1], w),
                        (i + a[0], j + a[1], w),
                        q,
                    )
        return S

    def done(s, name, st, sun, sunc, sky, backdrop, rays=160, view=None, zmid=None, **x):
        S = s.build()
        sl = lin(sunc[0]) * sunc[1]
        sk = (lin(sky[0]) * sky[2], lin(sky[1]) * sky[2])
        B = bake(S, sun, sl, sk, rays)
        raw = np.array([(i + 0.5, j + 0.5, s.Z[j, i] + 0.55) for i, j in s.P], float)
        p = np.stack([gf(raw[:, k], 1.2, mode="nearest") for k in range(3)], 1)
        p[0], p[-1] = raw[0], raw[-1]
        p[:, 2] = np.maximum(p[:, 2], raw[:, 2] - 0.3)
        R, d = resample(p)
        at = (
            [0]
            + [
                round(float(d[int(np.argmin([np.hypot(i - x_, j - y_) for i, j in s.P]))]), 4)
                for _, x_, y_ in st[1:-1]
            ]
            + [1]
        )
        v = (
            dict(yaw=40, pitch=30, **(view or {}))
            if not view
            else {**dict(yaw=40, pitch=30), **view}
        )
        H = float(np.array(S.q)[:, :, 2].max())
        meta = dict(
            center=[n / 2, n / 2, midheight(S, (n / 2, n / 2))],
            radius=round(x.get("radius", 72), 1),
            view=v,
            sun=dict(
                direction=[round(float(a), 3) for a in np.array(sun) / np.linalg.norm(sun)],
                color=[round(float(a), 3) for a in sl],
            ),
            sky=[[round(float(a), 3) for a in k] for k in sk],
            backdrop=backdrop,
            lampStrength=x.get("lamps", 0.12),
            route=[[round(float(a), 2) for a in q] for q in R],
        )
        export(name, S, B, meta)
        json.dump(
            [dict(name=a[0], at=b) for a, b in zip(st, at)], open(WORK + name + ".st.json", "w")
        )


u = np.linspace(-1, 1, n)
UX, UY = np.meshgrid(u, u)
I, J = np.meshgrid(range(n), range(n))
