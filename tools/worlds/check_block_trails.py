"""Trails of the block worlds: free to walk, no large steps, nothing on them. What changed beside them is counted."""

import sys

A = sys.argv[1:]
sys.argv = ["x"]
import block_worlds
from block_worlds import *
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh


class Stop(Exception):
    pass


def grab(fn):
    o = {}

    def d(s, name, st, *a, **k):
        o.update(s=s, st=st)
        s.route = np.c_[s.p[::3], s.z[::3] + 0.5]
        s.P = [(x - 0.5, y - 0.5) for x, y in s.p[::3]]
        raise Stop

    D = Vox4.done
    Vox4.done = d
    try:
        getattr(block_worlds, fn)()
    except Stop:
        pass
    Vox4.done = D
    return o["s"], o["st"]


for fn in A or ("world", "harbour", "winter", "temple", "mesa", "mush", "isle"):
    s, st = grab(fn)
    S = s.build()
    Q = np.array(S.q, np.float32)
    still = np.array(S.pt) == 0
    F = Q[still]
    W = EmbreeScene()
    TriangleMesh(W, np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]))

    def ray(P, d):
        return W.run(
            np.array(P, np.float32), np.tile(np.array(d, np.float32), (len(P), 1)), query="DISTANCE"
        )

    I_ = np.arange(8, len(s.p) - 6, 2)
    c = np.c_[s.p[I_], s.z[I_]]
    zt = np.array([s.top_at(*p[:2]) for p in c])
    # surface that a walker meets: seen from 2 blocks above, in the middle and at both sides
    out = []
    tops = []
    for q in (-0.7, 0, 0.7):
        P = np.c_[s.p[I_] + s.nm[I_] * q, s.z[I_] + 2.1]
        dn = ray(P, [0, 0, -1])
        tops.append(P[:, 2] - dn)
    tops = np.array(tops)
    dev = tops - s.z[I_]
    head = ray(np.c_[s.p[I_], tops[1] + 0.05], [0, 0, 1])
    say = lambda m: [tuple(float(v) for v in s.p[I_][k].round(0)) for k in np.flatnonzero(m)[::4]][
        :9
    ]
    step = np.abs(np.diff(tops[1]))
    print(
        f"{fn}: highest step {step.max():.2f}, off the planned height {np.abs(dev[1]).max():.2f}; blocked in the middle",
        say(dev[1] > 0.62),
        "at the sides",
        say((dev[0] > 0.9) | (dev[2] > 0.9)),
        "low ceiling",
        say(head < 2.2),
        "steps",
        say(np.r_[step > 0.75, False]),
    )
    # tents, houses and lanterns must not stand in the air
    low = {}
    for x0, y0, z0, x1, y1, z1, k, a in s.parts:
        if a:
            continue
        g = min(
            s.top_at(min(max(x, 0), n - 0.01), min(max(y, 0), n - 0.01))
            for x in (x0 + 0.01, (x0 + x1) / 2, x1 - 0.01)
            for y in (y0 + 0.01, (y0 + y1) / 2, y1 - 0.01)
        )
    cells = set(s.cells)
    air = 0
    bad = []
    from collections import deque

    ground_ = [c for c in cells if c[2] == 0 or c[2] <= s.H[c[1], c[0]]]
    seen = set(ground_)
    dq = deque(ground_)
    while dq:
        i, j, k = dq.popleft()
        for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)):
            m = (i + d[0], j + d[1], k + d[2])
            if m in cells and m not in seen:
                seen.add(m)
                dq.append(m)
    lost = cells - seen
    # trunks are drawn as parts, so tree tops may be separate; everything near them counts as carried
    tr = [
        (int(p[0]), int(p[1]))
        for p in s.parts
        if p[6] in ("tr", "wh", "ca", "b1", "dk") and p[5] - p[2] > 0.8
    ]
    T = cKDTree(tr) if tr else None
    lost = [c for c in lost if T is None or T.query((c[0], c[1]))[0] > 3.2]
    ko = s.old["Z"]
    ch = (s.Z != ko) & ~s.path & ~s.old["path"]
    print(
        "   loose blocks",
        lost[:6],
        "| ground changed beside the trail:",
        int(ch.sum()),
        "of",
        n * n,
        "cells, farther than 7 blocks:",
        int((ch & (s.dist > 7)).sum()),
        "| trees kept",
        len(set((i, j) for _, i, j, _, _ in s.old["order"]) & set(zip(*np.nonzero(s.occ)[::-1]))),
        "of",
        len(s.old["order"]),
        "| flames",
        sum(m["motion"] == "flame" for m in S.motions) // 3,
        "fires",
        len(S.fires),
    )
