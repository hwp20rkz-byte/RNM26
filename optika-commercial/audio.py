"""Original synthesised techno score + sound design, 150 BPM, locked to picture. usage: audio.py out.wav"""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, T = 48000, 10.0; n = int(SR*T); rng = np.random.default_rng(7)
bus = {k: np.zeros((n, 2)) for k in ('drum', 'bass', 'fx', 'send')}
tt = lambda d: np.arange(int(d*SR))/SR
def filt(x, f, k='low', o=2): return sosfilt(butter(o, f, k, fs=SR, output='sos'), x)
def add(b, x, t, g=1., pan=0., send=0.):
    i = int(t*SR); x = x[:max(0, n-i)]; s = np.stack([x*np.sqrt((1-pan)/2), x*np.sqrt((1+pan)/2)], 1)*1.414*g if x.ndim == 1 else x*g
    bus[b][i:i+len(s)] += s; bus['send'][i:i+len(s)] += s*send
def fade(x, a=.002, r=.01):
    a, r = int(a*SR), int(r*SR); x = x.copy(); x[:a] *= np.linspace(0, 1, a); x[-r:] *= np.linspace(1, 0, r); return x
def kick(d=.30, f=47, p=170, drv=2.6):
    t = tt(d); ph = 2*np.pi*(f*t + p*.028*(1-np.exp(-t/.028)))
    return fade(np.tanh(drv*np.sin(ph)*np.exp(-t/(d*.45))) + .35*filt(rng.normal(size=len(t)), 3000, 'high')*np.exp(-t/.004), .0005)
def boom(d=1.4, f0=95, f1=30):
    t = tt(d); f = f1+(f0-f1)*np.exp(-t/.09); b = np.tanh(2.4*np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-t/(d*.34))
    return fade(b + .5*filt(rng.normal(size=len(t)), 1800)*np.exp(-t/.10), .0005, .1)
def sweep(d, f0, f1, shape=1., up=True):                       # noise whoosh / riser
    m = int(d*SR); x = rng.normal(size=(m, 2)); out = np.zeros((m, 2)); B = 512; w = np.hanning(2*B); k = m//B - 1
    for i in range(k):
        u = i/k; f = f0*(f1/f0)**u; s = x[i*B:(i+2)*B]*w[:, None]; F = np.fft.rfft(s, axis=0); q = np.fft.rfftfreq(2*B, 1/SR)
        out[i*B:(i+2)*B] += np.fft.irfft(F*np.exp(-(np.log2((q+1)/f)/.55)**2)[:, None], axis=0)
    u = np.linspace(0, 1, m); env = u**(2*shape) if up else np.sin(np.pi*u**shape)**2
    e = max(int(.01*SR), 1); env[-e:] *= np.linspace(1, 0, e); return out*env[:, None]*2.2
def metal(d, base, br=1.):                                   # glass / steel ping
    t = tt(d); return fade(sum(a*np.sin(2*np.pi*base*r*t + p)*np.exp(-t/(d*k)) for r, a, k, p in
        ((1, 1, .3, 0), (2.76, .7, .2, 1), (5.4, .45*br, .12, 2), (8.93, .3*br, .07, 3), (13.3, .2*br, .04, 1.4))), .0005)*.3
def click(): return metal(.10, 2300) + fade(filt(rng.normal(size=int(.1*SR)), 4500, 'high')*np.exp(-tt(.1)/.003), .0002)*.8
def saw(f, t): return 2*((f*t) % 1)-1
def acid(f, d, cut, drv=3.):
    t = tt(d); x = sum(saw(f*q, t) for q in (.995, 1, 1.007))/3; fc = cut*np.exp(-t/(d*.4)) + 90; y = np.zeros_like(x); l = b = 0.
    for i in range(len(x)):                                  # resonant state-variable filter
        g = 2*np.sin(np.pi*min(fc[i], 7000)/SR); l += g*b; h = x[i]-l-.32*b; b += g*h; y[i] = l
    return fade(np.tanh(drv*y), .002, .012)
def hat(d=.05): t = tt(d); return fade(filt(rng.normal(size=len(t)), 7500, 'high', 4)*np.exp(-t/(d*.3)), .0005, .005)
def clap(): t = tt(.2); return fade(filt(filt(rng.normal(size=len(t)), 900, 'high'), 6500)*(np.exp(-t/.05)+.6*np.exp(-((t-.012)/.004)**2)), .0005)
def sub(f, d): t = tt(d); return fade(np.tanh(1.8*np.sin(2*np.pi*f*t)), .004, .03)

B = .4; S = B/4; side = np.ones(n); kicks = []
def K(t, g=1.): kicks.append(t); add('drum', kick(), t, .95*g)
# 0 - 0.8 explode
add('fx', sweep(.24, 300, 5000), 0, .8); add('fx', boom(1.2), .22, .95, send=.35)
for i in range(5): add('fx', metal(.7, [1240, 1660, 1870, 2220, 2790][i]), .24+.028*i, .55, [-.8, .8, -.4, .5, 0][i], .5)
for t in (.4, .5, .6, .7): K(t, .8)
# 0.8 - 1.8 frozen time
t = tt(1.05); add('bass', fade(np.sin(2*np.pi*36.7*t)*.55 + .12*filt(saw(73.4, t), 260), .02, .05), .8, .42)
for i, p in enumerate((587, 698, 880)): add('fx', fade(np.sin(2*np.pi*p*t + 2*np.sin(2*np.pi*.7*t+i))*.05, .3, .2), .8, 1, (-.7, .7, 0)[i], .9)
for t0 in (.8, 1.2, 1.6): add('fx', click(), t0, .30, .3, .9)
add('fx', sweep(.62, 250, 7000), 1.20, .9); add('fx', metal(1., 1660)[::-1], .80, .5, 0, .5)
# 1.8 - 2.4 reassembly
K(1.8); add('fx', boom(.7), 1.8, .7, send=.2); add('fx', sweep(.5, 5000, 400, .6, False), 1.85, .7)
for i in range(5): add('fx', click(), 1.86+.03*i, .55, (-.6, .6, -.3, .3, 0)[i], .25)
add('fx', metal(.8, 1240), 2.0, .6, 0, .5)
for i in range(4): K(2.0+.1*i, .7+.08*i)
# 2.4 - 3.2 through the lens
add('fx', sweep(.52, 160, 6500), 2.4, 1.2); add('fx', boom(1.3, 130, 28), 2.86, 1., send=.4); add('fx', sweep(.5, 6000, 150, .5, False), 2.84, 1.); add('fx', metal(.9, 930), 2.86, .7, 0, .6)
# groove 3.2 - 7.8
root = 36.7; pat = [0, 1, 1, 1.5, 0, 1, 1.189, 1, 0, 1, 1, 1.335, 0, 1.5, 1.189, 1]
i = 0; tm = 2.4
while tm < 7.99:
    s16 = round(tm/S)
    if s16 % 4 == 0 and not 2.7 < tm < 3.1: K(tm)
    if tm >= 3.2-1e-6:
        q = pat[s16 % 16]; op = np.clip((tm-3.2)/4.2, 0, 1)
        if q: add('bass', acid(root*2*q, S*.92, 500+2600*op), tm, .55); add('bass', sub(root*q if q < 1.4 else root, S*.95), tm, .38)
        add('drum', hat(.035), tm, .26 + .08*(s16 % 2), .35*(-1)**s16)
        if s16 % 4 == 2: add('drum', hat(.12), tm, .6)
        if s16 % 8 == 4 and tm > 4.3: add('drum', clap(), tm, .42, send=.18)
    tm += S
# fit: temple clicks, seat, type slam
add('fx', sweep(.55, 400, 3200, 1.2, False), 3.45, .8)
for t0, p in ((3.84, -.6), (3.92, .6)): add('fx', click(), t0, .85, p, .2)
add('fx', click(), 4.08, 1.1, 0, .3); add('fx', boom(.8), 4.08, .75, send=.3)
# cuts
for t0, d in ((4.4, .28), (5.0, .3), (5.5, .22), (6.1, .4), (6.5, .3), (7.0, .32)): add('fx', sweep(d, 5200, 300, .45, False), t0-.05, .62)
add('fx', metal(.5, 2790), 5.05, .35, .5, .6); add('fx', click(), 5.72, .8, .4, .3); add('fx', click(), 5.90, .5, .4, .3); add('fx', metal(1., 1245), 6.55, .5, -.2, .7)
add('fx', boom(.7), 7.02, .7, send=.3)
for i in range(6): add('fx', sweep(.22, 900+500*i, 3500, .8, False), 7.1+.12*i, .32)
# crash zoom -> hero
add('fx', sweep(.72, 200, 9000), 7.88, 1.3); t = tt(.68); f = 110*2**(2.2*(t/.68)**2); add('fx', fade(np.tanh(2*saw(1, np.cumsum(f)/SR))*(t/.68)**1.5*.22, .01, .01), 7.9, 1, 0, .3)
for i, t0 in enumerate(np.r_[np.arange(8.0, 8.3, .1), np.arange(8.3, 8.52, .05)]): K(float(t0), .55+.03*i)
add('fx', boom(1.5, 140, 32), 8.6, 1.3, send=.5); add('fx', metal(1.4, 620), 8.6, .7, 0, .8); add('drum', clap(), 8.6, .6, send=.6); K(8.6)
for t0 in (9.0, 9.4): K(t0)
for j in range(11):
    tm = 8.6+.1*j; q = pat[(j*3+1) % 16] or 1
    if j % 4: add('bass', acid(root*2*q, S*.92, 3000*(1-j/16)), tm, .5); add('bass', sub(root, S*.95), tm, .45)
    add('drum', hat(.035), tm, .18, .35*(-1)**j)
add('fx', boom(.6), 9.4, .4, send=.4)
# mix: sidechain, reverb, glue
for k in kicks:
    a = int(k*SR); m = min(int(.16*SR), n-a); side[a:a+m] = np.minimum(side[a:a+m], .12+.88*np.linspace(0, 1, m)**1.4)
bus['bass'] *= side[:, None]; L_ = int(1.3*SR); ir = rng.normal(size=(L_, 2))*np.exp(-np.arange(L_)/SR/.32)[:, None]; ir /= np.sqrt((ir**2).sum(0))
wet = np.stack([filt(fftconvolve(bus['send'][:, c], ir[:, c])[:n], 220, 'high') for c in (0, 1)], 1)*(.4+.6*side[:, None])
x = bus['drum'] + bus['bass'] + .62*bus['fx'] + .55*wet
x = np.stack([filt(x[:, c], 27, 'high') for c in (0, 1)], 1); lo = np.stack([filt(x[:, c], 120) for c in (0, 1)], 1); x += lo.mean(1, keepdims=True) - lo
x = np.tanh(.52*x); e = int(.30*SR); x[-e:] *= (np.linspace(1, 0, e)**1.5)[:, None]; x *= .89/np.abs(x).max()
wavfile.write(sys.argv[1], SR, (x*32767).astype(np.int16)); print('rms', np.sqrt((x**2).mean()))
