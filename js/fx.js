/* =========================================================
   fx.js – physics, warp and transition effects
   - Page transitions (gradient panels sweep between pages)
   - Warp grid: spring-mass mesh in the hero that bends & ripples
   - Jelly warp: SVG displacement wobble on images
   - (Interest brick-breaker game lives in game.js)
   - Spring tilt cards, magnetic buttons, soft cursor glow
   - Bouncy split letters, scroll-velocity marquee
   ========================================================= */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  const root = document.documentElement;

  /* ---------- Tiny spring + shared animation loop ---------- */
  class Spring {
    constructor(value = 0, stiffness = 0.12, damping = 0.78) {
      this.x = value; this.v = 0; this.target = value;
      this.k = stiffness; this.d = damping;
    }
    step() {
      this.v += (this.target - this.x) * this.k;
      this.v *= this.d;
      this.x += this.v;
      return Math.abs(this.v) > 0.001 || Math.abs(this.target - this.x) > 0.001;
    }
  }
  const tickers = new Set();
  const loop = () => {
    tickers.forEach(fn => { if (fn() === false) tickers.delete(fn); });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  /* ---------- 1. Page transitions ---------- */
  const overlay = document.querySelector(".pt");
  const reveal = () => setTimeout(() => root.classList.add("pt-ready"), 30);
  if (document.readyState === "complete") reveal(); else addEventListener("load", reveal);
  setTimeout(reveal, 1200); // safety net if a resource is slow

  addEventListener("pageshow", e => {
    if (e.persisted) { root.classList.remove("pt-leave"); root.classList.add("pt-ready"); }
  });

  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || reduce || !overlay) return;
    if (a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html?$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    if (url.pathname === location.pathname) return;
    root.classList.remove("pt-ready");
    root.classList.add("pt-leave");
    setTimeout(() => (location.href = url.href), 650);
  });

  if (reduce) return; // everything below is motion – skip for reduced-motion users

  /* ---------- 2. Warp grid ----------
     Homepage: inside the hero (#warp-grid).
     Other pages: a fixed full-screen net behind all the content. */
  let gridCanvas = document.getElementById("warp-grid");
  let pageWide = false;
  if (!gridCanvas) {
    gridCanvas = document.createElement("canvas");
    gridCanvas.className = "bg-grid";
    gridCanvas.setAttribute("aria-hidden", "true");
    document.body.prepend(gridCanvas);
    pageWide = true;
  }
  warpGrid(gridCanvas, pageWide);

  function warpGrid(canvas, fixed) {
    const ctx = canvas.getContext("2d");
    // net colour comes from the theme (--grid-rgb), re-read when the theme switches
    let rgb = "31,45,230", wave = "0,140,255", base = 0.09;
    const readTheme = () => {
      const cs = getComputedStyle(document.documentElement);
      rgb = cs.getPropertyValue("--grid-rgb").trim() || rgb;
      wave = cs.getPropertyValue("--wave-rgb").trim() || wave;
      base = document.documentElement.dataset.theme === "dark" ? 0.14 : 0.09;
    };
    readTheme();
    addEventListener("themechange", readTheme);
    const hero = fixed ? document.documentElement : canvas.parentElement;
    const events = fixed ? document : hero;
    const GAP = 44;
    let W, H, cols, rows, pts = [];
    const mouse = { x: -9999, y: -9999, vx: 0, vy: 0 };
    // click waves: a ring that travels out across the net, with a glow riding on it
    let waves = [];
    const BAND = 64, WAVE_SPEED = 7.5;
    const waveGlow = (x, y) => {                       // 0..1: how close (x, y) is to a wavefront
      let g = 0;
      for (const w of waves) {
        const k = 1 - Math.abs(Math.hypot(x - w.x, y - w.y) - w.r) / BAND;
        if (k > 0) g = Math.max(g, k * k * w.life);
      }
      return g;
    };

    const build = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = fixed ? innerWidth : hero.clientWidth; H = fixed ? innerHeight : hero.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + "px"; canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(W / GAP) + 2; rows = Math.ceil(H / GAP) + 2;
      pts = [];
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const ox = (c - 1) * GAP, oy = (r - 1) * GAP;
          pts.push({ ox, oy, x: ox, y: oy, vx: 0, vy: 0 });
        }
    };
    build();
    addEventListener("resize", build);

    const toLocal = e => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    events.addEventListener("pointermove", e => {
      const [x, y] = toLocal(e);
      mouse.vx = x - mouse.x; mouse.vy = y - mouse.y;
      if (Math.abs(mouse.vx) > 200) mouse.vx = mouse.vy = 0;
      mouse.x = x; mouse.y = y;
    });
    events.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
    const ripple = (x, y, power) => {
      pts.forEach(p => {
        const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
        if (d < 340) { const f = (1 - d / 340) * power; p.vx += dx / d * f; p.vy += dy / d * f; }
      });
    };
    events.addEventListener("pointerdown", e => {
      if (e.target.closest("a, button, input, select, textarea, label, video, .game-stage")) return;
      const [x, y] = toLocal(e);
      ripple(x, y, 12);
      waves.push({ x, y, r: 0, life: 1 });
      if (waves.length > 4) waves.shift();
    });
    // gentle automatic pulses so the grid feels alive on touch devices too
    setInterval(() => { if (!document.hidden) ripple(Math.random() * W, Math.random() * H, 6); }, 3500);

    let visible = true;
    if (!fixed) new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(hero);

    tickers.add(() => {
      if (!visible) return;
      const R = 170;
      const maxR = Math.hypot(W, H) * 0.9;
      waves.forEach(w => { w.r += WAVE_SPEED; w.life = Math.max(0, 1 - w.r / maxR); });
      waves = waves.filter(w => w.life > 0.02);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], c = i % cols, r = (i / cols) | 0;
        // spring back to rest position
        let ax = (p.ox - p.x) * 0.035, ay = (p.oy - p.y) * 0.035;
        // couple with neighbours so disturbances travel as waves
        let nx = 0, ny = 0, n = 0;
        if (c > 0) { const q = pts[i - 1]; nx += q.x - q.ox; ny += q.y - q.oy; n++; }
        if (c < cols - 1) { const q = pts[i + 1]; nx += q.x - q.ox; ny += q.y - q.oy; n++; }
        if (r > 0) { const q = pts[i - cols]; nx += q.x - q.ox; ny += q.y - q.oy; n++; }
        if (r < rows - 1) { const q = pts[i + cols]; nx += q.x - q.ox; ny += q.y - q.oy; n++; }
        ax += (nx / n - (p.x - p.ox)) * 0.09; ay += (ny / n - (p.y - p.oy)) * 0.09;
        // cursor pushes points away and drags them along
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < R && d > 0.1) {
          const f = (1 - d / R) ** 2;
          ax += dx / d * f * 3.2 + mouse.vx * f * 0.12;
          ay += dy / d * f * 3.2 + mouse.vy * f * 0.12;
        }
        // a passing wavefront lifts the net outwards
        for (const w of waves) {
          const wx = p.ox - w.x, wy = p.oy - w.y, wd = Math.hypot(wx, wy) || 1, del = wd - w.r;
          if (del > -BAND && del < BAND) {
            const f = Math.cos(del / BAND * Math.PI / 2) * 1.25 * w.life;
            ax += wx / wd * f; ay += wy / wd * f;
          }
        }
        p.vx = (p.vx + ax) * 0.9; p.vy = (p.vy + ay) * 0.9;
      }
      mouse.vx *= 0.8; mouse.vy *= 0.8;
      pts.forEach(p => { p.x += p.vx; p.y += p.vy; });

      ctx.clearRect(0, 0, W, H);
      // soft glowing ring riding on each wavefront
      waves.forEach(w => {
        const inner = Math.max(0, w.r - BAND * 1.2), outer = w.r + BAND * 1.2;
        const g = ctx.createRadialGradient(w.x, w.y, inner, w.x, w.y, outer);
        g.addColorStop(0, `rgba(${wave},0)`);
        g.addColorStop(0.5, `rgba(${wave},${0.2 * w.life})`);
        g.addColorStop(1, `rgba(${wave},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w.x, w.y, outer, 0, 6.283); ctx.fill();
      });
      const seg = (a, b) => {
        const stretch = Math.min(1, (Math.abs(a.x - a.ox) + Math.abs(a.y - a.oy)) / 26);
        const gl = waves.length ? waveGlow((a.x + b.x) / 2, (a.y + b.y) / 2) : 0;
        if (gl > 0.02) {                               // lines light up as the wave passes
          ctx.strokeStyle = `rgba(${wave},${Math.min(1, base + stretch * 0.6 + gl * 0.85)})`;
          ctx.lineWidth = 1 + gl * 1.4;
        } else {
          ctx.strokeStyle = `rgba(${rgb},${base + stretch * 0.6})`;
          ctx.lineWidth = 1;
        }
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      };
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const p = pts[r * cols + c];
          if (c < cols - 1) seg(p, pts[r * cols + c + 1]);
          if (r < rows - 1) seg(p, pts[(r + 1) * cols + c]);
          const s = Math.hypot(p.x - p.ox, p.y - p.oy);
          const pg = waves.length ? waveGlow(p.x, p.y) : 0;
          if (pg > 0.3) {                              // bright sparks where the wave crosses the grid
            ctx.fillStyle = `rgba(${wave},${pg})`;
            ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 + pg * 2.5, 0, 6.283); ctx.fill();
          } else if (s > 2) {
            ctx.fillStyle = `rgba(${rgb},${Math.min(1, s / 20)})`;
            ctx.beginPath(); ctx.arc(p.x, p.y, 1.2 + Math.min(s / 8, 3), 0, 6.283); ctx.fill();
          }
        }
    });
  }

  /* ---------- 3. Jelly warp on images (SVG displacement) ---------- */
  const svgNS = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(svgNS, "svg");
  defs.setAttribute("width", "0"); defs.setAttribute("height", "0");
  defs.style.position = "absolute";
  document.body.appendChild(defs);

  document.querySelectorAll(".warp").forEach((el, i) => {
    const id = "warp-" + i;
    defs.insertAdjacentHTML("beforeend",
      `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%">
         <feTurbulence type="fractalNoise" baseFrequency="0.015 0.03" numOctaves="2" seed="${i + 2}" result="n"/>
         <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/>
       </filter>`);
    const disp = defs.querySelector(`#${id} feDisplacementMap`);
    const turb = defs.querySelector(`#${id} feTurbulence`);
    const spring = new Spring(0, 0.08, 0.86);
    let running = false, t = 0;
    const kick = power => {
      spring.v += power;
      el.style.filter = `url(#${id})`;
      if (running) return;
      running = true;
      tickers.add(() => {
        const moving = spring.step();
        t += 0.02;
        turb.setAttribute("baseFrequency", `${0.015 + Math.sin(t) * 0.004} ${0.03 + Math.cos(t) * 0.006}`);
        disp.setAttribute("scale", spring.x.toFixed(2));
        if (!moving) { el.style.filter = ""; running = false; return false; }
      });
    };
    const host = el.closest(".project, .avatar-wrap, .card") || el;
    host.addEventListener("pointerenter", () => kick(14));
    host.addEventListener("pointerdown", () => kick(24));
  });

  /* ---------- 5. Spring tilt cards with glare ---------- */
  document.querySelectorAll(".grid .card, .tilt").forEach(el => {
    const rx = new Spring(0, 0.1, 0.75), ry = new Spring(0, 0.1, 0.75), lift = new Spring(0, 0.1, 0.72);
    let active = false;
    const run = () => {
      if (active) return; active = true;
      tickers.add(() => {
        const m = [rx.step(), ry.step(), lift.step()].some(Boolean);
        el.style.transform = `perspective(900px) rotateX(${rx.x}deg) rotateY(${ry.x}deg) translateY(${-lift.x}px)`;
        if (!m) { active = false; if (!lift.target) el.style.transform = ""; return false; }
      });
    };
    el.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      ry.target = (px - 0.5) * 16; rx.target = (0.5 - py) * 12; lift.target = 8;
      el.style.setProperty("--mx", px * 100 + "%"); el.style.setProperty("--my", py * 100 + "%");
      run();
    });
    el.addEventListener("pointerleave", () => { rx.target = ry.target = lift.target = 0; run(); });
  });

  /* ---------- 6. Magnetic buttons ---------- */
  document.querySelectorAll(".btn, .socials a, .filter").forEach(el => {
    const sx = new Spring(0, 0.15, 0.7), sy = new Spring(0, 0.15, 0.7);
    let active = false;
    const run = () => {
      if (active) return; active = true;
      tickers.add(() => {
        const m = sx.step() | sy.step();
        el.style.transform = `translate(${sx.x}px, ${sy.x}px)`;
        if (!m) { active = false; return false; }
      });
    };
    el.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      sx.target = (e.clientX - r.left - r.width / 2) * 0.35;
      sy.target = (e.clientY - r.top - r.height / 2) * 0.45;
      run();
    });
    el.addEventListener("pointerleave", () => { sx.target = sy.target = 0; run(); });
  });

  /* ---------- 7b. Light glow that follows the cursor ---------- */
  if (finePointer) {
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    document.body.appendChild(glow);
    // a slow, soft spring so the light trails behind the cursor
    const gx = new Spring(innerWidth / 2, 0.06, 0.82), gy = new Spring(innerHeight / 2, 0.06, 0.82);
    const size = new Spring(1, 0.08, 0.7);
    addEventListener("pointermove", e => {
      gx.target = e.clientX; gy.target = e.clientY;
      size.target = e.target.closest("a, button, .ball, .card") ? 1.12 : 1;
      glow.classList.add("on");
      // cards light up their edge nearest the cursor
      const card = e.target.closest(".card");
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--gx", e.clientX - r.left + "px");
        card.style.setProperty("--gy", e.clientY - r.top + "px");
      }
    });
    addEventListener("pointerdown", () => (size.v += 0.2));           // small pulse on click
    document.addEventListener("pointerleave", () => glow.classList.remove("on"));
    tickers.add(() => {
      gx.step(); gy.step(); size.step();
      glow.style.transform = `translate(${gx.x}px, ${gy.x}px) translate(-50%, -50%) scale(${size.x})`;
    });
  }

  /* ---------- 8. Bouncy split letters ---------- */
  document.querySelectorAll("[data-split]").forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const word = document.createElement("span");
            word.className = "w";
            [...part].forEach(ch => {
              const s = document.createElement("span");
              s.className = "ch"; s.textContent = ch; s.style.setProperty("--i", i++);
              word.append(s);
            });
            frag.append(word);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    el.setAttribute("aria-label", el.textContent.trim());
    walk(el);
    [...el.children].forEach(c => c.setAttribute("aria-hidden", "true"));
  });

  /* ---------- 9. Scroll-velocity marquee ---------- */
  const track = document.querySelector(".marquee-track");
  if (track) {
    let offset = 0, lastY = scrollY, vel = 0;
    const skew = new Spring(0, 0.1, 0.7);
    tickers.add(() => {
      const dy = scrollY - lastY; lastY = scrollY;
      vel += (dy - vel) * 0.2;
      skew.target = Math.max(-18, Math.min(18, vel * 0.6));
      skew.step();
      offset -= 1.2 + Math.abs(vel) * 0.4;
      const half = track.scrollWidth / 2;
      if (-offset > half) offset += half;
      track.style.transform = `translateX(${offset}px) skewX(${-skew.x}deg)`;
    });
  }
})();
