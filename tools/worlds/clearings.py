"""Changes to finished islands that leave everything else exactly as it was."""

from carved_isles import *

LISTS = ("q", "c", "pt", "lamps", "glows", "fires", "particles", "smokes", "motions")


@contextmanager
def dry(s):
    "runs code only for its use of chance and of space: what it builds is taken away again"
    n = [len(getattr(s, k)) for k in LISTS]
    f = dict(s.flick)
    yield
    for k, m in zip(LISTS, n):
        del getattr(s, k)[m:]
    s.flick.clear()
    s.flick.update(f)


Low.dry = dry
_forest = Low.forest


def forest(s, n, maker, lo=0.1, hi=1.9, seed=3, near=0.5, isle=None, margin=0.93):
    "s.clearings: (x, y, radius) or functions of a place; what would grow there is left out, the rest stays where it was"
    C = getattr(s, "clearings", ())

    def m2(X, Y, z, q, r):
        k = [len(getattr(s, a)) for a in LISTS]
        maker(X, Y, z, q, r)
        if any(c(X, Y) if callable(c) else math.hypot(X - c[0], Y - c[1]) < c[2] for c in C):
            for a, b in zip(LISTS, k):
                del getattr(s, a)[b:]
            s.felled = getattr(s, "felled", 0) + 1

    _forest(s, n, m2, lo, hi, seed, near, isle, margin)


Low.forest = forest


class Frame:
    "a place with its own directions: x to the right, y to the back, seen from the front"

    def __init__(f, s, X, Y, z, yaw=0, q=1.0):
        f.s, f.X, f.Y, f.z, f.yaw, f.q = s, X, Y, z, yaw, q
        f.c, f.n = math.cos(yaw), math.sin(yaw)

    def p(f, x, y, z=0):
        x, y, z = x * f.q, y * f.q, z * f.q
        return (f.X + x * f.c - y * f.n, f.Y + x * f.n + y * f.c, f.z + z)

    def d(f, v):
        return np.array([v[0] * f.c - v[1] * f.n, v[0] * f.n + v[1] * f.c, v[2]])

    def box(f, x, y, z, a, b, c, k, bottom=False):
        f.s.bx(
            f.X + x * f.q,
            f.Y + y * f.q,
            f.z + z * f.q,
            a * f.q,
            b * f.q,
            c * f.q,
            k,
            f.yaw,
            (f.X, f.Y),
            bottom,
        )

    def face(f, P, k, out):
        "flat piece that looks towards `out`"
        W = [f.p(*p) for p in P]
        n = np.zeros(3)
        for i in range(1, len(W) - 1):
            n += np.cross(np.subtract(W[i], W[0]), np.subtract(W[i + 1], W[0]))
        if n @ f.d(out) < 0:
            W = W[::-1]
        if len(W) == 3:
            f.s.tri(*W, f.s.m(k))
        elif len(W) == 4:
            f.s.quad(*W, f.s.m(k))
        else:
            f.s.poly(W, k)

    def beam(f, a, b, w, k, h=None):
        f.s.beam(f.p(*a), f.p(*b), w * f.q, k, None if h is None else h * f.q)

    def ball(f, x, y, z, R, k, sub=0, sq=1.0):
        f.s.ball(*f.p(x, y, z), R * f.q, k, sub, sq)

    def cone(f, x, y, z, r1, h, k, n=6, r2=0, o=None):
        f.s.cone(*f.p(x, y, z), r1 * f.q, h * f.q, k, n, r2 * f.q, o)

    def light(f, x, y, z, p=20, c="#ffb45c", size=1.0):
        f.s.light(*f.p(x, y, z), p * f.q**2, c, size * f.q)

    def log(f, a, b, r, k, end="ce", n=8, snow=None):
        "lying trunk with light cut ends"
        A, B = np.array(f.p(*a)), np.array(f.p(*b))
        d = B - A
        d /= np.linalg.norm(d)
        u = np.cross(d, [0, 0, 1.0])
        u /= np.linalg.norm(u)
        v = np.cross(u, d)
        r *= f.q
        S = f.s
        R = lambda C, q=1.0: [
            tuple(C + (u * math.cos(t) + v * math.sin(t)) * r * q)
            for t in np.arange(n) * 2 * math.pi / n + math.pi / n
        ]
        P, Q = R(A), R(B)
        for i in range(n):
            j = (i + 1) % n
            w = [P[i], Q[i], Q[j], P[j]]
            m = np.cross(np.subtract(w[1], w[0]), np.subtract(w[2], w[0]))
            o = np.mean(w, 0) - (A + B) / 2
            o -= d * (o @ d)
            S.quad(*(w if m @ o > 0 else w[::-1]), S.m(k))
        for E, g in ((P, -d), (Q, d)):
            m = np.cross(np.subtract(E[1], E[0]), np.subtract(E[2], E[0]))
            S.poly(E if m @ g > 0 else E[::-1], end)
        if snow:
            # a loose cover on the upper side
            w = 0.72 * r
            h = 0.62 * r
            L = B - A
            C = [A + L * t for t in (0.07, 0.3, 0.55, 0.78, 0.94)]
            W = [(0, 0.0), (0.82, 0.55), (1.0, 0.75), (0.8, 0.6), (0, 0.0)]
            for (C0, (w0, h0)), (C1, (w1, h1)) in zip(zip(C, W), zip(C[1:], W[1:])):
                g = lambda C, q, h: tuple(
                    C + u * w * q + v * (math.sqrt(max(0, 1 - (0.72 * q) ** 2)) * r + h * h_)
                )
                h_ = h
                for q0, q1, e0, e1 in ((-1, 0, 0, 1), (0, 1, 1, 0)):
                    P4 = [
                        g(C0, q0 * w0, e0 * h0),
                        g(C0, q1 * w0, e1 * h0),
                        g(C1, q1 * w1, e1 * h1),
                        g(C1, q0 * w1, e0 * h1),
                    ]
                    m = np.cross(np.subtract(P4[2], P4[0]), np.subtract(P4[3], P4[1]))
                    S.quad(*(P4 if m[2] > 0 else P4[::-1]), S.m(snow))
