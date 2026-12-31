"""Islands whose ground is shaped around the trail: the trail is part of the terrain, not a strip on top of it."""

from low_poly import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d as gauss

STEP = 0.1


def isle(cx, cy, R, peaks=(), lake=None, river=None, flats=(), z0=0, base=0.25, **k):
    return dict(
        cx=cx,
        cy=cy,
        R=R,
        peaks=list(peaks),
        lake=lake,
        river=river,
        flats=flats,
        z0=z0,
        base=base,
        k=k,
    )


def rim_of(R):
    e = R * 1.02
    return np.array(
        [
            (
                e * math.cos(t) * (1 + 0.06 * math.sin(5 * t)),
                e * math.sin(t) * (1 + 0.06 * math.sin(3 * t)),
            )
            for t in np.linspace(0, 2 * math.pi, max(20, int(6.4 * R)), endpoint=False)
        ]
    )


def inside_isle(I, x, y, m=0.0):
    r = rim_of(I["R"])
    a = np.arctan2(r[:, 1], r[:, 0])
    o = np.argsort(a)
    x, y = x - I["cx"], y - I["cy"]
    return (
        np.hypot(x, y)
        < np.interp(np.arctan2(y, x), a[o], np.hypot(*r.T)[o], period=2 * math.pi)
        * math.cos(math.pi / len(r))
        - m
    )


def nat(I, x, y):
    "smooth height of the island without the trail"
    h = np.full(np.shape(x), I["base"], float)
    for px, py, ph, pw, pe in I["peaks"]:
        h = h + ph * np.exp(-((np.hypot(x - I["cx"] - px, y - I["cy"] - py) / pw) ** pe))
    return h + I["z0"]


def wet(I, x, y):
    if not I["lake"]:
        return np.zeros(np.shape(x), bool)
    lx, ly, a, b = I["lake"]
    x, y = x - I["cx"], y - I["cy"]
    w = np.hypot((x - lx) / a, (y - ly) / b) < 1.04
    if I["river"] is not None:
        w |= (abs(x - I["river"]) < 0.66) & (y < ly)
    return w


def climb(I, a0, a1, z0, z1, n=40, peak=0, k=1.0, rmin=0.12):
    "control points of a trail around a peak: from angle a0 to a1 (degrees), height z0 to z1 (relative to the island)"
    px, py = I["peaks"][peak][:2]
    cx, cy = I["cx"] + px, I["cy"] + py
    A = np.radians(np.linspace(a0, a1, n))
    u = np.linspace(0, 1, n)
    R = np.arange(rmin, 9, 0.02)
    for _ in range(8):
        z = I["z0"] + z0 + (z1 - z0) * u**k
        r = np.array(
            [
                R[int(np.argmax(nat(I, cx + R * math.cos(a), cy + R * math.sin(a)) < q))]
                for a, q in zip(A, z)
            ]
        )
        r = gauss(r, 1.5, mode="nearest")
        P = np.c_[cx + r * np.cos(A), cy + r * np.sin(A)]
        u = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        u /= u[-1]
    return [(*p, q) for p, q in zip(P, z)]


def beyond(P, O):
    "distance of the points P to the outline O, negative inside"
    P = np.atleast_2d(np.array(P, float))
    A = np.array(O, float)
    B = np.roll(A, -1, 0)
    d = np.full(len(P), 9.0)
    ins = np.zeros(len(P), bool)
    for (x0, y0), (x1, y1) in zip(A, B):
        e = np.array([x1 - x0, y1 - y0])
        t = np.clip(((P - [x0, y0]) @ e) / (e @ e + 1e-12), 0, 1)
        d = np.minimum(d, np.hypot(*(P - [x0, y0] - t[:, None] * e).T))
        ins ^= ((y0 > P[:, 1]) != (y1 > P[:, 1])) & (
            P[:, 0] < (x1 - x0) * (P[:, 1] - y0) / (y1 - y0 + 1e-12) + x0
        )
    return np.where(ins, -d, d)


def as_before(S, pts, old):
    "of two equal ways to divide a flat quadrangle, take the one that was there before"
    P = [tuple(np.round(p, 6)) for p in pts]
    S = [tuple(int(v) for v in t) for t in S]
    had = lambda *t: frozenset(P[v] for v in t) in old
    for _ in range(6):
        E = {}
        n = 0
        for i, t in enumerate(S):
            for k in range(3):
                E.setdefault(frozenset((t[k], t[(k + 1) % 3])), []).append(i)
        used = set()
        for e, ij in E.items():
            if len(ij) != 2 or used & set(ij):
                continue
            i, j = ij
            if had(*S[i]) or had(*S[j]):
                continue
            a, b = e
            (c,) = set(S[i]) - e
            (d,) = set(S[j]) - e
            if had(c, d, a) and had(c, d, b):
                S[i], S[j] = (c, d, a), (c, d, b)
                used |= {i, j}
                n += 1
        if not n:
            break
    return np.array(S)


class Isles(Low):
    def plan(
        s, I, way, wd=(0.21, 0.18, 0.15), grade=0.3, steep=0.75, bridge=0.2, steps=0.4, pads=()
    ):
        "trail through control points (x,y) or (x,y,height); its height never changes faster than `grade`, on bridges `bridge`"
        s.I = I
        s.pads = pads
        c = np.array([w[:2] for w in way], float)
        q = smooth(c, 12)
        d = cum(q)
        t = np.arange(0, d[-1], STEP)
        p = np.stack([np.interp(t, d, q[:, i]) for i in (0, 1)], 1)
        n = len(p)
        # position of the control points along the trail
        at = []
        last = 0
        for v in c:
            e = np.hypot(*(p - v).T)
            e[:last] = 99
            e[last + 60 :] = 99
            last = int(e.argmin())
            at.append(last)
        given = np.array([len(w) > 2 for w in way])
        on = np.full(n, -1)
        for i, J in enumerate(I):
            on[(on < 0) & inside_isle(J, *p.T, 0.12)] = i
        z = np.full(n, np.nan)
        ford = np.zeros(n, bool)
        for i, J in enumerate(I):
            m = on == i
            z[m] = nat(J, *p[m].T)
            w = m & wet(J, *p.T)
            ford |= w
            z[w] = J["z0"] + 0.06
        G = np.where(on < 0, bridge, grade).astype(float)
        ix = np.arange(n)
        z = np.interp(ix, ix[on >= 0], z[on >= 0])
        for a, b, ga, gb, wa, wb in zip(at, at[1:], given, given[1:], way, way[1:]):
            if ga and gb and b > a:
                z[a : b + 1] = np.linspace(wa[2], wb[2], b - a + 1)
                G[a : b + 1] = steep
        z = np.where(G < steep, gauss(z, 6, mode="nearest"), gauss(z, 2.5, mode="nearest"))
        C = np.r_[0, np.cumsum((G[1:] + G[:-1]) / 2 * STEP)]
        D = abs(C[:, None] - C[None])
        z = ((z[None] + D).min(1) + (z[None] - D).max(1)) / 2
        z = gauss(z, 2.5, mode="nearest")
        z[ford] = [I[on[i]]["z0"] + 0.05 for i in np.flatnonzero(ford)]
        nm = np.gradient(gauss(p, 1.5, axis=0, mode="nearest"), axis=0)
        nm /= np.hypot(*nm.T)[:, None]
        s.nm = np.c_[-nm[:, 1], nm[:, 0]]
        s.p, s.z, s.on, s.ford = p, z, on, ford
        s.w = np.interp(np.linspace(0, 1, n), [0, 0.5, 1], wd)
        s.grade = np.abs(np.gradient(gauss(z, 3, mode="nearest")) / STEP)
        s.solid = (on >= 0) & ~ford
        s.steep = (s.grade > steps) & s.solid
        s.steep = gauss(s.steep.astype(float), 4) > 0.5
        s.blocks += [(X, Y, 0.42) for X, Y in p[::3]]
        s.route = np.c_[p, z + 0.1 + 0.05 * s.steep]
        g = s.grade
        print(
            "grade: land %.2f  bridges %.2f  length %.1f  steps %.0f%%"
            % (
                g[s.solid].max(),
                g[on < 0].max() if (on < 0).any() else 0,
                t[-1],
                100 * s.steep.mean(),
            )
        )
        for J in I:
            s.shape(J)

    def shape(s, I):
        k = dict(
            depth=8.6,
            snow=9.0,
            rocky=1.15,
            seed=21,
            rough=0.17,
            density=0.19,
            fall=7.5,
            under=("u1", "u2", "u3"),
            veg=("g1", "g2", "g3"),
        )
        k.update(I["k"])
        cx, cy, R, peaks, lake, river, z0, base = [
            I[a] for a in ("cx", "cy", "R", "peaks", "lake", "river", "z0", "base")
        ]
        depth, density, seed = k["depth"], k["density"], k["seed"]
        r = np.random.default_rng(seed)
        me = I is s.I[0] and 0 or [J is I for J in s.I].index(True)
        m = (s.on == me) & s.solid
        P, Z, W_, N = s.p[m] - [cx, cy], s.z[m] - z0, s.w[m], s.nm[m]
        tree = cKDTree(P) if len(P) else None
        ids = np.flatnonzero(m)
        n = int(1500 * (R / 10) ** 2 / density * 0.19)
        a = r.uniform(0, 2 * math.pi, n)
        q = np.sqrt(r.uniform(0, 1, n)) * R
        pts = []
        for p in zip(q * np.cos(a), q * np.sin(a)):
            if all((p[0] - t[0]) ** 2 + (p[1] - t[1]) ** 2 > density for t in pts):
                pts.append(p)
        rim = rim_of(R)
        nr = len(rim)
        e = R * 1.02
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

        def tris(T, first):
            x0, y0 = rim.T
            x1, y1 = np.roll(rim, -1, 0).T

            def ok(P):
                X, Y = P.T[:, :, None]
                return (
                    ((y0 > Y) != (y1 > Y))
                    & (X < (x1 - x0) * (Y - y0) / np.where(y1 == y0, 1e-12, y1 - y0) + x0)
                ).sum(1) % 2 == 1

            q = (T.simplices >= first) & (T.simplices < first + nr)
            S = T.simplices[~(q.all(1) & ~ok(T.points[T.simplices].mean(1)))]
            E = {}
            for t in S:
                for i in range(3):
                    a = tuple(sorted((int(t[i]), int(t[i - 1]))))
                    E[a] = E.get(a, 0) + 1
            B = {a for a, v in E.items() if v == 1}
            want = {tuple(sorted((first + i, first + (i + 1) % nr))) for i in range(nr)}
            if B != want:
                print("OPEN RIM", len(B ^ want))
            return S

        pts = within(pts)
        tops = np.array([p[:2] for p in peaks]).reshape(-1, 2)
        pts = np.vstack([pts, tops])
        x, y = pts.T

        def ground(x, y, noise=True):
            h = base + (r.uniform(-k["rough"], k["rough"], len(x)) if noise else 0)
            for px, py, ph, pw, pe in peaks:
                d = np.hypot(x - px, y - py)
                h = h + ph * np.exp(-((d / pw) ** pe))
                if pw > 2 and noise:
                    h = h + 0.36 * r.uniform(-1, 1, len(x)) * np.clip(1 - abs(d - 2.4) / 2.4, 0, 1)
            lk = np.full(len(x), 9.0)
            if lake:
                lx, ly, la, lb = lake
                lk = np.hypot((x - lx) / la, (y - ly) / lb)
                h = np.where(lk < 1, -0.35, h)
                h = np.where((lk >= 1) & (lk < 1.35), np.minimum(h, 0.12), h)
                if river is not None:
                    h = np.where((abs(x - river) < 0.62) & (y < ly), -0.3, h)
            return h, lk

        h, lk = ground(x, y)
        hr, _ = ground(*rim.T)
        for fx, fy, fr in I["flats"]:
            v = float(nat(I, fx + cx, fy + cy)) - z0
            h = np.where(np.hypot(x - fx, y - fy) < fr, v, h)
        for fx, fy, fr, fz in s.pads:
            fx, fy = fx - cx, fy - cy
            b = np.hypot(x - fx, y - fy) < fr + 0.12
            pts, h, lk = pts[~b], h[~b], lk[~b]
            if np.hypot(fx, fy) < R * 0.95:
                o = np.array(
                    [
                        (fx + fr * math.cos(t), fy + fr * math.sin(t))
                        for t in np.linspace(0, 6.283, 10, endpoint=False)
                    ]
                    + [(fx, fy)]
                )
                b = tree.query(o)[0] > 0.34
                o = o[b]
                pts = np.vstack([pts, o])
                h = np.r_[h, np.full(len(o), fz - z0)]
                lk = np.r_[lk, np.full(len(o), 9.0)]
            x, y = pts.T
        owner = np.full(len(pts), -1)
        if tree:
            d, i = tree.query(pts)
            b = d > W_[i] + 0.17
            pts, h, lk, owner = pts[b], h[b], lk[b], owner[b]
            E = []
            # both edges of the trail become corners of the ground
            for j in range(0, len(P)):
                if (
                    j % 3
                    and 0 < j < len(P) - 1
                    and ids[j] - ids[j - 1] == 1
                    and ids[j + 1] - ids[j] == 1
                ):
                    continue
                for q in (-1, 1):
                    v = P[j] + N[j] * W_[j] * q
                    near = tree.query_ball_point(v, W_[j] * 0.9)
                    if near or any(math.hypot(v[0] - u[0], v[1] - u[1]) < 0.085 for u in E):
                        continue
                    if not inside_isle(I, v[0] + cx, v[1] + cy, 0.05):
                        continue
                    E.append((*v, Z[j], ids[j]))
            E = np.array(E)
            # corners of the slope beside the trail, so that it does not become a fan of thin faces
            F = []
            for j in range(0, len(P), 4):
                for q in (-1, 1):
                    o = W_[j] + r.uniform(0.24, 0.42)
                    v = P[j] + N[j] * o * q
                    if (
                        tree.query(v)[0] < W_[j] + 0.2
                        or not inside_isle(I, v[0] + cx, v[1] + cy, 0.25)
                        or (len(pts) and np.hypot(*(pts - v).T).min() < 0.22)
                        or any(math.hypot(v[0] - u[0], v[1] - u[1]) < 0.24 for u in F)
                    ):
                        continue
                    g_, _k = ground(v[:1], v[1:])
                    F.append((*v, g_[0] * 0.8 + Z[j] * 0.2 + r.uniform(-0.05, 0.05), _k[0]))
            if F:
                F = np.array(F)
                pts = np.vstack([pts, F[:, :2]])
                h = np.r_[h, F[:, 2]]
                lk = np.r_[lk, F[:, 3]]
                owner = np.r_[owner, np.full(len(F), -1)]
            pts = np.vstack([pts, E[:, :2]])
            h = np.r_[h, E[:, 2]]
            lk = np.r_[lk, np.full(len(E), 9.0)]
            owner = np.r_[owner, E[:, 3].astype(int)]
            d, i = tree.query(rim)
            hr = np.where(d < 0.5, Z[i] - 0.02, hr)

        def cover(pts, h, lk, owner, rng, known=None, floors=(), old=None):
            "upper side of the ground; `known` holds the colours of faces that were there before"
            first = len(pts)
            pts = np.vstack([pts, rim])
            h = np.r_[h, hr]
            lk = np.r_[lk, np.full(nr, 9.0)]
            owner = np.r_[owner, np.full(nr, -1)]
            T = Delaunay(pts)
            HI = LI(T, h)
            V = np.c_[pts + [cx, cy], h + z0]
            seen = {}
            S_ = tris(T, first)
            if old is not None:
                S_ = as_before(S_, pts, old)
            for t in S_:
                c = h[t].mean()
                A, B, D = V[t]
                nn = np.cross(B - A, D - A)
                nn /= np.linalg.norm(nn)
                o = owner[t]
                key = frozenset(tuple(np.round(v, 5)) for v in (A, B, D))
                if nn[2] < 0:
                    B, D = D, B
                    nn = -nn
                mid = pts[t].mean(0)
                dd, i = tree.query(mid) if tree else (9, 0)
                path = tree is not None and dd < W_[i] * 0.97 and ((o >= 0).sum() >= 2)
                bank = dd < 0.75 and nn[2] < 0.6
                if known is not None and key in known:
                    c_ = known[key]
                elif path:
                    c_ = ("pa", "pa2")[int(rng.random() < 0.3)]
                elif any(beyond(mid, O_)[0] < -0.02 for O_, _ in floors):
                    K_ = [K for O_, K in floors if beyond(mid, O_)[0] < -0.02][0]
                    c_ = K_[int(rng.integers(len(K_)))]
                elif bank and c > 0.5 and (c < k["snow"] or nn[2] < 0.42 and rng.random() < 0.4):
                    c_ = ("ro", "ro2", "ro3")[int(rng.integers(0, 3))]
                elif c > k["snow"] + 0.3 * rng.normal():
                    c_ = "sn" if rng.random() < 0.6 else "sn2"
                elif c > k["rocky"] or nn[2] < 0.72:
                    c_ = ("ro", "ro2", "ro3")[int(rng.integers(0, 3))]
                elif c < 0.16 and lk[t].mean() < 1.5:
                    c_ = "sd"
                else:
                    c_ = k["veg"][int(rng.integers(0, 3))]
                seen[key] = c_
                c_ = s.m(c_)
                for u in ICO0SPLIT:
                    s.tri(*[tuple(A * a_ + B * b_ + D * e_) for a_, b_, e_ in u], c_)
            return HI, seen, {frozenset(tuple(np.round(pts[v], 6)) for v in t) for t in S_}

        q0 = len(s.q)
        HI, seen, old = cover(pts, h, lk, owner, r)
        # level places that were added later: only the ground around them changes
        places = [
            P_
            for P_ in getattr(s, "places", ())
            if inside_isle(
                I, P_[0] + np.mean([q[0] for q in P_[2]]), P_[1] + np.mean([q[1] for q in P_[2]])
            )
        ]
        HI2 = HI
        if places:
            r2 = np.random.default_rng(77)
            floors = []
            for px, py, shape_, pz, skirt, *x_ in places:
                x_ = x_[0] if x_ else {}
                pz = (pz(s) if callable(pz) else pz) - z0
                O = np.array(shape_, float) + [px - cx, py - cy]
                # outline with corners at even distances, always counterclockwise
                if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(O, np.roll(O, -1, 0))) < 0:
                    O = O[::-1]
                L = np.r_[0, np.cumsum(np.hypot(*(np.roll(O, -1, 0) - O).T))]
                C_ = np.vstack([O, O[:1]])
                t = np.linspace(
                    0, L[-1], max(6, round(L[-1] / x_.get("step", 0.42))), endpoint=False
                )
                O = np.stack([np.interp(t, L, C_[:, i_]) for i_ in (0, 1)], 1)
                hit = (beyond(pts, O) < skirt) & (owner < 0)
                pts, h, lk, owner = pts[~hit], h[~hit], lk[~hit], owner[~hit]
                free = lambda q_, m_: (tree is None or tree.query(q_)[0] > W_.max() + m_)
                N_ = [(*q_, pz) for q_ in O]
                lo_, hi_ = O.min(0), O.max(0)
                for _ in range(int(40 * np.prod(hi_ - lo_))):
                    q_ = r2.uniform(lo_, hi_)
                    if beyond(q_, O)[0] < -0.16 and all(
                        np.hypot(q_[0] - a_[0], q_[1] - a_[1]) > 0.3 for a_ in N_
                    ):
                        N_.append((*q_, pz + r2.uniform(-1, 1) * x_.get("rough", 0.012)))
                if x_.get("cliff"):
                    n_ = np.roll(O, -1, 0) - np.roll(O, 1, 0)
                    n_ = np.stack([n_[:, 1], -n_[:, 0]], 1)
                    n_ /= np.hypot(*n_.T)[:, None]
                    for q_, m_ in zip(O, n_):
                        u_ = r2.uniform(0.14, 0.3)
                        v_ = q_ + m_ * u_
                        w_ = q_ + m_ * (skirt + 0.05)
                        b_ = HI(*w_)
                        if free(v_, 0.3) and b_ == b_ and pz - b_ > 0.3:
                            N_.append((*v_, pz + (b_ - pz) * r2.uniform(0.38, 0.62)))
                N_ = np.array(
                    [
                        q_
                        for q_ in N_
                        if free(q_[:2], 0.0) and np.hypot(*(pts[owner >= 0] - q_[:2]).T).min() > 0.1
                    ]
                )
                pts = np.vstack([pts, N_[:, :2]])
                h = np.r_[h, N_[:, 2]]
                lk = np.r_[lk, np.full(len(N_), 9.0)]
                owner = np.r_[owner, np.full(len(N_), -1)]
                if x_.get("floor"):
                    floors.append((O, x_["floor"]))
            for a_ in ("q", "c", "pt"):
                del getattr(s, a_)[q0:]
            HI2, _, _ = cover(pts, h, lk, owner, r2, seen, floors, old)
        s.L2 = getattr(s, "L2", []) + [(cx, cy, R, HI2, z0)]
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
        zu[-nr:] = hr
        W = np.c_[u + [cx, cy], zu + z0]
        for t in tris(Delaunay(u), len(u) - nr):
            A, B, D = W[t]
            nn = np.cross(B - A, D - A)
            if nn[2] > 0:
                B, D = D, B
            s.tri(tuple(A), tuple(B), tuple(D), s.m(k["under"][int(r.integers(0, 3))]))
        for _ in range(int(R * 1.4)):
            a, q = r.uniform(0, 6.28), R * math.sqrt(r.uniform(0, 0.6))
            zz = -(1 - (q / (R * 1.04)) ** 1.7) * depth * 0.8
            s.cone(
                cx + q * math.cos(a),
                cy + q * math.sin(a),
                z0 + zz + 0.5,
                r.uniform(0.3, 0.7) * R / 10,
                -r.uniform(1, 2.4) * R / 10,
                k["under"][int(r.integers(0, 3))],
                5,
            )
        if lake:
            s.lake(cx, cy, R, lake, river, z0, r, k["fall"])
        s.L.append((cx, cy, R, HI, z0, lake, river))

    def lake(s, cx, cy, R, lake, river, z0, r, fall):
        lx, ly, la, lb = lake
        w = s.m("wa", WATER)
        zw = z0 - 0.08
        P = [
            (cx + lx + (la + 0.05) * math.cos(t), cy + ly + (lb + 0.05) * math.sin(t), zw)
            for t in np.linspace(0, 2 * math.pi, 33)
        ]
        for i in range(32):
            s.tri((cx + lx, cy + ly, zw), P[i], P[i + 1], w)
        if river is None:
            return
        k = cx + river
        Y0, Y1 = cy + ly - 0.6, cy - R * 1.01
        s.quad((k - 0.6, Y1, zw), (k + 0.62, Y1, zw), (k + 0.62, Y0, zw), (k - 0.6, Y0, zw), w)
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

    def g2(s, X, Y):
        "height of the ground with the places that were added later"
        for cx, cy, R, H, z0 in s.L2:
            v = float(H(X - cx, Y - cy))
            if v == v:
                return v + z0
        return float("nan")

    # ---- what stands on and beside the trail
    def runs(s, m):
        e = np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0]))
        return list(zip(e[::2], e[1::2] - 1))

    def edge(s, i, q, h=0.0, f=1.0):
        i = min(max(i, 0), len(s.p) - 1)
        v = s.p[i] + s.nm[i] * s.w[i] * q * f
        return (v[0], v[1], s.z[i] + h)

    def at(s, f, q=0, h=0.0, k=1.0):
        "point beside the trail at the exact index f"
        i = np.arange(len(s.p))
        x, y = [np.interp(f, i, s.p[:, j] + s.nm[:, j] * s.w * q * k) for j in (0, 1)]
        return (float(x), float(y), float(np.interp(f, i, s.z)) + h)

    def stairs(s, rise=0.085, tread="st", riser="st", log=None, cheek=None, wide=0.97, where=None):
        for a, b in s.runs(s.steep if where is None else where):
            if b - a < 5:
                continue
            zz = s.z[a : b + 1]
            up = zz[-1] > zz[0]
            n = max(2, round(abs(zz[-1] - zz[0]) / rise))
            mono = np.maximum.accumulate(zz if up else zz[::-1])
            f = np.interp(
                np.linspace(mono[0], mono[-1], n + 1),
                mono + np.arange(len(mono)) * 1e-7,
                np.arange(len(mono)),
            )
            f = a + f if up else b - f
            for j in range(n):
                lo, hi = f[j], f[j + 1]
                top = max(s.at(lo)[2], s.at(hi)[2]) + 0.012
                q = -1 if up else 1
                A, B = s.at(lo, q, 0, wide)[:2], s.at(lo, -q, 0, wide)[:2]
                C, D = s.at(hi, -q, 0, wide)[:2], s.at(hi, q, 0, wide)[:2]
                b0 = s.at(lo)[2] - 0.05
                # A right, B left when walking down; order for faces that look up and towards the walker
                Q = [(*A, top), (*B, top), (*C, top), (*D, top)]
                nn = np.cross(np.subtract(Q[1], Q[0]), np.subtract(Q[2], Q[0]))
                o = 1 if nn[2] > 0 else -1
                s.quad(*Q[::o], s.m(tread))
                s.quad(*[(*A, b0), (*B, b0), (*B, top), (*A, top)][::o], s.m(riser))
                s.quad(*[(*B, b0), (*C, b0), (*C, top), (*B, top)][::o], s.m(riser))
                s.quad(*[(*D, b0), (*A, b0), (*A, top), (*D, top)][::o], s.m(riser))
                if log:
                    s.beam((*A, top - 0.02), (*B, top - 0.02), 0.06, log)
            if cheek:
                for q in (-1, 1):
                    g = np.linspace(a, b, max(2, int((b - a) / 2)))
                    for u, v in zip(g, g[1:]):
                        A, B = [np.array(s.at(w_, q, -0.03, 1.14)) for w_ in (u, v)]
                        s.beam(A - (B - A) * 0.12, B + (B - A) * 0.12, 0.1, cheek, 0.26)
                    for u in (a, b):
                        x, y, z = s.at(u, q, 0, 1.14)
                        s.bx(x - 0.08, y - 0.08, z - 0.15, 0.16, 0.16, 0.4, cheek)
                        s.cone(x, y, z + 0.25, 0.13, 0.09, cheek, 4, o=0.785)

    def drop(s, i, q, d=0.42):
        "how far the ground falls beside the trail"
        v = s.p[i] + s.nm[i] * (s.w[i] + d) * q
        h = s.g(*v)
        return s.z[i] - h if h == h else 0

    def fence(s, post="wd", rail="w2", h=0.32, gap=5, need=0.28, rope=False, skip=()):
        for q in (-1, 1):
            last = None
            for i in range(2, len(s.p) - 2, gap):
                ok = (
                    s.solid[max(i - 1, 0) : i + 2].all()
                    and s.drop(i, q) > need
                    and not any(math.hypot(s.p[i][0] - X, s.p[i][1] - Y) < d for X, Y, d in skip)
                    and np.delete(
                        np.hypot(*(s.p - s.edge(i, q, 0, 1.1)[:2]).T), slice(max(0, i - 12), i + 13)
                    ).min(initial=9)
                    > 0.2
                )
                if not ok:
                    last = None
                    continue
                x, y, z = s.edge(i, q, 0, 1.08)
                s.bx(x - 0.022, y - 0.022, z - 0.12, 0.044, 0.044, h + 0.12, post)
                if last is not None:
                    a = s.edge(last, q, 0, 1.08)
                    if rope:
                        m = ((a[0] + x) / 2, (a[1] + y) / 2, (a[2] + z) / 2 + h - 0.09)
                        s.beam((*a[:2], a[2] + h - 0.03), m, 0.022, rail)
                        s.beam(m, (x, y, z + h - 0.03), 0.022, rail)
                    else:
                        s.beam((*a[:2], a[2] + h - 0.04), (x, y, z + h - 0.04), 0.03, rail)
                        s.beam((*a[:2], a[2] + h * 0.5), (x, y, z + h * 0.5), 0.022, rail)
                last = i

    def kerb(s, ks=("ro2", "ro"), seed=2, need=0.12, share=0.42, size=(0.035, 0.105)):
        "stones along the edge towards the valley, some also on the other side"
        r = np.random.default_rng(seed)
        for q in (-1, 1):
            for i in range(1, len(s.p) - 1, 2):
                if not s.solid[i] or s.steep[i]:
                    continue
                if r.random() < (share if s.drop(i, q) > need else 0.16):
                    x, y, z = s.at(i + r.uniform(-0.6, 0.6), q, 0, r.uniform(0.95, 1.12))
                    s.ball(x, y, z + 0.015, r.uniform(*size), ks[int(r.integers(len(ks)))], 0, 0.8)

    def bridges(s, plank="w2", rope="tk", post="wd", half=0.25, sag=0.07, lamps=True):
        for a, b in s.runs(s.on < 0):
            a, b = max(a - 2, 0), min(b + 2, len(s.p) - 1)
            A, B = s.p[a], s.p[b]
            L = math.hypot(*(B - A))
            u = (B - A) / L
            v = np.array([-u[1], u[0]])
            z0, z1 = s.z[a] + 0.05, s.z[b] + 0.05
            f = lambda t, q=0, h=0: (
                *(A + u * L * t + v * q),
                z0 + (z1 - z0) * t - sag * L * 4 * t * (1 - t) + h,
            )
            n = round(L / 0.135)
            for i in range(n):
                t, t2 = (i + 0.1) / n, (i + 0.9) / n
                P = [f(t, -half), f(t2, -half), f(t2, half), f(t, half)]
                s.quad(*P, s.m(plank))
                s.quad(*[(x, y, z - 0.045) for x, y, z in P][::-1], s.m(post))
                for j in range(4):
                    c, d = P[j], P[(j + 1) % 4]
                    s.quad((c[0], c[1], c[2] - 0.045), (d[0], d[1], d[2] - 0.045), d, c, s.m(post))
            m = max(6, round(L / 0.3))
            for q in (-1, 1):
                for i in range(m):
                    s.beam(
                        f(i / m, q * (half - 0.03), -0.05),
                        f((i + 1) / m, q * (half - 0.03), -0.05),
                        0.035,
                        rope,
                    )
                    s.beam(
                        f(i / m, q * (half + 0.03), 0.4),
                        f((i + 1) / m, q * (half + 0.03), 0.4),
                        0.035,
                        rope,
                    )
                    if i:
                        s.beam(
                            f(i / m, q * (half), 0), f(i / m, q * (half + 0.03), 0.4), 0.022, rope
                        )
                    if lamps and i and i % 3 == 1 and q == 1:
                        s.string(f(i / m, q * (half + 0.03), 0.34))
                for t in (0, 1):
                    x, y, z = f(t, q * (half + 0.03))
                    s.bx(x - 0.06, y - 0.06, z - 0.35, 0.12, 0.12, 0.88, post)
            k = np.arange(a, b + 1)
            t = np.clip(((s.p[k] - A) @ u) / L, 0, 1)
            s.route[k] = np.array([f(q) for q in t])
            s.route[k, 2] += 0.06
            print("  bridge %.1f long, %+.2f high" % (L, z1 - z0))

    def slabs(s, cs=("st", "st2"), seed=4):
        "flat stones that lead through the water"
        r = np.random.default_rng(seed)
        for a, b in s.runs(s.ford):
            a, b = a - 2, b + 2
            n = max(2, round((b - a) * STEP / 0.36))
            for i in range(n + 1):
                f = a + (b - a) * i / n
                x, y, z = s.at(f, (-1) ** i * 0.22)
                R = r.uniform(0.17, 0.205)
                o = r.uniform(0, 1)
                P = [
                    (
                        x + R * r.uniform(0.88, 1.1) * math.cos(o + j * 0.8976),
                        y + R * r.uniform(0.88, 1.1) * math.sin(o + j * 0.8976),
                    )
                    for j in range(7)
                ]
                c = s.m(cs[i % len(cs)])
                top = z + 0.03
                for j in range(7):
                    p, q = P[j], P[(j + 1) % 7]
                    s.quad((*p, top - 0.34), (*q, top - 0.34), (*q, top), (*p, top), c)
                s.poly([(*p, top) for p in P], c)
