/* =========================================================
   SETTINGS: the WhatsApp number every enquiry goes to
   Format: country code + number, no "+" or spaces, e.g. "919812345678"
   Leave empty to let visitors choose a contact in WhatsApp.
   ========================================================= */
const CONFIG = { whatsappNumber: "919769297979" };

/* The page shows itself without this file (see the small script in each <head>). If we arrive late, take over quietly. */
if (!document.documentElement.classList.contains("js")) document.documentElement.classList.add("js", "no-intro");

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
const wide = matchMedia("(min-width: 961px)");
const EASE = "cubic-bezier(.2,.7,.1,1)";
const waLink = text => (CONFIG.whatsappNumber ? "https://wa.me/" + CONFIG.whatsappNumber : "https://wa.me/") + "?text=" + encodeURIComponent(text);

/* Pause / play button for anything that moves on its own */
function pauseButton(what, onChange){
  const b = document.createElement("button");
  let paused = false;
  const draw = () => {
    b.setAttribute("aria-label", (paused ? "Play " : "Pause ") + what);
    b.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paused ? "M8 5v14l11-7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"}"/></svg>`;
  };
  b.type = "button"; b.className = "pause";
  b.addEventListener("click", () => { paused = !paused; draw(); onChange(paused); });
  draw();
  return b;
}

/* Tells fn when a mouse is over el, or the keyboard is inside it. A tap counts as neither, so it can't leave things paused. */
function onAttention(el, fn){
  let over = false, keys = false;
  const tell = () => fn(over || keys);
  el.addEventListener("pointerenter", e => { if (e.pointerType === "mouse"){ over = true; tell(); } });
  el.addEventListener("pointerleave", () => { over = false; tell(); });
  el.addEventListener("focusin", e => { keys = e.target.matches(":focus-visible"); tell(); });
  el.addEventListener("focusout", () => { keys = false; tell(); });
}

/* WhatsApp links */
document.querySelectorAll(".js-wa").forEach(a => {
  a.href = waLink(a.dataset.waText || "Hi Kipson Holidays!");
  a.target = "_blank"; a.rel = "noopener";
});

/* Images fade in once loaded (hero slides have their own cross-fade) */
document.querySelectorAll("main img:not(.slide)").forEach(img => {
  img.classList.add("fade");
  const done = () => img.classList.add("loaded");
  if (img.complete && img.naturalWidth) return done();
  img.addEventListener("load", done);
  /* one more try if a photo fails; after that, show its description */
  let tries = 0;
  const retry = () => { if (tries++) return done(); setTimeout(() => { const s = img.srcset, u = img.src; img.srcset = ""; img.src = ""; img.srcset = s; img.src = u; }, 1500); };
  img.addEventListener("error", retry);
  if (img.complete && img.currentSrc) retry();
});

/* Mobile menu */
const menuBtn = document.querySelector(".menu-btn");
const menu = document.getElementById("mobile-menu");
/* everything the open menu covers: out of reach for keyboards and screen readers until it closes */
const behindMenu = [...document.body.children].filter(el => el !== menu && !el.contains(menuBtn) && !el.matches("script, dialog, .wa-float"));
function setMenu(open){
  if (open) menu.style.top = menuBtn.closest(".site-header").getBoundingClientRect().bottom + "px";
  behindMenu.forEach(el => el.inert = open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menu.hidden = !open;
  document.body.style.overflow = open ? "hidden" : "";
}
menuBtn.addEventListener("click", () => setMenu(menu.hidden));
menu.addEventListener("click", e => { if (e.target.closest("a, button")) setMenu(false); });
addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden){ setMenu(false); menuBtn.focus(); } });
addEventListener("resize", () => { if (innerWidth > 960 && !menu.hidden) setMenu(false); });

/* =========================================================
   Build Your Own Trip wizard
   ========================================================= */
const modal = document.getElementById("byot-modal");
const bform = document.getElementById("byot-form");
const panels = [...bform.querySelectorAll(".panel")];
const progress = [...bform.querySelectorAll(".bm-progress li")];
const backBtn = bform.querySelector(".bm-back");
const nextBtn = bform.querySelector(".bm-next");
const countEl = bform.querySelector(".count");
const errEl = bform.querySelector(".bm-error");
let step = 0;

/* month chips: "Flexible" + the next 12 months */
(() => {
  const box = document.getElementById("month-chips");
  const now = new Date();
  const opts = ["Flexible"];
  for (let i = 0; i < 12; i++){
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    opts.push(d.toLocaleString("en-GB", { month: "short" }) + " " + String(d.getFullYear()).slice(2));
  }
  box.innerHTML = opts.map((m, i) => `<label class="chip"><input type="radio" name="month" value="${m}"${i === 0 ? " checked" : ""}><span>${m === "Flexible" ? m : m.replace(" ", " ’")}</span></label>`).join("");
})();

const val = name => { const el = bform.querySelector(`[name="${name}"]:checked`); return el ? el.value : ""; };
const vals = name => [...bform.querySelectorAll(`[name="${name}"]:checked`)].map(e => e.value);
const setRadio = (name, value) => { const el = bform.querySelector(`[name="${name}"][value="${CSS.escape(value)}"]`); if (el) el.checked = true; };

function summaryRows(){
  const where = [val("where"), bform.detail.value.trim()].filter(Boolean).join(": ") || "Open to ideas";
  return [
    ["Where", where],
    ["When", [val("month") || "Flexible", val("duration")].filter(Boolean).join(", ")],
    ["Who", [val("who"), val("pace")].filter(Boolean).join(", ") || "Not set"],
    ["Handle", vals("extras").join(", ") || "Not set"],
    ["Interests", vals("what").join(", ") || "Open to ideas"]
  ];
}
function showStep(n){
  step = Math.max(0, Math.min(panels.length - 1, n));
  panels.forEach((p, i) => p.hidden = i !== step);
  progress.forEach((li, i) => { li.classList.toggle("done", i < step); li.classList.toggle("current", i === step); });
  backBtn.disabled = step === 0;
  countEl.textContent = "Step " + (step + 1) + " of " + panels.length;
  const last = step === panels.length - 1;
  nextBtn.innerHTML = last ? 'Send on WhatsApp <svg class="ico"><use href="#i-ne"/></svg>' : 'Next <svg class="ico"><use href="#i-right"/></svg>';
  if (last){
    document.getElementById("bm-summary").innerHTML = summaryRows().map(([k, v]) => `<dt>${k}</dt><dd>${v.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</dd>`).join("");
  }
  errEl.hidden = true;
  bform.querySelector(".bm-body").scrollTop = 0;
}
function openWizard(opts = {}){
  if (!menu.hidden){ setMenu(false); menuBtn.focus(); }
  if (opts.where) setRadio("where", opts.where);
  if (opts.detail) bform.detail.value = opts.detail;
  if (opts.duration) setRadio("duration", opts.duration);
  if (opts.who) setRadio("who", opts.who);
  showStep(opts.step || 0);
  if (typeof modal.showModal === "function") modal.showModal(); else modal.setAttribute("open", "");
  document.body.style.overflow = "hidden";
}
function closeWizard(){ modal.close ? modal.close() : modal.removeAttribute("open"); }
modal.addEventListener("close", () => { document.body.style.overflow = ""; });
modal.addEventListener("click", e => { if (e.target === modal) closeWizard(); });
bform.querySelector(".bm-close").addEventListener("click", closeWizard);
backBtn.addEventListener("click", () => showStep(step - 1));
nextBtn.addEventListener("click", () => {
  if (step < panels.length - 1) return showStep(step + 1);
  const phone = bform.phone.value.replace(/[^\d+]/g, "");
  if (phone.replace(/\D/g, "").length < 10){
    errEl.textContent = "Please add a WhatsApp number so we can reply.";
    errEl.hidden = false; bform.phone.focus(); return;
  }
  const lines = ["Hi Kipson Holidays! I'd like to build my own trip."];
  summaryRows().forEach(([k, v]) => lines.push(k + ": " + v));
  if (bform.name.value.trim()) lines.push("Name: " + bform.name.value.trim());
  lines.push("WhatsApp: " + phone);
  if (bform.notes.value.trim()) lines.push("Notes: " + bform.notes.value.trim());
  window.open(waLink(lines.join("\n")), "_blank", "noopener");
  closeWizard();
});
bform.addEventListener("submit", e => e.preventDefault());

/* Everything that opens the wizard */
document.querySelectorAll(".js-byot").forEach(el => el.addEventListener("click", e => {
  e.stopPropagation();
  openWizard({ step: el.dataset.step ? +el.dataset.step : 0, where: el.dataset.where, detail: el.dataset.detail, who: el.dataset.who });
}));

/* FAQ opens and closes smoothly */
document.querySelectorAll(".faq details").forEach(d => {
  const summary = d.querySelector("summary"), answer = d.querySelector("p");
  summary.addEventListener("click", e => {
    if (reduceMotion || !d.animate) return;
    e.preventDefault();
    if (d.classList.contains("closing")) return;
    if (d.open){
      d.classList.add("closing");
      const a = d.animate({ height: [d.offsetHeight + "px", summary.offsetHeight + "px"] }, { duration: 400, easing: EASE });
      a.onfinish = () => { d.open = false; d.classList.remove("closing"); };
    } else {
      const from = d.offsetHeight; d.open = true;
      d.animate({ height: [from + "px", d.offsetHeight + "px"] }, { duration: 480, easing: EASE });
      answer.animate({ opacity: [0, 1], transform: ["translateY(-6px)", "none"] }, { duration: 480, delay: 60, easing: EASE, fill: "backwards" });
    }
  });
});

/* =========================================================
   Our method: stepper (React Bits Stepper pattern)
   ========================================================= */
(() => {
  const root = document.querySelector(".stepper");
  if (!root) return;
  const items = [...root.querySelectorAll(".st-nav li")];
  const tabs = [...root.querySelectorAll(".st-tab")];
  const stPanels = [...root.querySelectorAll(".st-panel")];
  const body = root.querySelector(".st-body");
  const back = root.querySelector(".st-back"), next = root.querySelector(".st-next");
  const last = stPanels.length - 1;
  let cur = 0;
  function go(n, focusTab){
    n = Math.max(0, Math.min(last, n));
    const old = stPanels[cur], nw = stPanels[n], dir = n > cur ? 1 : -1;
    items.forEach((li, i) => { li.classList.toggle("done", i < n); li.classList.toggle("current", i === n); });
    tabs.forEach((t, i) => { t.setAttribute("aria-selected", String(i === n)); t.tabIndex = i === n ? 0 : -1; });
    back.disabled = n === 0;
    next.innerHTML = n === last ? (root.dataset.done || 'Start planning') + ' <svg class="ico"><use href="#i-ne"/></svg>' : 'Continue <svg class="ico"><use href="#i-right"/></svg>';
    if (focusTab) tabs[n].focus();
    if (old === nw) return;
    cur = n;
    body.getAnimations({ subtree: true }).forEach(a => a.finish());
    if (reduceMotion || !body.animate){ old.hidden = true; nw.hidden = false; return; }
    const h0 = body.offsetHeight;
    old.style.cssText = "position:absolute;left:2px;right:2px;top:24px";
    nw.hidden = false;
    const h1 = body.offsetHeight;
    body.animate({ height: [h0 + "px", h1 + "px"] }, { duration: 480, easing: EASE });
    const out = old.animate({ transform: ["none", `translateX(${-dir * 48}px)`], opacity: [1, 0] }, { duration: 340, easing: EASE });
    out.onfinish = () => { old.hidden = true; old.style.cssText = ""; };
    nw.animate({ transform: [`translateX(${dir * 48}px)`, "none"], opacity: [0, 1] }, { duration: 520, delay: 90, easing: EASE, fill: "backwards" });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => go(i));
    t.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(cur + 1, true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(cur - 1, true); }
    });
  });
  back.addEventListener("click", () => go(cur - 1));
  next.addEventListener("click", () => cur < last ? go(cur + 1) : root.dataset.href ? (location.href = root.dataset.href) : openWizard());
})();

/* =========================================================
   Reviews slider (Design 3 card, names and stars only)
   ========================================================= */
(() => {
  const card = document.querySelector(".t-card");
  if (!card) return;
  const quotes = [...card.querySelectorAll(".t-quotes > *")];
  const names = [...card.querySelectorAll(".t-names > *")];
  const count = card.querySelector(".t-count b");
  const total = card.querySelector(".t-count");
  const n = quotes.length, pad = x => String(x).padStart(2, "0");
  total.lastChild.textContent = " / " + pad(n);
  const live = card.querySelector(".t-quotes"), auto = !reduceMotion && n > 1;
  let i = 0, timer, hover = false, paused = false;
  /* announce a review only when the visitor changes it, not on every automatic turn */
  const sync = () => live.setAttribute("aria-live", auto && !paused && !hover ? "off" : "polite");
  function show(k){
    i = (k + n) % n;
    [quotes, names].forEach(list => list.forEach((el, j) => { el.classList.toggle("is-on", j === i); el.setAttribute("aria-hidden", String(j !== i)); }));
    count.textContent = pad(i + 1);
  }
  const schedule = () => { clearTimeout(timer); if (auto && !paused) timer = setTimeout(() => { if (!hover && !document.hidden) show(i + 1); schedule(); }, 8000); };
  card.querySelector(".t-prev").addEventListener("click", () => { show(i - 1); schedule(); });
  card.querySelector(".t-next").addEventListener("click", () => { show(i + 1); schedule(); });
  onAttention(card, on => { hover = on; sync(); });
  if (auto) card.querySelector(".t-nav").append(pauseButton("reviews", p => { paused = p; sync(); schedule(); }));
  sync(); schedule();
})();

/* =========================================================
   Logo loop: endless, slows to a stop on hover
   ========================================================= */
(() => {
  const loop = document.querySelector(".loop");
  if (!loop) return;
  const track = loop.querySelector(".loop__track"), set = track.querySelector(".loop__set");
  const fill = () => {
    /* enough copies to cover the strip twice over */
    const copies = Math.max(2, Math.ceil((loop.offsetWidth * 2) / set.offsetWidth) + 1);
    while (track.children.length < copies){
      const c = set.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      c.querySelectorAll("img").forEach(im => { im.alt = ""; im.classList.add("loaded"); });
      track.appendChild(c);
    }
  };
  fill(); addEventListener("resize", fill);
  if (reduceMotion) return;
  let x = 0, v = 0, hover = false, paused = false, last = performance.now(), visible = true;
  onAttention(loop, on => { hover = on; });
  document.querySelector(".trusted__head")?.append(pauseButton("moving logos", p => { paused = p; }));
  if ("IntersectionObserver" in window) new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(loop);
  const tick = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (visible){
      v += ((hover || paused ? 0 : 42) - v) * Math.min(1, dt * 4);
      const w = set.offsetWidth;
      x = w ? (x + v * dt) % w : 0;
      track.style.transform = "translate3d(" + (-x).toFixed(2) + "px,0,0)";
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

/* =========================================================
   Motion
   ========================================================= */
const root = document.documentElement;
const intro = root.classList.contains("no-intro") ? 0 : 1.35;
setTimeout(() => document.querySelector(".curtain")?.remove(), intro ? 2600 : 0);

/* Split a heading into words that rise one after another */
function splitWords(el){
  let n = 0;
  el.querySelectorAll(".ln").forEach((line, li) => {
    const walk = node => [...node.childNodes].forEach(c => {
      if (c.nodeType === 3){
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(part));
          const w = document.createElement("span");
          w.className = "wi"; w.textContent = part;
          w.style.setProperty("--wd", (li * 0.07 + n++ * 0.065).toFixed(2) + "s");
          frag.appendChild(w);
        });
        node.replaceChild(frag, c);
      } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c);
    });
    walk(line);
  });
}

/* A small plane that flies along an SVG path (works with stretched SVGs).
   With draw:true the line is drawn in the same frame loop, so the plane always sits on its tip. */
const bezier = (x1, y1, x2, y2) => x => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  let lo = 0, hi = 1, t = x;
  for (let k = 0; k < 26; k++){ t = (lo + hi) / 2; const bx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t; bx < x ? lo = t : hi = t; }
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
};
const easeIO = bezier(.77, 0, .18, 1);
function pathStops(path, points){
  /* fraction of the path closest to each [x, y] point (in SVG units) */
  const L = path.getTotalLength(), N = 240;
  return points.map(([x, y]) => {
    let best = 0, bd = Infinity;
    for (let k = 0; k <= N; k++){
      const p = path.getPointAtLength(L * k / N), d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bd){ bd = d; best = k / N; }
    }
    return best;
  });
}
const ping = el => { el.classList.remove("ping"); void el.offsetWidth; el.classList.add("ping"); };
const flying = new WeakSet();
function fly(path, plane, { dur = 2400, stops = [], draw = false } = {}){
  const box = plane.parentElement;
  if (!path.getBoundingClientRect().width || !box || !path.getScreenCTM() || flying.has(plane)){
    /* line not on screen (e.g. hidden on mobile) or already flying: just show the end state */
    if (draw) path.style.strokeDashoffset = 0;
    stops.forEach(([, fn]) => fn(true));
    return;
  }
  flying.add(plane);
  const L = path.getTotalLength(), passed = new Set(), t0 = performance.now();
  if (draw) path.style.transition = "none";
  const frame = now => {
    const p = Math.min(1, (now - t0) / dur), e = easeIO(p), m = path.getScreenCTM();
    if (!m){ flying.delete(plane); return; }
    const r = box.getBoundingClientRect();
    const at = Math.max(0, Math.min(L, e * L));
    const a = path.getPointAtLength(at).matrixTransform(m);
    const b = path.getPointAtLength(Math.min(L, at + 3)).matrixTransform(m);
    const c = path.getPointAtLength(Math.max(0, at - 3)).matrixTransform(m);
    plane.style.transform = "translate(" + (a.x - r.left).toFixed(1) + "px," + (a.y - r.top).toFixed(1) + "px) rotate(" + Math.atan2(b.y - c.y, b.x - c.x).toFixed(3) + "rad)";
    plane.style.opacity = Math.max(0, Math.min(1, p / .05, (1 - p) / .08)).toFixed(2);
    if (draw) path.style.strokeDashoffset = (1 - e).toFixed(4);
    stops.forEach(([f, fn], k) => { if (e >= f && !passed.has(k)){ passed.add(k); fn(); } });
    if (p < 1) requestAnimationFrame(frame);
    else { plane.style.opacity = 0; if (draw) path.style.strokeDashoffset = 0; flying.delete(plane); }
  };
  requestAnimationFrame(frame);
}
/* Repeat a flight every few seconds while its section is on screen */
function cruise(section, path, plane, getOpts, first, every){
  let visible = false;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(section);
  const go = () => { if (visible && !document.hidden) fly(path, plane, getOpts()); setTimeout(go, every); };
  setTimeout(go, first);
}

/* Pages can run something extra when an element scrolls into view: onReveal.set(element, fn) */
const onReveal = new Map();

if (!reduceMotion && "IntersectionObserver" in window){
  document.querySelectorAll(".title").forEach(t => {
    if (!t.dataset.anim) t.dataset.anim = "title";
    splitWords(t);
  });
  document.querySelectorAll(".ruled, .cta__grid").forEach(el => { if (!el.dataset.anim) el.dataset.anim = "rule"; });
  document.querySelectorAll('[data-anim="stagger"]').forEach(el => [...el.children].forEach((c, i) => c.style.setProperty("--d", (i * 0.13).toFixed(2) + "s")));
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const t = e.target;
    t.classList.add("in");
    t.querySelectorAll("[data-count]").forEach(countUp);
    const extra = onReveal.get(t); if (extra) extra();
    io.unobserve(t);
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  document.querySelectorAll("[data-anim]").forEach(el => io.observe(el));
  document.querySelectorAll("[data-count]").forEach(el => el.textContent = (0).toFixed(+el.dataset.dec || 0));
} else {
  /* reduced motion or no IntersectionObserver: show everything straight away */
  document.querySelectorAll("[data-anim]").forEach(el => el.classList.add("in"));
  document.querySelectorAll(".hero .dot, .hero .tag, .hero .leader, .dests .dot, .phero .dot").forEach(el => el.classList.add("on"));
  document.querySelectorAll("svg").forEach(s => s.pauseAnimations && s.pauseAnimations());
}
window.kipsonReady = true; /* content is being revealed; the <head> fallback can stand down */
function countUp(el){
  const end = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, dur = 1700, t0 = performance.now() + 400;
  const tick = now => {
    const p = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - p, 4);
    el.textContent = (end * e).toFixed(dec);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* Scroll: progress, header, parallax (hero, backgrounds and inside every photo shape) */
const header = document.querySelector(".site-header");
const bar = document.querySelector(".progress");
const heroBox = document.querySelector(".hero, .phero");
const heroMedia = document.querySelector(".hero__media, .phero__media");
const heroContent = document.querySelector(".hero__content, .phero__content");
const parallax = [...document.querySelectorAll(".cta__bg")];
const inner = [...document.querySelectorAll(".card__shape img, .win__glass img, .reel img, .method__img img, .shape img")];
let lastY = scrollY, ticking = false;
function onScroll(){
  const y = scrollY, vh = innerHeight, max = document.documentElement.scrollHeight - vh;
  bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
  header.classList.toggle("is-scrolled", y > 40);
  if (menu.hidden && !modal.open){
    if (y > vh * 0.8 && y > lastY + 6) header.classList.add("is-hidden");
    else if (y < lastY - 6 || y < vh * 0.8) header.classList.remove("is-hidden");
  }
  lastY = y;
  if (max - y < 4) document.querySelectorAll("[data-anim]:not(.in)").forEach(el => el.classList.add("in"));
  if (!reduceMotion && wide.matches){
    const hh = heroBox ? heroBox.offsetHeight : 0;
    if (heroBox && y < hh * 1.2){
      heroMedia.style.translate = "0 " + (y * 0.16).toFixed(1) + "px";
      heroContent.style.translate = "0 " + (y * 0.1).toFixed(1) + "px";
      heroContent.style.opacity = Math.max(0, 1 - y / (hh * 0.9)).toFixed(3);
    }
    parallax.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.translate = "0 " + (-p * r.height * 0.08).toFixed(1) + "px";
    });
    inner.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh, lim = r.height * 0.08;
      img.style.translate = "0 " + Math.max(-lim, Math.min(lim, -p * r.height * 0.16)).toFixed(1) + "px";
    });
  }
  ticking = false;
}
addEventListener("scroll", () => { if (!ticking){ ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener("resize", onScroll);
onScroll();

/* Mouse-only extras: cursor bubble, 3D tilt, magnetic buttons, hero drift */
if (finePointer && !reduceMotion){
  root.classList.add("has-cursor");
  const cursor = document.querySelector(".cursor"), cursorLabel = cursor.querySelector("span");
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy, running = false;
  const loop = () => {
    cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
    cursor.style.translate = cx.toFixed(1) + "px " + cy.toFixed(1) + "px";
    if (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) requestAnimationFrame(loop); else running = false;
  };
  addEventListener("mousemove", e => { tx = e.clientX; ty = e.clientY; if (!running){ running = true; requestAnimationFrame(loop); } }, { passive: true });
  [[".card__media", "Open"], [".win__frame", "Explore"], [".reel", "Explore"]].forEach(([sel, label]) => {
    document.querySelectorAll(sel).forEach(el => {
      el.addEventListener("mouseenter", () => { cursorLabel.textContent = label; cursor.classList.add("on"); });
      el.addEventListener("mouseleave", () => cursor.classList.remove("on"));
    });
  });

  document.querySelectorAll(".reel, .win__frame, .card__media").forEach(el => {
    const max = el.matches(".reel") ? 7 : 10;
    el.addEventListener("mousemove", e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transition = "transform .2s ease-out";
      el.style.transform = "perspective(900px) rotateX(" + (-y * max).toFixed(2) + "deg) rotateY(" + (x * max).toFixed(2) + "deg) translateY(-6px)";
    });
    el.addEventListener("mouseleave", () => {
      el.style.transition = "transform .8s cubic-bezier(.2,.7,.1,1)";
      el.style.transform = "";
    });
  });

  document.querySelectorAll(".btn--solid, .ts-go, .wa-float, .t-btn").forEach(el => {
    el.addEventListener("mousemove", e => {
      const r = el.getBoundingClientRect();
      el.style.translate = ((e.clientX - r.left - r.width / 2) * 0.16).toFixed(1) + "px " + ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + "px";
    });
    el.addEventListener("mouseleave", () => { el.style.translate = ""; });
  });

  const heroSlides = heroMedia && heroMedia.querySelector(".hero__slides");
  if (heroSlides) heroBox.addEventListener("mousemove", e => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    heroSlides.style.translate = (x * -18).toFixed(1) + "px " + (y * -12).toFixed(1) + "px";
  });
  if (heroSlides) heroSlides.style.transition = "translate 1.2s cubic-bezier(.2,.7,.1,1)";
}

document.querySelectorAll("#year").forEach(el => el.textContent = new Date().getFullYear());

/* =========================================================
   Inner pages
   ========================================================= */
/* Page hero: the plane draws the route along the photo's edge once */
(() => {
  const box = document.querySelector(".phero");
  if (!box) return;
  const path = box.querySelector(".route"), plane = box.querySelector(".plane"), dots = [...box.querySelectorAll(".dot")];
  if (reduceMotion || !path) return;
  const f = pathStops(path, [[245, 634], [1010, 165]]);
  setTimeout(() => fly(path, plane, { dur: 2200, draw: true, stops: f.map((s, k) => [s, () => { dots[k].classList.add("on"); ping(dots[k]); }]) }), 250);
})();

/* Forms that open WhatsApp with the answers filled in. Nothing is stored or sent from the site itself. */
document.querySelectorAll("[data-wa-form]").forEach(form => {
  const err = form.querySelector(".form-error"), ok = form.querySelector(".form-ok");
  const labelOf = el => el.dataset.label || el.closest(".field").querySelector("span").textContent.replace(/\s*\(optional\)/i, "").replace(/\?\s*$/, "").trim();
  form.addEventListener("input", e => { if (e.target.matches("[aria-invalid]")) { e.target.removeAttribute("aria-invalid"); err.hidden = true; } });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const fields = [...form.elements].filter(el => el.name && el.type !== "submit");
    const bad = fields.find(el => (el.required && !el.value.trim()) || (el.type === "tel" && el.value.trim() && el.value.replace(/\D/g, "").length < 10));
    if (bad){
      err.textContent = bad.type === "tel" && bad.value.trim() ? "That phone number looks too short. Please check it." : "Please fill in: " + labelOf(bad) + ".";
      err.hidden = false; ok.hidden = true;
      bad.setAttribute("aria-invalid", "true"); bad.focus(); return;
    }
    const lines = [form.dataset.waForm];
    fields.forEach(el => {
      if ((el.type === "radio" || el.type === "checkbox") && !el.checked) return;
      let v = el.value.trim();
      if (!v) return;
      if (el.type === "date") v = new Date(v + "T00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
      lines.push(labelOf(el) + ": " + v);
    });
    err.hidden = true;
    window.open(waLink(lines.join("\n")), "_blank", "noopener");
    ok.hidden = false;
  });
});

/* A trip plan carried over from a destination page fills the office visit form */
(() => {
  const box = document.querySelector("[data-plan-target]");
  if (!box) return;
  try {
    const plan = sessionStorage.getItem("kh-plan");
    if (plan) box.value = plan;
  } catch (e) {}
})();
/* "Plan a conference" and similar links choose the type of event in the enquiry form */
(() => {
  const want = new URLSearchParams(location.search).get("event"), sel = document.querySelector('[data-wa-form] select[name="type"]');
  const opt = want && sel && [...sel.options].find(o => o.value && o.value.toLowerCase().startsWith(want.toLowerCase()));
  if (opt) sel.value = opt.value;
})();
/* No visits booked in the past */
document.querySelectorAll('input[type="date"]').forEach(el => {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  el.min = d.toISOString().slice(0, 10);
});

/* Filter buttons: data-filter on the button, data-tags on each item */
document.querySelectorAll("[data-filters]").forEach(bar => {
  const items = [...document.querySelectorAll(bar.dataset.filters)];
  const groups = [...document.querySelectorAll("[data-filter-group]")];
  const status = bar.parentElement.querySelector(".filter-count");
  const apply = key => {
    bar.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === key)));
    let n = 0;
    items.forEach(it => { const show = key === "all" || it.dataset.tags.split(" ").includes(key); it.hidden = !show; if (show) n++; });
    groups.forEach(g => g.hidden = ![...g.querySelectorAll("[data-tags]")].some(it => !it.hidden));
    /* data-label names the list without counting it, such as "India destinations" */
    if (status) status.textContent = status.dataset.label ? bar.querySelector(`[data-filter="${key}"]`).textContent.trim() + " " + status.dataset.label : n + " " + (n === 1 ? status.dataset.one : status.dataset.many);
  };
  bar.addEventListener("click", e => { const b = e.target.closest("button"); if (b) apply(b.dataset.filter); });
  apply(bar.dataset.start || "all");
});

/* Gallery viewer */
(() => {
  const view = document.getElementById("viewer");
  if (!view) return;
  const img = view.querySelector("img"), cap = view.querySelector(".viewer__cap"), count = view.querySelector(".viewer__count");
  let list = [], i = 0;
  const show = n => {
    i = (n + list.length) % list.length;
    const b = list[i], src = b.querySelector("img");
    img.src = b.dataset.full || src.currentSrc || src.src; img.alt = src.alt;
    cap.textContent = b.dataset.caption; count.textContent = (i + 1) + " / " + list.length;
  };
  document.querySelectorAll(".shot").forEach(b => b.addEventListener("click", () => {
    list = [...document.querySelectorAll(".shot")].filter(s => !s.hidden);
    show(list.indexOf(b)); view.showModal(); document.body.style.overflow = "hidden";
  }));
  view.querySelector(".v-prev").addEventListener("click", () => show(i - 1));
  view.querySelector(".v-next").addEventListener("click", () => show(i + 1));
  view.querySelector(".v-close").addEventListener("click", () => view.close());
  view.addEventListener("click", e => { if (e.target === view) view.close(); });
  view.addEventListener("close", () => { document.body.style.overflow = ""; img.removeAttribute("src"); });
  view.addEventListener("keydown", e => { if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); });
  let x0 = null;
  view.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  view.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) show(i + (dx < 0 ? 1 : -1)); x0 = null; });
})();

/* Visa checklist: pick a destination, see its papers */
(() => {
  const sel = document.getElementById("visa-pick");
  if (!sel) return;
  const panels = [...document.querySelectorAll("[data-visa]")];
  const apply = () => panels.forEach(p => p.hidden = p.dataset.visa !== sel.value);
  sel.addEventListener("change", apply); apply();
})();