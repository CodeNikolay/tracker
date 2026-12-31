"""A large, warm log house for the frozen island and a place for a fire at the lake."""

from clearings import *


def lodge(s, X, Y, z, yaw, seed=11):
    f = Frame(s, X, Y, z, yaw)
    r = np.random.default_rng(seed)
    s.C.update(
        dw="#6a432c",
        dw2="#5c3925",
        dw3="#754c33",
        be="#43291b",
        pl="#8a5e3e",
        pl2="#7c5337",
        ce="#dcae72",
        sb="#8d96b4",
        sb2="#a0a9c6",
        sb3="#7c85a4",
        sno="#f7faff",
        sno2="#e6eefb",
        gw="#ffbe6e",
        iw="#f2a85c",
        ifl="#c47a42",
        ice2="#cfe9fb",
        wr="#2f7a4c",
        re="#c8483c",
    )
    s.glow.update(gw=2.9, iw=0.95, ifl=0.55)
    A, B = 1.25, 1.25
    F = 0.17
    L = 0.118
    n = 8
    H = F + n * L
    Zr = H + 1.06
    sl = (Zr - H) / A
    wood = ("dw", "dw2", "dw3")
    pick = lambda ks: ks[int(r.integers(len(ks)))]
    # ---- stone foot
    f.box(-A - 0.05, -B - 0.05, -0.55, 2 * A + 0.1, 2 * B + 0.1, 0.55 + F - 0.02, "sb")
    for i in range(16):
        f.box(
            -A - 0.075 + i * (2 * A + 0.15) / 16,
            -B - 0.085,
            -0.3,
            (2 * A + 0.15) / 16 - 0.02,
            0.06,
            0.3 + F - 0.03 - r.uniform(0, 0.05),
            pick(("sb", "sb2", "sb3")),
        )
        f.box(
            A + 0.03,
            -B - 0.05 + i * (2 * B + 0.1) / 16,
            -0.3,
            0.06,
            (2 * B + 0.1) / 16 - 0.02,
            0.3 + F - 0.03 - r.uniform(0, 0.05),
            pick(("sb", "sb2", "sb3")),
        )
    # ---- walls of trunks; the front has real openings
    holes = ((-1.0, -0.34, 2, 6), (-0.2, 0.2, 0, 6), (0.34, 1.0, 2, 6))
    t = 0.1
    for i in range(n):
        q = F + i * L
        o = 0.1 if i % 2 else 0
        p = 0.1 - o
        x = -A - p
        for x0, x1 in sorted([(a, b) for a, b, k0, k1 in holes if k0 <= i < k1]) + [(A + p, None)]:
            f.box(x, -B, q, x0 - x, t, L - 0.008, pick(wood))
            x = x1
        f.box(-A - p, B - t, q, 2 * A + 2 * p, t, L - 0.008, pick(wood))
        for sx in (-A, A - t):
            f.box(sx, -B - o, q, t, 2 * B + 2 * o, L - 0.008, pick(wood))
    # ---- gables
    for i in range(9):
        q0, q1 = H + i * L, min(H + (i + 1) * L, Zr)
        w0, w1 = (Zr - q0) / sl, (Zr - q1) / sl
        for y, o in ((-B, -1), (B, 1)):
            f.face(
                (
                    [(-w0, y, q0), (w0, y, q0), (w1, y, q1), (-w1, y, q1)]
                    if w1 > 0.01
                    else [(-w0, y, q0), (w0, y, q0), (0, y, q1)]
                ),
                pick(wood),
                (0, o, 0),
            )
    # ---- the room behind the front windows
    a, b, c = A - t, -B + t, -B + 1.05
    for x0 in range(5):
        u, v = -a + 2 * a * x0 / 5, -a + 2 * a * (x0 + 1) / 5
        f.face([(u, c, F), (v, c, F), (v, c, H), (u, c, H)], "iw", (0, -1, 0))
        f.face(
            [(u, b, F + 0.01), (v, b, F + 0.01), (v, c, F + 0.01), (u, c, F + 0.01)],
            "ifl",
            (0, 0, 1),
        )
        f.face(
            [(u, b, H - 0.01), (v, b, H - 0.01), (v, c, H - 0.01), (u, c, H - 0.01)],
            "dw3",
            (0, 0, -1),
        )
    for x0, o in ((-a, 1), (a, -1)):
        f.face([(x0, b, F), (x0, c, F), (x0, c, H), (x0, b, H)], "iw", (o, 0, 0))
    # fireplace on the left, table on the right
    s.glow.update({"#ff8a2e": 2.6, "#ffd35c": 3.2})
    f.box(-0.98, c - 0.2, F, 0.62, 0.2, 0.52, "sb3")
    f.box(-0.84, c - 0.21, F + 0.05, 0.34, 0.02, 0.26, "dk")
    f.box(-1.02, c - 0.24, F + 0.5, 0.7, 0.24, 0.05, "be")
    f.box(-0.86, c - 0.16, F + 0.55, 0.38, 0.16, H - F - 0.56, "sb")
    for x0, w, h in ((-0.74, 0.09, 0.2), (-0.6, 0.08, 0.16), (-0.67, 0.06, 0.24)):
        f.cone(x0, c - 0.24, F + 0.05, w, h, "#ffd35c" if w < 0.07 else "#ff8a2e", 5)
    f.box(-1.0, b + 0.12, F + 0.02, 0.72, 0.5, 0.012, "re")
    f.box(-0.55, b + 0.3, F + 0.02, 0.2, 0.2, 0.14, "wr")
    f.box(-0.55, b + 0.3, F + 0.16, 0.05, 0.2, 0.16, "wr")
    f.box(0.42, b + 0.32, F + 0.2, 0.44, 0.3, 0.03, "pl")
    [f.box(x0, y0, F, 0.04, 0.04, 0.2, "be") for x0 in (0.44, 0.8) for y0 in (b + 0.34, b + 0.56)]
    f.box(0.62, b + 0.45, F + 0.23, 0.035, 0.035, 0.08, "sno")
    f.ball(0.637, b + 0.467, F + 0.34, 0.03, "gw")
    [f.box(x0, b + 0.36, F + 0.08, 0.12, 0.2, 0.03, "pl2") for x0 in (0.27, 0.89)]
    f.box(0.3, c - 0.12, F, 0.62, 0.12, 0.66, "be")
    [
        f.box(
            0.34 + 0.11 * k,
            c - 0.14,
            F + 0.12 + 0.2 * j,
            0.07,
            0.05,
            0.13,
            ("re", "wr", "sno2", "pl")[(k + j) % 4],
        )
        for j in range(3)
        for k in range(5)
    ]
    # ---- frames, bars and sills
    for x0, x1, q0, q1 in ((-1.0, -0.34, F + 2 * L, F + 6 * L), (0.34, 1.0, F + 2 * L, F + 6 * L)):
        y = -B - 0.035
        for g in (
            (x0 - 0.05, y, q0 - 0.05, x1 - x0 + 0.1, 0.05, 0.05),
            (x0 - 0.05, y, q1, x1 - x0 + 0.1, 0.05, 0.05),
            (x0 - 0.05, y, q0, 0.05, 0.05, q1 - q0),
            (x1, y, q0, 0.05, 0.05, q1 - q0),
            ((x0 + x1) / 2 - 0.015, y + 0.01, q0, 0.03, 0.03, q1 - q0),
            (x0, y + 0.01, (q0 + q1) / 2 + 0.05, x1 - x0, 0.03, 0.025),
        ):
            f.box(*g, "be")
        f.box(x0 - 0.06, y - 0.05, q0 - 0.055, x1 - x0 + 0.12, 0.09, 0.035, "sno")
    y = -B - 0.035
    f.box(-0.26, y, F, 0.06, 0.05, 6 * L, "be")
    f.box(0.2, y, F, 0.06, 0.05, 6 * L, "be")
    f.box(-0.28, y, F + 6 * L, 0.56, 0.05, 0.05, "be")
    f.box(-0.2, -B + 0.02, F, 0.4, 0.04, 6 * L, "pl2")
    f.box(-0.13, -B + 0.005, F + 0.32, 0.26, 0.02, 0.27, "gw")
    f.box(-0.012, -B - 0.005, F + 0.32, 0.024, 0.02, 0.27, "be")
    f.box(0.12, -B - 0.01, F + 0.22, 0.03, 0.03, 0.05, "gd")
    for k in range(9):
        u = k * math.pi * 2 / 9
        f.ball(0.075 * math.cos(u), -B - 0.02, F + 0.63 + 0.075 * math.sin(u), 0.03, "wr", 0)
    f.ball(0, -B - 0.04, F + 0.555, 0.024, "re", 0)
    # large window under the ridge
    y = -B - 0.02
    W = [
        (-0.5, y, H + 0.1),
        (0.5, y, H + 0.1),
        (0.5, y, H + 0.42),
        (0, y, H + 0.8),
        (-0.5, y, H + 0.42),
    ]
    f.face(W, "gw", (0, -1, 0))
    for p, q in zip(W, W[1:] + W[:1]):
        f.beam((p[0], y - 0.02, p[2]), (q[0], y - 0.02, q[2]), 0.05, "be")
    for x0, h in ((-0.17, 0.67), (0.17, 0.67)):
        f.beam((x0, y - 0.015, H + 0.1), (x0, y - 0.015, H + h), 0.03, "be")
    f.beam((-0.5, y - 0.015, H + 0.42), (0.5, y - 0.015, H + 0.42), 0.03, "be")
    # windows at the sides and behind
    for sx, o in ((-A, -1), (A, 1)):
        for y0 in ((-0.72, 0.35) if o < 0 else (-0.72,)):
            f.box(sx - (0.03 if o < 0 else 0), y0 - 0.19, F + 2 * L, 0.03, 0.38, 3.6 * L, "gw")
            for g in (
                (y0 - 0.23, F + 2 * L - 0.04, 0.46, 0.05),
                (y0 - 0.23, F + 5.6 * L, 0.46, 0.05),
            ):
                f.box(sx - (0.05 if o < 0 else 0), g[0], g[1], 0.05, g[2], g[3], "be")
            for u in (y0 - 0.23, y0 - 0.015, y0 + 0.19):
                f.box(sx - (0.045 if o < 0 else 0), u, F + 2 * L, 0.045, 0.035, 3.6 * L, "be")
            f.box(sx - (0.09 if o < 0 else 0), y0 - 0.25, F + 2 * L - 0.045, 0.09, 0.5, 0.03, "sno")
    for x0 in (-0.6, 0.6):
        f.box(x0 - 0.2, B, F + 2 * L, 0.4, 0.03, 3.6 * L, "gw")
        [
            f.box(u, B, F + 2 * L - 0.04, 0.04, 0.05, 3.6 * L + 0.09, "be")
            for u in (x0 - 0.24, x0 - 0.02, x0 + 0.2)
        ]
    # ---- veranda and balcony
    D = 0.82
    f.box(-A - 0.1, -B - D, -0.4, 2 * A + 0.2, D - 0.02, 0.4 + F - 0.05, "sb3")
    for i in range(17):
        f.box(
            -A - 0.12 + i * (2 * A + 0.24) / 17,
            -B - D - 0.03,
            F - 0.05,
            (2 * A + 0.24) / 17 - 0.012,
            D,
            0.045,
            pick(("pl", "pl2")),
        )
    for j, (w, h) in enumerate(((0.62, 0.09), (0.74, 0.0))):
        f.box(-w / 2, -B - D - 0.17 * (j + 1) - 0.02, -0.25, w, 0.2, 0.25 + h + 0.005, "pl")
        f.box(-w / 2 + 0.02, -B - D - 0.17 * (j + 1), h + 0.005, 0.13, 0.15, 0.02, "sno")
    W_ = 0.76
    yb = -B - D + 0.05  # the balcony is narrower than the house, so that it fits under the roof
    for x0, h in ((-A - 0.04, H - 0.06), (-0.5, H - 0.05), (0.5, H - 0.05), (A + 0.04, H - 0.06)):
        f.beam((x0, yb, F - 0.02), (x0, yb, h), 0.075, "be")
    f.box(-A - 0.14, -B - D - 0.01, H - 0.1, 2 * A + 0.28, 0.1, 0.09, "be")
    f.box(-W_ - 0.04, -B - D - 0.03, H - 0.02, 2 * W_ + 0.08, D + 0.02, 0.05, "pl2")
    f.box(-W_ - 0.06, -B - D - 0.05, H - 0.045, 2 * W_ + 0.12, 0.04, 0.09, "be")
    for x0 in (-W_, W_):
        f.beam((x0, yb - 0.03, H), (x0, yb - 0.03, H + 0.33), 0.055, "be")
        f.beam((x0, yb - 0.03, H + 0.31), (x0, -B, H + 0.31), 0.045, "be")
        f.box(x0 - 0.03, yb - 0.03, H + 0.33, 0.06, D - 0.03, 0.022, "sno")
        [
            f.box(x0 - 0.012, yb + k * 0.12, H + 0.03, 0.025, 0.05, 0.27, pick(wood))
            for k in range(1, 6)
        ]
    f.beam((-W_, yb - 0.03, H + 0.31), (W_, yb - 0.03, H + 0.31), 0.05, "be")
    f.box(-W_ - 0.02, yb - 0.065, H + 0.333, 2 * W_ + 0.04, 0.07, 0.028, "sno")
    for i in range(15):
        x0 = -W_ + 0.05 + i * (2 * W_ - 0.1) / 14
        f.box(x0 - 0.03, yb - 0.045, H + 0.03, 0.06, 0.025, 0.26, pick(wood))
    for a_, b_ in ((-A - 0.04, -0.5), (0.5, A + 0.04)):
        f.beam((a_, -B - D + 0.05, F + 0.3), (b_, -B - D + 0.05, F + 0.3), 0.05, "be")
        f.box(a_, -B - D + 0.015, F + 0.32, b_ - a_, 0.07, 0.025, "sno")
        for k in range(1, 6):
            x0 = a_ + (b_ - a_) * k / 6
            f.box(x0 - 0.02, -B - D + 0.035, F, 0.04, 0.03, 0.28, pick(wood))
    for sx in (-A - 0.04, A + 0.04):
        f.beam((sx, -B - D + 0.05, F + 0.3), (sx, -B, F + 0.3), 0.045, "be")
        [
            f.box(sx - 0.012, -B - D + 0.05 + k * 0.16, F, 0.025, 0.04, 0.28, pick(wood))
            for k in range(1, 5)
        ]
    f.box(-1.02, -B - 0.26, F + 0.15, 0.62, 0.18, 0.035, "pl")
    [f.box(x0, -B - 0.25, F, 0.04, 0.16, 0.15, "be") for x0 in (-0.98, -0.48)]
    f.box(-0.98, -B - 0.24, F + 0.185, 0.24, 0.15, 0.03, "re")
    for i in range(9):
        x0 = -A + 0.02 + i * (2 * A - 0.04) / 8
        s.string(f.p(x0, -B - D - 0.03, H - 0.12 - 0.035 * math.sin(i * math.pi / 8 * 4) ** 2))
    for x0 in (-0.28, 0.28):
        f.box(x0 - 0.03, -B - 0.1, F + 0.78, 0.06, 0.06, 0.09, "gw")
    # ---- roof: dark boards, thick snow, icicles
    E = 0.36
    y0, y1 = -B - D - 0.12, B + 0.26
    xe = A + E
    ze = H - E * sl
    th = 0.07
    N = 11
    for o in (-1, 1):
        f.face(
            [(0, y0, Zr), (o * xe, y0, ze), (o * xe, y1, ze), (0, y1, Zr)], "dw2", (-o * sl, 0, -1)
        )
        f.face(
            [(0, y0, Zr + th), (o * xe, y0, ze + th), (o * xe, y1, ze + th), (0, y1, Zr + th)],
            "be",
            (o * sl, 0, 1),
        )
        for y, g in ((y0, -1), (y1, 1)):
            f.face(
                [(0, y, Zr - 0.03), (o * xe, y, ze - 0.03), (o * xe, y, ze + th), (0, y, Zr + th)],
                "be",
                (0, g, 0),
            )
        f.face(
            [
                (o * xe, y0, ze - 0.03),
                (o * xe, y1, ze - 0.03),
                (o * xe, y1, ze + th),
                (o * xe, y0, ze + th),
            ],
            "be",
            (o, 0, 0),
        )
        for y in (y0 + 0.1, -B + 0.02):
            (
                f.beam((o * 0.95, y, H - 0.32), (o * 0.95, y, Zr - 0.95 * sl - 0.02), 0.05, "be")
                if y < -B
                else None
            )
        V = np.linspace(y0 + 0.05, y1 - 0.05, N)
        U = [0, 0.2, 0.45, 0.72, 0.93, 1.0]
        G = {}
        for i, v in enumerate(V):
            for j, u in enumerate(U):
                k = 1 if 0 < i < N - 1 else 0.55
                w = u * xe * (1 if j < 5 else 1 + 0.02 * r.uniform(-1, 2))
                dy = 0 if i in (0, N - 1) or j == 0 else r.uniform(-0.04, 0.04)
                x = o * w
                h = {0: 0.15, 1: 0.135, 2: 0.125, 3: 0.12, 4: 0.1, 5: 0.0}[j] * k + (
                    r.uniform(-0.018, 0.018) if 0 < j < 5 else 0
                )
                zz = Zr + th - w * sl
                G[i, j] = (x, v + dy, zz + h) if j < 5 else (x, v + dy, zz + 0.015)
        for i in range(N - 1):
            for j in range(5):
                P = [G[i, j], G[i, j + 1], G[i + 1, j + 1], G[i + 1, j]]
                k = pick(("sno", "sno", "sno2"))
                f.face(P[:3], k, (o * sl, 0, 1))
                f.face([P[0], P[2], P[3]], k, (o * sl, 0, 1))
        for i, g in ((0, -1), (N - 1, 1)):
            for j in range(5):
                a_, b_ = G[i, j], G[i, j + 1]
                f.face(
                    [
                        a_,
                        b_,
                        (b_[0], b_[1], Zr + th - abs(b_[0]) * sl),
                        (a_[0], a_[1], Zr + th - abs(a_[0]) * sl),
                    ],
                    "sno2",
                    (0, g, 0),
                )
        for y in np.arange(y0 + 0.12, y1 - 0.1, 0.17):
            y += r.uniform(-0.05, 0.05)
            f.cone(
                o * (xe - 0.03), y, ze, r.uniform(0.016, 0.03), -r.uniform(0.07, 0.24), "ice2", 4
            )
    for x0, y in ((-0.62, y0 + 0.02), (0.62, y0 + 0.02)):
        f.beam(
            (x0 * 1.0, -B - 0.02, Zr - 1.0 * sl + 0.02),
            (x0, y, Zr - abs(x0) * sl - 0.04),
            0.05,
            "be",
        )
    # ---- chimney
    x0, yc = 0.58, 0.5
    zb = Zr - x0 * sl - 0.1
    for k in range(5):
        f.box(
            x0 - 0.17 + 0.01 * (k % 2),
            yc - 0.17 + 0.01 * (k % 2),
            zb + k * 0.14,
            0.34 - 0.02 * (k % 2),
            0.34 - 0.02 * (k % 2),
            0.135,
            ("sb", "sb3", "sb2")[k % 3],
        )
    zt = zb + 0.7
    f.box(x0 - 0.2, yc - 0.2, zt, 0.4, 0.4, 0.05, "sb2")
    f.box(x0 - 0.19, yc - 0.19, zt + 0.05, 0.38, 0.13, 0.05, "sno")
    f.box(x0 - 0.19, yc + 0.06, zt + 0.05, 0.38, 0.13, 0.05, "sno")
    s.emit("smoke", at=f.p(x0, yc, zt + 0.12), count=14)
    # ---- fire wood under a small roof at the right side
    xa, xb, ya, yb = A + 0.02, A + 0.6, -0.1, B - 0.05
    for y in (ya, yb):
        f.beam((xb, y, -0.35), (xb, y, F + 0.5), 0.06, "be")
    f.beam((xb, ya - 0.04, F + 0.5), (xb, yb + 0.04, F + 0.5), 0.06, "be")
    f.face(
        [
            (xa, ya - 0.12, F + 0.74),
            (xb + 0.14, ya - 0.12, F + 0.49),
            (xb + 0.14, yb + 0.12, F + 0.49),
            (xa, yb + 0.12, F + 0.74),
        ],
        "dw2",
        (0, 0, -1),
    )
    P = [
        (xa, ya - 0.1, F + 0.76),
        (xb + 0.13, ya - 0.1, F + 0.51),
        (xb + 0.13, yb + 0.1, F + 0.51),
        (xa, yb + 0.1, F + 0.76),
    ]
    Q = [(x, y, h + (0.1 if x < xb else 0.06)) for x, y, h in P]
    f.face(Q, "sno", (0.4, 0, 1))
    for i, j, g in ((0, 1, (0, -1, 0)), (1, 2, (1, 0, 0)), (2, 3, (0, 1, 0))):
        f.face([P[i], P[j], Q[j], Q[i]], "sno2", g)
    f.box(xa, ya, -0.4, xb - xa - 0.04, yb - ya, 0.42, "sb3")
    for j in range(5):
        for i in range(11 - j % 2):
            y = ya + 0.07 + 0.055 * (j % 2) + i * 0.11
            f.log(
                (xa + 0.02, y, 0.075 + j * 0.092),
                (xb - 0.05 - r.uniform(0, 0.04), y, 0.075 + j * 0.092),
                0.05,
                pick(("pl", "pl2", "dw3")),
                n=6,
            )
    # ---- light
    f.light(0, -B - 0.5, H - 0.22, 8.5, size=1.5)
    f.light(-0.67, -B - 0.4, F + 0.45, 5.5, size=0.9)
    f.light(0.67, -B - 0.4, F + 0.45, 5.5, size=0.9)
    f.light(0, -B - D - 0.7, 0.5, 9, size=0)
    f.light(0, -B - 0.5, H + 0.55, 5.5, size=1.3)
    f.light(A + 0.45, -0.72, F + 0.5, 6, size=0.7)
    f.light(-A - 0.45, -0.2, F + 0.5, 6, size=0.6)
    f.light(0, B + 0.5, F + 0.5, 5, size=0.5)
    return f


def forecourt(s, f, ground, seed=5):
    "small place in front of the house: loose flat stones, two lanterns, a seat and a sledge"
    r = np.random.default_rng(seed)
    s.C.update(pv="#b3bfda", pv2="#a2afce", pv3="#c3cde4")
    used = []
    n = 0
    for _ in range(900):
        if n >= 34:
            break
        a = r.uniform(-1.5, 1.5)
        d = 1.55 * math.sqrt(r.uniform(0.0, 1))
        x = 1.25 * d * math.sin(a)
        y = -2.36 - d * math.cos(a) * 0.95
        R = r.uniform(0.11, 0.19)
        if y > -2.42 or any(math.hypot(x - u, y - v) < R + w + 0.025 for u, v, w in used):
            continue
        used.append((x, y, R))
        n += 1
        o = r.uniform(0, 6)
        P = [
            (
                x + R * r.uniform(0.86, 1.1) * math.cos(o + k * 1.0472),
                y + R * r.uniform(0.86, 1.1) * math.sin(o + k * 1.0472),
            )
            for k in range(6)
        ]
        h = ground(*f.p(x, y)[:2]) - f.z + 0.022
        k = ("pv", "pv2", "pv3")[int(r.integers(3))]
        f.face([(*p, h) for p in P], k, (0, 0, 1))
        for i in range(6):
            p, q = P[i], P[(i + 1) % 6]
            m = ((p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - y, 0)
            f.face([(*p, h - 0.12), (*q, h - 0.12), (*q, h), (*p, h)], k, m)
    g = lambda x, y: ground(*f.p(x, y)[:2]) - f.z
    X, Y, _ = f.p(-1.55, -2.95)
    s.lantern(X, Y, 0.52, p=8)  # the lantern on the other side was there before
    # seat made of half a trunk with a small table
    x, y = -1.18, -2.72
    h = g(x, y)
    f.box(x - 0.3, y - 0.16, h + 0.2, 0.6, 0.32, 0.045, "pl")
    [f.box(x + u - 0.03, y - 0.1, h - 0.1, 0.06, 0.2, 0.3, "be") for u in (-0.2, 0.2)]
    f.box(x - 0.3, y - 0.16, h + 0.245, 0.25, 0.32, 0.025, "sno")
    for o in (-1, 1):
        f.box(x - 0.3, y + o * 0.3 - 0.06, h + 0.11, 0.6, 0.12, 0.035, "pl2")
        [
            f.box(x + u - 0.025, y + o * 0.3 - 0.045, h - 0.1, 0.05, 0.09, 0.21, "be")
            for u in (-0.22, 0.22)
        ]
    f.box(x + 0.05, y - 0.03, h + 0.245, 0.05, 0.05, 0.07, "re")
    f.box(x + 0.16, y + 0.06, h + 0.245, 0.05, 0.05, 0.07, "wr")
    # sledge
    x, y = 1.12, -2.72
    h = g(x, y)
    for o in (-1, 1):
        f.beam((x - 0.28, y + o * 0.1, h + 0.03), (x + 0.2, y + o * 0.1, h + 0.03), 0.025, "re")
        f.beam((x + 0.2, y + o * 0.1, h + 0.03), (x + 0.3, y + o * 0.1, h + 0.12), 0.025, "re")
        [
            f.beam((x + u, y + o * 0.1, h + 0.03), (x + u, y + o * 0.1, h + 0.11), 0.02, "be")
            for u in (-0.18, 0.1)
        ]
    for k in range(4):
        f.box(x - 0.26, y - 0.13 + k * 0.068, h + 0.11, 0.46, 0.056, 0.02, "pl")
    f.box(x - 0.2, y - 0.09, h + 0.13, 0.17, 0.17, 0.11, "re")
    f.box(x - 0.125, y - 0.095, h + 0.128, 0.025, 0.18, 0.118, "gd")
    f.box(x - 0.02, y - 0.06, h + 0.13, 0.13, 0.13, 0.09, "wr")
    f.box(x - 0.025, y - 0.007, h + 0.128, 0.14, 0.022, 0.098, "sno")
    # skis at the wall
    for k in (0, 1):
        f.beam((1.06 + 0.07 * k, -1.36, 0.18), (1.02 + 0.07 * k, -1.27, 0.86), 0.03, "re", 0.012)


def campsite(s, X, Y, ground, seed=3):
    "fire at the shore, seats made of trunks and the tent"
    r = np.random.default_rng(seed)
    s.C.update(bk="#6b4630", bk2="#5d3c29", sno="#f7faff", ce="#dcae72")
    z = ground(X, Y)
    s.fire(X, Y, 1.0, z=z)
    A = math.radians
    for a, d, l, t in ((-84, 0.78, 1.05, 6), (108, 0.84, 0.95, 190), (-24, 1.02, 0.58, 60)):
        x, y = X + d * math.cos(A(a)), Y + d * math.sin(A(a))
        f = Frame(s, x, y, 0, A(t))
        f.z = max(ground(*f.p(u, 0)[:2]) for u in (-l / 2, 0, l / 2)) - 0.015
        f.log(
            (-l / 2, 0, 0.105), (l / 2, 0, 0.105), 0.125, "bk" if a > 0 else "bk2", snow="sno", n=9
        )
    # kettle over the fire
    top = (X, Y, z + 0.74)
    for a in (20, 140, 260):
        s.beam(
            (X + 0.36 * math.cos(A(a)), Y + 0.36 * math.sin(A(a)), z - 0.02),
            (X - 0.03 * math.cos(A(a)), Y - 0.03 * math.sin(A(a)), z + 0.78),
            0.03,
            "bk2",
        )
    s.beam(top, (X, Y, z + 0.52), 0.014, "dk")
    s.cone(X, Y, z + 0.4, 0.085, 0.12, "dk", 8, 0.1)
    s.cone(X, Y, z + 0.52, 0.105, 0.012, "st", 8, 0.1)
    # fire wood, an axe in a stump and skates
    f = Frame(s, X + 0.28, Y + 1.28, 0, A(8))
    f.z = ground(f.X, f.Y) - 0.02
    for j, n in enumerate((4, 3, 2)):
        [
            f.log(
                (-0.2, (i - (n - 1) / 2) * 0.115, 0.055 + j * 0.1),
                (0.2, (i - (n - 1) / 2) * 0.115, 0.055 + j * 0.1),
                0.055,
                "pl" if (i + j) % 2 else "bk",
                n=6,
            )
            for i in range(n)
        ]
    x, y = X + 0.02, Y - 1.28
    h = ground(x, y)
    s.cone(x, y, h - 0.1, 0.15, 0.3, "bk", 9, 0.135)
    s.cone(x, y, h + 0.2, 0.135, 0.004, "ce", 9, 0.13)
    s.beam((x + 0.02, y, h + 0.2), (x + 0.2, y - 0.05, h + 0.52), 0.026, "pl")
    s.beam((x - 0.05, y + 0.02, h + 0.23), (x + 0.06, y - 0.01, h + 0.27), 0.03, "st", 0.09)
    return z
