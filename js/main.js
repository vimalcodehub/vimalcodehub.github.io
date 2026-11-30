/* =========================================================
   Personal Page – shared JavaScript
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  /* ---- Mobile menu ---- */
  const menuBtn = document.querySelector(".menu-btn");
  const navLinks = document.querySelector(".nav-links");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open);
      menuBtn.textContent = open ? "✕" : "☰";
    });
  }

  /* ---- Footer year ---- */
  document.querySelectorAll(".year").forEach(el => (el.textContent = new Date().getFullYear()));

  /* ---- Scroll reveal + skill bars + counters ---- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add("visible");
      el.querySelectorAll(".bar i[data-level]").forEach(b => (b.style.width = b.dataset.level + "%"));
      el.querySelectorAll("[data-count]").forEach(countUp);
      io.unobserve(el);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  function countUp(el) {
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    const start = performance.now();
    const dur = 1500;
    const tick = now => {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.floor(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---- Typing animation (homepage) ---- */
  const typeEl = document.querySelector(".typing .word");
  if (typeEl) {
    const words = JSON.parse(typeEl.dataset.words);
    let w = 0, c = 0, deleting = false;
    const loop = () => {
      const word = words[w];
      typeEl.textContent = word.slice(0, c);
      if (!deleting && c < word.length) c++;
      else if (deleting && c > 0) c--;
      else if (!deleting) { deleting = true; return setTimeout(loop, 1400); }
      else { deleting = false; w = (w + 1) % words.length; }
      setTimeout(loop, deleting ? 45 : 95);
    };
    loop();
  }

  /* ---- Portfolio filter + modal ---- */
  const filters = document.querySelectorAll(".filter");
  filters.forEach(btn => btn.addEventListener("click", () => {
    filters.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const f = btn.dataset.filter;
    const cards = [...document.querySelectorAll(".project")];
    const before = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
    cards.forEach(p => p.classList.toggle("hide", f !== "all" && p.dataset.cat !== f));
    // FLIP animation: cards glide to their new spots with a springy overshoot
    cards.forEach(c => {
      if (c.classList.contains("hide")) return;
      const a = before.get(c), b = c.getBoundingClientRect();
      if (!a.width) {
        c.animate([{ transform: "scale(.5) rotate(-6deg)", opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: 700, easing: "cubic-bezier(.34,1.56,.64,1)" });
      } else if (a.left !== b.left || a.top !== b.top) {
        c.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }],
          { duration: 750, easing: "cubic-bezier(.34,1.45,.64,1)" });
      }
    });
  }));

  const modal = document.getElementById("modal");
  if (modal) {
    const close = () => { modal.classList.remove("open"); const v = modal.querySelector("video"); if (v) v.pause(); };
    document.querySelectorAll(".project .more").forEach(btn => btn.addEventListener("click", () => {
      const card = btn.closest(".project");
      // a project can show a picture or a video (the video plays in the pop-up too)
      const mImg = modal.querySelector("img"), mVid = modal.querySelector("video");
      const cVid = card.querySelector("video"), cImg = card.querySelector("img");
      if (cVid) {
        mImg.hidden = true; mVid.hidden = false;
        cVid.pause();
        mVid.src = cVid.currentSrc || cVid.src; mVid.poster = cVid.poster;
        mVid.muted = false; mVid.currentTime = 0;               // full video, with sound, from the start
        mVid.setAttribute("aria-label", cVid.getAttribute("aria-label") || "");
        mVid.play().catch(() => {});
      } else {
        mVid.hidden = true; mVid.pause(); mVid.removeAttribute("src");
        mImg.hidden = false; mImg.src = cImg.src; mImg.alt = cImg.alt;
      }
      modal.querySelector("h3").textContent = card.querySelector("h3").textContent;
      modal.querySelector("p").textContent = card.dataset.detail;
      modal.classList.add("open");
      modal.querySelector(".modal-close").focus();
    }));
    modal.addEventListener("click", e => { if (e.target === modal) close(); });
    modal.querySelector(".modal-close").addEventListener("click", close);
    addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  }

  /* ---- Video: show a hint if the video file is missing ---- */
  const vid = document.querySelector("video[data-local]");
  if (vid) {
    const source = vid.querySelector("source");
    const showHint = () => document.getElementById("video-hint")?.removeAttribute("hidden");
    (source || vid).addEventListener("error", showHint);
  }

  /* ---- Comment form ---- */
  const form = document.getElementById("comment-form");
  if (form) initComments(form);
});

function initComments(form) {
  const list = document.getElementById("comment-list");
  const KEY = "personal-page-comments";
  const seed = [
    { name: "Classmate", role: "Student", rating: 5, msg: "Love the animations on the homepage – really smooth!", date: "2026-11-20" },
    { name: "Visitor", role: "Other", rating: 4, msg: "Clean design and easy to navigate on my phone.", date: "2026-11-22" }
  ];
  const load = () => JSON.parse(localStorage.getItem(KEY) || "null") || seed;
  const esc = s => s.replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  const render = () => {
    const items = load();
    list.innerHTML = items.slice().reverse().map(c => `
      <article class="comment">
        <div class="comment-head">
          <div class="comment-avatar">${esc(c.name.charAt(0).toUpperCase())}</div>
          <div><strong>${esc(c.name)}</strong><small>${esc(c.role)} · ${esc(c.date)}</small></div>
          <span class="rate" aria-label="${c.rating} out of 5 stars">${"★".repeat(c.rating)}${"☆".repeat(5 - c.rating)}</span>
        </div>
        <p>${esc(c.msg)}</p>
      </article>`).join("");
    document.getElementById("comment-count").textContent = items.length;
  };
  render();

  const rules = {
    name: v => v.trim().length >= 2 || "Please enter your name (at least 2 characters).",
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Please enter a valid email address.",
    role: v => v !== "" || "Please choose who you are.",
    message: v => v.trim().length >= 10 || "Your comment should be at least 10 characters."
  };

  const validate = field => {
    const rule = rules[field.name];
    if (!rule) return true;
    const result = rule(field.value);
    const err = document.getElementById(field.name + "-error");
    field.classList.toggle("invalid", result !== true);
    if (err) err.textContent = result === true ? "" : result;
    return result === true;
  };

  form.querySelectorAll("input, select, textarea").forEach(f =>
    f.addEventListener("blur", () => validate(f)));

  const msg = form.elements.message, counter = document.getElementById("char-count");
  msg.addEventListener("input", () => (counter.textContent = msg.value.length));

  form.addEventListener("submit", e => {
    e.preventDefault();
    const ok = ["name", "email", "role", "message"].map(n => validate(form.elements[n])).every(Boolean);
    const ratingEl = form.querySelector("input[name=rating]:checked");
    const rErr = document.getElementById("rating-error");
    rErr.textContent = ratingEl ? "" : "Please give a star rating.";
    if (!ok || !ratingEl) return;

    const items = load();
    items.push({
      name: form.elements.name.value.trim(),
      role: form.elements.role.value,
      rating: +ratingEl.value,
      msg: form.elements.message.value.trim(),
      date: new Date().toISOString().slice(0, 10)
    });
    localStorage.setItem(KEY, JSON.stringify(items));
    form.reset();
    counter.textContent = 0;
    render();
    const t = document.getElementById("toast");
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2800);
  });
}

/* ---------- Light / dark theme switch (circular reveal) ---------- */
(() => {
  const btn = document.querySelector(".theme-btn");
  if (!btn) return;
  const root = document.documentElement;
  const sync = () => {
    const dark = root.dataset.theme === "dark";
    btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#0d0f1a" : "#eef0f3";
  };
  sync();
  btn.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
      sync();
      window.dispatchEvent(new Event("themechange"));
    };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) { apply(); return; }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 700, easing: "cubic-bezier(.7, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
  });
})();

/* ---------- Scroll progress bar ---------- */
(() => {
  const bar = document.createElement("div");
  bar.className = "progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  const update = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
})();

/* ---------- Project videos: respect reduced motion ---------- */
if (matchMedia("(prefers-reduced-motion: reduce)").matches)
  document.querySelectorAll(".project video[autoplay]").forEach(v => { v.removeAttribute("autoplay"); v.pause(); v.controls = true; });

/* ---------- Long project videos: preview on hover (they only load when wanted) ---------- */
document.querySelectorAll(".project video[data-hover-play]").forEach(v => {
  const card = v.closest(".project");
  const start = +(v.dataset.previewStart || 0);          // skip a dark intro in the preview
  card.addEventListener("pointerenter", e => {
    if (e.pointerType !== "mouse") return;
    card.classList.add("previewing");
    const go = () => { if (v.currentTime < start) v.currentTime = start; v.play().catch(() => {}); };
    v.readyState >= 1 ? go() : v.addEventListener("loadedmetadata", go, { once: true });
    if (v.readyState < 1) v.load();
  });
  card.addEventListener("pointerleave", () => {
    card.classList.remove("previewing");
    v.pause(); v.load();                                  // back to the poster frame
  });
});
