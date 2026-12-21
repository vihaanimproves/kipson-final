/* Home page only: hero itineraries, the window-seat route and the trip sentence. Loads after site.js. */
/* =========================================================
   Hero itineraries
   ========================================================= */
const hero = document.querySelector(".hero");
const slides = [...hero.querySelectorAll(".hero__slides img")];
const bars = [...hero.querySelectorAll(".itin-bars button")];
const cap = hero.querySelector(".cap");
const tagB = hero.querySelector(".tag--b");
let itin = 0, autoOn = false, heroFlight = () => false;
function swapText(el, html){
  el.classList.add("swap");
  setTimeout(() => { el.innerHTML = html; el.classList.remove("swap"); }, 400);
}
function setItin(n){
  n = (n + slides.length) % slides.length;
  const changed = n !== itin;
  itin = n;
  const d = slides[n].dataset;
  slides.forEach((s, i) => { s.classList.toggle("is-on", i === n); s.setAttribute("aria-hidden", String(i !== n)); });
  bars.forEach((b, i) => { b.classList.toggle("done", i < n); b.classList.remove("run"); b.setAttribute("aria-current", String(i === n)); });
  if (changed){
    swapText(cap, `<span class="cap__title">${d.title} /</span><small class="cap__meta">${d.meta}</small>`);
    const arrive = () => swapText(tagB, d.tag);
    if (!heroFlight(arrive)) arrive();
  }
  if (autoOn){ void bars[n].offsetWidth; bars[n].classList.add("run"); }
}
bars.forEach((b, i) => {
  b.addEventListener("click", () => setItin(i));
  b.addEventListener("animationend", () => { if (b.classList.contains("run")) setItin(itin + 1); });
});
hero.querySelector(".cap__plan").addEventListener("click", () => {
  const d = slides[itin].dataset;
  openWizard({ step: 1, where: d.where, detail: d.detail.replace(/&amp;/g, "&"), duration: d.duration });
});
/* pause while the visitor reads the caption, or the hero is off screen */
let capHover = false, heroOff = false;
const syncPause = () => hero.classList.toggle("paused", capHover || heroOff);
const capEl = hero.querySelector(".hero__caption");
capEl.addEventListener("mouseenter", () => { capHover = true; syncPause(); });
capEl.addEventListener("mouseleave", () => { capHover = false; syncPause(); });
capEl.addEventListener("focusin", () => { capHover = true; syncPause(); });
capEl.addEventListener("focusout", () => { capHover = false; syncPause(); });
if ("IntersectionObserver" in window) new IntersectionObserver(([en]) => { heroOff = !en.isIntersecting; syncPause(); }).observe(hero);
if (reduceMotion) hero.classList.add("no-auto");

/* =========================================================
   Window seat: a flight path drawn through the windows
   ========================================================= */
const dests = document.querySelector(".dests");
const dRoute = dests.querySelector(".dests__route"), dPath = dRoute.querySelector("path");
const dDots = [...dests.querySelectorAll(".dot")], dPlane = dests.querySelector(".plane");
let dPts = [];
function layoutRoute(){
  if (getComputedStyle(dRoute).display === "none") return;
  const wins = [...dests.querySelectorAll(".win")];
  const W = dests.offsetWidth, H = dests.offsetHeight;
  if (!W) return;
  dPts = wins.map((w, i) => {
    const f = w.querySelector(".win__frame");
    return [w.offsetLeft + f.offsetLeft + f.offsetWidth / 2, w.offsetTop + f.offsetTop + f.offsetHeight * (i % 2 ? 0.64 : 0.5)];
  });
  const fw = wins[0].querySelector(".win__frame").offsetWidth;
  const pts = [[Math.max(-12, dPts[0][0] - fw * .7), dPts[0][1] + fw * .32], ...dPts, [dPts[dPts.length - 1][0] + fw * .95, dPts[dPts.length - 1][1] - fw * .34]];
  let d = "M" + pts[0].map(v => v.toFixed(1)).join(",");
  for (let k = 0; k < pts.length - 1; k++){
    const p0 = pts[k - 1] || pts[k], p1 = pts[k], p2 = pts[k + 1], p3 = pts[k + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += " C" + [c1, c2, p2].map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  }
  dRoute.setAttribute("viewBox", "0 0 " + W + " " + H);
  dPath.setAttribute("d", d);
  dDots.forEach((dot, k) => { if (dPts[k]){ dot.style.left = dPts[k][0] + "px"; dot.style.top = dPts[k][1] + "px"; } });
}
layoutRoute();
addEventListener("resize", layoutRoute);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutRoute);

if (!reduceMotion && "IntersectionObserver" in window){
  document.querySelectorAll(".dests .win").forEach((s, i) => s.style.setProperty("--d", (i * 0.11).toFixed(2) + "s"));
  /* Hero: the first flight draws the route and lights up each stop; each new itinerary flies again */
  const heroRoute = hero.querySelector(".route"), heroPlane = hero.querySelector(".plane");
  const marks = ["a", "b"].map(k => [".dot--" + k, ".tag--" + k, ".leader--" + k].map(sel => hero.querySelector(sel)));
  const heroF = pathStops(heroRoute, [[245, 634], [1010, 165]]);
  setTimeout(() => fly(heroRoute, heroPlane, { dur: 3000, draw: true, stops: heroF.map((f, k) => [f, () => { marks[k].forEach(el => el.classList.add("on")); ping(marks[k][0]); }]) }), (intro + 0.7) * 1000);
  heroFlight = arrive => {
    if (!wide.matches || flying.has(heroPlane)) return false;
    fly(heroRoute, heroPlane, { dur: 3000, stops: [[heroF[0], () => ping(marks[0][0])], [heroF[1], () => { arrive(); ping(marks[1][0]); }]] });
    return true;
  };
  setTimeout(() => { autoOn = true; setItin(itin); }, (intro + 3.9) * 1000);

  /* Window seat: the plane draws its route past each window */
  const dStops = () => {
    const fr = dPts.map(([x, y]) => pathStops(dPath, [[x, y]])[0]);
    return fr.map((f, k) => [f, quiet => { dDots[k].classList.add("on"); if (!quiet) ping(dDots[k]); }]);
  };
  onReveal.set(dests, () => {
    layoutRoute();
    setTimeout(() => fly(dPath, dPlane, { dur: 2800, draw: true, stops: dStops() }), 450);
    cruise(dests.closest("section"), dPath, dPlane, () => ({ dur: 3600, stops: dStops() }), 9000, 9500);
  });
}

/* Trip sentence: a destination opens its price builder, anything else opens the planner */
document.getElementById("trip-sentence").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.currentTarget, place = f.where.selectedOptions[0], length = f.duration.selectedOptions[0];
  if (place.dataset.page) location.href = place.dataset.page + "?nights=" + length.dataset.nights + "#build";
  else openWizard({ step: 1, where: f.where.value || "Somewhere unfamiliar", duration: f.duration.value });
});
/* The photo on a service card does the same as its arrow */
document.querySelectorAll(".card__media").forEach(m => m.addEventListener("click", () => m.closest(".card").querySelector(".circle-btn").click()));

/* =========================================================
   MICE: each letter opens its own photo and details
   ========================================================= */
(() => {
  const root = document.querySelector(".mf");
  if (!root) return;
  const tabs = [...root.querySelectorAll(".mf__tab")], panels = [...root.querySelectorAll(".mf__panel")], photos = [...root.querySelectorAll(".mf__photo figure")];
  const go = (n, focus) => {
    n = (n + tabs.length) % tabs.length;
    tabs.forEach((t, i) => { t.setAttribute("aria-selected", String(i === n)); t.tabIndex = i === n ? 0 : -1; });
    [panels, photos].forEach(list => list.forEach((el, i) => el.classList.toggle("is-on", i === n)));
    root.style.setProperty("--i", n);
    if (focus) tabs[n].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => go(i));
    t.addEventListener("keydown", e => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); go(to, true); }
    });
  });
})();