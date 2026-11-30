/* =========================================================
   Interest Slingshot – pull back, fling, knock down towers.
   Each coloured block is one of my interests; when it topples,
   a fact about me is revealed. Physics by Matter.js.
   Every second shot is a POWER BALL: heavier, faster, and it
   explodes on impact, blasting nearby blocks outwards.
   Blocks and planks crack when hit and shatter into pieces
   once they take enough damage (from the ball, the blast,
   or crashing into each other).
   Controls: drag the ball back and release (mouse / touch),
   or focus the game and use ↑ ↓ (angle), ← → (power), Space (fire).
   ========================================================= */
(() => {
  const stage = document.getElementById("game-stage");
  if (!stage) return;

  /* ---- Edit these to describe your own interests ---- */
  const INTERESTS = [
    { icon: "camera", name: "Photography", fact: "I love taking street and nature photos on weekends.", c: ["#1f2de6", "#00d4ff"] },
    { icon: "gamepad", name: "Gaming", fact: "Strategy and puzzle games got me curious about how software works.", c: ["#ff6584", "#1f2de6"] },
    { icon: "shuttle", name: "Badminton", fact: "I play badminton with my friends to stay active.", c: ["#4caf50", "#00d4ff"] },
    { icon: "music", name: "Music", fact: "I always code with a lo-fi playlist in the background.", c: ["#ffc107", "#ff6584"] },
    { icon: "plane", name: "Travelling", fact: "Exploring new places inspires my colour palettes and designs.", c: ["#00d4ff", "#1f2de6"] },
    { icon: "book", name: "Reading", fact: "I enjoy tech blogs and a good mystery novel.", c: ["#1f2de6", "#ff6584"] },
    { icon: "utensils", name: "Cooking", fact: "Cooking is like coding: follow the recipe, then improvise.", c: ["#ff9800", "#ffc107"] },
    { icon: "cpu", name: "Technology", fact: "I keep up with new web tools and AI to keep learning.", c: ["#00bcd4", "#4caf50"] }
  ];

  /* clean line icons (24x24 paths): used on the blocks, the tags and the fact box */
  const ICONS = {
    camera: "M3 8a2 2 0 0 1 2-2h2.5L9 4h6l1.5 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8.5 13a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0",
    gamepad: "M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6L2 14.5a2.5 2.5 0 0 0 4.6 1.5L8 14h8l1.4 2a2.5 2.5 0 0 0 4.6-1.5l-.7-5.9A4 4 0 0 0 17.3 5z",
    ball: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7.5l4.3 3.1-1.6 5h-5.4l-1.6-5zM12 7.5V3M16.3 10.6l4.3-1.4M14.7 15.6l2.6 3.7M9.3 15.6l-2.6 3.7M7.7 10.6 3.4 9.2",
    shuttle: "M9 18h6a3 3 0 0 1-6 0zM9 18 5 4h14l-4 14M12 18V4M10.5 18 8.5 4M13.5 18l2-14M6.8 11h10.4",
    music: "M9 18V5l11-2v13M6 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
    plane: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
    book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5",
    utensils: "M4 2v5a3 3 0 0 0 6 0V2M7 2v20M17 22V2c-2.2 1.5-3.2 4-3.2 7v4H17",
    cpu: "M6 6h12v12H6zM9.5 9.5h5v5h-5zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4",
    target: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0"
  };
  const svgIcon = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
  const iconPaths = {};
  const iconPath = n => iconPaths[n] || (iconPaths[n] = new Path2D(ICONS[n]));
  const SHOTS = 6;

  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const msg = document.getElementById("game-msg");
  const msgTitle = msg.querySelector("h3"), msgText = msg.querySelector("p"), msgBtn = msg.querySelector("button");
  const scoreEl = document.getElementById("score"), shotsEl = document.getElementById("shots"), foundEl = document.getElementById("found");
  const factBox = document.getElementById("game-fact");
  const unlocked = document.getElementById("unlocked");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const showMsg = (title, text, btn) => {
    msgTitle.textContent = title; msgText.textContent = text;
    msgBtn.textContent = btn; msgBtn.hidden = !btn; msg.hidden = false;
  };

  if (!window.Matter) {
    showMsg("Game unavailable", "The physics engine couldn't load. Check your internet connection and refresh.", "");
    return;
  }
  const { Engine, Bodies, Body, Composite, Events, Sleeping } = Matter;

  unlocked.innerHTML = INTERESTS.map((it, i) =>
    `<button type="button" class="tag" data-i="${i}" aria-label="${it.name} (locked)">${svgIcon(it.icon)} ${it.name}</button>`).join("");

  // fact box: pops with the latest fact; clicking an unlocked tag shows its fact again
  const showFact = (i, fresh) => {
    const it = INTERESTS[i];
    factBox.innerHTML = `<span class="emoji">${svgIcon(it.icon)}</span><p><strong>${it.name}${fresh ? " unlocked!" : ""}</strong> ${it.fact}</p>`;
    factBox.classList.remove("pop"); void factBox.offsetWidth; factBox.classList.add("pop");
  };
  unlocked.addEventListener("click", e => {
    const tag = e.target.closest(".tag");
    if (!tag) return;
    const i = +tag.dataset.i;
    if (tag.classList.contains("got")) { showFact(i); return; }
    factBox.innerHTML = `<span class="emoji">${svgIcon(INTERESTS[i].icon)}</span><p><strong>${INTERESTS[i].name} is still locked.</strong> Knock its block over to reveal the fact.</p>`;
    factBox.classList.remove("pop"); void factBox.offsetWidth; factBox.classList.add("pop");
  });

  /* ---------- World (fixed logical size, scaled to the canvas) ---------- */
  const WORLD_H = 560, GROUND_Y = 520;
  let WORLD_W = 1000, scale = 1, W = 0, H = 0, dpr = 1;
  let engine, ball, anchor, blocks = [], particles = [], trail = [], rings = [], exploded = false;
  let frags = [], breakQueue = [];                                 // shattered pieces, blocks waiting to break
  let state = "ready", score = 0, shots = SHOTS, found = 0, aiming = false, aim = { x: 0, y: 0 };
  let flying = false, settleTimer = 0, shotTimer = 0, shake = 0, visible = false, armed = false;
  let kbAngle = -0.6, kbPower = 0.7;

  const MAX_PULL = 115, POWER = 0.135, BALL_R = 17;
  const POWER_R = 23, POWER_BOOST = 1.15, BLAST_R = 200;          // power ball settings
  const isPowerShot = () => (SHOTS - shots) % 2 === 1;             // shots 2, 4 and 6
  const boost = () => (ball && ball.power ? POWER_BOOST : 1);

  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = stage.clientWidth;
    const wantW = W < 600 ? 760 : 1000;
    const rebuild = wantW !== WORLD_W || !engine;
    WORLD_W = wantW;
    scale = W / WORLD_W;
    H = WORLD_H * scale;
    stage.style.height = H + "px";
    canvas.width = W * dpr; canvas.height = H * dpr;
    return rebuild;
  };

  /* ---------- Level ---------- */
  const build = () => {
    engine = Engine.create({ positionIterations: 10, velocityIterations: 8, enableSleeping: true });
    engine.gravity.y = 1;
    const world = engine.world;
    const ground = Bodies.rectangle(WORLD_W / 2, GROUND_Y + 40, WORLD_W * 3, 80, { isStatic: true, friction: 1, label: "ground" });
    const wallR = Bodies.rectangle(WORLD_W + 40, WORLD_H / 2, 80, WORLD_H * 3, { isStatic: true, label: "wall" });
    Composite.add(world, [ground, wallR]);

    anchor = { x: WORLD_W < 900 ? 120 : 150, y: GROUND_Y - 150 };

    // towers: levels of [pillar | interest box | pillar] + plank, then a box on top
    const towers = WORLD_W < 900
      ? [{ x: 430, levels: 3 }, { x: 640, levels: 3 }]
      : [{ x: 540, levels: 2 }, { x: 720, levels: 1 }, { x: 890, levels: 2 }];
    const PIL_W = 18, PIL_H = 78, BOX = 52, PLANK_W = 136, PLANK_H = 16;
    const opts = { friction: 0.7, frictionStatic: 1, restitution: 0.05, density: 0.0015 };
    const order = [...INTERESTS.keys()].sort(() => Math.random() - 0.5);
    let k = 0;
    blocks = []; frags = []; breakQueue = [];
    const TOUGH = { plank: 1.6, pillar: 2, box: 2.4 };             // hit points per kind of block
    const addBlock = (body, interest) => {
      body.interest = interest; body.startX = body.position.x; body.startY = body.position.y; body.found = false;
      body.w = body.bounds.max.x - body.bounds.min.x; body.h = body.bounds.max.y - body.bounds.min.y;
      body.hp = body.maxHp = TOUGH[body.label];
      blocks.push(body); Composite.add(world, body);
    };
    towers.forEach(t => {
      let y = GROUND_Y;
      for (let l = 0; l < t.levels; l++) {
        addBlock(Bodies.rectangle(t.x - PLANK_W / 2 + PIL_W / 2 + 4, y - PIL_H / 2, PIL_W, PIL_H, { ...opts, label: "pillar" }), null);
        addBlock(Bodies.rectangle(t.x + PLANK_W / 2 - PIL_W / 2 - 4, y - PIL_H / 2, PIL_W, PIL_H, { ...opts, label: "pillar" }), null);
        addBlock(Bodies.rectangle(t.x, y - BOX / 2, BOX, BOX, { ...opts, label: "box" }), order[k++]);
        y -= PIL_H;
        addBlock(Bodies.rectangle(t.x, y - PLANK_H / 2, PLANK_W, PLANK_H, { ...opts, label: "plank" }), null);
        y -= PLANK_H;
      }
      addBlock(Bodies.rectangle(t.x, y - BOX / 2, BOX, BOX, { ...opts, label: "box" }), order[k++]);
    });

    loadBall();

    Events.on(engine, "collisionStart", e => {
      e.pairs.forEach(({ bodyA, bodyB }) => {
        const other = bodyA === ball ? bodyB : bodyB === ball ? bodyA : null;
        if (other) {
          if (!flying) return;
          const v = Math.hypot(ball.velocity.x, ball.velocity.y);
          if (v > 4) shake = Math.min(14, v * 0.8);
          if (other.interest != null && v > 3) knock(other);
          if (other.hp != null && v > 3) damage(other, (v / 5) * (ball.power ? 2 : 1), ball.velocity);
          if (ball.power && !exploded && other.label !== "wall" && v > 2) explode(ball.position.x, ball.position.y);
          return;
        }
        if (!armed) return;
        // blocks smashing into each other or the ground
        const rel = Math.hypot(bodyA.velocity.x - bodyB.velocity.x, bodyA.velocity.y - bodyB.velocity.y);
        if (rel < 6.5) return;
        const dmg = (rel - 6.5) / 3;
        if (bodyA.hp != null) damage(bodyA, dmg, bodyA.velocity);
        if (bodyB.hp != null) damage(bodyB, dmg, bodyB.velocity);
      });
    });
  };

  const loadBall = () => {
    if (ball) Composite.remove(engine.world, ball);
    const power = isPowerShot();
    ball = Bodies.circle(anchor.x, anchor.y, power ? POWER_R : BALL_R, {
      density: power ? 0.012 : 0.006, restitution: power ? 0.2 : 0.35, friction: 0.4, frictionAir: 0.004,
      isStatic: true, sleepThreshold: Infinity, label: power ? "power" : "ball" });
    ball.power = power; ball.r = power ? POWER_R : BALL_R;
    Composite.add(engine.world, ball);
    flying = false; exploded = false; trail = []; settleTimer = 0; shotTimer = 0;
  };

  const newGame = () => {
    score = 0; shots = SHOTS; found = 0; particles = []; rings = []; frags = []; breakQueue = []; armed = false; ball = null;
    unlocked.querySelectorAll(".tag").forEach(t => { t.classList.remove("got"); t.setAttribute("aria-label", INTERESTS[t.dataset.i].name + " (locked)"); });
    factBox.innerHTML = `<span class="emoji">${svgIcon("target")}</span><p>Knock a coloured block over to reveal one of my interests.</p>`;
    fit(); build(); hud();
  };

  const hud = () => {
    scoreEl.textContent = score;
    shotsEl.textContent = [...Array(SHOTS)].map((_, i) => {
      const used = i < SHOTS - shots, power = i % 2 === 1;
      return power ? (used ? "◇" : "◆") : (used ? "○" : "●");
    }).join("");
    shotsEl.title = "● normal ball · ◆ power ball";
    foundEl.textContent = `${found}/${INTERESTS.length}`;
  };

  /* ---------- Gameplay ---------- */
  const knock = b => {
    if (b.found || !armed) return;
    b.found = true; found++; score += 100;
    const it = INTERESTS[b.interest];
    burst(b.position.x, b.position.y, it.c);
    showFact(b.interest, true);
    const tag = unlocked.querySelector(`[data-i="${b.interest}"]`);
    tag.classList.add("got"); tag.setAttribute("aria-label", `${it.name}: show the fact again`);
    hud();
  };

  /* ---------- Breaking blocks ---------- */
  const makeCracks = b => {
    // 3 jagged lines from a point near the middle out towards the edges (in the block's own frame)
    const cx = (Math.random() - 0.5) * b.w * 0.3, cy = (Math.random() - 0.5) * b.h * 0.3;
    return [0, 1, 2].map(k => {
      const a = k * 2.1 + Math.random() * 1.2, pts = [[cx, cy]];
      for (let s = 1; s <= 3; s++) {
        const r = (s / 3) * Math.max(b.w, b.h) * 0.55;
        pts.push([
          Math.max(-b.w / 2, Math.min(b.w / 2, cx + Math.cos(a) * r + (Math.random() - 0.5) * 6)),
          Math.max(-b.h / 2, Math.min(b.h / 2, cy + Math.sin(a) * r + (Math.random() - 0.5) * 6))
        ]);
      }
      return pts;
    });
  };

  const damage = (b, amount, dir) => {
    if (b.broken || amount <= 0) return;
    b.hp -= amount;
    if (!b.cracks) b.cracks = makeCracks(b);
    if (b.hp <= 0) { b.broken = true; breakQueue.push({ b, dir: { x: dir.x, y: dir.y } }); }
  };

  const shatter = (b, dir) => {
    const i = blocks.indexOf(b);
    if (i < 0) return;
    blocks.splice(i, 1);
    Composite.remove(engine.world, b);
    if (b.interest != null) knock(b);
    score += 10; hud();
    // long pieces split along their length, square ones into quarters
    const nx = b.w >= b.h * 1.8 ? 3 : b.h >= b.w * 1.8 ? 1 : 2;
    const ny = b.h >= b.w * 1.8 ? 3 : b.w >= b.h * 1.8 ? 1 : 2;
    const pw = b.w / nx, ph = b.h / ny, cos = Math.cos(b.angle), sin = Math.sin(b.angle);
    const colors = b.interest != null ? INTERESTS[b.interest].c : null;
    const dl = Math.hypot(dir.x, dir.y) || 1;
    for (let ix = 0; ix < nx; ix++) for (let iy = 0; iy < ny; iy++) {
      const lx = -b.w / 2 + pw * (ix + 0.5), ly = -b.h / 2 + ph * (iy + 0.5);
      const ox = lx * cos - ly * sin, oy = lx * sin + ly * cos, ol = Math.hypot(ox, oy) || 1;
      const piece = Bodies.rectangle(b.position.x + ox, b.position.y + oy, Math.max(4, pw - 1.5), Math.max(4, ph - 1.5), {
        angle: b.angle, friction: 0.6, restitution: 0.15, density: 0.0012, label: "frag" });
      const kick = 1.5 + Math.random() * 2.5;
      Body.setVelocity(piece, {
        x: b.velocity.x + ox / ol * kick + dir.x / dl * 3,
        y: b.velocity.y + oy / ol * kick + dir.y / dl * 3 - 1.5 });
      Body.setAngularVelocity(piece, (Math.random() - 0.5) * 0.4);
      piece.kind = b.label; piece.colors = colors; piece.age = 0;
      Composite.add(engine.world, piece);
      frags.push(piece);
    }
    // keep the world light: drop the oldest pieces if there are too many
    while (frags.length > 160) Composite.remove(engine.world, frags.shift());
    burst(b.position.x, b.position.y, colors || ["#9aa3c7", "#c9ced8"], 14);
    shake = Math.max(shake, 6);
  };

  const fire = (dx, dy) => {
    // dx, dy = pull vector from anchor (the ball flies the opposite way)
    const d = Math.hypot(dx, dy), pull = Math.min(d, MAX_PULL);
    if (pull < 12) { Body.setPosition(ball, anchor); return; }
    Body.setStatic(ball, false);
    Sleeping.set(ball, false);
    const p = POWER * boost();
    Body.setVelocity(ball, { x: -dx / d * pull * p, y: -dy / d * pull * p });
    flying = true; armed = true; shots--; hud();
  };

  const finishShot = () => {
    if (found === INTERESTS.length) {
      score += shots * 50; hud(); state = "won";
      showMsg("All interests unlocked!", `Score: ${score} (includes ${shots * 50} bonus for unused shots). Thanks for playing!`, "Play again");
    } else if (shots <= 0) {
      state = "over";
      showMsg("Out of shots", `You unlocked ${found} of ${INTERESTS.length} interests. Score: ${score}.`, "Try again");
    } else loadBall();
  };

  const explode = (x, y) => {
    exploded = true;
    shake = 24;
    rings.push({ x, y, r: ball.r, life: 1 }, { x, y, r: ball.r * 0.4, life: 1.25 });
    blocks.forEach(b => {
      const dx = b.position.x - x, dy = b.position.y - y, d = Math.hypot(dx, dy) || 1;
      if (d > BLAST_R) return;
      const f = 1 - d / BLAST_R;
      Sleeping.set(b, false);
      if (d < BLAST_R * 0.6) damage(b, 3.5 * f + 1.2, { x: dx / d * 10, y: dy / d * 10 });
      Body.setVelocity(b, { x: b.velocity.x + dx / d * f * 15, y: b.velocity.y + dy / d * f * 15 - f * 5 });
      Body.setAngularVelocity(b, b.angularVelocity + (Math.random() - 0.5) * 0.35 * f);
    });
    burst(x, y, ["#ff9f1c", "#ff4d4d"], 46);
  };

  const burst = (x, y, colors, n = 26) => {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 7;
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3, life: 1, size: 4 + Math.random() * 5,
        color: colors[i % 2], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, star: i % 5 === 0 });
    }
  };

  /* ---------- Input ---------- */
  const toWorld = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };
  canvas.addEventListener("pointerdown", e => {
    if (state !== "play" || flying || !ball.isStatic) return;
    const p = toWorld(e);
    if (Math.hypot(p.x - anchor.x, p.y - anchor.y) > 120) return;
    aiming = true; aim = p;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => { if (aiming) aim = toWorld(e); });
  const release = () => {
    if (!aiming) return;
    aiming = false;
    fire(ball.position.x - anchor.x, ball.position.y - anchor.y);
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  stage.addEventListener("pointerenter", () => document.body.classList.add("in-game"));
  stage.addEventListener("pointerleave", () => document.body.classList.remove("in-game"));

  // keyboard: arrows aim, space fires
  stage.addEventListener("keydown", e => {
    const k = e.key;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(k)) e.preventDefault();
    if (state !== "play") { if ((k === " " || k === "Enter") && !msgBtn.hidden) msgBtn.click(); return; }
    if (flying || !ball.isStatic) return;
    if (k === "ArrowUp") kbAngle = Math.max(-1.45, kbAngle - 0.05);
    if (k === "ArrowDown") kbAngle = Math.min(0.4, kbAngle + 0.05);
    if (k === "ArrowRight") kbPower = Math.min(1, kbPower + 0.04);
    if (k === "ArrowLeft") kbPower = Math.max(0.15, kbPower - 0.04);
    const dx = -Math.cos(kbAngle) * kbPower * MAX_PULL, dy = -Math.sin(kbAngle) * kbPower * MAX_PULL;
    if (k === " ") { aiming = false; Body.setPosition(ball, { x: anchor.x + dx, y: anchor.y + dy }); fire(dx, dy); }
    else { aiming = true; aim = { x: anchor.x + dx, y: anchor.y + dy }; }
  });

  msgBtn.addEventListener("click", () => {
    if (state === "paused") { state = "play"; msg.hidden = true; return; }
    if (state !== "ready") newGame();
    state = "play"; msg.hidden = true;
    stage.focus({ preventScroll: true });
  });

  /* ---------- Simulation ---------- */
  const update = () => {
    if (aiming) {
      // clamp the pull to MAX_PULL around the anchor
      let dx = aim.x - anchor.x, dy = aim.y - anchor.y;
      const d = Math.hypot(dx, dy);
      if (d > MAX_PULL) { dx *= MAX_PULL / d; dy *= MAX_PULL / d; }
      Body.setPosition(ball, { x: anchor.x + dx, y: anchor.y + dy });
    }

    Engine.update(engine, 1000 / 60);
    const queued = breakQueue; breakQueue = [];
    queued.forEach(q => shatter(q.b, q.dir));
    frags.forEach(p => p.age++);
    frags = frags.filter(p => {                                    // pieces fade out after ~5.5 s
      if (p.age < 330 && p.position.y < WORLD_H + 200) return true;
      Composite.remove(engine.world, p); return false;
    });

    if (flying) {
      trail.push({ x: ball.position.x, y: ball.position.y });
      if (trail.length > 28) trail.shift();
      shotTimer++;
      const v = Math.hypot(ball.velocity.x, ball.velocity.y);
      settleTimer = v < 0.4 ? settleTimer + 1 : 0;
      const gone = ball.position.x < -100 || ball.position.x > WORLD_W + 100 || ball.position.y > WORLD_H + 100;
      if (gone || settleTimer > 45 || shotTimer > 60 * 7) { flying = false; setTimeout(finishShot, 600); }
    }

    // blocks that tip over, drop or fly away count as knocked
    blocks.forEach(b => {
      if (b.interest == null || b.found) return;
      const tipped = Math.abs(b.angle) > 0.45;
      const moved = Math.hypot(b.position.x - b.startX, b.position.y - b.startY) > 40;
      if (tipped || moved) knock(b);
    });

    particles.forEach(p => { p.vy += 0.25; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 0.018; });
    particles = particles.filter(p => p.life > 0);
    rings.forEach(r => { r.r += 11; r.life -= 0.045; });
    rings = rings.filter(r => r.life > 0);
    shake *= 0.86;
  };

  /* ---------- Drawing ---------- */
  const poly = b => {
    ctx.beginPath();
    b.vertices.forEach((v, i) => (i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)));
    ctx.closePath();
  };

  /* colours for the light and dark themes */
  const PAL = {
    light: { ground: "rgba(31,45,230,.12)", ground0: "rgba(31,45,230,0)", line: "#1f2de6", frame: "#0b0c0e",
      band: "rgba(31,45,230,.9)", found: "#0b0c0e", edge: "rgba(255,255,255,.7)", plank: "#c9ced8", box: "#ffffff",
      boxEdge: "rgba(11,12,14,.28)", trail: "#1f2de6", glow: "rgba(31,45,230,.6)", ball: "#0b0c0e",
      hint: "rgba(11,12,14,.65)", aim: "rgba(31,45,230,.75)" },
    dark: { ground: "rgba(108,99,255,.35)", ground0: "rgba(108,99,255,0)", line: "#7b74ff", frame: "#8a84ff",
      band: "rgba(255,101,132,.9)", found: "#ffffff", edge: "rgba(255,255,255,.4)", plank: "#2f3660", box: "#262c4d",
      boxEdge: "rgba(154,160,195,.45)", trail: "#00d4ff", glow: "#00d4ff", ball: "#ffffff",
      hint: "rgba(232,234,246,.85)", aim: "rgba(0,212,255,.8)" }
  };
  const pal = () => PAL[document.documentElement.dataset.theme === "dark" ? "dark" : "light"];

  const predict = (dx, dy) => {
    // dotted trajectory preview using the same gravity as the engine
    const d = Math.hypot(dx, dy) || 1, pull = Math.min(d, MAX_PULL);
    const p = POWER * boost();
    let x = anchor.x + dx, y = anchor.y + dy, vx = -dx / d * pull * p, vy = -dy / d * pull * p;
    const g = engine.gravity.y * engine.gravity.scale * (1000 / 60) ** 2;
    ctx.fillStyle = pal().aim;
    for (let i = 0; i < 40; i++) {
      for (let s = 0; s < 3; s++) { vy += g; vx *= 0.996; vy *= 0.996; x += vx; y += vy; }
      if (y > GROUND_Y) break;
      ctx.globalAlpha = 1 - i / 40;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1, 4 - i * 0.07), 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const draw = () => {
    const P = pal();
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);
    ctx.save();
    if (shake > 0.4) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    // ground
    const gg = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_H);
    gg.addColorStop(0, P.ground); gg.addColorStop(1, P.ground0);
    ctx.fillStyle = gg; ctx.fillRect(-50, GROUND_Y, WORLD_W + 100, WORLD_H - GROUND_Y);
    ctx.strokeStyle = P.line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(WORLD_W, GROUND_Y); ctx.stroke();

    // slingshot frame + back band
    const fork = [{ x: anchor.x - 16, y: anchor.y - 6 }, { x: anchor.x + 16, y: anchor.y - 6 }];
    ctx.lineCap = "round";
    ctx.strokeStyle = P.frame; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(anchor.x, GROUND_Y); ctx.lineTo(anchor.x, anchor.y + 34);
    ctx.lineTo(fork[0].x, fork[0].y); ctx.moveTo(anchor.x, anchor.y + 34); ctx.lineTo(fork[1].x, fork[1].y); ctx.stroke();
    const loaded = ball.isStatic;
    if (loaded) {
      ctx.strokeStyle = P.band; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(fork[1].x, fork[1].y); ctx.lineTo(ball.position.x, ball.position.y); ctx.stroke();
    }

    // blocks
    blocks.forEach(b => {
      poly(b);
      if (b.interest != null) {
        const it = INTERESTS[b.interest];
        const g = ctx.createLinearGradient(b.bounds.min.x, b.bounds.min.y, b.bounds.max.x, b.bounds.max.y);
        g.addColorStop(0, it.c[0]); g.addColorStop(1, it.c[1]);
        ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = b.found ? P.found : P.edge; ctx.lineWidth = b.found ? 3 : 1.5; ctx.stroke();
        ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
        const k = 30 / 24;                                   // icon drawn 30px wide
        ctx.scale(k, k); ctx.translate(-12, -12);
        ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 1.9; ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.stroke(iconPath(it.icon)); ctx.restore();
      } else {
        ctx.fillStyle = b.label === "plank" ? P.plank : P.box; ctx.fill();
        ctx.strokeStyle = P.boxEdge; ctx.lineWidth = 1.5; ctx.stroke();
      }
      if (b.cracks) {                                   // cracks deepen as the block weakens
        const hurt = Math.min(1, 1 - b.hp / b.maxHp + 0.25);
        ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
        ctx.strokeStyle = `rgba(0,0,0,${0.25 + hurt * 0.45})`; ctx.lineWidth = 1.2 + hurt; ctx.lineJoin = "round";
        b.cracks.forEach(c => {
          const n = Math.max(2, Math.round(c.length * hurt));
          ctx.beginPath(); c.slice(0, n).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
        });
        ctx.restore();
      }
    });

    // shattered pieces
    frags.forEach(p => {
      ctx.globalAlpha = Math.max(0, Math.min(1, (330 - p.age) / 60));
      poly(p);
      if (p.colors) {
        const pg = ctx.createLinearGradient(p.bounds.min.x, p.bounds.min.y, p.bounds.max.x, p.bounds.max.y);
        pg.addColorStop(0, p.colors[0]); pg.addColorStop(1, p.colors[1]);
        ctx.fillStyle = pg;
      } else ctx.fillStyle = p.kind === "plank" ? P.plank : P.box;
      ctx.fill();
      ctx.strokeStyle = P.boxEdge; ctx.lineWidth = 1; ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // trail, aim preview, ball
    trail.forEach((t, i) => {
      ctx.globalAlpha = (i / trail.length) * (ball.power ? 0.6 : 0.4); ctx.fillStyle = ball.power ? "#ff8a1c" : P.trail;
      ctx.beginPath(); ctx.arc(t.x, t.y, ball.r * (i / trail.length) * 0.8, 0, 6.283); ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (aiming) predict(ball.position.x - anchor.x, ball.position.y - anchor.y);
    if (ball.power) {
      const bx = ball.position.x, by = ball.position.y, pulse = 1 + Math.sin(performance.now() / 160) * 0.08;
      if (loaded) {                                   // pulsing halo while it waits in the slingshot
        ctx.strokeStyle = "rgba(255,138,28,.55)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(bx, by, ball.r * 1.55 * pulse, 0, 6.283); ctx.stroke();
      }
      const rg = ctx.createRadialGradient(bx - ball.r * 0.35, by - ball.r * 0.35, 2, bx, by, ball.r);
      rg.addColorStop(0, "#fff3b0"); rg.addColorStop(0.45, "#ffb020"); rg.addColorStop(1, "#ff3d2e");
      ctx.shadowColor = "#ff7a1a"; ctx.shadowBlur = 32 * pulse;
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(bx, by, ball.r, 0, 6.283); ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.shadowColor = P.glow; ctx.shadowBlur = 20;
      ctx.fillStyle = P.ball; ctx.beginPath(); ctx.arc(ball.position.x, ball.position.y, BALL_R, 0, 6.283); ctx.fill();
      ctx.shadowBlur = 0;
    }

    // blast rings
    rings.forEach(r => {
      ctx.globalAlpha = Math.max(0, Math.min(1, r.life));
      ctx.strokeStyle = "#ff8a1c"; ctx.lineWidth = 4 * r.life + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.283); ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // front band drawn over the ball
    if (loaded) {
      ctx.strokeStyle = P.band; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(fork[0].x, fork[0].y); ctx.lineTo(ball.position.x, ball.position.y); ctx.stroke();
    }

    // particles
    particles.forEach(p => {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.star) { ctx.font = `${p.size * 3}px sans-serif`; ctx.fillText("✦", 0, 0); }
      else ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    });

    // power-ball label
    if (state === "play" && loaded && ball.power) {
      ctx.fillStyle = "#ff8a1c"; ctx.font = "600 15px 'JetBrains Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText("POWER BALL · explodes on impact", anchor.x + 60, anchor.y - 72);
    }

    // first-shot hint
    if (state === "play" && loaded && !aiming && shots === SHOTS) {
      ctx.fillStyle = P.hint; ctx.font = "500 20px Epilogue, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(WORLD_W < 900 ? "← Drag back & let go" : "← Drag the ball back and let go", anchor.x + 34, anchor.y - 80);
    }
    ctx.restore();
  };

  addEventListener("themechange", () => draw());   // repaint at once when the theme switches

  /* ---------- Loop (runs only while the game is on screen) ---------- */
  const frame = () => {
    if (visible && state !== "paused" && state !== "ready") update();
    if (visible) draw();
    requestAnimationFrame(frame);
  };

  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (!visible && state === "play" && !flying) { state = "paused"; showMsg("Paused", "The game paused while you scrolled away.", "Resume"); }
  }, { threshold: 0.2 }).observe(stage);

  let resizeT;
  new ResizeObserver(() => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      const prev = state;
      if (fit()) { newGame(); state = prev === "play" ? "play" : prev; }
    }, 150);
  }).observe(stage.parentElement);

  newGame();
  showMsg("Interest Slingshot", "Each coloured block is one of my interests. Pull the ball back, aim, and smash the towers to unlock facts about me. Blocks crack and shatter, and every second shot is a power ball that explodes on impact!", "Start game");
  requestAnimationFrame(frame);
})();
