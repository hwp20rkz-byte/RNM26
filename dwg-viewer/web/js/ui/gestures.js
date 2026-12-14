// Жесты: панорамирование одним пальцем/мышью, масштаб щипком и колесом, двойное касание.
// Во время жеста холст сдвигается CSS-трансформацией (мгновенно), полная перерисовка — по окончании.

export class Gestures {
  /**
   * @param {HTMLElement} el элемент, принимающий указатели
   * @param {import('../renderer.js').Renderer} r
   * @param {{ redraw: Function, onTap?: Function, onMove?: Function, tool?: () => any }} cb
   */
  constructor(el, r, cb) {
    this.el = el; this.r = r; this.cb = cb;
    this.ptrs = new Map();
    this.base = null; // вид в момент последней полной отрисовки
    this.idleTimer = 0;
    this.downAt = null;
    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.move(e));
    el.addEventListener('pointerup', (e) => this.up(e));
    el.addEventListener('pointercancel', (e) => this.up(e, true));
    el.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    el.addEventListener('dblclick', (e) => { e.preventDefault(); this.zoomBy(e.offsetX, e.offsetY, 2); });
    this.lastTap = 0;
  }

  targets() { return this.cb.targets ? this.cb.targets() : [this.r.canvas]; }

  pos(e) {
    const b = this.el.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  }

  snapshot() {
    if (!this.base) this.base = { ...this.r.view };
  }

  /** Превью: холст смещается/масштабируется трансформацией относительно последнего кадра. */
  preview() {
    const b = this.base, v = this.r.view, r = this.r;
    if (!b) return;
    const k = v.zoom / b.zoom;
    // экранная точка мировой (b.cx, b.cy) → центр в старом кадре, в новом — сюда:
    const sx = (b.cx - v.cx) * v.zoom + r.w / 2, sy = (v.cy - b.cy) * v.zoom + r.h / 2;
    const tx = sx - (r.w / 2) * k, ty = sy - (r.h / 2) * k;
    const tf = `translate(${tx}px, ${ty}px) scale(${k})`;
    for (const c of this.targets()) c.style.transform = tf;
    clearTimeout(this.idleTimer);
    // если палец замер — дорисовываем, не дожидаясь отпускания
    this.idleTimer = setTimeout(() => { if (this.ptrs.size) this.commit(); }, 180);
  }

  commit() {
    clearTimeout(this.idleTimer);
    for (const c of this.targets()) c.style.transform = '';
    this.base = null;
    this.cb.redraw();
  }

  zoomBy(sx, sy, f) {
    this.snapshot();
    this.r.zoomAt(sx, sy, f);
    this.commit();
  }

  down(e) {
    const tool = this.cb.tool?.();
    if (tool?.capture && this.ptrs.size === 0 && (e.pointerType === 'touch' || e.button === 0)) {
      // инструмент (пометки) забирает одиночный указатель
      if (tool.down(this.pos(e), e)) { this.el.setPointerCapture(e.pointerId); this.toolPtr = e.pointerId; return; }
    }
    this.el.setPointerCapture(e.pointerId);
    this.ptrs.set(e.pointerId, this.pos(e));
    if (this.ptrs.size === 1) this.downAt = { p: this.pos(e), t: performance.now(), moved: false };
    else if (this.downAt) this.downAt.moved = true;
    if (this.ptrs.size === 2) this.pinch = this.pinchState();
  }

  pinchState() {
    const [a, b] = [...this.ptrs.values()];
    return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  }

  move(e) {
    const p = this.pos(e);
    this.cb.onMove?.(p);
    if (this.toolPtr === e.pointerId) { this.cb.tool?.()?.move(p, e); return; }
    if (!this.ptrs.has(e.pointerId)) { this.cb.tool?.()?.hover?.(p); return; }
    const prev = this.ptrs.get(e.pointerId);
    this.ptrs.set(e.pointerId, p);
    if (this.downAt && Math.hypot(p[0] - this.downAt.p[0], p[1] - this.downAt.p[1]) > 8) this.downAt.moved = true;
    if (!this.downAt?.moved && this.ptrs.size === 1) return;
    this.snapshot();
    if (this.ptrs.size === 1) {
      this.r.panBy(p[0] - prev[0], p[1] - prev[1]);
    } else if (this.ptrs.size === 2 && this.pinch) {
      const s = this.pinchState();
      this.r.panBy(s.c[0] - this.pinch.c[0], s.c[1] - this.pinch.c[1]);
      this.r.zoomAt(s.c[0], s.c[1], s.d / this.pinch.d);
      this.pinch = s;
    }
    this.preview();
  }

  up(e, cancel = false) {
    if (this.toolPtr === e.pointerId) { this.toolPtr = null; this.cb.tool?.()?.up(this.pos(e), e); return; }
    if (!this.ptrs.has(e.pointerId)) return;
    this.ptrs.delete(e.pointerId);
    if (this.ptrs.size === 1) this.pinch = null;
    if (this.ptrs.size) return;
    const d = this.downAt;
    this.downAt = null;
    if (this.base) { this.commit(); return; }
    if (cancel || !d || d.moved) return;
    const p = this.pos(e);
    const now = performance.now();
    if (now - d.t > 550) { this.cb.onLongPress?.(p); return; }
    if (e.pointerType === 'touch' && now - this.lastTap < 300 && Math.hypot(p[0] - this.lastTapP[0], p[1] - this.lastTapP[1]) < 30) {
      this.lastTap = 0;
      this.zoomBy(p[0], p[1], 2);
      return;
    }
    this.lastTap = now; this.lastTapP = p;
    this.cb.onTap?.(p, e);
  }

  wheel(e) {
    e.preventDefault();
    const [sx, sy] = this.pos(e);
    this.snapshot();
    if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      this.r.zoomAt(sx, sy, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)));
    } else {
      this.r.panBy(-e.deltaX, -e.deltaY);
    }
    this.preview();
    clearTimeout(this.wheelTimer);
    this.wheelTimer = setTimeout(() => this.commit(), 140);
  }
}
