"""The block worlds with trails that belong to the ground. Everything else is taken over from first_block_worlds."""

import sys
from block_trails import *
import winter_ground

PATHS = dict(
    h1="#a88459",
    h2="#9b774d",
    h3="#b49068",
    q1="#a59c91",
    q2="#968d84",
    q3="#b3aa9d",
    k1="#918a82",
    k2="#7f7973",
    k3="#a19990",
)


def zoned(*zones):
    "colours of the trail by height: (up to height, colours), the last one without a limit"

    def road(i, j, v, r):
        for top, ks in zones:
            if top is None or v + r.normal() * 0.8 < top:
                return ks[int(r.integers(len(ks)))]

    return road


def niche_tent(v, x, y, c, fx, fy, k=3):
    "tent whose fire burns beside it"
    z = int(v.Z[y + 1, x + 1])
    for q in range(k):
        for a in range(q, 2 * k - 1 - q):
            for b in range(4):
                v.box(
                    x + a,
                    y + b,
                    z + q,
                    z + q + 1,
                    "dk" if b == 0 and a == k - 1 and q < k - 1 else c,
                )
    v.fire(fx, fy)


def logs(v, x, y, L, along="x", c="tr"):
    "trunk to sit on"
    z = int(v.Z[int(y), int(x)])
    if along == "x":
        v.part(x, y, z, x + L, y + 0.55, z + 0.5, c)
        v.part(x - 0.04, y + 0.06, z + 0.06, x + 0.02, y + 0.49, z + 0.44, "wd")
        v.part(x + L - 0.02, y + 0.06, z + 0.06, x + L + 0.04, y + 0.49, z + 0.44, "wd")
    else:
        v.part(x, y, z, x + 0.55, y + L, z + 0.5, c)
        v.part(x + 0.06, y - 0.04, z + 0.06, x + 0.49, y + 0.02, z + 0.44, "wd")
        v.part(x + 0.06, y + L - 0.02, z + 0.06, x + 0.49, y + L + 0.04, z + 0.44, "wd")


def world():
    old = remember("world")
    d = Dem(-39.2968, 174.0634, [(12, 14000)])
    X, Y = UX * 5600, UY * 5600
    Z = d(X, Y)
    Z = (Z - Z.min()) / (Z.max() - Z.min())
    Z = np.floor(Z**0.85 * 56 + 3 + 0.8 * fbm(X, Y, 2500, 3)).astype(int)
    lk = ((I - 20) / 11.0) ** 2 + ((J - 30) / 8.0) ** 2 + 0.15 * fbm(X, Y, 1500, 3)
    wl = int(np.median(Z[lk < 1.1])) - 1
    lake = lk < 1
    Z = np.where(lake, wl - 1, np.where(lk < 1.7, np.maximum(Z, wl), Z))
    v = Vox4(
        Z,
        dict(
            PATHS,
            g1="#7fb04a",
            g2="#6a9e40",
            g3="#92bf5a",
            l1="#2f7a45",
            l2="#3b8f4f",
            l3="#256538",
            au="#e58b3a",
            x1="#93a052",
            x2="#9c9455",
            t1="#d5dce9",
            t2="#c4cddd",
        ),
        old,
    )
    T = np.unravel_index(v.Z.argmax(), v.Z.shape)
    T = (int(T[1]), int(T[0]))
    v.flat(68, 8, 6, 5)
    v.flat(33, 20, 5, 4)
    v.flat(66, 33, 4, 4)
    v.flat(76, 16, 8, 7)
    v.flat(70, 70, 5, 4)
    v.flat(22, 66, 5, 4)
    v.occ[12:26, 14:28] |= lk[12:26, 14:28] < 1.5
    c = (T[0] + 0.5, T[1] + 0.5)
    up = turn(v.Z, c, -22, -22 - 600, 25, 53.5, k=1.05, rmin=2.6)
    camp = min(up, key=lambda q: abs(q[0] - 47.5) + (q[1] > 40) * 99 + (q[1] < 22) * 99)
    print("camp", camp, "start", up[0])
    v.trail(
        [
            (72.5, 6.4),
            (68.5, 5.6),
            (64, 7.5),
            (59.5, 11),
            (54, 13.2),
            (47, 14.4),
            (41.5, 16.4),
            (37.5, 17.7),
            (41, 19.6),
            (45, 21.6),
            (50.5, 22.2),
            (56.5, 23),
            (61.5, 25.4),
            (65.2, 28.6),
            (68.6, 30.2),
            (71.6, 32.8),
            (71.6, 36.8),
            (68.2, 39.6),
        ]
        + up
        + [(c[0] + 0.1, c[1] + 0.1, 56)],
        avoid=lk < 1.05,
        pads=[(47.5, camp[1] + 4.2, 6.2, 3.6, round(camp[2])), (*c, 0.8, 0.8, 56, 1)],
        meadow=28,
        keep=[(67, 7, 8, 7), (32, 19, 7, 6), (65, 32, 6, 6)],
    )
    sn = 41 + 2 * fbm(X, Y, 1500, 3)
    r = v.r

    def top(i, j, z):
        hh = z + v.r.normal() * 1.3
        return (
            "sd"
            if lk[j, i] < 1.75 and z <= wl + 1
            else (
                "sn"
                if z > sn[j, i]
                else (
                    ("st" if v.r.random() < 0.6 else "s2")
                    if hh > 29
                    else v.r.choice(["g1", "g2", "g3"])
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
        road=lambda i, j, q, r: zoned(
            (28, ("h1", "h2", "h3", "h1")),
            (sn[j, i], ("q1", "q2", "q3")),
            (None, ("t1", "t2", "q3")),
        )(i, j, q, r),
        riser=("wo", "tr"),
        wall=lambda z: ("k1", "k2", "k3") if 25 < z < 41 else None,
        mix=lambda z: ("x1", "x2") if z < 28 else None,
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
    cx, cy = 46, int(camp[1] + 3.4)
    v.house(68, 8, 6, 5)
    v.house(33, 20, 5, 4, 3, "wh", "bl")
    v.house(70, 70, 5, 4, 3, "wh", "rd")
    v.house(22, 66, 5, 4, 3, "wd", "bl")
    v.tower(66, 33, 7)
    niche_tent(v, cx - 2, cy, "or_", cx + 5, cy + 1)
    v.cross(*T)
    v.boat(17, 29, wl, "bl")
    [v.lantern(x, y) for x, y in ((60, 13), (44, 20), (56, 27))]
    v.rail(drop=4, where=lambda x, y, z: z > 26)
    v.edge(0.16, ("k1", "k2", "k3"), where=lambda x, y, z: 24 < z < 40)
    v.edge(0.2, ("g3", "l2", "g1"), (0.18, 0.34), where=lambda x, y, z: z < 27)
    v.smoke(4)
    v.flock(62, 4)
    v.done(
        "block-world",
        [
            ("Farmhouse",),
            ("Lake house", 37.5, 18),
            ("Watchtower", 68, 30.5),
            ("Rock camp", camp[0], camp[1]),
            ("Summit cross",),
        ],
        *DAY,
        ("#bcd8f5", "#a8a890", 0.8),
        K
    )


def mesa():
    old = remember("mesa")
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
    v = Vox4(
        np.floor(Z),
        dict(
            PATHS,
            h1="#f3d3a0",
            h2="#ecc78f",
            h3="#f8dfb4",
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
        old,
    )
    T = (42, 57)
    v.Z[53:61, 38:47] = v.Z[57, 42]
    for a in ((44, 5, 6, 5), (60, 12, 6, 4), (24, 31, 5, 4), (56, 36, 4, 4), (14, 72, 6, 5)):
        v.flat(*a)
    c = (42.4, 56.0)
    up = turn(v.Z, c, -32, -32 - 445, 17.6, 48.6, rmin=6.2, inwards=0.9, smoothing=1.6)
    print("start", up[0], "end", up[-1], "top", v.Z[57, 42])
    v.trail(
        [
            (49.6, 3.6),
            (53.5, 6.2),
            (58, 9),
            (62.6, 10.2),
            (59, 12.8),
            (55, 16.6),
            (47.5, 20),
            (39.5, 22.6),
            (32.5, 25.2),
            (28, 28.4),
            (31.6, 31),
            (37, 32.4),
            (44, 32.2),
            (50.5, 32.4),
            (55.6, 33),
            (59.6, 33.2),
            (62.9, 35.4),
            (63.6, 39),
            (62.2, 42.2),
        ]
        + up
        + [(c[0] - 0.5, c[1] - 2.6, float(v.Z[57, 42])), (*c, float(v.Z[57, 42]))],
        avoid=lk < 1.2,
        up=9,
        down=5,
        meadow=10,
        cut=0.35,
        keep=[(59, 11, 8, 6), (23, 30, 7, 6), (55, 35, 6, 6)],
    )
    r = v.r
    band = lambda i, j, k, z: ["b1", "b2", "b3", "b1", "b4", "b1", "b2"][k % 7] if k > 4 else "b2"
    v.ground(
        lambda i, j, z: (
            "l2"
            if lk[j, i] < 1.7 and z <= 7
            else v.r.choice(["a1", "a2", "a3"]) if z < 14 else v.r.choice(["b3", "b4", "a3"])
        ),
        band,
        lake,
        6,
        road=("h1", "h2", "h3", "h1"),
        riser=lambda i, j, q, r: ("b3", "b1")[int(r.integers(2))],
        wall=lambda z: ("b1", "b2", "b3") if z > 12 else None,
        mix=lambda z: ("a3", "a1") if z < 14 else None,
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
    v.rail(drop=5, every=3.6, where=lambda x, y, z: z > 19)
    v.edge(0.14, ("b2", "b1", "b3"), (0.25, 0.6))
    v.edge(0.05, ("l1", "a2"), (0.2, 0.35), where=lambda x, y, z: z < 16)
    v.smoke(3)
    v.flock(60, 2, 24, "dk", 40)
    v.S.emit("dust", low=(0, 0, 8), high=(92, 92, 34), count=90, color="#ffe2b0")
    v.done(
        "block-desert",
        [
            ("Caravan camp",),
            ("Oasis inn", 62.6, 10.2),
            ("Cliff dwelling", 28, 28.4),
            ("Wooden lookout", 59.6, 33.2),
            ("Mesa flag",),
        ],
        (-0.7, -0.45, 0.66),
        ("#ffe6c4", 1.55),
        ("#ffd9b8", "#e0a080", 0.62),
        dict(top="#4fa9d0", bottom="#ffe0b0", orb=orb("#fff3cf", 900, 190, 60)),
    )


def isle():
    old = remember("isle")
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
    with np.errstate(invalid="ignore"):
        Z = np.where(cr < 0.075, Z - 9 * (1 - cr / 0.075) ** 0.5, Z)
    wl = 5
    r5 = np.hypot(UX - 0.78, UY + 0.72) + 0.04 * f
    Z = np.maximum(Z, 1 + 7 * np.clip((0.17 - r5) / 0.1, 0, 1))
    Z = np.floor(np.clip(Z, 1, 99))
    v = Vox4(
        Z,
        dict(
            PATHS,
            h1="#f0dba4",
            h2="#e6cd92",
            h3="#f5e4b6",
            e1="#b78d5e",
            e2="#a87e51",
            e3="#c39a6b",
            s1="#94858c",
            s2_="#85767e",
            s3="#a3949a",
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
            bo="#8a5c38",
            b2="#7a5030",
        ),
        old,
    )
    T = max(
        ((i, j) for i in range(40, 58) for j in range(44, 64)),
        key=lambda t: v.Z[t[1], t[0]] - abs(t[0] - 46) * 0.2 - abs(t[1] - 53) * 0.3,
    )
    for a in ((60, 20, 5, 4), (30, 24, 6, 5), (63, 40, 4, 4), (38, 33, 5, 5), (30, 76, 5, 4)):
        v.flat(*a)
    sea = v.Z < wl
    lava = np.zeros((n, n), bool)
    r = old["s"].old_r if hasattr(old["s"], "old_r") else None
    for (i, j, k), c in old["cells"].items():
        if c == "la" and k == old["Z"][j, i] - 1:
            lava[j, i] = True
    c = (45.1, 56.9)
    top = 48.0
    up = turn(v.Z, c, -24, -24 - 335, 15.5, 43.0, rmin=6.9, inwards=0.4)
    up += [
        (c[0] + r_ * math.cos(math.radians(a_)), c[1] + r_ * math.sin(math.radians(a_)), z_)
        for a_, r_, z_ in ((-14, 6.6, 44.2), (-29, 6.1, 45.3), (-44, 5.5, 46.4), (-57, 4.9, 47.4))
    ]
    print("start", up[0], "end", up[-1], "T", T, v.Z[T[1], T[0]])
    v.trail(
        [
            (51, 14.3),
            (53.2, 17),
            (56, 20.2),
            (56.2, 24),
            (52.4, 25.8),
            (46.5, 24.4),
            (41, 21.8),
            (37.6, 22.2),
            (38.2, 26.2),
            (40.4, 28.6),
            (44.4, 29.8),
            (50.5, 31.8),
            (56.5, 35),
            (61, 37.8),
            (65.5, 38.4),
            (69.2, 40.8),
            (68.8, 44.6),
        ]
        + up
        + [(T[0] + 0.7, T[1] + 0.1, 48)],
        avoid=sea,
        up=7,
        down=3.2,
        meadow=29,
        still=cr < 0.078,
        keep=[(59, 19, 7, 6), (29, 23, 8, 7), (62, 39, 6, 6), (37, 32, 7, 7)],
    )
    lava &= v.Z > 14

    def road(i, j, q, r):
        return (
            ("bo", "b2")[(i + j) % 2]
            if lava[j, i]
            else zoned(
                (8.5, ("h1", "h2", "h3")), (29, ("e1", "e2", "e3")), (None, ("s1", "s2_", "s3"))
            )(i, j, q, r)
        )

    v.ground(
        lambda i, j, z: (
            "la"
            if cr[j, i] < 0.06 or lava[j, i]
            else (
                "sd"
                if z <= wl + 1
                else (
                    ("ro" if v.r.random() < 0.6 else "r2")
                    if z + v.r.normal() * 1.5 > 30
                    else v.r.choice(["g1", "g2", "g3"])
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
        road=road,
        riser=lambda i, j, q, r: "b2" if q < 30 or lava[j, i] else "r2",
        wall=lambda z: ("ro", "r2") if z > 26 else None,
        mix=lambda z: None if z > 27 else ("h2", "g3") if z <= 7 else ("e2", "g2"),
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
    v.rail(drop=4, where=lambda x, y, z: z > 24)
    v.edge(0.15, ("ro", "r2", "s3"), (0.25, 0.6), where=lambda x, y, z: z > 25)
    v.edge(0.22, ("l3", "g3", "l2"), (0.2, 0.42), where=lambda x, y, z: 7 < z < 26)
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
            ("Jungle lodge", 37.4, 22.4),
            ("Bay camp", 44.4, 29.8),
            ("Palm lookout", 65.5, 38.4),
            ("Crater rim",),
        ],
        (-0.7, -0.5, 0.7),
        ("#fff3dc", 1.55),
        ("#c4ecff", "#a0c8c0", 0.72),
        dict(top="#6fcff0", bottom="#fff0d0", clouds=True),
        lamps=0.3,
    )


def mush():
    old = remember("mush")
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
    v = Vox4(
        np.floor(Z),
        dict(
            h1="#a596cb",
            h2="#9787bd",
            h3="#b3a4d6",
            k1="#6a6096",
            k2="#5c5387",
            ks="#544a7c",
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
        old,
    )
    v.glow.update(gl=1.7, g5=1.3)
    T = np.unravel_index(v.Z.argmax(), v.Z.shape)
    T = (int(T[1]), int(T[0]))
    zt = v.level(T[0] - 4, T[1] - 3, 9, 9, 1)
    v.flat(62, 10, 6, 5)
    v.flat(40, 30, 5, 5)
    v.flat(70, 38, 6, 5)
    v.flat(44, 58, 5, 5)
    v.flat(12, 40, 5, 4)
    print("T", T, zt, "tent level", v.Z[60, 46])
    q = (T[0] + 0.5, T[1] + 1.5)
    up = turn(v.Z, q, -12, -12 - 300, 14.5, float(zt), rmin=7.2, inwards=0.5)
    print("start", up[0], "end", up[-1])
    v.trail(
        [
            (66.4, 7.8),
            (61.5, 7.4),
            (57, 10.5),
            (55.4, 15.4),
            (51.5, 20.4),
            (47, 24.4),
            (43.6, 27.6),
            (47.6, 29.2),
            (53, 32),
            (60, 34),
            (67, 35),
            (74.4, 35.8),
            (79, 38.6),
            (80, 43.8),
            (78, 48.6),
        ]
        + up
        + [
            (T[0] + 5.4, T[1] + 3.2, float(zt)),
            (T[0] + 4, T[1] - 2.2, float(zt)),
            (T[0] + 0.6, T[1] - 2.8, float(zt)),
        ],
        avoid=near,
        up=3,
        down=3,
        meadow=40,
        keep=[(61, 9, 8, 7), (39, 29, 7, 7), (69, 37, 8, 7)],
    )
    r = v.r
    v.ground(
        lambda i, j, z: "gl" if v.r.random() < 0.006 else v.r.choice(["g1", "g2", "g3"]),
        lambda i, j, k, z: (
            "di"
            if k > z - 2 and z < 26
            else "gl" if v.r.random() < 0.006 else "ro" if (k // 3) % 2 else "r2"
        ),
        wm,
        wl,
        road=("h1", "h2", "h3", "h1"),
        riser="ks",
        wall=None,
        mix=("g3", "k2"),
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
            if v.r.random() < 0.3
            else dict(cs=["l1", "l2"], kind="pine")
        ),
    )
    v.tufts(lambda i, j, z: 0.12 if not near[j, i] else 0, ["gl", "g3", "g5", "l2"])
    for x, y in ((58, 9), (52, 18), (46, 30), (66, 34), (76, 50), (64, 64), (44, 62), (58, 72)):
        v.lantern(x, y, 2, "ro", 14)
    for k in range(-6, 7):
        z = wl + 0.6 + 1.6 * math.cos(k / 6 * 1.5)
        v.part(c[40, 0] + k, 39, z - 0.3, c[40, 0] + k + 1, 41, z, "wd")
    v.edge(0.1, ("gl", "g5", "gl"), (0.16, 0.3))
    v.edge(0.16, ("k1", "k2", "ro"), (0.22, 0.5))
    v.edge(0.16, ("g3", "l2"), (0.2, 0.4))
    v.smoke(3)
    v.S.emit("spores", low=(2, 2, 8), high=(90, 90, 34), count=170, color="#ffe08a")
    v.done(
        "block-mushrooms",
        [
            ("Moss cottage",),
            ("Mushroom inn", 43.6, 27.6),
            ("Blue lodge", 74.4, 35.8),
            ("Glow camp", T[0] + 5, T[1] + 5.0),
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


def temple():
    old = remember("temple")
    X, Y = UX * 3000, UY * 3000
    f = fbm(X, Y, 1500, 4)
    h = np.hypot((UX + 0.1) * 0.95, UY - 0.3)
    Z = 7 + 1.2 * f + 34 * np.exp(-((h / 0.42) ** 1.7))
    Z += 9 * np.exp(-((np.hypot(UX - 0.75, UY - 0.7) / 0.25) ** 2)) + 8 * np.exp(
        -((np.hypot(UX + 0.85, UY + 0.1) / 0.2) ** 2)
    )
    Z = np.where(Z > 10, np.floor(Z / 4) * 4 + np.clip((Z % 4) * 1.2, 0, 3.99) * 0.55, Z)
    lk = ((I - 28) / 13.0) ** 2 + ((J - 20) / 8.0) ** 2 + 0.14 * fbm(X, Y, 900, 3)
    Z = np.where(lk < 1.7, 7, Z)
    lake = lk < 1
    Z = np.where(lake, 5, Z)
    wl = 7
    v = Vox4(
        np.floor(Z),
        dict(
            PATHS,
            h1="#d3cabc",
            h2="#c5bbac",
            h3="#dfd7ca",
            k1="#a8a096",
            k2="#978f86",
            k3="#b7afa4",
            ks="#a39a8e",
            x1="#8fae66",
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
        old,
    )
    T = np.unravel_index(v.Z.argmax(), v.Z.shape)
    T = (int(T[1]), int(T[0]))
    zt = v.level(T[0] - 4, T[1] - 4, 9, 9, 1)
    v.flat(60, 14, 7, 5)
    v.flat(20, 42, 5, 5)
    v.flat(66, 44, 6, 5)
    v.flat(76, 8, 5, 4)
    v.flat(12, 78, 6, 5)
    print("T", T, zt)
    c = (T[0] + 0.5, T[1] + 0.5)
    up = turn(v.Z, c, -161, -161 - 277, 14.6, float(zt) - 3.6, rmin=8.6, inwards=0.5)
    print("start", up[0], "end", up[-1])
    v.trail(
        [
            (52.5, 3.6),
            (52.5, 10.4),
            (50.6, 14.6),
            (46.6, 18.6),
            (44.6, 23.6),
            (46.4, 28),
            (52, 31),
            (59, 33.4),
            (66, 35),
            (72, 35.8),
            (74.3, 39),
            (74.4, 44),
            (74.3, 49.6),
            (69.4, 52.8),
            (61.5, 50.8),
            (56, 46.6),
            (50.4, 42.4),
            (43.5, 39.6),
            (36.5, 38.4),
            (29.6, 38),
            (23.4, 38.8),
            (18.6, 40.2),
            (16.3, 43.4),
            (16.3, 47),
            (18.4, 50.6),
        ]
        + up
        + [
            (c[0] + 1.2, T[1] - 9.2, float(zt) - 3.2),
            (c[0], T[1] - 8.2, float(zt) - 3),
            (c[0], T[1] - 5, float(zt)),
        ],
        wide=1.2,
        avoid=lk < 1.05,
        up=3.2,
        down=3.2,
        meadow=12,
        cut=0.4,
        pads=[(c[0], T[1] - 7.8, 2.6, 1.7, zt - 3)],
        keep=[(59, 13, 9, 7), (19, 41, 7, 7), (65, 43, 8, 7), (T[0] - 5, T[1] - 5, 11, 11)],
    )
    r = v.r
    v.ground(
        lambda i, j, z: "sd" if lk[j, i] < 1.5 and z <= 7 else v.r.choice(["g1", "g2", "g3"]),
        lambda i, j, k, z: "di" if k > z - 3 else "ro" if (k // 3) % 2 else "r2",
        lake,
        wl,
        road=("h1", "h2", "h3"),
        riser="ks",
        wall=lambda z: ("k1", "k2", "k3") if z > 11 else None,
        mix=("x1", "g2"),
        sunk=0.1,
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

    def torii(x, y, k=1.0, c="r3", z=None):
        z = int(v.Z[y, x]) if z is None else z
        [
            v.part(x + a, y + 0.2, z - 0.6, x + a + 0.7 * k, y + 0.2 + 0.7 * k, z + 5 * k, c)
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
    torii(16, 45, 0.8)
    torii(T[0], T[1] - 9, 1.0, z=zt - 3)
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
    r = v.r = np.random.default_rng()
    r.bit_generator.state = old["after"][0]
    for j in range(60, 90):  # bamboo grove
        for i in range(62, 90):
            if (
                r.random() < 0.13
                and not old["occ_b"][j, i]
                and not old["path"][j - 1 : j + 2, i - 1 : i + 2].any()
            ):
                z = int(v.Z[j, i])
                H = r.uniform(5, 9)
                b = not v.path[j - 1 : j + 2, i - 1 : i + 2].any() and not v.occ[j, i]
                b and v.part(i + 0.4, j + 0.4, z, i + 0.62, j + 0.62, z + H, "b1")
                for q in (0.6, 0.8, 0.97):
                    x0, y0 = r.uniform(-0.5, 0.4), r.uniform(-0.5, 0.4)
                    b and v.part(
                        i + 0.1 + x0,
                        j + 0.1 + y0,
                        z + H * q,
                        i + 0.9,
                        j + 0.9,
                        z + H * q + 0.5,
                        "b2",
                    )
    v.tufts(lambda i, j, z: 0.16 if lk[j, i] > 1.5 else 0, ["c1", "c2", "g3", "wh"])
    v.edge(0.12, ("k1", "k2", "k3"), (0.25, 0.55), where=lambda x, y, z: z > 12)
    v.edge(0.2, ("c2", "g3", "wh", "c1"), (0.16, 0.32))
    v.S.emit("petals", low=(-2, -2, 2), high=(94, 94, 56), count=230)
    v.smoke(2)
    v.done(
        "block-temple",
        [
            ("Red gate",),
            ("Garden bridge", 44.6, 23.6),
            ("Tea house", 72, 36.2),
            ("Bamboo hut", 23.6, 39.4),
            ("Pagoda",),
        ],
        (-0.65, -0.6, 0.6),
        ("#ffe4c8", 1.45),
        ("#cfdcf8", "#c0b0a8", 0.78),
        dict(top="#8fb8ea", bottom="#ffd9dc", clouds=True, orb=orb("#fff6e0", 700, 180, 58)),
        lamps=0.3,
    )


def harbour():
    old = remember("harbour")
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
    v = Vox4(
        np.floor(np.clip(Z, 1, 60)),
        dict(
            PATHS,
            h1="#bfb4a6",
            h2="#afa496",
            h3="#cdc3b5",
            e1="#c0a578",
            e2="#b1966a",
            e3="#ccb287",
            k1="#9a8f8a",
            k2="#887d79",
            k3="#aba09a",
            ks="#948980",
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
        old,
    )
    quay = v.Z[38:41, 55:69]
    quay[quay < 7] = 7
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
    c = (H[0] + 0.5, H[1] + 0.5)
    zh = float(v.Z[H[1], H[0]])
    up = turn(v.Z, c, 52, 52 - 201, 7.4, zh - 1.5, rmin=7.2, inwards=1.3, smoothing=1.6)
    print(
        "start",
        up[0],
        "end",
        up[-1],
        "light",
        zh,
        "beach",
        [int(v.Z[j, i]) for i, j in ((66, 40), (62, 40), (56, 41), (24, 41), (27, 44))],
    )
    v.trail(
        [
            (67.4, 39.7, 7),
            (62, 39.6, 7),
            (58, 39.7, 7),
            (56.5, 41.6, 7.2),
            (56.5, 45, 8.6),
            (57.4, 48.4, 9.6),
            (60.4, 49.3),
            (66, 49.3),
            (72, 49.2),
            (74.5, 51),
            (74.5, 57),
            (72, 60.2),
            (66, 60.6),
            (60.4, 60.5),
            (58, 63.2),
            (58.4, 68),
            (58.2, 72),
            (54.4, 73.6),
            (48.6, 72.8),
            (44.8, 71.4),
            (42.8, 68),
            (42.7, 64),
            (43.4, 60.6, 17.2),
            (45.4, 58.2, 16.6),
            (44.8, 55.9, 15.6),
            (42, 54.3, 14.1),
            (41, 53, 13.3),
            (42, 51.8, 12.4),
            (44.8, 51.3, 11),
            (45.8, 50, 10.2),
            (44.4, 48.9, 9.2),
            (41, 48.6, 7.4),
            (38, 48.5, 6.1),
            (34.4, 48, 6),
            (31.4, 46.4, 6),
            (28.2, 44.4, 6),
            (26.4, 42.6, 6.4),
        ]
        + up
        + [(H[0] + 0.5, H[1] - 4.2, zh), (H[0] + 0.5, H[1] - 3.4, zh)],
        avoid=v.Z < wl,
        up=3.2,
        down=3.2,
        cut=0.4,
        meadow=None,
        keep=[(x, y - 1, 5, 6) for x, y, _ in ho]
        + [(29, 49, 8, 7), (29, 71, 8, 7), (53, 75, 9, 8), (H[0] - 3, H[1] - 3, 7, 7)],
    )
    r = v.r
    v.ground(
        lambda i, j, z: (
            ("k1", "k3")[(i + j) % 2]
            if 55 <= i < 69 and 38 <= j < 41
            else "sd" if z <= 6 and not v.occ[j, i] else v.r.choice(["g1", "g2", "g3"])
        ),
        lambda i, j, k, z: (
            "sd" if k < 5 and z < 8 else "di" if k > z - 3 else "ro" if (k // 3) % 2 else "r2"
        ),
        sea,
        wl,
        road=lambda i, j, q, r: (
            ("h1", "h2", "h3")[int(r.integers(3))]
            if i > 33 and j > 38
            else ("e1", "e2", "e3")[int(r.integers(3))]
        ),
        riser="ks",
        wall=lambda z: ("k1", "k2", "k3"),
        mix=lambda z: ("g2", "e2") if z > 6 else None,
        sunk=0.1,
    )
    for k, (x, y, q) in enumerate(ho):
        v.house(x, y, 5, 5, 4 + k % 3, q, "rf" if k % 4 else "bl")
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
        y0 = max(j for j in range(45) if old["Z"][j, x0] < 6) + 1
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
    v.rail(drop=4, where=lambda x, y, z: x < 30 and y < 45)
    v.edge(0.14, ("k1", "k2", "ro"), (0.25, 0.6))
    v.edge(0.16, ("g3", "p1", "l2"), (0.18, 0.36), where=lambda x, y, z: z > 6)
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
            ("Painted houses", 74.5, 55),
            ("Old church", 58.2, 72),
            ("Cliff café", 34.4, 48),
            ("Lighthouse",),
        ],
        (-0.8, -0.35, 0.36),
        ("#ffb27a", 1.75),
        ("#a8a4d8", "#b08088", 0.62),
        dict(top="#3f4f96", middle="#e8868a", bottom="#ffd9a0", orb=orb("#fff0c8", 820, 420, 70)),
        lamps=0.45,
    )


def winter():
    old = remember("winter")
    Z, lk, wl = winter_ground.ground()
    lv = {}
    for h in (
        (50, 5, 7, 5),
        (38, 8, 5, 4),
        (33, 24, 7, 5),
        (22, 8, 5, 4),
        (12, 60, 5, 4),
        (62, 33, 5, 4),
    ):
        Z, lv[h[:2]] = winter_ground.place(Z, *h)
    lake = lk < 1
    v = Vox4(
        np.maximum(1, np.floor(Z)),
        dict(
            PATHS,
            h1="#c3ab92",
            h2="#b59c83",
            h3="#d1bca6",
            s1="#a5a9c0",
            s2_="#969bb4",
            s3_="#b4b8cd",
            k1="#8f97b4",
            k2="#7d85a4",
            k3="#a1a8c2",
            x1="#d9d3d6",
            ic="#8fd0ee",
            s3="#dfe9fb",
            ro="#7f88a8",
            r2="#6b7494",
            pi="#2c5a5a",
            p2="#234a50",
            p3="#356a62",
        ),
        old,
    )
    for x, y, w, d_ in (
        (50, 5, 7, 5),
        (38, 8, 5, 4),
        (33, 24, 7, 5),
        (22, 8, 5, 4),
        (12, 60, 5, 4),
        (62, 33, 5, 4),
    ):
        v.occ[y - 2 : y + d_ + 2, x - 2 : x + w + 2] = True
    T = np.unravel_index(v.Z.argmax(), v.Z.shape)
    T = (int(T[1]), int(T[0]))
    c = (T[0] + 0.5, T[1] + 0.5)
    print("summit", T, v.Z.max(), lv)
    up = turn(v.Z, c, -15, -15 - 500, 25, 52.4, k=1.05, rmin=3.4, inwards=0.7, smoothing=2.6)
    print("start", up[0], "end", up[-1])
    v.trail(
        [
            (55.6, 3.2),
            (51, 2.8),
            (46.6, 4.4),
            (45.2, 9),
            (45, 14),
            (42.6, 18.6),
            (38.6, 22),
            (42, 23),
            (45.6, 25),
            (51, 26.4),
            (57, 28),
            (62, 30.2),
            (65.8, 30.8),
            (69.8, 33.2),
            (70.2, 37.6),
            (67.4, 40),
            (63.4, 41),
        ]
        + up
        + [
            (
                c[0] + 2.3 * math.cos(math.radians(-548)),
                c[1] + 2.3 * math.sin(math.radians(-548)),
                54.2,
            )
        ],
        avoid=lk < 1.05,
        up=3.4,
        down=3.2,
        meadow=26,
        cut=0.35,
        pads=[(66.6, 44.6, 5.4, 3.3, 21), (*c, 0.6, 0.6, 57, 1)],
        keep=[(49, 4, 9, 7), (37, 7, 7, 6), (32, 23, 9, 7), (61, 32, 7, 6)],
    )
    gy, gx = np.gradient(v.Z.astype(float))
    st = np.hypot(gx, gy)
    r = v.r
    v.ground(
        lambda i, j, z: (
            "ic"
            if lake[j, i]
            else (
                ("ro" if v.r.random() < 0.6 else "r2")
                if st[j, i] > 3.3 and v.r.random() < 0.62
                else "sn" if v.r.random() < 0.75 else "s3"
            )
        ),
        lambda i, j, k, z: (
            "s3" if k > z - 3 and v.r.random() < 0.35 else "ro" if (k // 3) % 2 else "r2"
        ),
        road=zoned((26, ("h1", "h2", "h3")), (None, ("s1", "s2_", "s3_"))),
        riser=("wo", "tr"),
        wall=lambda z: ("k1", "k2", "k3") if z > 18 else None,
        mix=lambda z: ("x1", "s3") if z < 30 else None,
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
    niche_tent(v, 62, 43, "or_", 69, 44)
    T = np.unravel_index(np.where(v.path, 0, v.Z).argmax(), v.Z.shape)
    v.flag(int(T[1]), int(T[0]))
    # snowman, skaters, lit fir tree
    v.lantern(66, 18, 3, stay=True)
    v.lantern(84, 12, 3)
    v.lantern(80, 29, 3)
    v.lantern(58, 9, 3)
    v.lantern(46, 6, 3)
    z = int(v.Z[6, 62])
    v.part(61.6, 5.6, z, 63, 7, z + 1.2, "sn")
    v.part(61.8, 5.8, z + 1.2, 62.8, 6.8, z + 2, "sn")
    v.part(62, 6, z + 2, 62.6, 6.6, z + 2.6, "sn")
    v.part(62.1, 5.7, z + 2.2, 62.4, 6, z + 2.35, "or_")
    v.part(61.95, 5.95, z + 2.6, 62.65, 6.65, z + 3, "dk")
    for i, (x, y, q) in enumerate(((71, 20, "rd"), (77, 22, "tq"), (74, 24, "yl"))):
        with v.S.anim(
            "skate",
            at=(x + 0.15, y + 0.15, wl),
            center=(77.2 + 0.5 * (i - 1), 20.8, wl),
            radii=(5.6 - 0.9 * i, 3.6 - 0.5 * i),
            seconds=19 + 5 * i,
            phase=i * 2.1,
        ):
            v.part(x, y, wl, x + 0.3, y + 0.3, wl + 0.7, "dk")
            v.part(
                x - 0.1, y - 0.1, wl + 0.7, x + 0.4, y + 0.4, wl + 1.4, q if q != "yl" else "or_"
            )
            v.part(x, y, wl + 1.4, x + 0.3, y + 0.3, wl + 1.8, "pa")
    v.rail(drop=4, where=lambda x, y, z: z > 26)
    v.edge(0.14, ("k1", "k2", "ro"), (0.25, 0.6), where=lambda x, y, z: z > 22)
    v.edge(0.2, ("sn", "s3", "sn"), (0.25, 0.6))
    v.smoke(6)
    v.S.emit("snow", low=(-4, -4, 0), high=(96, 96, 84), count=420)
    v.done(
        "block-winter",
        [
            ("Snowy village",),
            ("Grand hotel", 38.6, 22),
            ("Mountain lodge", 65.8, 30.8),
            ("Ice camp", 67, 40.4),
            ("Summit flag",),
        ],
        (-0.8, -0.25, 0.5),
        ("#ffc9a8", 1.35),
        ("#8fa4e8", "#7f86b8", 0.62),
        dict(top="#25357c", bottom="#f0a9b0", stars=90, orb=orb("#fff0d8", 620, 220, 52, True)),
        lamps=0.5,
    )
