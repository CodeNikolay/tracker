"""Ground of the winter world: the mountain in one piece, a spur with the lodge and an open valley for the lake."""

from block_trails import *

LAKE = (77.6, 20.6, 9.6, 6.9)


def smoother(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def place(Z, x, y, w, d, pad=1, z=None, gentle=1.15):
    "level place for a house. The slope around it adapts softly, a mountain further away stays as it is"
    z = int(np.median(Z[y : y + d, x : x + w])) if z is None else z
    q = np.hypot(
        np.maximum(np.maximum(x - pad - I, I - (x + w + pad - 1)), 0),
        np.maximum(np.maximum(y - pad - J, J - (y + d + pad - 1)), 0),
    )
    reach = gentle * q + 0.16 * q * q
    return np.clip(Z, z - reach, z + reach), z


def ground():
    d = Dem(45.9764, 7.6586, [(13, 9000)])
    X, Y = UX * 3300, UY * 3300
    R = d(X, Y)
    lo = np.percentile(R, 3)
    H = np.clip((R - lo) / (R.max() - lo), 0, 1) ** 1.15 * 58 + 4
    rough = fbm(UX * 3000, UY * 3000, 1500, 3)
    # the ridge towards the south east ends as a spur above the valley
    lx, ly, a, b = LAKE
    lk = ((I - lx) / a) ** 2 + ((J - ly) / b) ** 2 + 0.13 * fbm(UX * 3000, UY * 3000, 900, 3)
    e = np.hypot((I - 79) / 24.0, (J - 20) / 17.5)
    w = 1 - smoother((e - 0.62) / 0.55)
    # a second fade along the front edge keeps the valley open towards the viewer
    w = np.maximum(w, (1 - smoother((J - 8 - 0.0 * I) / 13.0)) * smoother((I - 52) / 14.0))
    floor = 13.4 + 0.13 * np.maximum(0, np.hypot(I - lx, (J - ly) * 1.2) - 13) + 1.1 * rough
    # a broader summit with room for a trail
    r = np.hypot(I - 44.5, (J - 46.5))
    turnpoint = np.arctan2(J - 46.5, I - 44.5)
    cone = 60.5 - 1.82 * r - 0.018 * r * r + 1.1 * np.cos(3 * turnpoint + 0.6)
    H = np.where(r < 15, np.maximum(H, cone), H)
    H = np.where(r < 17, gaussian_filter(H, 0.7), H)
    # the mountain on the left has its own summit and comes down to the edge instead of being cut off there
    fade = smoother((I + 1.5) / 15.0)
    H = np.where(I < 15, 14 + (H - 14) * np.where(H > 14, fade, 1), H)
    r = np.hypot(I - 13.5, (J - 38.5) * 1.04)
    H = np.where(
        r < 16,
        np.maximum(
            H, 45 - 1.95 * r - 0.02 * r * r + 1.3 * np.cos(3 * np.arctan2(J - 38.5, I - 13.5) + 2)
        ),
        H,
    )
    Z = H * (1 - w) + floor * w + 1.1 * rough * (1 - w)
    wl = 13
    Z = np.where(lk < 1.55, wl, Z)
    near = smoother((lk - 1.55) / 3.4)
    Z = np.where((lk >= 1.55) & (lk < 4.95), wl + (Z - wl) * near, Z)
    soft = gaussian_filter(Z, 2.1)
    k = np.clip((6.5 - lk) / 2.5, 0, 1) * np.clip((lk - 1.5) / 0.6, 0, 1)
    Z = Z * (1 - k) + soft * k
    return Z, lk, wl
