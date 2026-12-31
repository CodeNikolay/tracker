"""Rock camp of the floating island: a wide ledge beside the trail instead of a pillar under the tent."""

from clearings import *
from carved_isles import beyond

LEDGE = [
    (-1.28, -0.66),
    (-1.75, -0.56),
    (-2.2, -0.36),
    (-2.62, -0.1),
    (-3.0, 0.12),
    (-3.5, 0.02),
    (-3.82, -0.48),
    (-3.66, -1.08),
    (-3.12, -1.46),
    (-2.42, -1.56),
    (-1.78, -1.36),
    (-1.32, -1.04),
]
HEIGHT = 2.3


def rock_camp(s, seed=6):
    r = np.random.default_rng(seed)
    g = s.g2
    A = math.radians
    s.C.update(bk="#6b4630", bk2="#5d3c29", ce="#d9a86c", pl="#a87850", me="#c9a45a")
    s.tent(-3.02, -0.55, 0.72, A(38), z=HEIGHT, fire=False)
    X, Y = -2.2, -0.93
    s.fire(X, Y, 0.72, z=HEIGHT)
    for a, d, l, t in ((-98, 0.47, 0.66, -4), (-8, 0.5, 0.5, 78)):
        x, y = X + d * math.cos(A(a)), Y + d * math.sin(A(a))
        f = Frame(s, x, y, HEIGHT - 0.015, A(t))
        f.log((-l / 2, 0, 0.075), (l / 2, 0, 0.075), 0.088, "bk" if a > -50 else "bk2", n=8)
    # stones along the edge, larger ones at the corners
    O = np.array(LEDGE)
    L = np.r_[0, np.cumsum(np.hypot(*(np.roll(O, -1, 0) - O).T))]
    C = np.vstack([O, O[:1]])
    m = O.mean(0)
    for t in np.arange(0, L[-1], 0.17):
        p = np.array([np.interp(t, L, C[:, i]) for i in (0, 1)])
        if np.hypot(*(s.p - p).T).min() < 0.52 or p[0] > -1.5 or r.random() < 0.16:
            continue
        p = p + (m - p) / np.hypot(*(m - p)) * r.uniform(0.02, 0.09)
        R = r.uniform(0.05, 0.12)
        s.ball(*p, HEIGHT + R * 0.35, R, ("ro", "ro2", "ro3")[int(r.integers(3))], 0, 0.85)
    # boulders at the foot of the ledge
    for x, y, R in (
        (-3.5, -1.75, 0.2),
        (-2.75, -1.98, 0.24),
        (-2.35, -1.92, 0.13),
        (-3.98, -1.0, 0.17),
        (-1.95, -1.72, 0.15),
    ):
        z = g(x, y)
        s.ball(x, y, z + R * 0.3, R, ("ro", "ro2", "ro3")[int(r.integers(3))], 0, 0.8)
    # telescope for the clear nights
    x, y = -3.36, -1.06
    top = np.array([x, y, HEIGHT + 0.36])
    for a in (80, 200, 320):
        s.beam(
            (x + 0.13 * math.cos(A(a)), y + 0.13 * math.sin(A(a)), HEIGHT), tuple(top), 0.022, "bk2"
        )
    d = np.array([-0.32, -0.62, 0.55])
    d /= np.linalg.norm(d)
    f = Frame(s, 0, 0, 0)
    f.log(
        tuple(top - d * 0.16 + [0, 0, 0.03]),
        tuple(top + d * 0.13 + [0, 0, 0.03]),
        0.038,
        "me",
        "dk",
        8,
    )
    f.log(
        tuple(top + d * 0.13 + [0, 0, 0.03]),
        tuple(top + d * 0.27 + [0, 0, 0.03]),
        0.05,
        "wh",
        "li",
        8,
    )
    # fire wood, box and lantern
    f = Frame(s, -2.55, -0.4, HEIGHT, A(30))
    for j, n in enumerate((3, 2, 1)):
        [
            f.log(
                (-0.14, (i - (n - 1) / 2) * 0.08, 0.04 + j * 0.07),
                (0.14, (i - (n - 1) / 2) * 0.08, 0.04 + j * 0.07),
                0.039,
                ("bk", "pl")[(i + j) % 2],
                n=6,
            )
            for i in range(n)
        ]
    f = Frame(s, -2.42, -1.28, HEIGHT, A(-20))
    s.lantern(-1.5, -0.92, 0.42, z=HEIGHT, p=4)
    # small trees on and below the ledge keep it part of the wood
    for x, y, q in ((-3.52, -0.12, 0.5), (-3.2, -1.88, 0.62), (-1.12, -1.42, 0.5)):
        s.pine(x, y, g(x, y) - 0.04, q, r)
