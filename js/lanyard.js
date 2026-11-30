/* Hero photo as an ID badge hanging on a stretchy lanyard.
   Physics (Verlet): the strap is a chain of points with soft (elastic) links, fixed at the top.
   The badge is a heavy point hanging under the strap's end on a rigid link, so it swings like a
   real pendulum. It drops in when the page opens, can be dragged (the strap stretches), and hops
   when you tap it. */
(() => {
  const wrap = document.querySelector(".lanyard");
  if (!wrap) return;
  const badge = wrap.querySelector(".badge");
  const svg = wrap.querySelector(".strap");
  const paths = svg.querySelectorAll("path");
  const maskRect = svg.querySelector("#strap-mask-rect"), fade = svg.querySelector("#strap-fade");
  const hero = wrap.closest(".hero") || document.body;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const N = 14;            // strap points
  const G = 0.55;          // gravity per step
  const DAMP = 0.989;      // velocity kept per step (air)
  const STRAP_K = 0.15;    // how strongly strap links pull back (lower = stretchier)
  const ITER = 6;          // constraint passes per step
  const HOOK = 38;         // strap end sits on top of the metal hook
  const BADGE_W = 0.3;    // badge "inverse mass" (heavy compared with the strap points)

  let A, restTop, L0, seg, R, H;
  let pts = [];            // strap points {x, y, px, py, w}
  let C;                   // badge centre of mass
  let drag = null, running = false, calm = 0, settle = 0;   // settle: extra damping frames after letting go

  const pt = (x, y, w) => ({ x, y, px: x, py: y, w });
  const maxLen = () => (restTop.y - A.y - HOOK) * 1.85;   // longest the strap may stretch

  function measure() {
    const w = wrap.getBoundingClientRect(), h = hero.getBoundingClientRect();
    const stacked = innerWidth <= 980;
    const D = stacked ? 150 : Math.max(150, w.top - h.top + 40);  // strap comes from above the hero edge
    H = w.height;
    restTop = { x: w.width / 2, y: 0 };            // badge top-centre at rest
    A = { x: restTop.x, y: -D };
    R = HOOK + H / 2;                              // strap end -> badge centre
    L0 = (D - HOOK) * 0.86;                        // natural strap length; the badge's weight stretches it
    seg = L0 / (N - 1);
    fade.setAttribute("y1", A.y); fade.setAttribute("y2", A.y + Math.min(130, D * 0.5));
    maskRect.setAttribute("x", -3000); maskRect.setAttribute("y", A.y - 10);
    maskRect.setAttribute("width", 6000); maskRect.setAttribute("height", 6000);
  }

  function build(dropIn) {
    pts = [];
    const end = dropIn ? { x: A.x + 26, y: A.y + 40 } : { x: restTop.x, y: restTop.y - HOOK };
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      // when dropping in, the strap starts bunched up near the top
      pts.push(pt(A.x + (end.x - A.x) * u + (dropIn ? Math.sin(u * 9) * 14 : 0), A.y + (end.y - A.y) * u, i === 0 ? 0 : 1));
    }
    const e = pts[N - 1];
    C = pt(e.x + (dropIn ? 70 : 0), e.y + (dropIn ? R * 0.92 : R), BADGE_W);
  }

  function link(a, b, len, k) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, wsum = a.w + b.w;
    if (!wsum) return;
    const diff = (d - len) / d * k;
    a.x += dx * diff * a.w / wsum; a.y += dy * diff * a.w / wsum;
    b.x -= dx * diff * b.w / wsum; b.y -= dy * diff * b.w / wsum;
  }

  function integrate(p) {
    if (!p.w) return;
    const k = settle > 0 ? 0.98 : DAMP;
    const vx = (p.x - p.px) * k, vy = (p.y - p.py) * k;
    p.px = p.x; p.py = p.y;
    p.x += vx; p.y += vy + G * (p === C ? 1 : 0.12);   // the strap is light; the badge carries the weight
  }

  function sub() {
    {
      pts.forEach(integrate);
      if (drag) {
        // the badge follows the pointer, but never further than the strap can stretch
        let tx = drag.tx, ty = drag.ty;
        const dx = tx - A.x, dy = ty - A.y, d = Math.hypot(dx, dy), lim = maxLen() + R;
        if (d > lim) { tx = A.x + dx / d * lim; ty = A.y + dy / d * lim; }
        C.px = C.x; C.py = C.y; C.x += (tx - C.x) * 0.5; C.y += (ty - C.y) * 0.5;
      }
      else integrate(C);
      const cw = C.w; if (drag) C.w = 0;           // while held, the badge follows the pointer
      for (let it = 0; it < ITER; it++) {
        for (let i = 0; i < N - 1; i++) {
          // elastic: links only resist stretching, and only softly
          const a = pts[i], b = pts[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y);
          link(a, b, seg, d > seg ? STRAP_K : 0.02);
        }
        link(pts[N - 1], C, R, 1);                 // badge hangs rigidly below the hook
      }
      C.w = cw;
      // keep the stretch reasonable
    }
  }
  const badgeTop = () => { const e = pts[N - 1], ang = Math.atan2(-(C.x - e.x), C.y - e.y); return { x: e.x - Math.sin(ang) * HOOK, y: e.y + Math.cos(ang) * HOOK }; };
  // pick the strap length so that, with the badge hanging from it, it rests exactly in its layout spot
  function calibrate() {
    const restOff = L => { L0 = L; seg = L0 / (N - 1); build(false); for (let i = 0; i < 700; i++) sub(); return badgeTop().y - restTop.y; };
    let lo = 10, hi = Math.abs(A.y) * 1.2;           // too short ... too long
    for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (restOff(mid) > 0) hi = mid; else lo = mid; }
    restOff((lo + hi) / 2);
  }
  function step() {
    sub(); sub(); sub(); if (settle > 0) settle--;   // three sub-steps per frame: quicker motion
    render();
    const e = pts[N - 1];
    const speed = Math.abs(C.x - C.px) + Math.abs(C.y - C.py) + Math.abs(e.x - e.px) + Math.abs(e.y - e.py);
    calm = !drag && speed < 0.02 ? calm + 1 : 0;
    if (calm > 45) { running = false; return; }
    requestAnimationFrame(step);
  }
  const wake = () => { calm = 0; if (!running) { running = true; requestAnimationFrame(step); } };

  function render() {
    const e = pts[N - 1];
    // badge: rotate so its centre hangs along the hook -> centre line
    const ang = Math.atan2(-(C.x - e.x), C.y - e.y);
    const s = Math.sin(ang), c = Math.cos(ang);
    const top = { x: e.x - s * HOOK, y: e.y + c * HOOK };          // badge top-centre
    badge.style.transform = `translate(${(top.x - restTop.x).toFixed(2)}px, ${(top.y - restTop.y).toFixed(2)}px) rotate(${ang.toFixed(4)}rad)`;
    // strap: smooth curve through the points (Catmull-Rom -> cubic Bezier)
    let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < N - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${(p1.x + (p2.x - p0.x) / 6).toFixed(1)} ${(p1.y + (p2.y - p0.y) / 6).toFixed(1)} ${(p2.x - (p3.x - p1.x) / 6).toFixed(1)} ${(p2.y - (p3.y - p1.y) / 6).toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    paths.forEach(el => el.setAttribute("d", d));
  }

  // ---- drag & tap
  const local = ev => { const r = wrap.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  badge.addEventListener("pointerdown", ev => {
    if (reduce || ev.button > 0) return;
    const m = local(ev);
    drag = { ox: C.x - m.x, oy: C.y - m.y, tx: C.x, ty: C.y, sx: ev.clientX, sy: ev.clientY, t: performance.now(), moved: 0 };
    badge.setPointerCapture(ev.pointerId); badge.classList.add("dragging");
    wake();
  });
  badge.addEventListener("pointermove", ev => {
    if (!drag) return;
    const m = local(ev); drag.tx = m.x + drag.ox; drag.ty = m.y + drag.oy;
    drag.moved = Math.max(drag.moved, Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy));
  });
  const release = () => {
    if (!drag) return;
    const tap = drag.moved < 6 && performance.now() - drag.t < 350;
    drag = null; badge.classList.remove("dragging");
    // let go: keep the throw, but not so hard that the strap catapults the badge off screen
    const vx = C.x - C.px, vy = C.y - C.py, sp = Math.hypot(vx, vy), cap = 14;
    if (sp > cap) { C.px = C.x - vx / sp * cap; C.py = C.y - vy / sp * cap; }
    pts.forEach(p => { p.px = p.x - (p.x - p.px) * 0.4; p.py = p.y - (p.y - p.py) * 0.4; });
    if (!tap) settle = 5;
    if (tap) {                                     // quick press: the badge hops up and wobbles
      const dir = Math.random() < 0.5 ? -1 : 1;
      C.py = C.y + 15; C.px = C.x - dir * 3.5;
    }
    wake();
  };
  badge.addEventListener("pointerup", release);
  badge.addEventListener("pointercancel", release);


  // ---- start
  measure();
  calibrate();
  build(!reduce);
  render();
  if (!reduce) wake();
  addEventListener("resize", () => { measure(); calibrate(); build(false); render(); wake(); });
})();
