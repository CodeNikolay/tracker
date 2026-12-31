"""Smooth curves through points."""

import numpy as np


def smooth(pts, n=14):
    p = np.array(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    o = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1 : i + 3]
        # centripetal, so hairpins stay round and do not overshoot
        t0 = 0
        t1 = t0 + np.hypot(*(b - a)) ** 0.5 + 1e-6
        t2 = t1 + np.hypot(*(c - b)) ** 0.5 + 1e-6
        t3 = t2 + np.hypot(*(d - c)) ** 0.5 + 1e-6
        for t in np.linspace(t1, t2, n, endpoint=False):
            A1 = (t1 - t) / (t1 - t0) * a + (t - t0) / (t1 - t0) * b
            A2 = (t2 - t) / (t2 - t1) * b + (t - t1) / (t2 - t1) * c
            A3 = (t3 - t) / (t3 - t2) * c + (t - t2) / (t3 - t2) * d
            B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2
            B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3
            o.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    o.append(p[-2])
    return np.array(o)


def cum(p):
    return np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
