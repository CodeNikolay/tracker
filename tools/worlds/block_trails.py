"""Block worlds whose trails are part of the ground: sunk into it, with a limited slope, half steps, cut banks and dry stone walls."""

import first_block_worlds
from first_block_worlds import *
from curves import smooth, cum
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates


class Stop(Exception):
    pass


def remember(name):
    "runs a world as it was and notes what is needed to keep everything that does not change"
    o = dict(trees={}, order=[], tufts=[], after=[], wave=-1)
    O = {k: getattr(Vox, k) for k in ("walk", "ground", "tree", "scatter", "tufts", "done")}

    def walk(s, way, *a, **k):
        o["Z0"] = s.Z.copy()
        q = O["walk"](s, way, *a, **k)
        o["Z"] = s.Z.copy()
        o["path"] = s.path.copy()
        return q

    def ground(s, *a, **k):
        O["ground"](s, *a, **k)
        o["cells"] = dict(s.cells)
        o["occ"] = s.occ.copy()

    def tree(s, i, j, *a, **k):
        o["trees"].setdefault((i, j), s.r.bit_generator.state)
        o["order"].append((o["wave"], i, j, a, k)) if o["inside"] else None
        return O["tree"](s, i, j, *a, **k)

    def scatter(s, *a, **k):
        o["wave"] += 1
        o["inside"] = True
        O["scatter"](s, *a, **k)
        o["inside"] = False
        o["after"].append(s.r.bit_generator.state)
        o["occ_b"] = s.occ.copy()

    def tufts(s, *a, **k):
        n_ = len(s.parts)
        O["tufts"](s, *a, **k)
        o["tufts"].append(s.parts[n_:])

    def done(s, *a, **k):
        o["s"] = s
        raise Stop

    o["inside"] = False
    for k, f in dict(
        walk=walk, ground=ground, tree=tree, scatter=scatter, tufts=tufts, done=done
    ).items():
        setattr(Vox, k, f)
    try:
        getattr(first_block_worlds, name)()
    except Stop:
        pass
    finally:
        for k, f in O.items():
            setattr(Vox, k, f)
    return o


def turn(Z, c, a0, a1, z0, z1, n=None, k=1.0, rmin=1.0, inwards=0.7, smoothing=2.2):
    "control points of a trail around a peak: from angle a0 to a1 (degrees) and from height z0 to z1"
    n = n or max(8, int(abs(a1 - a0) / 9))
    A = np.radians(np.linspace(a0, a1, n))
    u = np.linspace(0, 1, n)
    R = np.arange(rmin, 46, 0.1)
    S = gaussian_filter(Z.astype(float), 1.2)
    prof = [
        map_coordinates(
            S, [c[1] + R * math.sin(a) - 0.5, c[0] + R * math.cos(a) - 0.5], order=1, mode="nearest"
        )
        for a in A
    ]
    for _ in range(8):
        z = z0 + (z1 - z0) * u**k
        r = np.array(
            [
                (
                    R[int(np.argmax(np.minimum.accumulate(q) < v))]
                    if (np.minimum.accumulate(q) < v).any()
                    else R[-1]
                )
                for q, v in zip(prof, z)
            ]
        )
        r = np.maximum(gf(r, smoothing, mode="nearest") - inwards, rmin)
        P = np.c_[c[0] + r * np.cos(A), c[1] + r * np.sin(A)]
        u = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        u /= u[-1]
    return [(float(x), float(y), float(h)) for (x, y), h in zip(P, z)]


class Vox4(Vox):
    def __init__(s, Z, C, old, seed=5):
        super().__init__(Z, C, seed)
        s.old = old
        s.n = np.random.default_rng(seed + 90)
        s.fine = {}
        s.wave = 0
        s.tuft = 0
        s.lit = []

    # ---- the trail
    def trail(
        s,
        way,
        wide=1.2,
        grade=0.27,
        steep=1.0,
        up=3.0,
        down=3.0,
        shoulder=1.0,
        pads=(),
        keep=(),
        avoid=None,
        smoothness=5,
        cut=0.3,
        meadow=None,
        still=None,
    ):
        """way: points (x, y) or (x, y, height) in blocks. The height never changes faster than `grade`, between given heights `steep`.
        cut: 0 lays the trail as low as the ground allows, 1 as high; below the height `meadow` it lies on gentle banks instead of walls
        """
        STEP = 0.25
        c = np.array([w[:2] for w in way], float)
        q = smooth(c, 14)
        d = cum(q)
        t = np.arange(0, d[-1], STEP)
        p = np.stack([np.interp(t, d, q[:, i]) for i in (0, 1)], 1)
        m = len(p)
        S = gaussian_filter(s.Z.astype(float), 1.4)
        at = []
        last = 0
        for v in c:
            e = np.hypot(*(p - v).T)
            e[:last] = 99
            e[last + 160 :] = 99
            last = int(e.argmin())
            at.append(last)
        z = map_coordinates(S, [p[:, 1] - 0.5, p[:, 0] - 0.5], order=1, mode="nearest")
        G = np.full(m, float(grade))
        fixed = np.zeros(m, bool)
        for a, b, wa, wb in zip(at, at[1:], way, way[1:]):
            if len(wa) > 2 and len(wb) > 2 and b > a:
                z[a : b + 1] = np.linspace(wa[2], wb[2], b - a + 1)
                G[a : b + 1] = steep
                fixed[a : b + 1] = True
            elif len(wa) > 2:
                z[a] = wa[2]
        for a, w in zip(at, way):
            if len(w) > 2 and not fixed[a]:
                lo, hi = max(0, a - 6), min(m, a + 7)
                z[lo:hi] = w[2]
        z = np.where(fixed, gf(z, 4, mode="nearest"), gf(z, smoothness * 2, mode="nearest"))
        C = np.r_[0, np.cumsum((G[1:] + G[:-1]) / 2 * STEP)]
        D = abs(C[:, None] - C[None])
        lo_, hi_ = (z[None] + D).min(1), (z[None] - D).max(1)
        w_ = np.clip(gf(fixed.astype(float), 14, mode="nearest") * 2, 0, 1)
        z = lo_ + (hi_ - lo_) * (cut + (0.5 - cut) * w_)
        z = gf(z, 6, mode="nearest")
        g = np.abs(np.gradient(z) / STEP)
        s.p, s.z, s.wide = p, z, wide
        nm = np.gradient(gf(p, 3, axis=0, mode="nearest"), axis=0)
        nm /= np.hypot(*nm.T)[:, None]
        s.nm = np.c_[-nm[:, 1], nm[:, 0]]
        s.slope = g
        # which half blocks belong to the trail and how high they are
        a = np.arange(2 * n) / 2 + 0.25
        X, Y = np.meshgrid(a, a)
        tree = cKDTree(p)
        dd, k = tree.query(np.c_[X.ravel(), Y.ravel()])
        dd, k = dd.reshape(X.shape), k.reshape(X.shape)
        on = dd <= wide
        T = np.round(z[k] * 2) / 2
        water = avoid if avoid is not None else np.zeros((n, n), bool)
        on &= ~np.repeat(np.repeat(water, 2, 0), 2, 1)
        s.on, s.T = on, T
        # the ground next to it: a shoulder at the height of the trail, then a bank that may be steep but not endless
        I_, J_ = np.meshgrid(np.arange(n) + 0.5, np.arange(n) + 0.5)
        P = np.c_[I_.ravel(), J_.ravel()]
        Hk = np.ceil(z - 0.25)
        dk = np.hypot(P[:, None, 0] - p[None, ::2, 0], P[:, None, 1] - p[None, ::2, 1])
        hk = Hk[None, ::2]
        # both bounds open up with the distance, so that a mountain further away keeps its shape
        eu, el = np.maximum(0, dk - wide - 0.2), np.maximum(0, dk - wide - shoulder)
        gu = (
            np.full(m, float(up))
            if meadow is None
            else np.interp(z, [meadow - 2, meadow + 2], [1.6, up])
        )
        gl = (
            np.full(m, float(down))
            if meadow is None
            else np.interp(z, [meadow - 2, meadow + 2], [1.05, down])
        )
        U = (hk + gu[None, ::2] * eu + 0.2 * eu**2).min(1).reshape(n, n)
        L = (hk - gl[None, ::2] * el - 0.14 * el**2).max(1).reshape(n, n)
        for (
            x,
            y,
            rx,
            ry,
            h,
            *cap,
        ) in (
            pads
        ):  # with a further value the place only limits the height, like the tip of a mountain
            e = np.maximum(np.hypot((I_ - x) / rx, (J_ - y) / ry) - 1, 0) * min(rx, ry)
            U = np.minimum(U, h + up * e)
            L = L if cap else np.maximum(L, h - down * np.maximum(0, e - 0.6))
        Z = s.Z.astype(float)
        N = np.where(L > U, (L + U) / 2, np.clip(Z, L, U))
        hold = water.copy()
        if still is not None:
            hold |= still
        for x, y, w, h in keep:
            hold[y : y + h, x : x + w] = True
        s.before = s.Z.copy()
        s.Z = np.where(hold, s.Z, np.maximum(1, np.round(N)).astype(int))
        s.dist = dd[1::2, 1::2]
        # cells with at least one half block of trail are described in quarters
        for j in range(n):
            for i in range(n):
                o = on[2 * j : 2 * j + 2, 2 * i : 2 * i + 2]
                if o.any():
                    t_ = T[2 * j : 2 * j + 2, 2 * i : 2 * i + 2]
                    s.fine[i, j] = [
                        (float(t_[b, a]) if o[b, a] else None) for b in (0, 1) for a in (0, 1)
                    ]
        s.path = np.zeros((n, n), bool)
        for i, j in s.fine:
            s.path[j, i] = True
        s.P = [(int(x), int(y)) for x, y in p[::4]]
        print(
            "  slope %.2f, on level land %.2f, length %.0f"
            % (g.max(), g[~fixed].max() if (~fixed).any() else 0, t[-1])
        )
        return s.P

    def ground(
        s,
        top,
        under,
        water=None,
        wl=0,
        wc=("wa", "w2"),
        road=("pa",),
        riser="wo",
        wall=None,
        mix=None,
        sunk=0.14,
    ):
        "road: colours of the trail or a function (i, j, height); wall: colours of the walls that carry it (or a function of the height); mix: worn ground at its edges"
        walls = wall if callable(wall) else lambda z: wall
        mixes = mix if callable(mix) else lambda z: mix
        Z = s.Z
        O = s.old
        r = s.n
        same = lambda i, j: Z[j, i] == O["Z"][j, i] and not O["path"][j, i]
        pick = lambda ks: ks[int(r.integers(len(ks)))]
        s.r = r
        H = Z.copy()  # height that hides the neighbours
        for (i, j), q in s.fine.items():
            hs = [v for v in q if v is not None]
            edge = int(math.ceil(max(hs) - 0.26))
            H[j, i] = int(math.floor(min(hs) - 0.01)) - (
                1 if min(hs) == math.floor(min(hs)) and sunk > 0 else 0
            )
            H[j, i] = min(H[j, i], int(math.ceil(min(hs))) - 1)
            Z[j, i] = max(edge, H[j, i] + 1)
        s.H = H
        s.paint = {}
        for j in range(n):
            for i in range(n):
                z = H[j, i]
                nb = [
                    H[max(0, j - 1), i],
                    H[min(n - 1, j + 1), i],
                    H[j, max(0, i - 1)],
                    H[j, min(n - 1, i + 1)],
                ]
                lo = 0 if i in (0, n - 1) or j in (0, n - 1) else max(0, min(nb) - 1)
                f = (i, j) in s.fine
                wl_ = walls(z) if wall else None
                mx = mixes(z) if mix else None
                built = wl_ and not f and s.before[j, i] + 2 <= z and s.dist[j, i] < s.wide + 2.4
                for k in range(lo, z):
                    if same(i, j) and (i, j, k) in O["cells"] and not f:
                        c = O["cells"][i, j, k]
                    elif built and k >= s.before[j, i] - 1:
                        c = pick(wl_)
                    elif k == z - 1 and not f:
                        c = (
                            pick(mx)
                            if mx
                            and s.dist[j, i] < s.wide + 0.95
                            and r.random() < 0.3
                            and not built
                            else top(i, j, z)
                        )
                    else:
                        c = under(i, j, k, max(z, k + 1))
                    s.cells.setdefault((i, j, k), c)
                if f:
                    q = s.fine[i, j]
                    e = Z[j, i]
                    kt = top(i, j, e)
                    ku = pick(wl_) if wl_ and s.before[j, i] + 2 <= e else under(i, j, e - 1, e)
                    kr = (
                        road(i, j, min(v for v in q if v is not None), r)
                        if callable(road)
                        else pick(road)
                    )
                    s.paint[i, j] = [
                        (
                            (
                                v - sunk,
                                kr,
                                (
                                    ku
                                    if riser is None
                                    else (
                                        riser(i, j, v, r)
                                        if callable(riser)
                                        else (
                                            pick(riser)
                                            if isinstance(riser, (tuple, list))
                                            else riser
                                        )
                                    )
                                ),
                                ku,
                            )
                            if v is not None
                            else (float(e), pick(mx) if mx and r.random() < 0.5 else kt, ku, ku)
                        )
                        for v in q
                    ]
                if water is not None and water[j, i]:
                    sh = (~water[max(0, j - 2) : j + 3, max(0, i - 2) : i + 3]).any()
                    s.water.append((i, j, z, wl - 0.25, wc[1] if sh else wc[0]))

    # ---- what grew there before grows there again
    def tree(s, i, j, *a, **k):
        q = s.old["trees"].get((i, j))
        keep = s.r
        if q is not None:
            s.r = np.random.default_rng()
            s.r.bit_generator.state = q
        super().tree(i, j, *a, **k)
        s.r = keep

    def clear(s, i, j, near=1):
        return (
            s.path[max(0, j - near) : j + near + 2, max(0, i - near - 1) : i + near + 1].any()
            or s.occ[j, i]
        )

    def scatter(s, dens, kinds, near=1, fill=1.0):
        w = s.wave
        s.wave += 1
        O = s.old
        r = s.n
        was = set()
        for v, i, j, a, k in O["order"]:
            if v != w:
                continue
            was.add((i, j))
            if not s.clear(i, j, near) and dens(i, j, s.Z[j, i]) > 0:
                s.tree(i, j, *a, **k)
        # the strip of the old trail and ground that has changed gets its own plants
        for j in range(2, n - 2):
            for i in range(2, n - 2):
                old = (
                    O["path"][
                        max(0, j - near) : j + near + 2, max(0, i - near - 1) : i + near + 1
                    ].any()
                    or O["Z"][j, i] != s.Z[j, i]
                )
                if (
                    old
                    and (i, j) not in was
                    and r.random() < dens(i, j, s.Z[j, i]) * fill
                    and not s.clear(i, j, near)
                ):
                    s.r = r
                    s.tree(i, j, **kinds(i, j, s.Z[j, i]))

    def tufts(s, dens, cs):
        q = s.old["tufts"][s.tuft]
        s.tuft += 1
        r = s.n
        for x0, y0, z0, x1, y1, z1, c, a in q:
            i, j = int(x0), int(y0)
            z = int(s.Z[j, i])
            if (
                not s.path[j, i]
                and not s.occ[j, i]
                and (i, j, z) not in s.cells
                and dens(i, j, z) > 0
            ):
                s.part(x0, y0, z, x1, y1, z + z1 - z0, c)
        for j in range(1, n - 1):
            for i in range(1, n - 1):
                z = int(s.Z[j, i])
                if (
                    (s.old["path"][j, i] or s.old["Z"][j, i] != z)
                    and r.random() < dens(i, j, z)
                    and not s.path[j, i]
                    and not s.occ[j, i]
                    and (i, j, z) not in s.cells
                ):
                    a, b = r.uniform(0.1, 0.6, 2)
                    h = r.uniform(0.2, 0.5)
                    s.part(i + a, j + b, z, i + a + 0.28, j + b + 0.28, z + h, str(r.choice(cs)))

    def lantern(s, x, y, *a, stay=False, **k):
        "lanterns of the old trail move to the edge of the new one, the others stay where they are"
        O = s.old["path"][max(0, y - 3) : y + 4, max(0, x - 3) : x + 4].any()
        free = lambda i, j: not s.path[j, i] and not any(
            (i + a_, j + b_, int(s.Z[j, i]) + h_) in s.cells
            for a_ in (-1, 0, 1)
            for b_ in (-1, 0, 1)
            for h_ in (0, 1, 2, 3)
        )
        if (O or s.path[y, x]) and not stay:
            q = []
            for j, i in zip(*np.nonzero((s.dist > s.wide + 0.3) & (s.dist < s.wide + 1.35))):
                if (
                    0 < i < n - 1
                    and 0 < j < n - 1
                    and free(i, j)
                    and all(math.hypot(i - u, j - v) > 7 for u, v in s.lit)
                ):
                    w = int(np.hypot(*(s.p - [i + 0.5, j + 0.5]).T).argmin())
                    if abs(s.Z[j, i] - s.z[w]) < 1.3:
                        far = math.hypot(i - x, j - y)
                        q.append(
                            (
                                (
                                    far
                                    if far < 14
                                    else 1000
                                    - min(math.hypot(i - u, j - v) for u, v in s.lit + [(-99, 0)])
                                ),
                                int(i),
                                int(j),
                            )
                        )
            if q:
                _, x, y = min(q)
        s.lit.append((x, y))
        super().lantern(x, y, *a, **k)

    # ---- small things along the trail
    def side(s, i, q, d):
        "place beside sample i of the trail, on side q (-1 or 1), d blocks from its middle"
        return s.p[i] + s.nm[i] * q * d

    def high(s, x, y):
        i, j = int(x), int(y)
        return int(s.Z[j, i]) if 0 <= i < n and 0 <= j < n else 0

    def bar(s, a, b, w, k):
        "thin rope or rail between two points"
        a, b = np.array(a, float), np.array(b, float)
        d = b - a
        L = np.linalg.norm(d)
        d /= L
        u = np.cross(d, [0, 0, 1.0])
        u /= np.linalg.norm(u)
        v = np.cross(u, d)
        S = s.S
        K = S.col(s.C[k], s.glow.get(k, 0), MATTE)
        A = [
            tuple(p + u * i * w / 2 + v * j * w / 2)
            for p in (a, b)
            for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ]
        s.beams = getattr(s, "beams", [])
        s.beams += [
            ([A[i] for i in q[::-1]], k)
            for q in (
                (0, 1, 5, 4),
                (1, 2, 6, 5),
                (2, 3, 7, 6),
                (3, 0, 4, 7),
                (4, 5, 6, 7),
                (3, 2, 1, 0),
            )
        ]

    def rail(s, every=3.2, drop=3, post="tr", rope="wo", h=1.25, where=None, both=False):
        "posts with a rope on the side of the valley, wherever the ground falls away"
        k = int(every / 0.25)
        for q in (-1, 1):
            last = None
            for i in range(4, len(s.p) - 4, k):
                a = s.side(i, q, s.wide + 0.42)
                z = max(s.z[i], 0)
                far = min(s.high(*s.side(i, q, s.wide + e)) for e in (1.6, 2.4, 3.2))
                ok = (
                    (both or z - far >= drop)
                    and (where is None or where(*a, z))
                    and 1 < a[0] < n - 1
                    and 1 < a[1] < n - 1
                    and not s.occ[int(a[1]), int(a[0])]
                    and np.delete(np.hypot(*(s.p - a).T), slice(max(0, i - 12), i + 13)).min(
                        initial=9
                    )
                    > s.wide + 0.3
                )
                if not ok:
                    last = None
                    continue
                g = max(s.top_at(*a), math.floor(z))
                s.part(a[0] - 0.11, a[1] - 0.11, g - 0.4, a[0] + 0.11, a[1] + 0.11, z + h, post)
                if last is not None:
                    s.bar(
                        (last[0], last[1], last[2] + h - 0.18),
                        (a[0], a[1], z + h - 0.18),
                        0.1,
                        rope,
                    )
                    s.bar(
                        (last[0], last[1], last[2] + h * 0.52),
                        (a[0], a[1], z + h * 0.52),
                        0.07,
                        rope,
                    )
                last = (a[0], a[1], z)

    def top_at(s, x, y):
        "real height at a place, also on the trail"
        i, j = int(x), int(y)
        if (i, j) in s.paint:
            return s.paint[i, j][(1 if x - i >= 0.5 else 0) + (2 if y - j >= 0.5 else 0)][0]
        return float(s.Z[j, i])

    def edge(s, dens, ks, size=(0.22, 0.5), where=None):
        "stones or tufts at both edges of the trail"
        r = s.n
        for i in range(2, len(s.p) - 2, 2):
            for q in (-1, 1):
                if r.random() > dens:
                    continue
                w = r.uniform(*size)
                x, y = s.side(i, q, s.wide + r.uniform(-0.1, 0.35))
                if (
                    not (1 < x < n - 1 and 1 < y < n - 1)
                    or s.occ[int(y), int(x)]
                    or where
                    and not where(x, y, s.z[i])
                ):
                    continue
                g = s.top_at(x, y)
                s.part(
                    x - w / 2,
                    y - w / 2,
                    g - 0.05,
                    x + w / 2,
                    y + w / 2,
                    g + w * r.uniform(0.5, 0.95),
                    ks[int(r.integers(len(ks)))],
                )

    # ---- faces
    def build(s):
        Z = s.Z
        s.Z = s.H
        S = super().build()
        s.Z = Z
        m = lambda k, kind=BLOCK: S.col(s.C[k], s.glow.get(k, 0), kind)
        D = ((0, -1), (1, 0), (0, 1), (-1, 0))
        q4 = lambda a, b: (
            lambda i, j: s.paint[i, j][(a & 1) + 2 * (b & 1)] if (i, j) in s.paint else None
        )(a >> 1, b >> 1)

        def tall(a, b):
            i, j = a >> 1, b >> 1
            if not (0 <= i < n and 0 <= j < n):
                return 0.0
            t = q4(a, b)
            if t:
                return t[0]
            z = float(s.H[j, i])
            while (i, j, int(z)) in s.cells:
                z += 1
            return z

        for (i, j), Q in s.paint.items():
            base = float(s.H[j, i])
            one = len({(t[0], t[1]) for t in Q}) == 1
            if one:
                h, k = Q[0][:2]
                S.quad((i, j, h), (i + 1, j, h), (i + 1, j + 1, h), (i, j + 1, h), m(k))
            for v, (h, k, u, w) in enumerate(Q):
                a, b = 2 * i + (v & 1), 2 * j + (v >> 1)
                x, y = a / 2, b / 2
                if not one:
                    S.quad((x, y, h), (x + 0.5, y, h), (x + 0.5, y + 0.5, h), (x, y + 0.5, h), m(k))
                for (dx, dy), (c, d) in zip(
                    D,
                    (
                        ((0, 0), (0.5, 0)),
                        ((0.5, 0), (0.5, 0.5)),
                        ((0.5, 0.5), (0, 0.5)),
                        ((0, 0.5), (0, 0)),
                    ),
                ):
                    g = max(base, tall(a + dx, b + dy))
                    if g < h - 0.01:
                        S.quad(
                            (x + c[0], y + c[1], g),
                            (x + d[0], y + d[1], g),
                            (x + d[0], y + d[1], h),
                            (x + c[0], y + c[1], h),
                            m(
                                u
                                if 0 <= a + dx < 2 * n
                                and 0 <= b + dy < 2 * n
                                and s.on[b + dy, a + dx]
                                else w
                            ),
                        )
        for q, k in getattr(s, "beams", []):
            S.quad(*q, m(k, MATTE))
        return S

    def done(s, name, st, *a, **k):
        "the route follows the middle of the trail"
        P = s.P
        s.P = [(x - 0.5, y - 0.5) for x, y in s.p[::3]]
        Z = s.Z
        s.route = np.c_[s.p[::3], s.z[::3] + 0.5]
        s._done(name, st, *a, **k)

    def _done(s, name, st, sun, sunc, sky, backdrop, rays=160, view=None, zmid=None, **x):
        S = s.build()
        sl = lin(sunc[0]) * sunc[1]
        sk = (lin(sky[0]) * sky[2], lin(sky[1]) * sky[2])
        B = bake(S, sun, sl, sk, rays)
        R, d = resample(s.route)
        at = (
            [0]
            + [
                round(float(d[int(np.argmin(np.hypot(*(s.route[:, :2] - [x_, y_]).T)))]), 4)
                for _, x_, y_ in st[1:-1]
            ]
            + [1]
        )
        v = {**dict(yaw=40, pitch=30), **(view or {})}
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
        assert at == sorted(at), at
        export(name, S, B, meta)
        json.dump(
            [dict(name=a[0], at=b) for a, b in zip(st, at)], open(WORK + name + ".st.json", "w")
        )
