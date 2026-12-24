"""Procedural geometry (signed distance fields -> meshes). 1 unit = 10 cm.
Mannequin faces -Y, Z is up, eye line is z = 0. Output: geo.npz"""
import sys
import numpy as np
from skimage.measure import marching_cubes

V = lambda *a: np.array(a, dtype=np.float32)
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def capsule(x, y, z, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    d = b - a
    h = np.clip(((x-a[0])*d[0] + (y-a[1])*d[1] + (z-a[2])*d[2]) / (d @ d), 0, 1)
    return np.sqrt((x-a[0]-h*d[0])**2 + (y-a[1]-h*d[1])**2 + (z-a[2]-h*d[2])**2) - (ra + (rb-ra)*h)
def ellipsoid(x, y, z, c, r):
    px, py, pz = x-c[0], y-c[1], z-c[2]
    k0 = np.sqrt((px/r[0])**2 + (py/r[1])**2 + (pz/r[2])**2)
    k1 = np.sqrt((px/r[0]**2)**2 + (py/r[1]**2)**2 + (pz/r[2]**2)**2)
    return k0 * (k0 - 1) / (k1 + 1e-6)
def rbox(x, y, z, c, h, r):
    q = [np.abs(p-cc) - hh + r for p, cc, hh in zip((x, y, z), c, h)]
    return np.sqrt(sum(np.maximum(i, 0)**2 for i in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r

def mesh(f, lo, hi, vox):
    ax = [np.arange(l, h + vox, vox, dtype=np.float32) for l, h in zip(lo, hi)]
    vol = np.concatenate([f(*np.meshgrid(ax[0][i:i+24], ax[1], ax[2], indexing='ij')).astype(np.float32)
                          for i in range(0, len(ax[0]), 24)])
    v, tri, _, _ = marching_cubes(vol, 0., spacing=(vox,)*3)
    v = v.astype(np.float64) + np.array(lo)
    e = vox * .25
    def grad(v):
        return np.stack([(f(*(v + e*np.eye(3)[i]).T) - f(*(v - e*np.eye(3)[i]).T)) / (2*e) for i in range(3)], 1)
    for _ in range(2):                      # project onto the exact surface
        g = grad(v); s = f(*v.T)[:, None] * g / np.maximum((g*g).sum(1, keepdims=True), .05)
        n = np.linalg.norm(s, axis=1, keepdims=True)
        v -= s * np.minimum(1, .5*vox/np.maximum(n, 1e-9))
    g = grad(v); g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    if (np.cross(b-a, c-a) * g[tri[:, 0]]).sum() < 0: tri = tri[:, ::-1]
    return v, tri, g

# ---------------------------------------------------------------- eyewear
CX = .405
def lens2d(x, z, side):
    u = (x*side - CX); w = z - .10*u + .0
    u = u / (1 + .20*w); A, B, r = .325, .235, .165
    qx, qz = np.abs(u)-A+r, np.abs(w)-B+r
    return np.sqrt(np.maximum(qx, 0)**2 + np.maximum(qz, 0)**2) + np.minimum(np.maximum(qx, qz), 0) - r
def bend(x): return .11 * x**2
def frame(x, y, z):
    l, r = lens2d(x, z, 1), lens2d(x, z, -1)
    t = .058 + .022*np.clip(z/.25, -1, 1)
    d = smin(l - t, r - t, .05)
    br = np.maximum(np.abs(x) - .12, np.abs(z - .085 + .5*x*x) - .042)
    d = smin(d, br, .05)
    ep = np.maximum(np.abs(np.abs(x) - .79) - .055, np.abs(z - .135) - .062)
    d = smin(d, ep, .06)
    d = smax(d, -np.minimum(l, r), .014)
    h, r0 = .05, .02
    a, b = d + r0, np.abs(y - bend(x)) - h + r0
    return np.sqrt(np.maximum(a, 0)**2 + np.maximum(b, 0)**2) + np.minimum(np.maximum(a, b), 0) - r0
def lens_mesh(side, na=160, nr=28):
    th = np.linspace(0, 2*np.pi, na, endpoint=False)
    lo, hi = np.zeros(na), np.full(na, .6)
    for _ in range(40):
        m = (lo+hi)/2; d = lens2d(side*CX + m*np.cos(th), m*np.sin(th), side)
        lo = np.where(d < .006, m, lo); hi = np.where(d < .006, hi, m)
    R = lo; vs, fs = [], []
    for s in (-1, 1):
        o = len(vs)
        def P(rr, k):
            x, z = rr*np.cos(th[k]), rr*np.sin(th[k])
            return (x, bend(x+side*CX)-bend(CX) + .16*(x*x+z*z) - .012 + s*.010, z)
        vs.append(P(0, 0))
        for i in range(1, nr+1):
            for k in range(na): vs.append(P(R[k]*i/nr, k))
        idx = lambda i, k: o + 1 + (i-1)*na + k % na
        for k in range(na):
            q = [(o, idx(1, k), idx(1, k+1))]
            for i in range(1, nr):
                q += [(idx(i, k), idx(i+1, k), idx(i+1, k+1)), (idx(i, k), idx(i+1, k+1), idx(i, k+1))]
            fs += q if s < 0 else [t[::-1] for t in q]
    A, B = 1+(nr-1)*na, 1+nr*na+1+(nr-1)*na
    for k in range(na):
        a, b, c, d = A+k, A+(k+1) % na, B+(k+1) % na, B+k
        fs += [(a, d, c), (a, c, b)]
    return np.array(vs), np.array(fs), None
def tpath(y): q = np.maximum(y-.92, 0); return -.30*q*q - .15*q**3, -.10*np.maximum(y-.55, 0)**2
def temple(x, y, z):                        # +X temple, hinge at origin
    zc, xc = tpath(y)
    s = np.clip(y/1.5, 0, 1); hz = .064 - .034*np.sin(np.pi*np.clip(s*1.25, 0, 1))*.75
    q = [np.abs(x-xc) - .030 + .017, np.abs(y-.735) - .715 + .017, np.abs(z-zc) - hz + .017]
    return (np.sqrt(sum(np.maximum(i, 0)**2 for i in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - .017) * .8
def core(x, y, z):
    zc, xc = tpath(y)
    c = np.maximum(np.maximum(np.abs(x-xc) - .007, np.abs(z-zc) - .013 - .006*np.sin(y*3)), np.abs(y-.70) - .64)
    hinge = np.maximum(np.sqrt((x+.012)**2 + (y+.004)**2) - .020, np.abs(z) - .045)
    hinge = np.maximum(hinge, .006 - np.abs(np.abs(z) - .016))
    return np.minimum(c, hinge)
def badge(x, y, z):                         # raised metal bar on the outer face
    return rbox(x, y, z, (.0305, .235, 0), (.005, .085, .009), .004)

# -------------------------------------------------------------- mannequin
def head(x, y, z):
    d = ellipsoid(x, y, z, (0, .16, .28), (.755, .95, .86))
    j = ellipsoid(x, y, z, (0, .02, -.36), (.655, .74, .72))
    chin = ellipsoid(x, y, z, (0, -.30, -.86), (.36, .36, .30))
    d = smin(smin(d, j, .26), chin, .30)
    d = smax(d, -(y + .755 + .10*np.minimum(z+.15, 0)), .22)          # quiet facial plane, no features
    return smin(d, capsule(x, y, z, V(0, .36, -.8), V(0, .40, -2.5), .42, .46), .14)

def jacket(x, y, z):
    z = z - .34
    ax = np.abs(x)
    d = rbox(x, y, z, (0, .42, -4.1), (1.55, .92, 1.7), .7)
    d = smin(d, capsule(ax, y, z, V(0, .42, -2.62), V(1.72, .42, -2.86), .66, .50), .4)
    d = smin(d, capsule(ax, y, z, V(1.82, .42, -2.9), V(2.25, .32, -5.4), .52, .42), .16)
    d = smin(d, capsule(ax, y, z, V(0, .36, -1.75), V(.95, .40, -2.55), .60, .50), .4)
    fold = .018*np.sin(5.1*x + 3.3*z + 2*np.sin(2.3*z+y)) * np.sin(2.7*z - 2.2*ax + 1.3*np.sin(3*x)) \
         + .012*np.sin(9*z + 5*ax + 2*np.sin(4*y)) * np.clip((ax-1.6)*3, 0, 1)
    d = d + fold * np.clip((-2.3-z)*2, 0, 1)
    rib = np.clip((ax-1.15)*8, 0, 1)*np.clip((1.95-ax)*8, 0, 1)*np.clip((z+3.15)*8, 0, 1)*np.clip((.75-y)*6, 0, 1)*np.clip((y+.35)*6, 0, 1)
    d = d + .016*rib*np.cos(2*np.pi*(ax*.9+z*.45)/.115)
    front = np.clip((.2-y)*6, 0, 1)
    def seam(s, w, dep, m=1.): return dep*np.exp(-(s/w)**2)*m
    d = d + seam(z + 2.72 + .42*(ax-.3), .022, .035, front*np.clip((ax-.42)*20, 0, 1))
    d = d + seam(z + 3.62 - .35*ax, .022, .03, front)
    d = d + seam(ax - 1.52 - .10*(z+3), .024, .04, np.clip((-2.4-z)*5, 0, 1))
    d = d + seam(z + 4.05 + .1*ax, .02, .03, np.clip((ax-1.62)*12, 0, 1))
    # high collar: tapered elliptical shell with a sculpted top line and diagonal closure
    h = np.clip((z+2.35)/1.3, 0, 1.1)
    rx, ry = .90 - .06*h, .92 + .05*h; cy = .30 - .13*h
    rad = np.sqrt((x/rx)**2 + ((y-cy)/ry)**2) + 1e-6
    sh = np.abs((rad-1)*np.sqrt(x*x+(y-cy)**2)/rad) - .062
    a = np.clip((y-cy)/ry, -1, 1)
    slot = x - .30 - .22*(z+1.6)
    top = -1.20 + .34*np.clip(a, 0, 1) - .10*np.clip(1-np.abs(a), 0, 1) - .16*np.exp(-(slot/.10)**2)*(y < cy)
    c = smax(smax(sh, z - top, .05), -(z + 2.5), .05)
    c = c + seam(slot, .024, .05, (y < cy)*np.clip((top-z)*10, 0, 1))
    c = c + seam(z - top + .16, .014, .022) + seam(z - top + .22, .014, .022)
    c = c + seam(z + 1.92 + .10*a, .020, .03)
    d = smin(d, c, .10)
    # hollow neck opening
    inner = np.maximum((rad-1)*.8 + .062, -(z+2.25))
    d = np.maximum(d, -inner)
    return d * .85

def hand(x, y, z):
    F = [([1.45,-1.10,-.52], [1.42,-1.19,-.12], [1.22,-1.08,.18], [.845,-.80,.288], .118, .088),
         ([1.60,-.95,-.48], [1.66,-1.08,-.05], [1.54,-1.02,.24], [1.33,-.92,.36], .122, .090),
         ([1.72,-.78,-.53], [1.83,-.86,-.13], [1.74,-.83,.12], [1.55,-.76,.22], .116, .086),
         ([1.80,-.60,-.64], [1.93,-.64,-.32], [1.88,-.62,-.12], [1.73,-.57,-.02], .102, .076),
         ([1.58,-1.00,-1.12], [1.28,-1.10,-.70], [1.07,-1.03,-.36], [.85,-.82,-.030], .150, .098)]
    d = None; w = V(1.78, -.80, -1.42)
    for i, (*p, r0, r1) in enumerate(F):
        p = [V(*q) for q in p]; rs = np.linspace(r0, r1, 4); g = None
        for k in range(3):
            c = capsule(x, y, z, p[k], p[k+1], rs[k], rs[k+1]); g = c if g is None else smin(g, c, .06)
        g = smin(g, capsule(x, y, z, w, p[0], .21, .150), .10)
        d = g if d is None else smin(d, g, .045)
    return smin(d, capsule(x, y, z, w, V(1.95, -.62, -1.95), .215, .22), .12)
def sleeve(x, y, z):
    a, b = V(1.86, -.71, -1.68), V(2.6, .1, -4.0)
    d = capsule(x, y, z, a, b, .345, .50)
    n = (b-a)/np.linalg.norm(b-a); t = (x-a[0])*n[0]+(y-a[1])*n[1]+(z-a[2])*n[2]
    d = smax(d, -t, .05)
    d = np.maximum(d, -np.maximum(capsule(x, y, z, a-n, b, .27, .3), t-.5))
    d = d + .03*np.exp(-((t-.16)/.02)**2) + .03*np.exp(-((t-.24)/.02)**2)
    return (d + .02*np.sin(8*t+3*x)*np.sin(5*z+4*y)*np.clip(t*2-.5, 0, 1)) * .85

if __name__ == '__main__':
    out = {}
    def put(n, m):
        v, f, g = m; out[n+'_v'] = v.astype(np.float32); out[n+'_f'] = f.astype(np.int32)
        if g is not None: out[n+'_n'] = g.astype(np.float32)
        print(n, len(v), len(f), flush=True)
    put('frame', mesh(frame, (-.92, -.08, -.36), (.92, .18, .40), .004))
    put('lensL', lens_mesh(1)); put('lensR', lens_mesh(-1))
    put('templeL', mesh(temple, (-.13, -.03, -.36), (.06, 1.56, .10), .004))
    put('coreL', mesh(core, (-.12, -.04, -.30), (.03, 1.38, .06), .0025))
    put('badgeL', mesh(badge, (.02, .13, -.02), (.045, .34, .02), .002))
    put('head', mesh(head, (-.9, -1.0, -2.6), (.9, 1.25, 1.25), .02))
    put('jacket', mesh(jacket, (-2.9, -1.05, -4.7), (2.9, 1.7, -.3), .014))
    put('hand', mesh(hand, (.8, -1.4, -2.1), (2.25, -.25, .65), .012))
    put('sleeve', mesh(sleeve, (1.3, -1.3, -3.9), (3.1, .7, -1.5), .014))
    np.savez(sys.argv[1], **out)
