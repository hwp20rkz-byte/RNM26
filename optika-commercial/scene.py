"""Scene, animation and Cycles rendering.
usage: scene.py geo.npz outdir --frames 0-299[:step] [--spp N] [--scale PCT] [--noblur]"""
import argparse, math, os, sys
import bpy, bmesh, numpy as np
from mathutils import Matrix, Vector, Quaternion, Euler
from fontTools.ttLib import TTFont

FPS, DUR = 30, 300
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
ap = argparse.ArgumentParser()
ap.add_argument('geo'); ap.add_argument('out'); ap.add_argument('--frames', default='0-299')
ap.add_argument('--spp', type=int, default=64); ap.add_argument('--scale', type=int, default=100)
ap.add_argument('--noblur', action='store_true')
A = ap.parse_args()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; G = np.load(A.geo)

# ---------------------------------------------------------------- helpers
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    return m, t, t.nodes.new('ShaderNodeOutputMaterial')
def principled(name, bump=None, **kw):
    m, t, o = mat(name); b = t.nodes.new('ShaderNodeBsdfPrincipled')
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    t.links.new(b.outputs[0], o.inputs[0])
    if bump:
        c = t.nodes.new('ShaderNodeTexCoord'); n = t.nodes.new('ShaderNodeTexNoise'); bp = t.nodes.new('ShaderNodeBump')
        n.inputs['Scale'].default_value = bump[0]; n.inputs['Detail'].default_value = 3
        bp.inputs['Strength'].default_value = bump[1]; bp.inputs['Distance'].default_value = .01
        t.links.new(c.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], bp.inputs['Height'])
        t.links.new(bp.outputs[0], b.inputs['Normal'])
    return m
def emit(name, col, s):
    m, t, o = mat(name); e = t.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = s
    t.links.new(e.outputs[0], o.inputs[0]); return m
def link(ob, parent=None):
    sc.collection.objects.link(ob); ob.rotation_mode = 'QUATERNION'
    if parent: ob.parent = parent
    return ob
def empty(n, parent=None): return link(bpy.data.objects.new(n, None), parent)
def geo(n, key, m, parent=None, mirror=False):
    v, f = G[key+'_v'].copy(), G[key+'_f']
    nn = G[key+'_n'].copy() if key+'_n' in G else None
    if mirror:
        v[:, 0] *= -1; f = f[:, ::-1]
        if nn is not None: nn[:, 0] *= -1
    me = bpy.data.meshes.new(n); me.from_pydata(v.tolist(), [], f.tolist())
    if nn is None:
        b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.update()
    if nn is not None: me.normals_split_custom_set_from_vertices(nn.tolist())
    me.materials.append(m); return link(bpy.data.objects.new(n, me), parent)

# -------------------------------------------------------------- materials
M_frame = principled('graphite_crystal', Base_Color=(.24, .255, .29, 1), Roughness=.03, IOR=1.46, Transmission_Weight=1.)
M_metal = principled('steel', Base_Color=(.62, .66, .72, 1), Metallic=1., Roughness=.16)
M_head = principled('matte_black', bump=(60, .05), Base_Color=(.008, .008, .010, 1), Roughness=.50, Specular_IOR_Level=.34)
M_jack = principled('tech_shell', bump=(150, .30), Base_Color=(.011, .012, .015, 1), Roughness=.45, Specular_IOR_Level=.45, Sheen_Weight=.10, Sheen_Roughness=.4)
M_text = emit('type_white', (1, 1, 1), 1.0)
def lens_material():
    m, t, o = mat('blue_lens'); N, L = t.nodes.new, t.links.new
    tr = N('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.22, .58, 1, 1)
    gl = N('ShaderNodeBsdfAnisotropic'); gl.inputs['Roughness'].default_value = .02
    gl.inputs[0].default_value = (.42, .68, 1, 1)
    lw = N('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35
    r = N('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .30; r.inputs['To Max'].default_value = .95
    mx = N('ShaderNodeMixShader')
    L(lw.outputs['Fresnel'], r.inputs[0]); L(r.outputs[0], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(gl.outputs[0], mx.inputs[2])
    em, ad, gm = N('ShaderNodeEmission'), N('ShaderNodeAddShader'), N('ShaderNodeTexCoord')
    sp, mr = N('ShaderNodeSeparateXYZ'), N('ShaderNodeMapRange')         # vertical coating gradient
    L(gm.outputs['Generated'], sp.inputs[0]); L(sp.outputs['Z'], mr.inputs[0])
    mr.inputs['To Min'].default_value = .30; mr.inputs['To Max'].default_value = .03
    em.inputs[0].default_value = (.0, .13, 1, 1); L(mr.outputs[0], em.inputs[1])
    L(mx.outputs[0], ad.inputs[0]); L(em.outputs[0], ad.inputs[1]); L(ad.outputs[0], o.inputs[0]); return m
M_lens = lens_material()

# ------------------------------------------------------------------ world
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear()
N, L = t.nodes.new, t.links.new
geoN, sep, ramp = N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeValToRGB')
L(geoN.outputs['Generated'], sep.inputs[0]); L(sep.outputs['Y'], ramp.inputs[0])
cr = ramp.color_ramp; cr.interpolation = 'EASE'
cr.elements[0].position = .25; cr.elements[0].color = (.000, .012, .20, 1)
cr.elements[1].position = 1.; cr.elements[1].color = (.004, .135, 1.0, 1)
e = cr.elements.new(.86); e.color = (.0, .045, .62, 1)
lp, addn = N('ShaderNodeLightPath'), N('ShaderNodeMath'); addn.operation = 'MAXIMUM'
L(lp.outputs['Is Camera Ray'], addn.inputs[0]); L(lp.outputs['Is Transmission Ray'], addn.inputs[1])
bgA, bgB, mx, o = N('ShaderNodeBackground'), N('ShaderNodeBackground'), N('ShaderNodeMixShader'), N('ShaderNodeOutputWorld')
L(ramp.outputs[0], bgA.inputs[0]); bgB.inputs[0].default_value = (.0, .02, .16, 1); bgB.inputs[1].default_value = .35
L(addn.outputs[0], mx.inputs[0]); L(bgB.outputs[0], mx.inputs[1]); L(bgA.outputs[0], mx.inputs[2]); L(mx.outputs[0], o.inputs[0])

# ---------------------------------------------------------------- eyewear
CX, BEND = .405, .11
glasses = empty('glasses')
hinge = (.80, BEND*.64 + .045, .135)
REST = {'frame': (0, 0, 0), 'lensL': (CX, BEND*CX*CX, 0), 'lensR': (-CX, BEND*CX*CX, 0), 'tplL': hinge, 'tplR': (-hinge[0], *hinge[1:])}
P = {k: empty('p_'+k, glasses) for k in REST}
geo('frame', 'frame', M_frame, P['frame']); geo('lensL', 'lensL', M_lens, P['lensL']); geo('lensR', 'lensR', M_lens, P['lensR'])
for s, m in (('L', False), ('R', True)):
    geo('temple'+s, 'templeL', M_frame, P['tpl'+s], m); geo('core'+s, 'coreL', M_metal, P['tpl'+s], m); geo('badge'+s, 'badgeL', M_metal, P['tpl'+s], m)

# -------------------------------------------------------------- mannequin
PIV = Vector((0, .30, -1.30))
headE = empty('headE'); ho = geo('head', 'head', M_head, headE); ho.location = -PIV
body = empty('body'); geo('jacket', 'jacket', M_jack, body)
handE = empty('handE'); geo('hand', 'hand', M_head, handE); geo('sleeve', 'sleeve', M_jack, handE)

# ------------------------------------------------------------------- type
tf = TTFont(FONT); cmap = tf.getBestCmap(); hmtx = tf['hmtx'].metrics; font = bpy.data.fonts.load(FONT)
_c = bpy.data.curves.new('m', 'FONT'); _c.body = 'П'; _c.font = font; _o = link(bpy.data.objects.new('m', _c)); bpy.context.view_layer.update()
_g = tf.getGlyphSet(); from fontTools.pens.boundsPen import BoundsPen; _p = BoundsPen(_g); _g[cmap[ord('П')]].draw(_p)
KF = (_p.bounds[3]-_p.bounds[1]) / tf['head'].unitsPerEm / _o.dimensions.y; bpy.data.objects.remove(_o)   # Blender font units -> em
class Word:
    def __init__(s, name, text, width, track=-.03, em=None):
        s.e = empty(name); s.l = []; x = 0; upm = tf['head'].unitsPerEm
        s.em = em = em or width / sum(hmtx[cmap[ord(q)]][0]/upm + track for q in text)
        for ch in text:
            adv = (hmtx[cmap[ord(ch)]][0] / tf['head'].unitsPerEm + track) * em
            if ch != ' ':
                c = bpy.data.curves.new(name, 'FONT'); c.body = ch; c.font = font; c.size = em * KF
                c.extrude = .05; c.materials.append(M_text)
                ob = link(bpy.data.objects.new(name+'_'+ch, c), s.e); ob['x'] = x; s.l.append(ob)
            x += adv
        s.w = x
    def pose(s, S, t, loc, t0, stag=.03, dur=.28, frm=(0, 0, -1.6), out=None, align=.5):
        vis = t >= t0 - .001 and (out is None or t < out)
        for i, ob in enumerate(s.l):
            k = outexpo((t - t0 - i*stag) / dur)
            p = Vector((loc[0] - s.w*align + ob['x'], loc[1], loc[2])) + Vector(frm)*(1-k)
            S[ob] = (Matrix.Translation(p) @ Matrix.Rotation(math.pi/2, 4, 'X') @ Matrix.Diagonal((1, max(k, .001), 1, 1)), vis and k > 0)
wOpt = Word('optika', 'Оптика', 8.7); wAb = Word('abaya', 'Абая 153', 8.9, -.005)
wK = Word('kokshetau', 'Көкшетау', 7.9); wA = Word('hA', 'Абая', 2.42); wN = Word('hN', '153', 0, em=wA.em)
WORDS = [wOpt, wAb, wK, wA, wN]

# ----------------------------------------------------------------- lights
rig = empty('rig')
def softbox(name, col, s, f):
    m = emit(name, col, s); t = m.node_tree; N, L = t.nodes.new, t.links.new
    c, x = N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'); L(c.outputs['Generated'], x.inputs[0]); last = None
    for ax, fe in (('X', f), ('Y', .25)):
        a = N('ShaderNodeMath'); a.operation = 'PINGPONG'; a.inputs[1].default_value = .5; L(x.outputs[ax], a.inputs[0])
        r = N('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs['From Max'].default_value = fe; L(a.outputs[0], r.inputs[0])
        if last is None: last = r
        else:
            q = N('ShaderNodeMath'); q.operation = 'MULTIPLY'; L(last.outputs[0], q.inputs[0]); L(r.outputs[0], q.inputs[1])
            z = N('ShaderNodeMath'); z.operation = 'MULTIPLY'; z.inputs[1].default_value = s; L(q.outputs[0], z.inputs[0])
    e = next(n for n in t.nodes if n.type == 'EMISSION'); L(z.outputs[0], e.inputs[1]); return m
def panel(name, loc, size, col, s, parent=rig, feather=.45):
    me = bpy.data.meshes.new(name); x, y = size[0]/2, size[1]/2
    me.from_pydata([(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)], [], [(0, 1, 2, 3)])
    me.materials.append(softbox(name, col, s, feather)); ob = link(bpy.data.objects.new(name, me), parent)
    ob.location = loc; ob.rotation_quaternion = (-Vector(loc)).to_track_quat('Z', 'Y')
    ob.visible_camera = False; ob.visible_transmission = False; return ob
cold, white, blue = (.72, .86, 1), (.93, .97, 1), (.05, .28, 1)
panel('key', (-4.6, -3.4, 2.6), (1.5, 5.0), cold, 9)
panel('rimR', (4.4, 2.6, 1.2), (1.3, 6.0), cold, 17)
panel('rimL', (-4.4, 3.0, .8), (1.0, 6.0), blue, 30)
panel('top', (0, 1.0, 5.2), (4.5, 1.6), white, 6)
panel('stripA', (1.9, -6.0, 1.3), (.28, 4.6), white, 17, rig, .12)
panel('stripB', (2.6, -6.0, 1.5), (.09, 4.6), white, 17, rig, .12)
panel('low', (3.2, -3.2, -3.6), (3.0, .5), blue, 14)
sweep = empty('sweep'); panel('sweepbar', (0, -5.0, .4), (.75, 5.5), cold, 20, sweep, .5)

# ----------------------------------------------------------- light trails
M_tr = [emit('trail0', (.10, .42, 1), 9), emit('trail1', (.65, .88, 1), 12)]
tp = bpy.data.curves.new('taper', 'CURVE'); tp.dimensions = '2D'; _s = tp.splines.new('POLY'); _s.points.add(2)
for _i, _q in enumerate(((0, .02), (.75, .9), (1, .25))): _s.points[_i].co = (*_q, 0, 1)
tpo = link(bpy.data.objects.new('taper', tp)); tpo.hide_render = True
TR = []; rng = np.random.default_rng(4)
for i in range(9):
    c = bpy.data.curves.new(f'trail{i}', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = float(rng.uniform(.012, .026)); c.bevel_resolution = 2
    sp = c.splines.new('POLY'); n = 220; sp.points.add(n-1)
    r0, z0, ph, tilt = rng.uniform(1.35, 2.3), rng.uniform(-.75, 1.0), rng.uniform(0, 6.28), rng.uniform(-.35, .35)
    for k in range(n):
        a = ph + k/n*6.0; r = r0*(1 + .10*math.sin(2*a))
        sp.points[k].co = (r*math.cos(a), .1 + r*math.sin(a), z0 + tilt*r*math.sin(a+ph) + .25*(k/n-.5), 1)
    c.materials.append(M_tr[i % 3 == 0]); c.taper_object = tpo; c.use_map_taper = True
    TR.append((link(bpy.data.objects.new(f'trail{i}', c)), float(rng.uniform(0, .25)), float(rng.uniform(.9, 1.35))))

cam_d = bpy.data.cameras.new('cam'); cam = link(bpy.data.objects.new('cam', cam_d)); sc.camera = cam
cam_d.clip_start = .004; cam_d.dof.use_dof = True; cam_d.dof.aperture_blades = 0

# ------------------------------------------------------------------ easing
cl = lambda x: min(1., max(0., x))
def outexpo(x): return 0. if x <= 0 else 1. if x >= 1 else (1 - 2**(-10*x)) / (1 - 2**-10)
def inexpo(x): return 1 - outexpo(1-x)
def io(x, p=3): x = cl(x); return .5*(2*x)**p if x < .5 else 1 - .5*(2-2*x)**p
def ss(x): x = cl(x); return x*x*x*(x*(6*x-15)+10)
def mix(a, b, k): return a + (b-a)*k
def lerp(a, b, k): return tuple(mix(p, q, k) for p, q in zip(a, b))
def seg(t, a, b): return cl((t-a)/(b-a))
R = math.radians
def TRS(loc, e=(0, 0, 0)): return Matrix.Translation(loc) @ Euler([R(a) for a in e], 'XYZ').to_matrix().to_4x4()
def look(pos, tgt, roll=0):
    q = (Vector(tgt)-Vector(pos)).to_track_quat('-Z', 'Y')
    return Matrix.Translation(pos) @ q.to_matrix().to_4x4() @ Matrix.Rotation(R(roll), 4, 'Z')
def sph(c, d, az, el):                          # az 0 = in front (-Y), + = viewer's right
    a, b = R(az), R(el); return (c[0]+d*math.sin(a)*math.cos(b), c[1]-d*math.cos(a)*math.cos(b), c[2]+d*math.sin(b))

# ------------------------------------------------------------------- poses
EXP = {'frame': ((0, .10, 0), (6, 0, 0)), 'lensL': ((.34, -.80, .20), (14, 8, 34)), 'lensR': ((-.40, -1.05, -.16), (-12, -10, -30)),
       'tplL': ((.62, .10, .16), (10, 14, 24)), 'tplR': ((-.62, .25, -.12), (-12, -10, -20))}
def eyewear(S, M, ex=0., foldL=0., foldR=0., wob=0., vis=True):
    S[glasses] = (M, vis)
    for k, base in REST.items():
        d, r = EXP[k]; f = {'tplL': foldL, 'tplR': -foldR}.get(k, 0)
        S[P[k]] = (TRS([b + q*ex for b, q in zip(base, d)], [a*ex*(1+wob) for a in r]) @ Matrix.Rotation(R(f), 4, 'Z'), vis)
def headM(yaw=0, pitch=0, roll=0): return TRS(PIV, (pitch, roll, yaw))     # +pitch: chin down
ON = Matrix.Translation(-PIV) @ TRS((0, -.855, 0), (-1, 0, 0))
FACE = (0, -.85, 0)
G0 = Vector((0, -14, 0))

def base(S, man=True, rigc=(0, 0, 0), rigaz=0, sw=None):
    S[body] = (Matrix(), man); S[handE] = (TRS((0, 0, 0)), False)
    S[rig] = (TRS(rigc, (0, 0, rigaz)), True)
    S[sweep] = (TRS(rigc, (0, 0, sw if sw is not None else 170)), True)
    for w_ in WORDS: w_.pose(S, -1, (0, 0, 0), 0)
    for o_, *_ in TR: S[o_] = (Matrix(), False)
def trails(S, t, a, b, spin=1., near=True, y=0.):
    u = (t-a)/(b-a)
    for o_, off, sp in TR if near else TR[::2]:
        h = u*sp*1.35 - off; S[o_] = (TRS((0, y, 0), (0, 0, 80*u*spin)), 0 < h and h-.42 < 1)
        S['tr', o_] = (cl(h-.42), cl(max(h, .001)))

def shot1(t):                                    # 0.0 - 4.4  float / explode / freeze / rebuild / through lens / reveal / fit
    S = {}
    man = t > 2.62; base(S, man, rigc=tuple(G0) if t < 2.88 else (0, 0, 0), rigaz=mix(-12, 14, seg(t, 0, 2.4)),
                         sw=mix(-75, 60, seg(t, .05, .7)) if t < 1.2 else mix(-80, 80, ss(seg(t, 1.8, 2.6))) if t < 2.88 else mix(-70, 60, seg(t, 4.0, 4.4)))
    # head raise
    k = io(seg(t, 3.16, 3.78), 3); pitch = mix(25, -5, k) + 3.2*math.exp(-((t-4.09)/.05)**2)
    H = headM(mix(8, 0, k), pitch, 0); S[headE] = (H, man)
    if t < 3.02:
        ex = outexpo(seg(t, .22, .80)) * (1 + .035*seg(t, .8, 1.8))
        r = inexpo(seg(t, 1.74, 1.98)); ex *= 1-r; ex += -.05*math.sin(math.pi*seg(t, 1.98, 2.10))
        spin = 360*(1-(1-seg(t, 1.86, 2.44))**3)
        yaw = mix(-30, -14, ss(seg(t, 0, .8))) + 14*ss(seg(t, 1.8, 2.4)) + spin
        eyewear(S, TRS(G0 + Vector((0, 0, .05*math.sin(t*2.2))), (mix(-10, 0, ss(seg(t, 1.8, 2.4))), mix(8, 0, ss(seg(t, 1.2, 2.3))), yaw)), ex)
    else:                                        # returns folded from over the camera
        u = seg(t, 3.42, 4.08); e = 1-(1-u)**2.4
        T = H @ ON; tl = T.translation; q1 = T.to_quaternion()
        p0, p1, p2, p3 = Vector((2.4, -8.6, 1.9)), Vector((1.6, -5.4, 1.5)), Vector((0, -2.6, .10)), tl
        p = p0*(1-e)**3 + p1*3*e*(1-e)**2 + p2*3*e*e*(1-e) + p3*e**3
        sp = Euler((R(-200*(1-e)**1.6), R(40*(1-e)), R(330*(1-e)**1.5)), 'XYZ').to_quaternion()
        f = lambda a: 92*(1-io(seg(t, a, a+.24), 4)) - 5*math.sin(math.pi*seg(t, a+.24, a+.32))
        eyewear(S, Matrix.Translation(p) @ (q1 @ sp).to_matrix().to_4x4(), 0, f(3.60), f(3.68), vis=t > 3.42)
    wOpt.pose(S, t, (0, 3.2, 1.50), 3.92, .028, .30)
    # camera
    az = mix(-34, -20, outexpo(seg(t, 0, .8))) + 24*ss(seg(t, .75, 1.95)) - 4*ss(seg(t, 1.9, 2.42))
    d = mix(3.3, 4.5, outexpo(seg(t, .2, .75))) - 1.4*inexpo(seg(t, 1.7, 2.02)) + .4*ss(seg(t, 2.0, 2.4))
    el = mix(-6, 12, ss(seg(t, 0, 1.7))) - 12*ss(seg(t, 1.8, 2.4))
    pos = Vector(sph(G0, d, az, el)); tgt = Vector(G0) + Vector((0, .05, 0)); fl = 45.
    z = seg(t, 2.36, 3.2)
    if z > 0:
        y0 = G0.y - 3.5
        # speed ramp: rush to the lens, glide through the glass, blast to the mannequin
        prog = 2.85*io(z/.36, 2.6) + .65*seg(z, .30, .62)**1.6 if z < .62 else 3.5 + 5.7*(1-(1-(z-.62)/.38)**2.2)
        lat = ss(z/.32); back = ss(seg(z, .64, 1))
        pos = Vector((mix(0, .42, lat)*(1-back), y0+prog, mix(.0, .02, lat) - .85*back))
        tgt = Vector((mix(0, .42, lat)*(1-back), pos.y+6, pos.z + (.0 + .66*back)))
        fl = mix(45, 32, ss(seg(z, .1, .5))) + 15*ss(seg(z, .62, 1))
    if t > 3.2:
        q = ss(seg(t, 3.2, 4.4)); pos = Vector((0, -8.3-.35*q, -.83-.35*q)); tgt = Vector((0, pos.y+6, pos.z+.66+.45*q)); fl = 47-3*q
    foc = d - .25 if t < 2.4 else mix(max(.5, 3.45-(pos.y-(G0.y-3.5))), 12, ss(seg(t, 2.64, 2.82))) if t < 2.88 else abs(pos.y) - .85
    S['cam'] = (look(pos, tgt, 5*math.sin(math.pi*seg(t, 0, 1.8)) - 14*math.sin(math.pi*z)), fl, foc, 5.6 if t < 2.4 else 9)
    return S

def worn(S, yaw=0, pitch=-4, roll=0):
    H = headM(yaw, pitch, roll); S[headE] = (H, True); eyewear(S, H @ ON); return H
def shot2(t):                                    # 4.4 - 5.0  low-angle portrait
    S = {}; base(S, sw=mix(-80, 40, seg(t, 4.4, 5.0)), rigaz=-8); u = seg(t, 4.4, 5.0); worn(S, mix(16, 4, ss(u)), -9)
    e = outexpo(u*.9); pos = sph((0, -.2, -.1), mix(5.4, 4.5, e), mix(46, 24, e), mix(-25, -18, e))
    S['cam'] = (look(pos, (0, -.15, .02), mix(-9, -4, e)), 52, 3.75, 4); return S
def shot3(t):                                    # 5.0 - 5.5  macro along the frame
    S = {}; base(S, sw=mix(50, 118, seg(t, 5.0, 5.5)), rigaz=0); worn(S, 0, -3); u = mix(t_(t, 5.0, 5.5), io(t_(t, 5.0, 5.5), 2.4), .7)
    f = Vector(lerp((.86, .45, .06), (.50, -.95, .10), u)); pos = Vector(lerp((2.15, .05, .32), (1.15, -2.35, .16), u))
    S['cam'] = (look(pos, f, mix(10, -5, u)), 62, (pos-f).length, 5.0); return S
def t_(t, a, b): return (t-a)/(b-a)
def shot4(t):                                    # 5.5 - 6.1  two-finger adjustment
    S = {}; base(S, sw=mix(-60, 50, seg(t, 5.5, 6.1)), rigaz=6); a = 1-(1-seg(t, 5.42, 5.66))**3; o = ss(seg(t, 5.94, 6.14))
    n = math.sin(math.pi*ss(seg(t, 5.70, 5.92)))
    H = headM(-7, -2+1.5*n, 1.2*n); S[headE] = (H, True)
    G_ = H @ ON @ Matrix.Translation((0, .0, .035*n)) @ Matrix.Rotation(R(-1.6*n), 4, 'Y'); eyewear(S, G_)
    R0 = headM(0, 0, 0) @ ON @ Matrix.Translation((0, .045, 0)); off = Vector((1.5, -.55, -1.7))*((1-a) + .55*o)
    S[handE] = (Matrix.Translation(off) @ G_ @ Matrix.Translation((0, .855, 0)) @ Matrix.Rotation(R(18*(1-a)), 4, 'Y'), True)
    u = seg(t, 5.5, 6.1); pos = sph((.35, -.5, -.05), mix(4.5, 4.0, u), mix(8, 22, ss(u)), -13)
    S['cam'] = (look(pos, (.42, -.4, -.02), 3), 52, 3.75, 4.5); return S
def shot5(t):                                    # 6.1 - 6.5  counter-orbit
    S = {}; base(S, sw=mix(-90, 90, seg(t, 6.1, 6.5)), rigaz=mix(30, -30, seg(t, 6.1, 6.5))); u = io(t_(t, 6.06, 6.54), 2.6)
    worn(S, mix(-26, 22, u), -6); pos = sph((0, -.1, .0), mix(5.0, 4.2, u), mix(62, -50, u), mix(-20, -8, u))
    S['cam'] = (look(pos, (0, -.1, .0), mix(12, -10, u)), 48, mix(5., 4.2, u)-.75, 5.6); return S
def shot6(t):                                    # 6.5 - 7.0  extreme lens close-up
    S = {}; base(S, sw=mix(-28, 34, ss(seg(t, 6.45, 7.0))), rigaz=mix(-10, 6, seg(t, 6.5, 7.0))); u = t_(t, 6.5, 7.0); worn(S, mix(10, 4, u), -2)
    f = (.40, -.93, .02); pos = sph(f, mix(1.75, 1.42, u), mix(-34, -16, u), mix(-6, 3, u))
    S['cam'] = (look(pos, f, mix(-8, -2, u)), 50, mix(1.72, 1.40, u), 7); return S
def shot7(t):                                    # 7.0 - 7.9  type, head turn, trails
    S = {}; base(S, sw=mix(-70, 90, ss(seg(t, 7.1, 7.9))), rigaz=mix(-14, 0, seg(t, 7, 7.9))); k = io(seg(t, 7.02, 7.72), 3)
    worn(S, mix(-38, 0, k), mix(2, -6, k), 2*math.sin(math.pi*k)); trails(S, t, 6.98, 8.05); wAb.pose(S, t, (0, 3.2, 1.55), 7.02, .022, .26)
    u = ss(seg(t, 7.0, 7.9)); pos = (mix(-.9, 0, u), -8.7+.2*u, -1.15); S['cam'] = (look(pos, (mix(-.10, 0, u), -.0, .26), 0), 44, 7.7, 8); return S
HERO = (None, (0, 0, .24))
def shot8(t):                                    # 7.9 - 10  crash zoom / orbit / pullback / locked hero
    S = {}; base(S, sw=mix(-90, 80, seg(t, 7.9, 8.45)) if t < 8.6 else mix(-62, 40, ss(seg(t, 8.7, 9.95))), rigaz=mix(26, 0, outexpo(seg(t, 8.0, 8.7))))
    worn(S, 10*math.sin(math.pi*seg(t, 7.95, 8.5)), mix(-6, -7, seg(t, 7.9, 8.6)))
    if t < 8.62: trails(S, t, 7.6, 8.62, -1, True, 2.5)
    a = inexpo(seg(t, 7.88, 8.12)); b = io(seg(t, 8.08, 8.42), 2.2); c = outexpo(seg(t, 8.36, 8.64))
    d = mix(mix(8.58, 2.3, a), 8.9, c); az = 62*math.sin(math.pi*b)*(1-c) if b < 1 else 0
    el = mix(mix(-9.4, -10, a), -11.2, c); T = lerp(lerp((0, 0, .26), (0, -.45, .02), a), HERO[1], c)
    pos = sph(T, d, az, el); fl = mix(mix(44, 36, a), 46, c)
    S['cam'] = (look(pos, T, 16*math.sin(math.pi*seg(t, 7.95, 8.55))), fl, max(1., d-.9), 9)
    if t < 7.96: wAb.pose(S, t, (0, 3.2, 1.55), 7.02, .022, .26)
    wK.pose(S, t, (0, 3.2, 2.02), 8.44, .016, .26, (0, 0, -1.2))
    wA.pose(S, t, (-3.5, 1.2, -.30), 8.52, .02, .26, (-3.0, 0, 0), align=0); wN.pose(S, t, (3.5, 1.2, -.30), 8.52, .02, .26, (3.0, 0, 0), align=1)
    return S
SHOTS = [(0, 132, shot1), (132, 150, shot2), (150, 165, shot3), (165, 183, shot4), (183, 195, shot5), (195, 210, shot6), (210, 237, shot7), (237, 300, shot8)]

# ------------------------------------------------------------- bake/render
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
def bake(fn, f0, f1):
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    lastq = {}
    steps = [f0-1 + i*.25 for i in range(int((f1-f0+2)*4)+1)]
    for f in steps:
        S = fn(f/FPS)
        for ob, v in S.items():
            if ob == 'cam':
                M, fl, foc, fs = v; ob = cam; cam_d.lens = fl; cam_d.dof.focus_distance = foc; cam_d.dof.aperture_fstop = fs
                for p in ('lens', 'dof.focus_distance', 'dof.aperture_fstop'): cam_d.keyframe_insert(p, frame=f)
            elif isinstance(ob, tuple):
                c = ob[1].data; c.bevel_factor_start, c.bevel_factor_end = v
                c.keyframe_insert('bevel_factor_start', frame=f); c.keyframe_insert('bevel_factor_end', frame=f); continue
            else:
                M, vis = v
                if f == int(f) or True:
                    for q in [ob, *ob.children_recursive]:
                        if q.type != 'EMPTY' and q not in S: q.hide_render = not vis; q.keyframe_insert('hide_render', frame=f)
                    if ob.type != 'EMPTY': ob.hide_render = not vis; ob.keyframe_insert('hide_render', frame=f)
            l, q, s = M.decompose()
            if ob in lastq: q.make_compatible(lastq[ob])
            lastq[ob] = q; ob.location, ob.rotation_quaternion, ob.scale = l, q, s
            for p in ('location', 'rotation_quaternion', 'scale'): ob.keyframe_insert(p, frame=f)

r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, A.scale; r.fps = FPS
c = sc.cycles; c.samples = A.spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_prefilter = 'FAST'; c.denoising_quality = 'BALANCED'
c.max_bounces = 9; c.transmission_bounces = 8; c.transparent_max_bounces = 10; c.glossy_bounces = 3; c.diffuse_bounces = 1
c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = .3
r.use_motion_blur = not A.noblur; r.motion_blur_shutter = .55; r.use_persistent_data = True
sc.view_settings.view_transform = 'Standard'
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'DWAA'
a, _, st = A.frames.partition(':'); lo, _, hi = a.partition('-'); want = set(range(int(lo), int(hi or lo)+1, int(st or 1)))
os.makedirs(A.out, exist_ok=True)
for f0, f1, fn in SHOTS:
    todo = [f for f in range(f0, f1) if f in want and not os.path.exists(f'{A.out}/{f:04d}.exr')]
    if not todo: continue
    bake(fn, f0, f1)
    for f in todo:
        sc.frame_set(f); r.filepath = f'{A.out}/tmp_{os.getpid()}.exr'; bpy.ops.render.render(write_still=True)
        os.replace(r.filepath, f'{A.out}/{f:04d}.exr'); print('done', f, flush=True)
