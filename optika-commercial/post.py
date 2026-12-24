"""Grade, bloom, lens effects, grain, encode. usage: post.py exrdir audio.wav out.mp4"""
import sys, subprocess, numpy as np, cv2, OpenEXR
from concurrent.futures import ThreadPoolExecutor
D, WAV, OUT = sys.argv[1:4]; W, H = 1920, 1080
N = int(sys.argv[4]) if len(sys.argv) > 4 else 300
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u, v = (xx-W/2)/(W/2), (yy-H/2)/(H/2); r2 = u*u + v*v*.5
vig = (1 - .34*np.clip(r2-.18, 0, None)**1.15)[..., None].astype(np.float32)
def rd(f):
    c = OpenEXR.File(f'{D}/{f:04d}.exr').channels()
    x = next(iter(c.values())).pixels[..., :3][..., ::-1] if len(c) == 1 else np.stack([c[k].pixels for k in 'BGR'], -1)
    x = np.ascontiguousarray(x, np.float32); return x if x.shape[1] == W else cv2.resize(x, (W, H), interpolation=cv2.INTER_CUBIC)
def pulse(t, t0, tau): return float(np.exp(-(t-t0)/tau)) if t >= t0 else 0.
def frame(f):
    t = f/30; x = np.maximum(rd(f), 0)
    hit = max(pulse(t, .22, .05), .7*pulse(t, 1.98, .05), pulse(t, 2.86, .07), .6*pulse(t, 4.08, .05), 1.1*pulse(t, 8.6, .06))
    ca = .0009 + .006*hit                                               # chromatic fringing on impacts
    for ch, s in ((0, 1+ca), (2, 1-ca)):
        M = np.float32([[s, 0, W/2*(1-s)], [0, s, H/2*(1-s)]]); x[..., ch] = cv2.warpAffine(x[..., ch], M, (W, H), borderMode=cv2.BORDER_REPLICATE)
    lum = x.max(-1, keepdims=True); hi = np.minimum(x*np.clip((lum-1.02)/.6, 0, 1), 6)     # only true speculars / trails bloom
    s = cv2.resize(hi, (W//4, H//4), interpolation=cv2.INTER_AREA); bl = sum(g*cv2.GaussianBlur(s, (0, 0), sg) for g, sg in ((.16, 3), (.12, 10), (.09, 30)))
    st = .10*cv2.GaussianBlur(s, (0, 0), sigmaX=60, sigmaY=.8)                               # anamorphic streak
    x = x + cv2.resize(bl + st*np.float32([1.3, .75, .35]), (W, H), interpolation=cv2.INTER_LINEAR)
    x = x*vig*(1 + .45*hit)
    k = .80; x = np.where(x > k, k + (1-k)*(1-np.exp(-(x-k)/(1-k)*1.25)), x)            # highlight shoulder
    y = np.where(x < .0031308, x*12.92, 1.055*np.maximum(x, 1e-6)**(1/2.4)-.055)
    y = y + .10*(y-.42)*np.clip(1-np.abs(y-.42)*1.6, 0, 1) - .012                           # contrast, deeper blacks
    g = np.random.default_rng(f).normal(0, 1, (H, W, 1)).astype(np.float32); y = y + cv2.GaussianBlur(g, (0, 0), .7)[..., None]*.011
    return (np.clip(y, 0, 1)*255 + .5).astype(np.uint8)
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', WAV,
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '320k', '-t', str(N/30), '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
with ThreadPoolExecutor(4) as ex:
    for a in range(0, N, 16):
        for im in ex.map(frame, range(a, min(a+16, N))): ff.stdin.write(im.tobytes())
ff.stdin.close(); sys.exit(ff.wait())
