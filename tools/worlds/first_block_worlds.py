"""First version of the block worlds, only read by block_trails.remember(): what does not change is taken over from here."""

from blocks import *

DAY = ((-0.75, -0.45, 0.72), ("#fff0d6", 1.5))
K = dict(top="#7fbfee", bottom="#fbe3c8", clouds=True)


def world():
    d = Dem(-39.2968, 174.0634, [(12, 14000)])
    X, Y = UX * 5600, UY * 5600
    Z = d(X, Y)
    Z = (Z - Z.min()) / (Z.max() - Z.min())
    Z = np.floor(Z**0.85 * 56 + 3 + 0.8 * fbm(X, Y, 2500, 3)).astype(int)
    lk = ((I - 20) / 11.0) ** 2 + ((J - 30) / 8.0) ** 2 + 0.15 * fbm(X, Y, 1500, 3)
    wl = int(np.median(Z[lk < 1.1])) - 1
    lake = lk < 1
    Z = np.where(lake, wl - 1, np.where(lk < 1.7, np.maximum(Z, wl), Z))
    v = Vox(
        Z,
        dict(
            pa="#f6dfa8",
            g1="#7fb04a",
            g2="#6a9e40",
            g3="#92bf5a",
            l1="#2f7a45",
            l2="#3b8f4f",
            l3="#256538",
            au="#e58b3a",
        ),
    )
    T = np.unravel_index(v.Z.argmax(), v.Z.shape)
    T = (int(T[1]), int(T[0]))
    v.flat(68, 8, 6, 5)
    v.flat(33, 20, 5, 4)
    v.flat(66, 33, 4, 4)
    v.flat(47, 30, 5, 5)
    v.flat(76, 16, 8, 7)
    v.flat(70, 70, 5, 4)
    v.flat(22, 66, 5, 4)
    v.occ[12:26, 14:28] |= lk[12:26, 14:28] < 1.5
    v.walk(
        [
            (64, 8),
            (52, 14),
            (40, 18),
            (38, 25),
            (50, 24),
            (62, 26),
            (70, 33),
            (64, 38),
            (55, 33),
            (48, 28),
            (41, 35),
            (47, 37),
            (56, 38),
            (58, 43),
            (50, 40),
            T,
        ],
        avoid=lk < 1.3,
    )
    sn = 41 + 2 * fbm(X, Y, 1500, 3)
    r = v.r

    def top(i, j, z):
        hh = z + r.normal() * 1.3
        return (
            "sd"
            if lk[j, i] < 1.75 and z <= wl + 1
            else (
                "sn"
                if z > sn[j, i]
                else (
                    ("st" if r.random() < 0.6 else "s2")
                    if hh > 29
                    else r.choice(["g1", "g2", "g3"])
                )
            )
        )

    v.ground(
        top,
        lambda i, j, k, z: (
            "sn" if k > sn[j, i] + 1 else "st" if k > 27 or k < z - 4 and k % 7 > 2 else "di"
        ),
        lake,
        wl,
    )
    for x, y in ((78, 18), (81, 20), (79, 21), (82, 17)):
        v.sheep(x, y)
    v.fence(75, 15, 85, 15)
    v.fence(75, 23, 85, 23)
    v.fence(75, 15, 75, 23)
    v.fence(85, 15, 85, 23)
    v.occ[14:25, 74:87] = True
    nz = fbm(X, Y, 2200, 1)
    v.scatter(
        lambda i, j, z: 0 if z > 29 or lk[j, i] < 1.75 else 0.065 if nz[j, i] > -0.2 else 0.012,
        lambda i, j, z: dict(cs=["l1", "l2", "l3", "au"], p=[0.4, 0.3, 0.22, 0.08]),
    )
    v.tufts(lambda i, j, z: 0.1 if z < 28 and lk[j, i] > 1.7 else 0, ["l2", "g3", "rs", "wh"])
    v.house(68, 8, 6, 5)
    v.house(33, 20, 5, 4, 3, "wh", "bl")
    v.house(70, 70, 5, 4, 3, "wh", "rd")
    v.house(22, 66, 5, 4, 3, "wd", "bl")
    v.tower(66, 33, 7)
    v.tent(47, 31)
    v.cross(*T)
    v.boat(17, 29, wl, "bl")
    [v.lantern(x, y) for x, y in ((60, 13), (44, 20), (56, 27))]
    v.smoke(4)
    v.flock(62, 4)
    v.done(
        "block-world",
        [
            ("Farmhouse",),
            ("Lake house", 38, 25),
            ("Watchtower", 69, 33),
            ("Rock camp", 48, 28),
            ("Summit cross",),
        ],
        *DAY,
        ("#bcd8f5", "#a8a890", 0.8),
        K
    )


def winter():
    d = Dem(45.9764, 7.6586, [(13, 9000)])
    X, Y = UX * 3300, UY * 3300
    Z = d(X, Y)
    Z = (Z - np.percentile(Z, 3)) / (Z.max() - np.percentile(Z, 3))
    Z = np.floor(
        np.clip(Z, 0, 1) ** 1.15 * 58 + 4 + 1.1 * fbm(UX * 3000, UY * 3000, 1500, 3)
    ).astype(int)
    lk = ((I - 74) / 9.0) ** 2 + ((J - 26) / 7.0) ** 2 + 0.12 * fbm(UX * 3000, UY * 3000, 900, 3)
    wl = int(np.median(Z[lk < 1]))
    lake = lk < 1
    Z = np.where(lk < 1.8, wl, Z)
    v = Vox(
        Z,
        dict(
            pa="#b57a48",
            ic="#8fd0ee",
            s3="#dfe9fb",
            ro="#7f88a8",
            r2="#6b7494",
            pi="#2c5a5a",
            p2="#234a50",
            p3="#356a62",
        ),
    )
    T = np.unravel_index(v.Z.argmax(), v.Z.shape)
    T = (int(T[1]), int(T[0]))
    for a in (
        (50, 5, 7, 5),
        (38, 8, 5, 4),
        (62, 33, 5, 4),
        (33, 24, 7, 5),
        (52, 34, 5, 5),
        (22, 8, 5, 4),
        (12, 60, 5, 4),
    ):
        v.flat(*a)
    tx, ty = T
    v.walk(
        [
            (48, 5),
            (56, 12),
            (64, 16),
            (62, 24),
            (52, 20),
            (42, 22),
            (41, 28),
            (52, 29),
            (61, 31),
            (60, 38),
            (52, 32),
            (44, 34),
            (tx - 4, ty - 9),
            (tx + 5, ty - 6),
            (tx - 2, ty - 3),
            T,
        ],
        avoid=lk < 1.1,
        steep=0.35,
    )
    gy, gx = np.gradient(v.Z.astype(float))
    st = np.hypot(gx, gy)
    r = v.r
    v.ground(
        lambda i, j, z: (
            "ic"
            if lake[j, i]
            else (
                ("ro" if r.random() < 0.6 else "r2")
                if st[j, i] > 3.1 and r.random() < 0.75
                else "sn" if r.random() < 0.75 else "s3"
            )
        ),
        lambda i, j, k, z: (
            "s3" if k > z - 3 and r.random() < 0.35 else "ro" if (k // 3) % 2 else "r2"
        ),
    )
    nz = fbm(UX * 3000, UY * 3000, 1200, 2)
    v.scatter(
        lambda i, j, z: 0 if z > 24 or lk[j, i] < 1.3 else 0.09 if nz[j, i] > 0 else 0.018,
        lambda i, j, z: dict(cs=["pi", "p2", "p3"], kind="pine", snow="sn"),
    )
    v.house(50, 5, 7, 5, 4, "wd", "rd", "sn")
    v.house(38, 8, 5, 4, 4, "rd", "rd", "sn")
    v.house(22, 8, 5, 4, 3, "wh", "rd", "sn")
    v.house(12, 60, 5, 4, 3, "wd", "rd", "sn")
    v.house(62, 33, 5, 4, 3, "wd", "rd", "sn")
    v.house(33, 24, 7, 5, 5, "wh", "bl", "sn")
    v.tent(52, 35, "or_")
    v.flag(*T)
    # snowman, skaters, lit fir tree
    v.lantern(66, 22, 3)
    v.lantern(80, 20, 3)
    v.lantern(74, 33, 3)
    v.lantern(58, 9, 3)
    v.lantern(46, 6, 3)
    z = int(v.Z[6, 62])
    v.part(61.6, 5.6, z, 63, 7, z + 1.2, "sn")
    v.part(61.8, 5.8, z + 1.2, 62.8, 6.8, z + 2, "sn")
    v.part(62, 6, z + 2, 62.6, 6.6, z + 2.6, "sn")
    v.part(62.1, 5.7, z + 2.2, 62.4, 6, z + 2.35, "or_")
    v.part(61.95, 5.95, z + 2.6, 62.65, 6.65, z + 3, "dk")
    for i, (x, y, c) in enumerate(((70, 25, "rd"), (76, 27, "tq"), (73, 29, "yl"))):
        with v.S.anim(
            "skate",
            at=(x + 0.15, y + 0.15, wl),
            center=(73.6 + 0.5 * (i - 1), 26.2, wl),
            radii=(5.4 - 0.9 * i, 3.6 - 0.5 * i),
            seconds=19 + 5 * i,
            phase=i * 2.1,
        ):
            v.part(x, y, wl, x + 0.3, y + 0.3, wl + 0.7, "dk")
            v.part(
                x - 0.1, y - 0.1, wl + 0.7, x + 0.4, y + 0.4, wl + 1.4, c if c != "yl" else "or_"
            )
            v.part(x, y, wl + 1.4, x + 0.3, y + 0.3, wl + 1.8, "pa")
    v.smoke(6)
    v.S.emit("snow", low=(-4, -4, 0), high=(96, 96, 84), count=420)
    v.done(
        "block-winter",
        [
            ("Snowy village",),
            ("Grand hotel", 41, 25),
            ("Mountain lodge", 61, 32),
            ("Ice camp", 52, 32),
            ("Summit flag",),
        ],
        (-0.8, -0.25, 0.5),
        ("#ffc9a8", 1.35),
        ("#8fa4e8", "#7f86b8", 0.62),
        dict(top="#25357c", bottom="#f0a9b0", stars=90, orb=orb("#fff0d8", 620, 220, 52, True)),
        lamps=0.5,
    )


def mesa():
    X, Y = UX * 3000, UY * 3000
    r_ = np.hypot(UX * 1.0 + 0.08, UY * 1.0 - 0.22) + 0.055 * fbm(X, Y, 1500, 4)
    Z = 6 + 1.6 * fbm(X, Y, 2600, 3)
    for R_, h_, e in ((0.62, 9, 0.1), (0.47, 11, 0.05), (0.34, 12, 0.035), (0.2, 13, 0.03)):
        Z += h_ * np.clip((R_ - r_) / e + 0.5, 0, 1)
    r2 = np.hypot(UX + 0.72, UY + 0.55) + 0.05 * fbm(X + 99, Y, 900, 3)
    Z += 15 * np.clip((0.13 - r2) / 0.03 + 0.5, 0, 1)
    r3 = np.hypot(UX - 0.75, UY - 0.1) + 0.05 * fbm(X, Y + 999, 900, 3)
    Z += 22 * np.clip((0.1 - r3) / 0.03 + 0.5, 0, 1)
    r4 = np.hypot(UX - 0.7, UY - 0.75) + 0.05 * fbm(X + 500, Y + 99, 900, 3)
    Z += 13 * np.clip((0.14 - r4) / 0.03 + 0.5, 0, 1)
    lk = ((I - 68) / 8.0) ** 2 + ((J - 22) / 5.0) ** 2 + 0.1 * fbm(X, Y, 900, 3)
    Z = np.where(lk < 1.8, 6, Z)
    lake = lk < 1
    Z = np.where(lake, 5, Z)
    v = Vox(
        np.floor(Z),
        dict(
            pa="#fff3cf",
            a1="#e8a05a",
            a2="#dc8f4c",
            a3="#f0b06a",
            b1="#c85f3a",
            b2="#a8482f",
            b3="#d97a48",
            b4="#e8a878",
            ca="#3f8a58",
            l1="#2f8a5a",
            l2="#3f9f62",
        ),
    )
    T = (42, 57)
    v.Z[53:61, 38:47] = v.Z[57, 42]
    zz = v.Z.copy()
    for a in ((44, 5, 6, 5), (60, 12, 6, 4), (24, 31, 5, 4), (56, 36, 4, 4), (14, 72, 6, 5)):
        v.flat(*a)
    way = [
        (42, 5),
        (34, 10),
        (44, 14),
        (56, 14),
        (58, 19),
        (48, 21),
        (36, 22),
        (26, 26),
        (22, 34),
        (28, 36),
        (38, 33),
        (50, 33),
        (58, 34),
        (60, 42),
        (54, 46),
        (46, 43),
        (36, 45),
        (33, 51),
        (38, 53),
        T,
    ]
    v.walk(way, steep=0.05, avoid=lk < 1.2)
    z = np.array([v.Z[j, i] for i, j in v.P], float)
    z = np.minimum.accumulate(z[::-1])[::-1]
    for _ in range(60):
        z[1:-1] = (z[2:] + z[:-2]) / 2 * 0.5 + z[1:-1] * 0.5
    for (i, j), q_ in zip(v.P, np.round(z).astype(int)):
        v.Z[j, i] = q_
        if v.Z[j - 1, i] > q_:
            v.Z[j - 1, i] = q_
    r = v.r
    v.ground(
        lambda i, j, z: (
            "l2"
            if lk[j, i] < 1.7 and z <= 7
            else r.choice(["a1", "a2", "a3"]) if z < 14 else r.choice(["b3", "b4", "a3"])
        ),
        lambda i, j, k, z: ["b1", "b2", "b3", "b1", "b4", "b1", "b2"][k % 7] if k > 4 else "b2",
        lake,
        6,
    )
    v.scatter(
        lambda i, j, z: 0.024 if z < 14 and lk[j, i] > 1.8 else 0.004 if z < 14 else 0.006,
        lambda i, j, z: dict(cs=["l1", "l2"], kind="cactus"),
    )
    for i, j in ((59, 25), (63, 28), (76, 25), (74, 17), (69, 28), (78, 21)):
        v.tree(i, j, ["l1", "l2"], kind="palm")
    v.tufts(lambda i, j, z: 0.035 if z < 14 and lk[j, i] > 1.8 else 0, ["b2", "st", "l1", "a3"])
    v.tent(44, 5, "wh")
    v.house(60, 12, 6, 4, 4, "wh", "tq")
    v.house(24, 31, 5, 4, 3, "b4", "b2")
    v.house(14, 72, 6, 5, 3, "wh", "b2")
    v.tower(56, 36, 5, "wd", "tq")
    v.flag(*T, c="tq", k=7)
    for x, y in ((52, 8), (55, 7)):  # camels
        z = int(v.Z[y, x])
        w = v.stroll(x, y, most=8)
        TT = v.S.anim("walk", at=w[0], path=w, speed=0.9, rest=11 + x % 4, hop=0.05)
        TT.__enter__()
        v.part(x, y, z + 1, x + 1.8, y + 0.7, z + 1.9, "a3")
        v.part(x + 0.5, y + 0.1, z + 1.9, x + 1.2, y + 0.6, z + 2.4, "a2")
        v.part(x + 1.8, y + 0.2, z + 1.5, x + 2.2, y + 0.5, z + 2.7, "a3")
        v.part(x + 1.9, y + 0.15, z + 2.6, x + 2.7, y + 0.55, z + 3, "a3")
        [
            v.part(x + a, y + b, z, x + a + 0.25, y + b + 0.2, z + 1, "a2")
            for a in (0.05, 1.5)
            for b in (0, 0.5)
        ]
        TT.__exit__(None, None, None)
    v.smoke(3)
    v.flock(60, 2, 24, "dk", 40)
    v.S.emit("dust", low=(0, 0, 8), high=(92, 92, 34), count=90, color="#ffe2b0")
    v.done(
        "block-desert",
        [
            ("Caravan camp",),
            ("Oasis inn", 58, 16),
            ("Cliff dwelling", 26, 33),
            ("Wooden lookout", 58, 36),
            ("Mesa flag",),
        ],
        (-0.7, -0.45, 0.66),
        ("#ffe6c4", 1.55),
        ("#ffd9b8", "#e0a080", 0.62),
        dict(top="#4fa9d0", bottom="#ffe0b0", orb=orb("#fff3cf", 900, 190, 60)),
    )


def isle():
    X, Y = UX * 3000, UY * 3000
    f = fbm(X, Y, 1700, 4)
    r_ = np.hypot(UX + 0.02, UY - 0.12) + 0.07 * f
    Z = (
        1
        + 5.5 * np.clip((0.86 - r_) / 0.18, 0, 1)
        + 49 * np.exp(-((np.hypot(UX + 0.02, UY - 0.24) / 0.36) ** 1.25))
        + 1.4 * f
    )
    cr = np.hypot(UX + 0.02, UY - 0.24)
    Z = np.where(cr < 0.075, Z - 9 * (1 - cr / 0.075) ** 0.5, Z)
    wl = 5
    r5 = np.hypot(UX - 0.78, UY + 0.72) + 0.04 * f
    Z = np.maximum(Z, 1 + 7 * np.clip((0.17 - r5) / 0.1, 0, 1))
    Z = np.floor(np.clip(Z, 1, 99))
    v = Vox(
        Z,
        dict(
            pa="#ffe9b8",
            g1="#5fb04a",
            g2="#4a9a44",
            g3="#79c25a",
            l1="#1f7a4f",
            l2="#2f9058",
            l3="#46a860",
            ro="#6a5560",
            r2="#57444f",
            wa="#2196b4",
            w2="#4fd0d4",
        ),
    )
    T = max(
        ((i, j) for i in range(40, 58) for j in range(44, 64)),
        key=lambda t: v.Z[t[1], t[0]] - abs(t[0] - 46) * 0.2 - abs(t[1] - 53) * 0.3,
    )
    for a in ((60, 20, 5, 4), (30, 24, 6, 5), (63, 40, 4, 4), (38, 33, 5, 5), (30, 76, 5, 4)):
        v.flat(*a)
    sea = v.Z < wl
    v.walk(
        [
            (50, 14),
            (58, 18),
            (62, 25),
            (52, 24),
            (42, 22),
            (36, 27),
            (34, 33),
            (44, 31),
            (56, 34),
            (64, 38),
            (62, 45),
            (55, 42),
            (45, 39),
            (38, 41),
            (43, 45),
            (51, 45),
            T,
        ],
        avoid=sea,
        steep=0.4,
    )
    r = v.r
    lava = np.zeros((n, n), bool)
    for a0, L in ((-2.2, 20), (-0.5, 13), (1.7, 19), (2.9, 15)):
        x, y = 47 + 3 * math.cos(a0), 57 + 3 * math.sin(a0)
        for _ in range(L):
            lava[int(y), int(x)] = lava[int(y), min(n - 1, int(x) + 1)] = 1
            x += math.cos(a0) * 0.8 + r.normal() * 0.3
            y += math.sin(a0) * 0.8 + r.normal() * 0.3
    lava &= ~v.path
    lava &= v.Z > 14
    v.ground(
        lambda i, j, z: (
            "la"
            if cr[j, i] < 0.06 or lava[j, i]
            else (
                "sd"
                if z <= wl + 1
                else (
                    ("ro" if r.random() < 0.6 else "r2")
                    if z + r.normal() * 1.5 > 30
                    else r.choice(["g1", "g2", "g3"])
                )
            )
        ),
        lambda i, j, k, z: (
            "la"
            if lava[j, i] and k > z - 4
            else "sd" if k < 5 else "ro" if k > 26 or (k // 4) % 2 else "di"
        ),
        sea,
        wl,
    )
    nz = fbm(X, Y, 900, 2)
    v.scatter(
        lambda i, j, z: (
            0.055
            if z == wl + 1
            else 0.13 if wl + 1 < z < 27 and nz[j, i] > -0.15 else 0.025 if wl + 1 < z < 27 else 0
        ),
        lambda i, j, z: dict(cs=["l1", "l2", "l3"], kind="palm" if z <= wl + 2 else "round"),
    )
    v.tufts(lambda i, j, z: 0.12 if wl + 1 < z < 26 else 0, ["rs", "l3", "wh", "or_"])
    for k in range(8):
        v.part(50, 13 - k, wl + 0.1, 52, 14 - k, wl + 0.45, "wd")
        k % 3 or [
            v.part(x, 13.3 - k, wl - 1, x + 0.3, 13.6 - k, wl + 1.1, "tr") for x in (49.8, 51.9)
        ]
    v.boat(55, 6, wl, "rd")
    v.boat(14, 60, wl, "bl")
    v.boat(78, 56, wl, "wh", "or_")
    v.house(60, 20, 5, 4, 3, "wh", "or_")
    v.house(30, 24, 6, 5, 3, "wd", "l1")
    v.house(30, 76, 5, 4, 3, "wh", "tq")
    v.tower(63, 40, 6, "wd", "or_")
    v.tent(38, 34, "tq")
    v.flag(*T, k=6)
    v.lamp(47, 57, v.Z[57, 46] + 4, 60, "#ff7a3a", 14)
    for x, y in ((20, 30), (70, 14), (12, 46)):  # dolphins
        with v.S.anim(
            "leap",
            at=(x + 0.8, y + 0.3, wl),
            length=5.0,
            height=2.6,
            seconds=2.1,
            every=9 + x % 5,
            phase=x % 7,
        ):
            v.part(x - 0.2, y, wl - 0.3, x + 1.8, y + 0.6, wl + 0.3, "bl")
            v.part(x + 1.8, y + 0.15, wl - 0.2, x + 2.4, y + 0.45, wl + 0.1, "bl")
            v.part(x + 0.6, y + 0.2, wl + 0.3, x + 1, y + 0.4, wl + 0.8, "bl")
            v.part(x - 0.8, y - 0.15, wl - 0.05, x - 0.2, y + 0.75, wl + 0.1, "bl")
    Zc = v.Z[57, 46] + 4
    v.S.flick[rk((47, 57, Zc))] = "fire"
    v.S.fires.append((47, 57, Zc, 16))
    v.S.emit("smoke", at=(47, 57, Zc + 3), count=22, scale=2.2)
    v.S.emit("sparks", at=(47, 57, Zc - 1), spread=1.6, count=22, scale=1.7)
    v.smoke(2)
    v.flock(58, 4, 36)
    v.done(
        "block-island",
        [
            ("Pier",),
            ("Jungle lodge", 36, 27),
            ("Bay camp", 41, 31),
            ("Palm lookout", 64, 39),
            ("Crater rim",),
        ],
        (-0.7, -0.5, 0.7),
        ("#fff3dc", 1.55),
        ("#c4ecff", "#a0c8c0", 0.72),
        dict(top="#6fcff0", bottom="#fff0d0", clouds=True),
        lamps=0.3,
    )


def temple():
    X, Y = UX * 3000, UY * 3000
    f = fbm(X, Y, 1500, 4)
    h = np.hypot((UX + 0.1) * 0.95, UY - 0.3)
    Z = 7 + 1.2 * f + 34 * np.exp(-((h / 0.42) ** 1.7))
    Z += 9 * np.exp(-((np.hypot(UX - 0.75, UY - 0.7) / 0.25) ** 2)) + 8 * np.exp(
        -((np.hypot(UX + 0.85, UY + 0.1) / 0.2) ** 2)
    )
    Z = np.where(Z > 10, np.floor(Z / 4) * 4 + np.clip((Z % 4) * 1.2, 0, 3.99) * 0.55, Z)
    lk = ((I - 28) / 13.0) ** 2 + ((J - 20) / 8.0) ** 2 + 0.14 * fbm(X, Y, 900, 3)
    riv = abs(I - 28 - 9 * np.sin(J / 9.0) * 0.2) < 0
    Z = np.where(lk < 1.7, 7, Z)
    lake = lk < 1
    Z = np.where(lake, 5, Z)
    wl = 7
    v = Vox(
        np.floor(Z),
        dict(
            pa="#e9dfcf",
            g1="#8cc060",
            g2="#78b052",
            g3="#a2cc70",
            c1="#f7a8c4",
            c2="#fbc4d6",
            c3="#ee8fb2",
            b1="#5f9e4a",
            b2="#78b45a",
            r3="#d1453b",
            ro="#8f8a94",
            r2="#7c7884",
            wa="#3f9fb8",
            w2="#7fd0d0",
            rf="#3b3350",
            m1="#e0663a",
        ),
    )
    T = np.unravel_index(v.Z.argmax(), v.Z.shape)
    T = (int(T[1]), int(T[0]))
    zt = v.level(T[0] - 4, T[1] - 4, 9, 9, 1)
    v.flat(60, 14, 7, 5)
    v.flat(20, 42, 5, 5)
    v.flat(66, 44, 6, 5)
    v.flat(76, 8, 5, 4)
    v.flat(12, 78, 6, 5)
    v.walk(
        [
            (50, 6),
            (52, 14),
            (44, 18),
            (44, 28),
            (54, 32),
            (66, 34),
            (73, 42),
            (68, 52),
            (56, 50),
            (46, 42),
            (34, 40),
            (26, 40),
            (22, 50),
            (28, 58),
            (36, 60),
            (40, 54),
            (T[0], T[1] - 6),
        ],
        avoid=lk < 1.05,
        steep=0.5,
    )
    r = v.r
    v.ground(
        lambda i, j, z: "sd" if lk[j, i] < 1.5 and z <= 7 else r.choice(["g1", "g2", "g3"]),
        lambda i, j, k, z: "di" if k > z - 3 else "ro" if (k // 3) % 2 else "r2",
        lake,
        wl,
    )
    # arched bridge over the pond with its own little island
    for k in range(-13, 14):
        z = wl + 1.2 + 2.6 * math.cos(k / 13 * 1.5)
        v.part(28 + k, 19, z - 0.35, 29 + k, 21.4, z, "r3")
        k % 3 or [v.part(28.35 + k, y, z, 28.65 + k, y + 0.25, z + 1.2, "r3") for y in (18.9, 21.2)]
        [v.part(28 + k, y, z + 1, 29 + k, y + 0.18, z + 1.2, "r3") for y in (18.95, 21.25)]
    for i, j in ((24, 24), (33, 15), (35, 23), (21, 16)):
        v.part(i, j, wl - 0.2, i + 1.4, j + 1.2, wl - 0.05, "g1")
        v.part(i + 0.4, j + 0.3, wl - 0.05, i + 0.9, j + 0.8, wl + 0.3, "c3")
    for q, (i, j) in enumerate(((26, 16), (30, 24), (23, 20))):
        with v.S.anim(
            "skate",
            at=(i + 0.4, j + 0.17, wl - 0.16),
            center=(27 + q, 15.6 if q % 2 else 24.3, wl - 0.16),
            radii=(6.5 - q, 1.4 - 0.2 * q),
            seconds=34 + 7 * q,
            phase=q * 2.0,
        ):
            v.part(i, j, wl - 0.22, i + 0.9, j + 0.35, wl - 0.1, "or_")
            v.part(i - 0.35, j + 0.08, wl - 0.2, i, j + 0.27, wl - 0.12, "wh")

    def torii(x, y, k=1.0, c="r3"):
        z = int(v.Z[y, x])
        [
            v.part(x + a, y + 0.2, z, x + a + 0.7 * k, y + 0.2 + 0.7 * k, z + 5 * k, c)
            for a in (-2.2 * k, 2.2 * k)
        ]
        v.part(x - 3 * k, y + 0.25, z + 3.6 * k, x + 3.7 * k, y + 0.75, z + 4.1 * k, c)
        v.part(x - 3.6 * k, y + 0.1, z + 5 * k, x + 4.3 * k, y + 1, z + 5.8 * k, "rf")

    def pagoda(x, y, w, t, h=4):
        z = int(v.Z[y + 1, x + 1])
        for q in range(t):
            a = q
            W_ = w - 2 * q
            b = z + q * (h + 1)
            if W_ < 3:
                break
            for i in range(W_):
                for j in range(W_):
                    if i in (0, W_ - 1) or j in (0, W_ - 1):
                        for k in range(h):
                            cor = i in (0, W_ - 1) and j in (0, W_ - 1)
                            v.box(
                                x + a + i,
                                y + a + j,
                                b + k,
                                b + k + 1,
                                "r3" if cor else "yl" if k in (1, 2) and (i + j) % 2 else "wh",
                            )
            for i in range(-2, W_ + 2):
                for j in range(-2, W_ + 2):
                    v.box(x + a + i, y + a + j, b + h, b + h + 1, "rf")
            for i, j in ((-2, -2), (W_ + 1, -2), (-2, W_ + 1), (W_ + 1, W_ + 1)):
                v.box(x + a + i, y + a + j, b + h + 1, b + h + 2, "rf")
            v.lamp(x + w / 2, y + a - 1.4, b + 2.2, 22, size=6)
        v.part(
            x + w / 2 - 0.2,
            y + w / 2 - 0.2,
            b + h + 1,
            x + w / 2 + 0.2,
            y + w / 2 + 0.2,
            b + h + 5,
            "yl",
        )

    torii(52, 10, 1.25)
    torii(74, 39, 0.8)
    torii(24, 46, 0.8)
    torii(T[0], T[1] - 7, 1.0)
    pagoda(T[0] - 4, T[1] - 4, 9, 4)
    v.house(60, 14, 7, 5, 3, "wh", "rf")
    v.house(66, 44, 6, 5, 3, "wh", "rf")
    v.house(20, 42, 5, 5, 3, "wd", "rf")
    v.house(76, 8, 5, 4, 3, "wh", "rf")
    v.house(12, 78, 6, 5, 3, "wh", "rf")
    for x, y in (
        (55, 16),
        (41, 22),
        (50, 33),
        (62, 36),
        (60, 54),
        (40, 44),
        (30, 42),
        (26, 55),
        (34, 64),
        (48, 5),
    ):
        v.lantern(x, y, 1.4, "ro", 12)
    nz = fbm(X, Y, 1000, 2)
    v.scatter(
        lambda i, j, z: 0 if lk[j, i] < 1.6 else 0.07 if nz[j, i] > -0.1 else 0.02,
        lambda i, j, z: dict(cs=["c1", "c2", "c3", "b1", "m1"], p=[0.34, 0.3, 0.2, 0.12, 0.04]),
    )
    for j in range(60, 90):  # bamboo grove
        for i in range(62, 90):
            if (
                r.random() < 0.13
                and not v.occ[j, i]
                and not v.path[j - 1 : j + 2, i - 1 : i + 2].any()
            ):
                z = int(v.Z[j, i])
                H = r.uniform(5, 9)
                v.part(i + 0.4, j + 0.4, z, i + 0.62, j + 0.62, z + H, "b1")
                [
                    v.part(
                        i + 0.1 + r.uniform(-0.5, 0.4),
                        j + 0.1 + r.uniform(-0.5, 0.4),
                        z + H * q,
                        i + 0.9,
                        j + 0.9,
                        z + H * q + 0.5,
                        "b2",
                    )
                    for q in (0.6, 0.8, 0.97)
                ]
    v.tufts(lambda i, j, z: 0.16 if lk[j, i] > 1.5 else 0, ["c1", "c2", "g3", "wh"])
    v.S.emit("petals", low=(-2, -2, 2), high=(94, 94, 56), count=230)
    v.smoke(2)
    v.done(
        "block-temple",
        [
            ("Red gate",),
            ("Garden bridge", 44, 24),
            ("Tea house", 70, 40),
            ("Bamboo hut", 24, 45),
            ("Pagoda",),
        ],
        (-0.65, -0.6, 0.6),
        ("#ffe4c8", 1.45),
        ("#cfdcf8", "#c0b0a8", 0.78),
        dict(top="#8fb8ea", bottom="#ffd9dc", clouds=True, orb=orb("#fff6e0", 700, 180, 58)),
        lamps=0.3,
    )


def mush():
    X, Y = UX * 3000, UY * 3000
    f = fbm(X, Y, 1500, 4)
    h = np.hypot(UX - 0.12, UY - 0.25)
    Z = (
        8
        + 1.8 * f
        + 26 * np.exp(-((h / 0.4) ** 2))
        + 10 * np.exp(-((np.hypot(UX + 0.65, UY - 0.65) / 0.25) ** 2))
    )
    c = np.sin(J / 11.0) * 7 + 30
    riv = abs(I - c) - 2.6 - 0.8 * fbm(X, Y, 500, 2)
    lk = np.minimum(((I - 22) / 12.0) ** 2 + ((J - 14) / 8.0) ** 2, 9)
    wm = (riv < 0) & (J < 58) | (lk < 1)
    near = (riv < 2) & (J < 60) | (lk < 1.5)
    Z = np.where(near, 6, Z)
    Z = np.where(wm, 4, Z)
    wl = 6
    v = Vox(
        np.floor(Z),
        dict(
            pa="#cdb8e0",
            g1="#2f5a6a",
            g2="#28505f",
            g3="#3a6b74",
            m1="#d1475a",
            m2="#5f7fe8",
            m3="#9a5fe0",
            gl="#6ff0d8",
            g5="#ff9ae0",
            l1="#1f4a58",
            l2="#2a5f68",
            ro="#4a4a70",
            r2="#3d3d60",
            wa="#2a6fa8",
            w2="#3fa0c8",
            wh="#e8dff0",
        ),
    )
    v.glow.update(gl=1.7, g5=1.3)
    T = np.unravel_index(v.Z.argmax(), v.Z.shape)
    T = (int(T[1]), int(T[0]))
    v.level(T[0] - 4, T[1] - 3, 9, 9, 1)
    v.flat(62, 10, 6, 5)
    v.flat(40, 30, 5, 5)
    v.flat(70, 38, 6, 5)
    v.flat(44, 58, 5, 5)
    v.flat(12, 40, 5, 4)
    v.walk(
        [
            (56, 5),
            (56, 14),
            (48, 20),
            (42, 26),
            (50, 34),
            (62, 36),
            (74, 35),
            (78, 46),
            (72, 58),
            (60, 62),
            (50, 55),
            (42, 56),
            (42, 66),
            (52, 72),
            (62, 70),
            (T[0] + 1, T[1] + 7),
            (T[0], T[1] - 4),
        ],
        avoid=near,
        steep=0.6,
    )
    r = v.r
    v.ground(
        lambda i, j, z: "gl" if r.random() < 0.006 else r.choice(["g1", "g2", "g3"]),
        lambda i, j, k, z: (
            "di" if k > z - 2 else "gl" if r.random() < 0.006 else "ro" if (k // 3) % 2 else "r2"
        ),
        wm,
        wl,
    )

    def giant(x, y, h, R, c, spot="wh", door=False):
        z = int(v.Z[y, x])
        for k in range(h):
            q = 1 if k > 1 else 2
            for a in range(-q, q + 1):
                for b in range(-q, q + 1):
                    if abs(a) + abs(b) <= q + (q == 1):
                        v.box(
                            x + a,
                            y + b,
                            z + k,
                            z + k + 1,
                            (
                                "yl"
                                if door
                                and k in (3, 4)
                                and (a == 0 or b == 0)
                                and abs(a) + abs(b) == 1
                                else "wh"
                            ),
                        )
        for k in range(R // 2 + 2):
            q = R * math.sqrt(max(0, 1 - (k / (R / 2 + 2)) ** 2))
            for a in range(-R, R + 1):
                for b in range(-R, R + 1):
                    if a * a + b * b <= q * q + 0.5 and (
                        k > 0 or a * a + b * b > (R - 2.5) ** 2 or True
                    ):
                        v.box(
                            x + a,
                            y + b,
                            z + h + k,
                            z + h + k + 1,
                            (
                                spot
                                if (a * 5 + b * 3 + k * 7) % 11 == 0 and a * a + b * b < q * q - 1
                                else c
                            ),
                        )
        for a in range(-R + 1, R):
            for b in range(-R + 1, R):
                if a * a + b * b < (R - 1) ** 2:
                    v.part(
                        x + a,
                        y + b,
                        z + h - 0.18,
                        x + a + 1,
                        y + b + 1,
                        z + h,
                        "gl" if c == "m2" else "g5",
                    )
        v.lamp(x + 0.5, y + 0.5, z + h - 1.5, 60, "#7ff0dc" if c == "m2" else "#ff9ae0", R * 2.2)
        v.occ[y - R : y + R + 1, x - R : x + R + 1] = True
        v.S.emit(
            "spores",
            low=(x - R, y - R, z + 1),
            high=(x + R, y + R, z + h + R),
            count=26,
            color="#7ff4dc" if c == "m2" else "#ffb0ea",
        )

    giant(T[0], T[1] + 1, 11, 8, "m1", door=True)
    giant(80, 18, 9, 6, "m2")
    giant(12, 66, 8, 6, "m3")
    giant(34, 76, 7, 5, "m2")
    giant(84, 74, 8, 6, "m1")
    giant(14, 28, 6, 4, "m2")
    giant(60, 48, 6, 4, "m3")
    v.house(62, 10, 6, 5, 3, "wh", "m1")
    v.house(40, 30, 5, 5, 3, "wd", "m3")
    v.house(70, 38, 6, 5, 3, "wh", "m2")
    v.tent(44, 59, "m1")
    v.house(12, 40, 5, 4, 3, "wh", "m1")
    v.scatter(
        lambda i, j, z: 0 if near[j, i] else 0.05,
        lambda i, j, z: (
            dict(cs=["m1", "m2", "m3"], kind="mush")
            if r.random() < 0.3
            else dict(cs=["l1", "l2"], kind="pine")
        ),
    )
    v.tufts(lambda i, j, z: 0.12 if not near[j, i] else 0, ["gl", "g3", "g5", "l2"])
    for x, y in ((58, 9), (52, 18), (46, 30), (66, 34), (76, 50), (64, 64), (44, 62), (58, 72)):
        v.lantern(x, y, 2, "ro", 14)
    for k in range(-6, 7):
        z = wl + 0.6 + 1.6 * math.cos(k / 6 * 1.5)
        v.part(c[40, 0] + k, 39, z - 0.3, c[40, 0] + k + 1, 41, z, "wd")
    for _ in range(60):
        x, y = r.uniform(3, 89, 2)
        (
            v.part(
                x,
                y,
                v.Z[int(y), int(x)] + r.uniform(3, 12),
                x + 0.22,
                y + 0.22,
                v.Z[int(y), int(x)] + 0,
                "gl",
            )
            if 0
            else None
        )
    v.smoke(3)
    v.S.emit("spores", low=(2, 2, 8), high=(90, 90, 34), count=170, color="#ffe08a")
    v.done(
        "block-mushrooms",
        [
            ("Moss cottage",),
            ("Mushroom inn", 44, 28),
            ("Blue lodge", 74, 37),
            ("Glow camp", 47, 56),
            ("Giant toadstool",),
        ],
        (-0.6, -0.5, 0.7),
        ("#a8b8ff", 0.75),
        ("#7f86d8", "#5a5498", 0.85),
        dict(
            top="#141338",
            bottom="#5b3a86",
            glow="rgba(90, 200, 190, 0.22)",
            stars=170,
            orb=orb("#e8f0ff", 640, 200, 56, True),
        ),
        lamps=0.55,
    )


def harbour():
    X, Y = UX * 3000, UY * 3000
    f = fbm(X, Y, 1500, 4)
    co = UY * 0.75 + UX * 0.35 + 0.1 * f
    Z = 2 + 22 * np.clip((co + 0.28) / 0.95, 0, 1) ** 0.8 + 1.2 * f
    hd = np.hypot(UX + 0.62, UY + 0.35) + 0.05 * f
    Z = np.maximum(Z, 2 + 24 * np.clip((0.3 - hd) / 0.12, 0, 1) ** 0.7)
    bay = np.hypot(UX - 0.2, UY + 0.45)
    Z = np.where((bay < 0.42) | ((UY < -0.42) & (hd > 0.31)), 1, Z)
    wl = 5
    Z = np.where((Z >= 3) & (Z < 6.4), 6, Z)
    v = Vox(
        np.floor(np.clip(Z, 1, 60)),
        dict(
            pa="#eadfc4",
            g1="#6fa85a",
            g2="#5f984e",
            g3="#86b868",
            ro="#8a7f86",
            r2="#776d76",
            l1="#2f7058",
            l2="#3b8064",
            p1="#e8b04a",
            p2="#e07a5a",
            p3="#5fa0b8",
            p4="#f0e2c8",
            p5="#a8c890",
            wa="#2f6fa0",
            w2="#4f98b8",
            rf="#a8483c",
        ),
    )
    sea = v.Z < wl
    H = (17, 30)
    v.level(H[0] - 3, H[1] - 3, 7, 7, 1)
    ho = [
        (58, 42, "p1"),
        (65, 42, "p2"),
        (72, 40, "p3"),
        (50, 44, "p4"),
        (79, 36, "p5"),
        (60, 52, "p3"),
        (68, 52, "p4"),
        (76, 50, "p1"),
        (52, 54, "p2"),
        (46, 64, "p5"),
        (66, 64, "p2"),
        (78, 64, "p4"),
    ]
    for x, y, c in ho:
        v.flat(x, y, 5, 5, 1)
    v.flat(30, 50, 6, 5)
    v.flat(30, 72, 6, 5)
    v.flat(54, 76, 7, 6)
    v.walk(
        [
            (66, 38),
            (56, 40),
            (56, 48),
            (64, 49),
            (74, 48),
            (73, 58),
            (60, 59),
            (56, 68),
            (58, 73),
            (46, 72),
            (38, 70),
            (36, 60),
            (38, 52),
            (28, 48),
            (24, 40),
            (22, 34),
            (H[0] + 1, H[1] - 5),
        ],
        avoid=sea,
        steep=0.8,
    )
    r = v.r
    v.ground(
        lambda i, j, z: "sd" if z <= 6 and not v.occ[j, i] else r.choice(["g1", "g2", "g3"]),
        lambda i, j, k, z: (
            "sd" if k < 5 and z < 8 else "di" if k > z - 3 else "ro" if (k // 3) % 2 else "r2"
        ),
        sea,
        wl,
    )
    for k, (x, y, c) in enumerate(ho):
        v.house(x, y, 5, 5, 4 + k % 3, c, "rf" if k % 4 else "bl")
    v.house(30, 50, 6, 5, 3, "wh", "l1")
    v.house(30, 72, 6, 5, 4, "st", "rf")
    # church
    z = int(v.Z[77, 55])
    v.house(54, 76, 7, 6, 5, "wh", "rf")
    for k in range(13):
        [
            v.box(
                52 + a,
                77 + b,
                z + k,
                z + k + 1,
                "yl" if k == 10 and (a == 1 or b == 1) and not (a == 1 and b == 1) else "wh",
            )
            for a in range(3)
            for b in range(3)
        ]
    [v.box(52 + a, 77 + b, z + 13, z + 14, "rf") for a in range(-1, 4) for b in range(-1, 4)]
    [v.box(52 + a, 77 + b, z + 14, z + 16, "rf") for a in range(3) for b in range(3)]
    v.box(53, 78, z + 16, z + 19, "rf")
    # lighthouse
    x, y = H
    z = int(v.Z[y, x])
    for k in range(18):
        R = 2.6 - k * 0.05
        for a in range(-3, 4):
            for b in range(-3, 4):
                if a * a + b * b <= R * R:
                    v.box(x + a, y + b, z + k, z + k + 1, "rd" if (k // 4) % 2 else "wh")
    for a in range(-3, 4):
        for b in range(-3, 4):
            if a * a + b * b <= 11:
                v.box(x + a, y + b, z + 18, z + 19, "dk")
            if a * a + b * b <= 2:
                v.box(x + a, y + b, z + 19, z + 21, "yl")
            if a * a + b * b <= 6:
                v.box(x + a, y + b, z + 21, z + 22, "rd")
            if a * a + b * b <= 2:
                v.box(x + a, y + b, z + 22, z + 23, "rd")
    v.S.flick[rk((x + 0.5, y - 3, z + 20.5))] = "beacon"
    v.lamp(x + 0.5, y - 3, z + 20.5, 110, "#ffd98a", 24)
    v.lamp(x + 0.5, y + 4, z + 20.5, 60, "#ffd98a", 1)
    for x0, L in ((60, 17), (74, 13), (46, 12)):  # piers
        y0 = max(j for j in range(45) if v.Z[j, x0] < 6) + 1
        for k in range(L):
            v.part(x0, y0 - k - 1, wl + 0.5, x0 + 2, y0 - k, wl + 0.8, "wd")
            k % 4 or [
                v.part(a, y0 - k - 0.7, wl - 1, a + 0.3, y0 - k - 0.4, wl + 1.6, "tr")
                for a in (x0 - 0.1, x0 + 1.8)
            ]
        v.part(x0 + 0.8, y0 - L + 0.2, wl + 0.8, x0 + 1.1, y0 - L + 0.5, wl + 3, "tr")
        v.part(x0 + 0.6, y0 - L, wl + 3, x0 + 1.3, y0 - L + 0.7, wl + 3.6, "yl")
        v.lamp(x0 + 1, y0 - L, wl + 3.3, 16, size=4)
    for a in (
        (53, 18, "rd", "wh", 1.3),
        (66, 16, "bl", "or_", 1.2),
        (80, 14, "wh", "wh", 1.5),
        (40, 10, "tq", "wh", 1.0),
        (70, 5, "rd", "p1", 1.4),
        (20, 8, "bl", "wh", 1.6),
    ):
        v.boat(a[0], a[1], wl, a[2], a[3], a[4])
    nz = fbm(X, Y, 1000, 2)
    v.scatter(
        lambda i, j, z: 0 if z < 7 else 0.07 if nz[j, i] > 0.1 else 0.014,
        lambda i, j, z: (
            dict(cs=["l1", "l2"], kind="pine") if (i + j) % 3 else dict(cs=["l1", "l2"])
        ),
    )
    v.tufts(lambda i, j, z: 0.1 if z > 6 else 0.03, ["g3", "p1", "wh", "rs"])
    for x, y in ((57, 41), (64, 50), (73, 54), (60, 61), (50, 71), (37, 64), (36, 55), (26, 44)):
        v.lantern(x, y, 2.4, p=16)
    for x, y in ((34, 60), (36, 75), (40, 77)):
        v.sheep(x, y)
    v.smoke(5)
    for q in range(8):
        cx, cy = (34, 24) if q % 2 else (62, 20)
        v.flyer(
            cx + 9,
            cy,
            30 + q,
            q=0.8,
            center=(cx, cy, 30 + q % 5 * 1.7),
            radii=(15 + q, 10 + q % 3 * 2),
            seconds=24 + 3 * q,
            phase=q * 0.8,
            turn=1 if q % 3 else -1,
        )
    v.done(
        "block-harbour",
        [
            ("Fish market",),
            ("Painted houses", 73, 55),
            ("Old church", 52, 72),
            ("Cliff café", 35, 52),
            ("Lighthouse",),
        ],
        (-0.8, -0.35, 0.36),
        ("#ffb27a", 1.75),
        ("#a8a4d8", "#b08088", 0.62),
        dict(top="#3f4f96", middle="#e8868a", bottom="#ffd9a0", orb=orb("#fff0c8", 820, 420, 70)),
        lamps=0.45,
    )
