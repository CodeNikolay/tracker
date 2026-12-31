"""Moving things against the fixed model, and the trail against the ground."""

import isles, sys
from isles import *
from scipy.spatial import cKDTree as K


def done(s, name, *a, **k):
    Q = np.array(s.q)
    pt = np.array(s.pt)
    ok = np.isfinite(Q).all((1, 2))
    F = Q[ok & (pt == 0)]
    u = np.random.default_rng(0).dirichlet((1, 1, 1), 12)
    V = np.concatenate(
        [
            np.einsum("ij,kjl->kil", u, F[:, [0, 1, 2]]).reshape(-1, 3),
            np.einsum("ij,kjl->kil", u, F[:, [0, 2, 3]]).reshape(-1, 3),
        ]
    )
    T = K(V)
    for m in s.motions:
        if m["motion"] == "fly" and "wing" not in m:
            t = np.linspace(0, 6.283, 300)
            c = m["center"]
            P = np.c_[
                c[0] + m["radii"][0] * np.cos(t),
                c[1] + m["radii"][1] * np.sin(t),
                np.full(300, c[2]),
            ]
            d = T.query(P)[0].min()
            if d < 0.6:
                print(name, "bird close", m["at"], round(d, 2))
    for i in range(len(s.motions)):
        m = s.motions[i]
        if m["motion"] == "float" and abs(m["at"][2]) < 6:
            W = Q[ok & (pt == i + 1)].reshape(-1, 3)
            d = T.query(W)[0].min()
            if d < 0.5 and "height" in m and m["height"] > 0.1:
                print(name, "float close", m["at"], round(d, 2))
    if not hasattr(s, "solid"):
        return
    # height of the ground at the trail; anything above the walking level blocks it
    R = s.route
    hit = []
    from embreex.rtcore_scene import EmbreeScene
    from embreex.mesh_construction import TriangleMesh

    W = EmbreeScene()
    TriangleMesh(W, np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]).astype(np.float32))
    up = W.run(
        (R + [0, 0, -0.02]).astype(np.float32),
        np.tile([0, 0, 1], (len(R), 1)).astype(np.float32),
        query="DISTANCE",
    )
    dn = W.run(
        (R + [0, 0, 0.03]).astype(np.float32),
        np.tile([0, 0, -1], (len(R), 1)).astype(np.float32),
        query="DISTANCE",
    )
    b = np.flatnonzero(up < 0.8)
    f = np.flatnonzero(dn > 0.3)
    sd = np.zeros(len(R))
    for q in (-1, 1):
        D = np.c_[s.nm * q, np.zeros(len(R))]
        sd = np.maximum(
            sd,
            W.run((R + [0, 0, 0.12]).astype(np.float32), D.astype(np.float32), query="DISTANCE")
            < 0.13,
        )
    show = lambda i: [tuple(np.round(R[a], 1)) for a, z in s.runs(np.isin(np.arange(len(R)), i))]
    print(name, "blocked above:", show(b), "floats:", show(f), "narrow:", show(np.flatnonzero(sd)))


Low.done = done
for k in sys.argv[1:] or ("night", "sakura", "autumn", "lights", "frost", "crystal"):
    getattr(isles, k)()
