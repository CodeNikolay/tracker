"""Low-poly toolkit: land with trail, trees, buildings."""

from solid import *
from contextlib import nullcontext
from curves import smooth, cum
from scipy.spatial import Delaunay
from scipy.interpolate import LinearNDInterpolator as LI

U = 0.22
PHI = (1 + 5**0.5) / 2


def rot(v, a):
    c, s = math.cos(a), math.sin(a)
    return (v[0] * c - v[1] * s, v[0] * s + v[1] * c)


def ico(sub):
    V = [
        np.array(v, float) / math.hypot(1, PHI)
        for v in (
            (-1, PHI, 0),
            (1, PHI, 0),
            (-1, -PHI, 0),
            (1, -PHI, 0),
            (0, -1, PHI),
            (0, 1, PHI),
            (0, -1, -PHI),
            (0, 1, -PHI),
            (PHI, 0, -1),
            (PHI, 0, 1),
            (-PHI, 0, -1),
            (-PHI, 0, 1),
        )
    ]
    F = [
        (0, 11, 5),
        (0, 5, 1),
        (0, 1, 7),
        (0, 7, 10),
        (0, 10, 11),
        (1, 5, 9),
        (5, 11, 4),
        (11, 10, 2),
        (10, 7, 6),
        (7, 1, 8),
        (3, 9, 4),
        (3, 4, 2),
        (3, 2, 6),
        (3, 6, 8),
        (3, 8, 9),
        (4, 9, 5),
        (2, 4, 11),
        (6, 2, 10),
        (8, 6, 7),
        (9, 8, 1),
    ]
    T = [tuple(V[i] for i in f) for f in F]
    for _ in range(sub):
        n = []
        for a, b, c in T:
            m = lambda p, q: (p + q) / np.linalg.norm(p + q)
            d, e, f = m(a, b), m(b, c), m(c, a)
            n += [(a, d, f), (d, b, e), (f, e, c), (d, e, f)]
        T = n
    return T


ICO = [ico(k) for k in range(4)]


class Low(Solid):
    def __init__(s, C, seed=5):
        super().__init__()
        s.C = dict(
            sn="#f4f7ff",
            sn2="#dfe8fb",
            ro="#7d6f86",
            ro2="#94859a",
            ro3="#675a73",
            g1="#3f8f6b",
            g2="#57a878",
            g3="#327a60",
            sd="#d8bf8f",
            u1="#5a4a5e",
            u2="#6d5868",
            u3="#493c52",
            wa="#4cc3e6",
            pa="#f0cf9a",
            t1="#2f7d5b",
            t2="#3d9468",
            t3="#e08a4a",
            ho="#e9d7bd",
            rf="#d1573c",
            wd="#7a5238",
            w2="#96694a",
            tk="#5a3c2c",
            li="#ffc66e",
            dk="#33303c",
            wh="#fbf6ee",
            te="#ff9a4a",
            rd="#d24b3e",
            bl="#4a7fc0",
            yl="#f5c04e",
            fl="#f7a8c4",
            st="#a79c9c",
            cl="#ffffff",
        )
        s.C.update(C)
        s.glow = dict(li=3.2)
        s.r = np.random.default_rng(seed)
        s.L = []
        s.route = None
        s.blocks = []
        s.smokes = []

    def m(s, k, kind=MATTE):
        return k if isinstance(k, int) else s.col(s.C.get(k, k), s.glow.get(k, 0), kind)

    # ---- primitives
    def poly(s, P, k):
        k = s.m(k)
        for i in range(1, len(P) - 1, 2):
            if i + 2 < len(P):
                s.quad(P[0], P[i], P[i + 1], P[i + 2], k)
            else:
                s.tri(P[0], P[i], P[i + 1], k)

    def cone(s, x, y, z, r1, h, k, n=6, r2=0, o=None, cap=False):
        o = s.r.random() * 6 if o is None else o
        k = s.m(k)
        a = [
            (
                x + r1 * math.cos(o + j * 2 * math.pi / n),
                y + r1 * math.sin(o + j * 2 * math.pi / n),
                z,
            )
            for j in range(n)
        ]
        if r2:
            b = [
                (
                    x + r2 * math.cos(o + j * 2 * math.pi / n),
                    y + r2 * math.sin(o + j * 2 * math.pi / n),
                    z + h,
                )
                for j in range(n)
            ]
            for j in range(n):
                s.quad(*(a[j], a[(j + 1) % n], b[(j + 1) % n], b[j])[:: 1 if h > 0 else -1], k)
            s.poly(b if h > 0 else b[::-1], k)
        else:
            for j in range(n):
                q = (a[j], a[(j + 1) % n], (x, y, z + h))
                s.tri(*(q if h > 0 else (q[1], q[0], q[2])), k)
        if cap:
            s.poly(a[::-1], k)

    def ball(s, x, y, z, R, k, sub=1, sq=1.0, jit=0):
        k = s.m(k)
        a = s.r.random() * 6
        ca, sa = math.cos(a), math.sin(a)
        for T in ICO[sub]:
            s.tri(
                *[
                    (
                        x + R * (p[0] * ca - p[1] * sa),
                        y + R * (p[0] * sa + p[1] * ca),
                        z + R * sq * p[2],
                    )
                    for p in T
                ],
                k
            )

    def bx(s, x, y, z, a, b, c, k, yaw=0, at=None, bottom=False):
        """box; at = turning point"""
        k = s.m(k)
        at = at or (x, y)
        f = lambda X, Y, Z: (*(np.array(rot((X - at[0], Y - at[1]), yaw)) + at), Z)
        A = [
            f(X, Y, Z)
            for Z in (z, z + c)
            for X, Y in ((x, y), (x + a, y), (x + a, y + b), (x, y + b))
        ]
        for q in ((0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)) + (
            ((3, 2, 1, 0),) if bottom else ()
        ):
            s.quad(*[A[i] for i in q], k)

    def beam(s, a, b, w, k, h=None):
        "square bar between two points"
        a, b = np.array(a, float), np.array(b, float)
        h = h or w
        d = b - a
        d /= np.linalg.norm(d)
        t = np.array([0, 0, 1.0]) if abs(d[2]) < 0.95 else np.array([1.0, 0, 0])
        u = np.cross(d, t)
        u /= np.linalg.norm(u)
        v = np.cross(u, d)
        k = s.m(k)
        A = [
            tuple(p + u * i * w / 2 + v * j * h / 2)
            for p in (a, b)
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ]
        for q in (
            (0, 1, 5, 4),
            (1, 2, 6, 5),
            (2, 3, 7, 6),
            (3, 0, 4, 7),
            (4, 5, 6, 7),
            (3, 2, 1, 0),
        ):
            s.quad(*[A[i] for i in q[::-1]], k)

    def tilt(s, tris, k):
        for t in tris:
            s.tri(*t, s.m(k))

    # ---- land
    def land(
        s,
        cx,
        cy,
        R,
        peaks=(),
        lake=None,
        river=None,
        flats=(),
        depth=8.6,
        base=0.25,
        snow=9.0,
        rocky=1.15,
        seed=21,
        z0=0,
        cols=None,
        rough=0.17,
        density=0.19,
        fall=7.5,
        spikes=True,
        under=("u1", "u2", "u3"),
        veg=("g1", "g2", "g3"),
        level=(),
    ):
        """peaks (x,y,h,w,e), lake (x,y,a,b), river x (flows to -y); all relative to the centre"""
        r = np.random.default_rng(seed)
        r_later = np.random.default_rng(seed + 500)
        n = int(1500 * (R / 10) ** 2 / density * 0.19)
        a = r.uniform(0, 2 * math.pi, n)
        q = np.sqrt(r.uniform(0, 1, n)) * R
        pts = []
        for p in zip(q * np.cos(a), q * np.sin(a)):
            if all((p[0] - t[0]) ** 2 + (p[1] - t[1]) ** 2 > density for t in pts):
                pts.append(p)
        e = R * 1.02
        rim = np.array(
            [
                (
                    e * math.cos(t) * (1 + 0.06 * math.sin(5 * t)),
                    e * math.sin(t) * (1 + 0.06 * math.sin(3 * t)),
                )
                for t in np.linspace(0, 2 * math.pi, max(20, int(6.4 * R)), endpoint=False)
            ]
        )
        nr = len(rim)
        # points outside the jagged rim would leave gaps between the upper side and the underside
        ra = np.arctan2(rim[:, 1], rim[:, 0])
        ro = np.argsort(ra)
        rq = np.hypot(*rim.T)[ro]

        def within(P):
            P = np.array(P, float)
            q = np.hypot(*P.T)
            lim = (
                np.interp(np.arctan2(P[:, 1], P[:, 0]), ra[ro], rq, period=2 * math.pi)
                - 0.55 * e * 2 * math.pi / nr
            )
            return P * np.minimum(1, lim / np.maximum(q, 1e-9))[:, None]

        def inside(T, first):
            "triangles without those that bridge a dent in the rim; both sides have to end exactly at the rim"
            x0, y0 = rim.T
            x1, y1 = np.roll(rim, -1, 0).T

            def within_rim(P):
                X, Y = P.T[:, :, None]
                return (
                    ((y0 > Y) != (y1 > Y))
                    & (X < (x1 - x0) * (Y - y0) / np.where(y1 == y0, 1e-12, y1 - y0) + x0)
                ).sum(1) % 2 == 1

            q = (T.simplices >= first) & (T.simplices < first + nr)
            c = T.points[T.simplices].mean(1)
            S = T.simplices[~(q.all(1) & ~within_rim(c))]
            E = {}
            for t in S:
                for i in range(3):
                    k = tuple(sorted((int(t[i]), int(t[i - 1]))))
                    E[k] = E.get(k, 0) + 1
            B = {k for k, v in E.items() if v == 1}
            W_ = {tuple(sorted((first + i, first + (i + 1) % nr))) for i in range(nr)}
            if B != W_:
                print("OPEN RIM", len(B ^ W_))
            return S

        pts = np.vstack([within(pts), rim] + [np.array([p[:2]]) for p in peaks[:1]])
        x, y = pts.T
        h = base + r.uniform(-rough, rough, len(x))
        for px, py, ph, pw, pe in peaks:
            d = np.hypot(x - px, y - py)
            h += ph * np.exp(-((d / pw) ** pe))
            if pw > 2.0:
                h += 0.42 * r.uniform(-1, 1, len(x)) * np.clip(1 - abs(d - 2.4) / 2.4, 0, 1)
        lk = np.full(len(x), 9.0)
        if lake:
            lx, ly, la, lb = lake
            lk = np.hypot((x - lx) / la, (y - ly) / lb)
            h = np.where(lk < 1, -0.35, h)
            h = np.where((lk >= 1) & (lk < 1.35), np.minimum(h, 0.12), h)
        if river is not None:
            h = np.where((abs(x - river) < 0.62) & (y < ly), -0.3, h)
        H0 = LI(pts, h)
        for fx, fy, fr in flats:
            h = np.where(np.hypot(x - fx, y - fy) < fr, float(H0(fx, fy)), h)
        h_ = h
        for fx, fy, fr, fh in level:
            h = np.where((np.hypot(x - fx, y - fy) < fr) & (lk > 1.03), fh, h)
        T = Delaunay(pts)
        HI = LI(T, h)
        z = h + z0
        V = np.c_[pts + [cx, cy], z]
        for t in inside(T, len(pts) - nr - len(peaks[:1])):

            def tint(h, r):
                c = h[t].mean()
                A, B, D = np.c_[pts[t] + [cx, cy], h[t] + z0]
                nn = np.cross(B - A, D - A)
                nn /= np.linalg.norm(nn)
                nn = nn if nn[2] > 0 else -nn
                return (
                    ("sn" if r.random() < 0.6 else "sn2")
                    if c > snow + 0.3 * r.normal()
                    else (
                        ("ro", "ro2", "ro3")[int(r.integers(0, 3))]
                        if c > rocky or nn[2] < 0.72
                        else "sd" if c < 0.16 and lk[t].mean() < 1.5 else veg[int(r.integers(0, 3))]
                    )
                )

            A, B, D = V[t]
            nn = np.cross(B - A, D - A)
            nn /= np.linalg.norm(nn)
            if nn[2] < 0:
                B, D = D, B
                nn = -nn
            k = tint(h_, r)  # places that were levelled later do not change the colours elsewhere
            if (h[t] != h_[t]).any():
                k = tint(h, r_later)
            k = s.m(k)
            for u in ICO0SPLIT:
                s.tri(*[tuple(A * a_ + B * b_ + D * c_) for a_, b_, c_ in u], k)
        # underside
        n = int(420 * (R / 10) ** 2) + 20
        a = r.uniform(0, 2 * math.pi, n)
        q = np.sqrt(r.uniform(0, 1, n)) * R * 0.985
        u = []
        for p in zip(q * np.cos(a), q * np.sin(a)):
            if all((p[0] - t[0]) ** 2 + (p[1] - t[1]) ** 2 > 0.5 * min(1, R / 7) for t in u):
                u.append(p)
        u = np.vstack([within(u), rim])
        rr = np.hypot(*u.T)
        zu = (
            -(1 - np.clip(rr / (R * 1.04), 0, 1) ** 1.7)
            * depth
            * (1 + 0.22 * r.uniform(-1, 1, len(u)))
            + 0.1
        )
        zu[-nr:] = h[len(pts) - nr - len(peaks[:1]) : len(pts) - len(peaks[:1])]
        W = np.c_[u + [cx, cy], zu + z0]
        for t in inside(Delaunay(u), len(u) - nr):
            A, B, D = W[t]
            nn = np.cross(B - A, D - A)
            if nn[2] > 0:
                B, D = D, B
            s.tri(tuple(A), tuple(B), tuple(D), s.m(under[int(r.integers(0, 3))]))
        if spikes:
            for _ in range(int(R * 1.4)):
                a, q = r.uniform(0, 6.28), R * math.sqrt(r.uniform(0, 0.6))
                zz = -(1 - (q / (R * 1.04)) ** 1.7) * depth * 0.8
                s.cone(
                    cx + q * math.cos(a),
                    cy + q * math.sin(a),
                    z0 + zz + 0.5,
                    r.uniform(0.3, 0.7) * R / 10,
                    -r.uniform(1, 2.4) * R / 10,
                    under[int(r.integers(0, 3))],
                    5,
                )
        if lake:
            w = s.m("wa", WATER)
            zw = z0 - 0.08
            P = [
                (cx + lx + (la + 0.05) * math.cos(t), cy + ly + (lb + 0.05) * math.sin(t), zw)
                for t in np.linspace(0, 2 * math.pi, 33)
            ]
            for i in range(32):
                s.tri((cx + lx, cy + ly, zw), P[i], P[i + 1], w)
            if river is not None:
                k = cx + river
                Y0, Y1 = cy + ly - 0.6, cy - R * 1.01
                s.quad(
                    (k - 0.6, Y1, zw), (k + 0.62, Y1, zw), (k + 0.62, Y0, zw), (k - 0.6, Y0, zw), w
                )
                wf = s.m("wf", FALL) if "wf" in s.C else s.m("wa", FALL)
                wq = s.m("wf" if "wf" in s.C else "wa", FALL)
                s.emit(
                    "spray",
                    low=[k - 0.55, Y1 - 0.75, zw - fall * 0.95],
                    high=[k + 0.55, Y1 - 0.4, zw - fall * 0.45],
                    count=46,
                )
                pr = [(0, 0), (0.2, -0.1), (0.34, -0.45)] + [
                    (0.4 + 0.02 * i, -0.45 - 0.55 * i) for i in range(1, 20)
                ]
                ns = 8
                for i in range(ns):
                    f = lambda t: k - 0.6 + 1.22 * (i + t) / ns
                    L = (
                        fall * (0.55 + 0.45 * r.random())
                        if i in (0, ns - 1)
                        else fall * (0.8 + 0.35 * r.random())
                    )
                    c = 0
                    for j, ((a1, b1), (a2, b2)) in enumerate(zip(pr, pr[1:])):
                        if -b1 > L:
                            break
                        if r.random() < 0.45 or j < 3:
                            c = wq if r.random() < 0.3 or j == 1 else wf
                        t = max(0, 1 - max(0, -b2 - L * 0.7) / (L * 0.35)) * 0.5
                        o = 0.03 * ((i * 7) % 3)
                        s.quad(
                            (f(0.5 - t), Y1 - a2 - o, zw + b2),
                            (f(0.5 + t), Y1 - a2 - o, zw + b2),
                            (f(0.5 + t), Y1 - a1 - o, zw + b1),
                            (f(0.5 - t), Y1 - a1 - o, zw + b1),
                            c or wf,
                        )
        s.L.append((cx, cy, R, HI, z0, lake, river))
        return len(s.L) - 1

    def g(s, X, Y):
        for cx, cy, R, H, z0, *_ in s.L:
            v = float(H(X - cx, Y - cy))
            if v == v:
                return v + z0
        return float("nan")

    def trail(
        s, way, wd=(0.2, 0.15, 0.1), k="pa", lift=0.05, plank="w2", rope="tk", sag=0.5, draw=True
    ):
        "way: points (x,y); gaps between islands turn into rope bridges"
        p = smooth([w[:2] for w in way], 10)
        d = cum(p)
        t = np.arange(0, d[-1], 0.09)
        p = np.stack([np.interp(t, d, p[:, i]) for i in (0, 1)], 1)
        nm = np.gradient(p, axis=0)
        nm /= np.hypot(*nm.T)[:, None]
        nm = np.c_[-nm[:, 1], nm[:, 0]]
        w = np.interp(t / t[-1], [0, 0.5, 1], wd)
        zc = np.array([s.g(*q) for q in p])
        gap = np.isnan(zc)
        z = zc.copy()
        n = len(p)
        i = 0
        for j in np.flatnonzero(np.abs(np.diff(zc)) > 0.9):
            gap[(slice(j + 1, j + 17) if zc[j] > zc[j + 1] else slice(max(0, j - 15), j + 1))] = (
                True
            )
        br = gap.copy()
        k = s.m(k)
        while i < n:
            if gap[i]:
                j = i
                while j < n and gap[j]:
                    j += 1
                a, b = max(i - 3, 0), min(j + 2, n - 1)
                za, zb = zc[a] + 0.08, zc[b] + 0.08
                m = np.arange(a, b + 1)
                f = (m - a) / (b - a)
                z[m] = za + (zb - za) * f - sag * 4 * f * (1 - f) * min(1, (b - a) * 0.09 / 5)
                br[m] = True
                i = j
            i += 1
        s.blocks += [(X, Y, 0.42) for X, Y in p[::3]]
        if not draw:
            return
        gap = br
        z = np.interp(np.arange(n), np.flatnonzero(z == z), z[z == z])
        W = []
        for i in range(n):
            e = [
                (p[i, 0] + nm[i, 0] * w[i] * q, p[i, 1] + nm[i, 1] * w[i] * q)
                for q in (-1, -0.33, 0.33, 1)
            ]
            hh = [s.g(*c) for c in e]
            W.append([(*c, (h if h == h else z[i]) + lift) for c, h in zip(e, hh)])
        for i in range(n - 1):
            if gap[i] and gap[i + 1]:
                if i % 3 == 0:
                    q = 0.3
                    A = [
                        (p[a, 0] + nm[a, 0] * q * b, p[a, 1] + nm[a, 1] * q * b, z[a] + 0.03)
                        for a, b in (
                            (i, -1),
                            (min(i + 2, n - 1), -1),
                            (min(i + 2, n - 1), 1),
                            (i, 1),
                        )
                    ]
                    s.quad(*A, s.m(plank))
                    s.quad(*[(x, y, q_ - 0.05) for x, y, q_ in A[::-1]], s.m("wd"))
                for b in (-1, 1):
                    f = lambda a, h: (
                        p[a, 0] + nm[a, 0] * 0.32 * b,
                        p[a, 1] + nm[a, 1] * 0.32 * b,
                        z[a] + h,
                    )
                    if i % 2 == 0:
                        s.beam(f(i, 0.42), f(min(i + 2, n - 1), 0.42), 0.035, rope)
                    if i % 12 == 0:
                        s.beam(f(i, 0), f(i, 0.44), 0.03, rope)
                    if i % 24 == 0 and b == 1:
                        s.string(f(i, 0.36))
            else:
                for q in range(3):
                    s.quad(W[i][q + 1], W[i][q], W[i + 1][q], W[i + 1][q + 1], k)
        for i in np.flatnonzero(np.diff(gap.astype(int))):
            for b in (-1, 1):
                X, Y = p[i] + nm[i] * 0.36 * b
                s.bx(X - 0.06, Y - 0.06, z[i] - 0.2, 0.12, 0.12, 0.85, "wd")
        s.route = np.c_[p, z + lift * 1.5]

    def string(s, p):
        s.ball(*p, 0.05, "li", 0)
        s.glows.append((*p, 0.35, "#ffb45c"))

    def light(s, x, y, z, p=30, c="#ffb45c", size=1.0):
        s.lamps.append((x, y, z, p, c))
        size and s.glows.append((x, y, z, size, c))

    def free(s, X, Y, d=0.3):
        for cx, cy, R, H, z0, lake, river in s.L:
            if (
                lake
                and math.hypot((X - cx - lake[0]) / lake[2], (Y - cy - lake[1]) / lake[3]) < 1.22
            ):
                return False
            if river is not None and abs(X - cx - river) < 0.9 and Y - cy < lake[1]:
                return False
        return all((X - a) ** 2 + (Y - b) ** 2 > (c + d) ** 2 for a, b, c in s.blocks)

    def forest(s, n, maker, lo=0.1, hi=1.9, seed=3, near=0.5, isle=None, margin=0.93):
        r = np.random.default_rng(seed)
        k = it = 0
        pts = []
        while k < n and it < n * 60:
            it += 1
            cx, cy, R, H, z0, *_ = s.L[isle if isle is not None else int(r.integers(len(s.L)))]
            a = r.uniform(0, 6.283)
            q = margin * R * math.sqrt(r.random())
            X, Y = cx + q * math.cos(a), cy + q * math.sin(a)
            z = float(H(X - cx, Y - cy))
            if (
                not lo < z < hi
                or not s.free(X, Y)
                or any((X - a_) ** 2 + (Y - b_) ** 2 < near**2 for a_, b_ in pts)
            ):
                continue
            pts.append((X, Y))
            maker(X, Y, z + z0, r.uniform(0.65, 1.15), r)
            k += 1

    # ---- plants
    def pine(s, X, Y, z, q, r, cs=("t1", "t2", "t3"), p=(0.5, 0.42, 0.08), snow=None):
        k = cs[int(r.choice(len(cs), p=p))]
        s.cone(X, Y, z - 0.1, 0.07 * q + 0.02, 0.5 * q, "tk", 4, 0.05)
        for j in range(3):
            s.cone(X, Y, z + 0.2 * q + j * 0.38 * q, (0.42 - 0.1 * j) * q, 0.75 * q, k, 7)
            snow and s.cone(
                X, Y, z + 0.5 * q + j * 0.38 * q, (0.24 - 0.05 * j) * q, 0.46 * q, snow, 7
            )

    def round(s, X, Y, z, q, r, cs=("t1", "t2", "t3"), p=(0.4, 0.36, 0.24)):
        k = cs[int(r.choice(len(cs), p=p))]
        s.cone(X, Y, z - 0.1, 0.07, 0.7 * q, "tk", 4, 0.05)
        s.ball(X, Y, z + 0.78 * q, 0.42 * q, k, 1)
        s.ball(X + 0.24 * q, Y - 0.12 * q, z + 0.58 * q, 0.27 * q, k, 0)
        s.ball(X - 0.2 * q, Y + 0.16 * q, z + 0.62 * q, 0.25 * q, k, 0)

    def bush(s, X, Y, z, q, r, cs=("t1", "t2")):
        k = cs[int(r.integers(len(cs)))]
        s.ball(X, Y, z + 0.08, 0.2 * q, k, 0)
        s.ball(X + 0.15 * q, Y + 0.05, z + 0.05, 0.14 * q, k, 0)

    def rock(s, X, Y, z, q, r):
        s.ball(X, Y, z, 0.22 * q, ("ro", "ro2")[int(r.integers(2))], 0, 0.75)

    def flower(s, X, Y, z, q, r, cs=("fl", "yl", "wh")):
        for _ in range(3):
            a, b = r.normal(0, 0.12, 2)
            s.cone(X + a, Y + b, z, 0.012, 0.13, "t1", 3)
            s.ball(X + a, Y + b, z + 0.15, 0.045, cs[int(r.integers(len(cs)))], 0, 0.7)

    def mushroom(s, X, Y, z, q, r, cs=("rd",), h=0.5, R=0.32, spots="wh"):
        k = cs[int(r.integers(len(cs)))]
        s.cone(X, Y, z - 0.05, 0.1 * q, h * q, "wh", 6, 0.07 * q)
        n = 9
        rr = [(R * 1, 0), (R * 0.86, 0.13), (R * 0.5, 0.24), (R * 0.02, 0.28)]
        for (a, b), (c, d) in zip(rr, rr[1:]):
            s.cone(X, Y, z + h * q - 0.05 + b * q, a * q, (d - b) * q, k, n, c * q, 0)
        s.cone(X, Y, z + h * q - 0.06, R * q, -0.001, "wh", n, 0.07 * q, 0)
        for i in range(4):
            a = i * 1.57 + 0.5
            s.ball(
                X + 0.6 * R * q * math.cos(a),
                Y + 0.6 * R * q * math.sin(a),
                z + h * q + 0.13 * q,
                0.05 * q,
                spots,
                0,
                0.5,
            )

    def crystal(s, X, Y, z, q, r, cs=("c1", "c2")):
        for _ in range(3):
            a, b = r.normal(0, 0.12 * q, 2)
            k = cs[int(r.integers(len(cs)))]
            h = r.uniform(0.4, 1.0) * q
            s.cone(X + a, Y + b, z - 0.05, 0.07 * q, h, k, 5, 0.1 * q)
            s.cone(X + a, Y + b, z - 0.05 + h, 0.1 * q, 0.22 * q, k, 5)

    def cloud(s, X, Y, z, q):
        with s.anim(
            "float",
            at=(X, Y, z),
            height=0.14,
            drift=(-0.5 * Y / max(1, math.hypot(X, Y)), 0.5 * X / max(1, math.hypot(X, Y))),
            seconds=24 + 3 * (abs(X) % 3),
            phase=abs(X * 1.7 + Y) % 6.28,
        ):
            for a, b, c, R in (
                (0, 0, 0, 0.9),
                (0.9, 0.1, -0.1, 0.65),
                (-0.9, -0.1, -0.12, 0.6),
                (0.35, 0.35, 0.35, 0.55),
                (-0.45, 0.2, 0.25, 0.5),
                (1.5, 0, -0.25, 0.4),
                (-1.45, 0.1, -0.25, 0.38),
            ):
                s.ball(X + a * q, Y + b * q, z + c * q, R * q, "cl", 1, 0.72)

    def bird(s, X, Y, z, q=0.3, a=0, k="wh"):
        R = max(getattr(s, "far", 6.6), math.hypot(X, Y))
        s.flyer(
            X,
            Y,
            z,
            q,
            k,
            center=(X * 0.12, Y * 0.12, z),
            radii=(R, R * 0.85),
            seconds=6.283 * R / 1.1,
            phase=math.atan2(Y / 0.85, X),
            turn=1 if a % 1 < 0.6 else -1,
        )

    def flyer(s, X, Y, z, q=0.3, k="wh", **p):
        f = lambda x, y, h: (X + x * q, Y + y * q, z + h * q)
        c = s.m(k)
        p = dict(at=(X, Y, z), **p)
        with s.anim("fly", **p):
            s.quad(f(0.75, 0, 0.02), f(-0.1, 0.13, 0.1), f(-0.85, 0, 0.02), f(-0.1, -0.13, 0.1), c)
            s.quad(
                f(0.75, 0, 0.02), f(-0.1, -0.13, -0.05), f(-0.85, 0, 0.02), f(-0.1, 0.13, -0.05), c
            )
        for w in (-1, 1):
            with s.anim("fly", wing=w, **p):
                [
                    s.quad(
                        *[
                            f(a_, b_, c_ + e_)
                            for a_, b_, c_ in (
                                (0.3, 0.05 * w, 0.05),
                                (-0.3, 0.05 * w, 0.05),
                                (-0.32, 1.15 * w, 0.12),
                                (0.02, 0.75 * w, 0.14),
                            )
                        ][::o_],
                        c
                    )
                    for o_, e_ in ((-w, 0.012), (w, -0.012))
                ]

    def skater(s, x, y, c, center, radii, seconds, phase=0, z=-0.08, body=0.25):
        p = dict(at=(x, y, z), center=(*center, z), radii=radii, seconds=seconds, phase=phase)
        for w in (-1, 1):
            with s.anim("skate", leg=w, hip=(x, y, z + 0.22), **p):
                s.bx(x - 0.035, y + 0.045 * w - 0.025, z, 0.07, 0.05, 0.24, "dk")
                s.bx(x - 0.07, y + 0.045 * w - 0.012, z - 0.005, 0.15, 0.024, 0.02, "wh")
        with s.anim("skate", **p):
            s.cone(x, y, z + 0.18, 0.1, body, c, 6, 0.05, o=0)
            s.ball(x, y, z + 0.5, 0.075, "pa", 1)
            s.cone(x, y, z + 0.52, 0.08, 0.09, c, 6, 0.03, o=0)
            s.beam((x, y - 0.08, z + 0.38), (x + 0.06, y - 0.24, z + 0.32), 0.035, c)
            s.beam((x, y + 0.08, z + 0.38), (x - 0.06, y + 0.24, z + 0.32), 0.035, c)

    def person(s, path, speed=0.45, rest=13, shirt="va2", hat="ham", q=1.0):
        "walks along the path now and then; stands at its first point looking along +x"
        x, y, z = path[0]
        p = dict(at=(x, y, z), path=[tuple(v) for v in path], speed=speed, rest=rest)
        B = lambda a, b, c, l, w, h, k: s.bx(
            x + a * q, y + b * q, z + c * q, l * q, w * q, h * q, k, bottom=True
        )
        for w in (-1, 1):
            with s.anim("walk", leg=w, hip=(x, y, z + 0.36 * q), **p):
                B(-0.045, 0.06 * w - 0.045, 0, 0.09, 0.09, 0.38, "dk")
                B(-0.05, 0.06 * w - 0.05, 0, 0.15, 0.1, 0.06, "tk")
            with s.anim("walk", leg=-w * 0.8, hip=(x, y, z + 0.68 * q), **p):
                B(-0.04, 0.165 * w - 0.035, 0.4, 0.08, 0.07, 0.3, shirt)
                B(-0.035, 0.165 * w - 0.03, 0.34, 0.07, 0.06, 0.07, "pa")
        with s.anim("walk", **p):
            B(-0.08, -0.13, 0.36, 0.16, 0.26, 0.36, shirt)
            s.ball(x, y, z + 0.84 * q, 0.115 * q, "pa", 1)
            s.cone(x, y, z + 0.88 * q, 0.135 * q, 0.13 * q, hat, 8, 0.05 * q, o=0)
            B(-0.16, -0.1, 0.42, 0.09, 0.2, 0.26, "te")

    def smoke(s, n=3, k="smoke"):
        for p in [q for q in s.smokes if q[2] == q[2]][:n]:
            s.emit(k, at=p, count=12)

    # ---- buildings, (X,Y) = middle
    def gable(
        s,
        X,
        Y,
        z,
        a,
        b,
        h,
        wall="ho",
        roof="rf",
        yaw=0,
        rh=0.7,
        o=0.16,
        base="st",
        win=True,
        door=True,
        chimney=True,
        snow=None,
        glow=30,
        floors=1,
        trim="wh",
    ):
        f = lambda x, y, q: (*(np.array(rot((x, y), yaw)) + (X, Y)), z + q)
        A, B = a / 2, b / 2
        at = (X, Y)
        bx = lambda x, y, q, l, w, t, k, *u: s.bx(X + x, Y + y, z + q, l, w, t, k, yaw, at, *u)
        bx(-A - 0.04, -B - 0.04, -0.35, a + 0.08, b + 0.08, 0.42, base, True)
        bx(-A, -B, 0.05, a, b, h - 0.05, wall)
        w = s.m(wall)
        R = h + rh * b / 1.0
        for q in (-1, 1):
            t = (f(q * A, -B * q, h), f(q * A, B * q, h), f(q * A, 0, R))
            s.tri(*t, w)
        th = 0.09
        k = s.m(roof)
        sl = (R - h) / B
        e = B + o
        for q in (-1, 1):
            P = [
                f(-A - o, q * e, h - sl * o),
                f(A + o, q * e, h - sl * o),
                f(A + o, 0, R),
                f(-A - o, 0, R),
            ]
            Q_ = [(x, y, v + th) for x, y, v in P]
            s.quad(*(Q_ if q < 0 else Q_[::-1]), s.m(snow) if snow else k)
            s.quad(*(P[::-1] if q < 0 else P), k)
            for i, j in ((0, 1), (1, 2), (3, 0)):
                s.quad(*(P[i], P[j], Q_[j], Q_[i])[::-q], k)

        def pane(x, y, q, n, ww=0.24, hh=0.28):
            "window on the wall with outer normal n"
            t = 0.035
            ax = abs(n[1]) > 0.5
            if ax:
                bx(
                    x - ww / 2 - 0.04,
                    y - (t if n[1] < 0 else 0),
                    q - 0.04,
                    ww + 0.08,
                    t,
                    hh + 0.08,
                    trim,
                )
                bx(x - ww / 2, y - (t + 0.012 if n[1] < 0 else -0.012), q, ww, t, hh, "li")
                bx(x - 0.012, y - (t + 0.02 if n[1] < 0 else -0.02), q, 0.024, t, hh, trim)
            else:
                bx(
                    x - (t if n[0] < 0 else 0),
                    y - ww / 2 - 0.04,
                    q - 0.04,
                    t,
                    ww + 0.08,
                    hh + 0.08,
                    trim,
                )
                bx(x - (t + 0.012 if n[0] < 0 else -0.012), y - ww / 2, q, t, ww, hh, "li")
                bx(x - (t + 0.02 if n[0] < 0 else -0.02), y - 0.012, q, t, 0.024, hh, trim)

        if win:
            for fl in range(floors):
                q = 0.3 + fl * 0.62
                for i in range(max(2, int(a / 0.55))):
                    x = -A + a * (i + 0.5) / max(2, int(a / 0.55))
                    mid = door and fl == 0 and abs(x) < 0.25
                    if not mid:
                        pane(x, -B, q, (0, -1))
                    pane(x, B, q, (0, 1))
                for i in range(max(1, int(b / 0.6))):
                    y = -B + b * (i + 0.5) / max(1, int(b / 0.6))
                    pane(-A, y, q, (-1, 0))
                    pane(A, y, q, (1, 0))
        if door:
            bx(-0.13, -B - 0.04, 0.05, 0.26, 0.05, 0.5, "wd")
            bx(-0.22, -B - 0.24, -0.1, 0.44, 0.22, 0.14, base)
            q = f(0.24, -B - 0.1, 0.62)
            s.string(q)
        if chimney:
            s.smokes.append(f(A * 0.45 + 0.1, B * 0.25 + 0.1, h + rh * b * 0.62 + 0.24))
            bx(A * 0.45, B * 0.25, h, 0.2, 0.2, rh * b * 0.62 + 0.22, base)
            snow and bx(
                A * 0.45 - 0.02, B * 0.25 - 0.02, h + rh * b * 0.62 + 0.22, 0.24, 0.24, 0.06, snow
            )
        if glow:
            for x, y in ((0, -B - 0.55), (0, B + 0.5), (A + 0.5, 0), (-A - 0.5, 0)):
                s.light(
                    *f(x, y, 0.45), glow / 3 if y >= 0 else glow / 1.6, size=1.1 if y < 0 else 0.7
                )
        s.blocks.append((X, Y, max(a, b) * 0.62 + 0.1))

    def hut(s, X, Y, q=1.0, **k):
        s.gable(X, Y, s.g(X, Y), 1.3 * q, 1.0 * q, 0.78 * q, **k)

    def tent(s, X, Y, q=1.0, yaw=0, k="te", z=None, fire=True):
        z = s.g(X, Y) if z is None else z
        f = lambda x, y, h: (*(np.array(rot((x * q, y * q), yaw)) + (X, Y)), z + h * q)
        t = lambda *P: s.tri(*[f(*p) for p in P], s.m(k))
        for a in (-1, 1):
            P = [(a * 0.55, -0.6, 0), (a * 0.55, 0.6, 0), (0, 0.6, 0.95), (0, -0.6, 0.95)]
            s.quad(*[f(*p) for p in (P if a > 0 else P[::-1])], s.m(k))
            t(*[(a * 0.55, -0.58, 0), (a * 0.14, -0.58, 0), (0, -0.58, 0.95)][::-a])
            s.beam(f(a * 0.5, -0.6, 0.05), f(a * 0.95, -0.9, 0), 0.015, "wh")
        t((0.55, 0.6, 0), (-0.55, 0.6, 0), (0, 0.6, 0.95))
        s.quad(
            f(-0.5, 0.4, 0.02),
            f(0.5, 0.4, 0.02),
            f(0.5, -0.7, 0.02),
            f(-0.5, -0.7, 0.02),
            s.m("bl"),
        )
        s.light(*f(0, 0, 0.35), 9 * q)
        s.blocks.append((X, Y, 0.75 * q))
        if fire:
            x, y, _ = f(0.25, -1.35, 0)
            s.fire(x, y, 0.8 * q)

    def fire(s, X, Y, q=1.0, z=None):
        z = s.g(X, Y) if z is None else z
        for i in range(7):
            a = i * 0.9
            s.ball(
                X + 0.24 * q * math.cos(a), Y + 0.24 * q * math.sin(a), z + 0.03, 0.07 * q, "st", 0
            )
        for i in range(3):
            a = i * 1.05
            s.beam(
                (X - 0.2 * q * math.cos(a), Y - 0.2 * q * math.sin(a), z + 0.05),
                (X + 0.2 * q * math.cos(a), Y + 0.2 * q * math.sin(a), z + 0.09),
                0.05 * q,
                "tk",
            )
        s.glow.update({"#ff8a2e": 2.6, "#ffd35c": 3.2})
        s.flames(X, Y, z + 0.05, q)
        s.light(X, Y, z + 0.45 * q, 26 * q, "#ff9a45", 1.5 * q)
        s.burn((X, Y, z + 0.45 * q), 2.2 * q)
        s.blocks.append((X, Y, 0.35 * q))

    def flames(s, X, Y, z, q=1.0, m=None):
        "three tongues of fire that move on their own"
        for i, (a, b, r, h, c) in enumerate(
            (
                (0, 0, 0.13, 0.42, "#ff8a2e"),
                (0.03, -0.02, 0.08, 0.27, "#ffd35c"),
                (-0.07, 0.05, 0.07, 0.3, "#ff8a2e"),
            )
        ):
            with s.anim("flame", at=(X + a * q, Y + b * q, z), phase=i * 2.1 + abs(X) % 3):
                s.cone(X + a * q, Y + b * q, z, r * q, h * q, m(c) if m else c, 5, o=i * 0.7)

    def burn(s, p, reach, sparks=True):
        s.fires.append((*p, reach))
        s.flick[rk(p)] = "fire"
        sparks and s.emit("sparks", at=p, spread=0.1 * reach / 2.2, count=9)

    def tower(s, X, Y, q=1.0, roof="rf", wall="ho", h=1.7):
        z = s.g(X, Y)
        w = 0.38 * q
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            s.beam(
                (X + a * w * 1.15, Y + b * w * 1.15, z - 0.3),
                (X + a * w * 0.9, Y + b * w * 0.9, z + h * q),
                0.08 * q,
                "wd",
            )
        for (a, b), (c, d) in (
            ((-1, -1), (1, -1)),
            ((1, -1), (1, 1)),
            ((1, 1), (-1, 1)),
            ((-1, 1), (-1, -1)),
        ):
            s.beam(
                (X + a * w * 1.1, Y + b * w * 1.1, z + 0.3 * q),
                (X + c * w * 0.95, Y + d * w * 0.95, z + 1.2 * q),
                0.04 * q,
                "w2",
            )
        z += h * q
        s.bx(X - 0.6 * q, Y - 0.6 * q, z, 1.2 * q, 1.2 * q, 0.09 * q, "w2", bottom=True)
        z += 0.09 * q
        for a, b, c, d in ((-1, -1, 1, -1), (1, -1, 1, 1), (1, 1, -1, 1), (-1, 1, -1, -1)):
            s.beam(
                (X + a * 0.56 * q, Y + b * 0.56 * q, z + 0.26 * q),
                (X + c * 0.56 * q, Y + d * 0.56 * q, z + 0.26 * q),
                0.03 * q,
                "wd",
            )
            s.beam(
                (X + a * 0.56 * q, Y + b * 0.56 * q, z),
                (X + a * 0.56 * q, Y + b * 0.56 * q, z + 0.28 * q),
                0.035 * q,
                "wd",
            )
        s.gable(
            X,
            Y,
            z,
            0.72 * q,
            0.72 * q,
            0.5 * q,
            wall,
            roof,
            rh=0.55,
            o=0.12,
            win=False,
            door=False,
            chimney=False,
            glow=0,
            base=wall,
        )
        for a, b, c, d in (
            (-0.14, -0.38, 0.28, 0.03),
            (-0.14, 0.36, 0.28, 0.03),
            (-0.38, -0.14, 0.03, 0.28),
            (0.36, -0.14, 0.03, 0.28),
        ):
            s.bx(X + a * q, Y + b * q, z + 0.14 * q, c * q, d * q, 0.26 * q, "li")
        s.light(X, Y - 0.7 * q, z + 0.35 * q, 16 * q)
        s.light(X, Y + 0.7 * q, z + 0.35 * q, 8 * q, size=0.6)
        s.blocks.append((X, Y, 0.65 * q))

    def cross(s, X, Y, h=1.1, k="wd"):
        z = s.g(X, Y)
        s.bx(X - 0.05, Y - 0.05, z - 0.1, 0.1, 0.1, h, k)
        s.bx(X - 0.3, Y - 0.05, z + h * 0.55, 0.6, 0.1, 0.1, k, bottom=True)

    def flag(s, X, Y, h=1.2, k="rf"):
        z = s.g(X, Y)
        s.bx(X - 0.03, Y - 0.03, z - 0.1, 0.06, 0.06, h + 0.1, "wd")
        for y, o in ((-0.004, 1), (0.004, -1)):
            s.tri(
                *[(X, Y + y, z + h), (X, Y + y, z + h - 0.45), (X + 0.65, Y + y, z + h - 0.22)][
                    ::o
                ],
                s.m(k)
            )

    def lantern(s, X, Y, h=0.55, z=None, p=6):
        z = s.g(X, Y) if z is None else z
        s.bx(X - 0.025, Y - 0.025, z - 0.1, 0.05, 0.05, h + 0.1, "dk")
        s.bx(X - 0.07, Y - 0.07, z + h, 0.14, 0.14, 0.17, "li")
        s.cone(X, Y, z + h + 0.17, 0.13, 0.1, "dk", 4, o=0.785)
        s.light(X, Y, z + h + 0.1, p, size=0.7)
        s.blocks.append((X, Y, 0.2))

    def bench(s, X, Y, yaw=0, z=None):
        z = s.g(X, Y) if z is None else z
        a = (X, Y)
        s.bx(X - 0.35, Y - 0.1, z + 0.18, 0.7, 0.2, 0.04, "w2", yaw, a, True)
        s.bx(X - 0.35, Y + 0.09, z + 0.26, 0.7, 0.03, 0.16, "w2", yaw, a, True)
        [s.bx(X + i, Y - 0.08, z - 0.05, 0.04, 0.2, 0.24, "dk", yaw, a) for i in (-0.3, 0.26)]
        s.blocks.append((X, Y, 0.4))

    def boat(s, X, Y, z, yaw=0, k="rd", sail=None, q=1.0):
        with s.anim(
            "float",
            at=(X, Y, z),
            height=0.025 * q,
            tilt=2.6,
            seconds=4.2 + abs(X) % 1.5,
            phase=abs(X + Y) % 6.28,
        ):
            s._boat(X, Y, z, yaw, k, sail, q)

    def _boat(s, X, Y, z, yaw, k, sail, q):
        f = lambda x, y, h: (*(np.array(rot((x * q, y * q), yaw)) + (X, Y)), z + h * q)
        o = [(-0.6, -0.18), (0.25, -0.22), (0.7, 0), (0.25, 0.22), (-0.6, 0.18)]
        i = [(x * 0.75, y * 0.68) for x, y in o]
        for j in range(5):
            a, b = o[j], o[(j + 1) % 5]
            s.quad(
                f(a[0] * 0.8, a[1] * 0.7, -0.1),
                f(b[0] * 0.8, b[1] * 0.7, -0.1),
                f(*b, 0.17),
                f(*a, 0.17),
                s.m(k),
            )
            c, d = i[j], i[(j + 1) % 5]
            s.quad(f(*d, 0.1), f(*c, 0.1), f(*c, 0.17), f(*d, 0.17), s.m("w2"))
            s.quad(f(*a, 0.17), f(*b, 0.17), f(*d, 0.17), f(*c, 0.17), s.m("wh"))
        s.poly([f(*p, 0.1) for p in i], "w2")
        if sail:
            s.beam(f(0.05, 0, 0.1), f(0.05, 0, 1.5), 0.04 * q, "wd")
            for y, u in ((-0.004, 1), (0.004, -1)):
                s.tri(*[f(0.02, y, 0.3), f(-0.55, y, 0.35), f(0.02, y, 1.42)][::-u], s.m(sail))
                s.tri(*[f(0.1, y, 0.3), f(0.62, y, 0.3), f(0.1, y, 1.2)][::u], s.m("wh"))

    def done(s, name, st, sun, sunc, sky, backdrop, view=(18, 28), rays=128, xy=(0, 0), **x):
        # stations: route index nearest to a point, in order
        if st is None:
            s.route = np.zeros((2, 3)) + [[0, 0, 0], [1, 0, 0]]
            p, _ = resample(s.route)
            still = True
        else:
            p, _ = resample(s.route)
            still = False
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s.route, axis=0), axis=1))]
        d /= d[-1]
        out = []
        last = 0
        for k, q in enumerate(st or ()):
            if len(q) == 1:
                i = 0 if k == 0 else len(s.route) - 1
            else:
                c = np.linalg.norm(s.route[:, : len(q) - 1] - np.array(q[1:]), axis=1)
                c[:last] = 99
                i = int(c.argmin())
            last = i
            out.append(dict(name=q[0], at=round(float(d[i]), 4)))
        json.dump(out, open(WORK + name + ".st.json", "w"))
        s.pt = [q for q, o in zip(s.pt, np.isfinite(np.array(s.q)).all((1, 2))) if o]
        sd = np.array(sun, float)
        sd /= np.linalg.norm(sd)
        A = np.array(s.q)
        ok = np.isfinite(A).all((1, 2))
        (~ok).sum() and print(name, "NaN faces", (~ok).sum())
        s.core = int(ok[: getattr(s, "core", len(ok))].sum())
        s.q = [q for q, o in zip(s.q, ok) if o]
        s.c = [q for q, o in zip(s.c, ok) if o]
        s.lamps = [l for l in s.lamps if l[2] == l[2]]
        s.glows = [l for l in s.glows if l[2] == l[2]]
        mid = midheight(s, xy)
        B = bake(
            s, sun, lin(sunc[0]) * sunc[1], (lin(sky[0]) * sky[2], lin(sky[1]) * sky[2]), rays, U
        )
        s.glows = [(a, b, c, d_ * 1.6, e) for a, b, c, d_, e in s.glows]
        export(
            name,
            s,
            B,
            dict(
                center=[xy[0], xy[1], mid],
                view=dict(yaw=view[0], pitch=view[1]),
                sun=dict(
                    direction=[round(float(v), 4) for v in sd],
                    color=[round(float(v), 4) for v in lin(sunc[0]) * sunc[1]],
                ),
                sky=[[round(float(v), 4) for v in lin(c) * sky[2]] for c in sky[:2]],
                backdrop=backdrop,
                core=s.core,
                lampStrength=x.pop("lamps", 0.3),
                grid=8,
                **({} if still else dict(route=[[round(float(v), 2) for v in q] for q in p])),
                **x
            ),
        )


def _split(k):
    T = [((1, 0, 0), (0, 1, 0), (0, 0, 1))]
    for _ in range(k):
        n = []
        for a, b, c in T:
            h = lambda p, q: tuple((np.array(p) + q) / 2)
            d, e, f = h(a, b), h(b, c), h(c, a)
            n += [(a, d, f), (d, b, e), (f, e, c), (d, e, f)]
        T = n
    return T


ICO0SPLIT = _split(1)
