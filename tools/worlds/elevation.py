"""Real elevation data and smooth noise."""

import numpy as np, os, io, math, urllib.request, concurrent.futures as cf
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter

C = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".work", "tiles", "")
os.makedirs(C, exist_ok=True)


def tile(z, x, y):
    f = f"{C}{z}_{x}_{y}.png"
    if not os.path.exists(f):
        for k in range(4):
            try:
                b = urllib.request.urlopen(
                    f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
                    timeout=30,
                ).read()
                open(f, "wb").write(b)
                break
            except Exception as e:
                if k == 3:
                    return np.zeros((256, 256), np.float32)
    a = np.asarray(Image.open(f).convert("RGB"), np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def merc(lat, lon, z):
    n = 256 * 2**z
    return (lon + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n


class Dem:
    """local metres (x east, y north) around lat0/lon0; levels = [(zoom, radius m)] fine to coarse"""

    def __init__(s, lat0, lon0, levels):
        s.lat0, s.lon0 = lat0, lon0
        s.L = []
        for z, R in levels:
            mpp = 156543.03 * math.cos(math.radians(lat0)) / 2**z
            cx, cy = merc(lat0, lon0, z)
            r = R / mpp
            x0, x1, y0, y1 = (
                int((cx - r) // 256),
                int((cx + r) // 256),
                int((cy - r) // 256),
                int((cy + r) // 256),
            )
            J = [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
            with cf.ThreadPoolExecutor(16) as e:
                T = list(e.map(lambda q: tile(z, *q), J))
            W = x1 - x0 + 1
            A = np.concatenate(
                [np.concatenate(T[i * W : i * W + W], 1) for i in range(y1 - y0 + 1)], 0
            )
            s.L.append((z, R, mpp, A, x0 * 256, y0 * 256))

    def ll(s, lat, lon):
        return (
            np.radians(lon - s.lon0) * 6378137 * math.cos(math.radians(s.lat0)),
            np.radians(lat - s.lat0) * 6378137,
        )

    def __call__(s, x, y, cell=None):
        lon = s.lon0 + np.degrees(x / (6378137 * math.cos(math.radians(s.lat0))))
        lat = s.lat0 + np.degrees(y / 6378137)
        d = np.maximum(abs(x), abs(y))
        out = None
        for z, R, mpp, A, ox, oy in reversed(s.L):
            px, py = merc(lat, lon, z)
            v = map_coordinates(
                A,
                [py - oy - 0.5, px - ox - 0.5],
                order=1 if A.size > 3e7 else 3,
                mode="nearest",
                prefilter=A.size <= 3e7,
            )
            if out is None:
                out = v
            else:
                w = np.clip((R * 0.98 - d) / (R * 0.15), 0, 1)
                out = out * (1 - w) + v * w
        return out


_T = None


def _tex():
    global _T
    if _T is None:
        r = np.random.default_rng(4)
        _T = [
            gaussian_filter(r.standard_normal((1024, 1024)).astype(np.float32), 1.6, mode="wrap")
            for _ in range(3)
        ]
        _T = [t / t.std() for t in _T]
    return _T


def noise(x, y, scale, k=0):
    "smooth noise, feature size ~scale metres, std 1"
    t = _tex()[k % 3]
    f = 5 / scale
    a = 0.6 * k + 0.3
    u = x * math.cos(a) - y * math.sin(a) + k * 917.3
    v = x * math.sin(a) + y * math.cos(a) + k * 331.7
    return map_coordinates(t, [v * f, u * f], order=1, mode="grid-wrap")


def fbm(x, y, scale, octs, cell=None, gain=0.5, ridged=False):
    o = 0
    a = 1
    for i in range(octs):
        sc = scale / 2**i
        n = noise(x, y, sc, i)
        if ridged:
            n = 1 - 1.6 * np.abs(n)
        w = 1 if cell is None else np.clip(sc / (cell * 2.5) - 0.6, 0, 1)
        o = o + a * n * w
        a *= gain
    return o
