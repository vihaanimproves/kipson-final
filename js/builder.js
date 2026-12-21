/* Build Your Own Trip: the price estimator on each destination page. Loads after site.js.
   Prices come from the #trip-data block in the page (edit them in build/destinations.mjs). */
(() => {
  const dataEl = document.getElementById("trip-data"), form = document.getElementById("trip-builder");
  if (!dataEl || !form) return;
  const T = JSON.parse(dataEl.textContent);
  const $ = s => form.querySelector(s), $$ = s => [...form.querySelectorAll(s)];
  const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");
  const plural = (n, w, many) => n + " " + (n === 1 ? w : many || w + "s");
  const MAX_NIGHTS = Math.min(16, T.areas.reduce((s, a) => s + a.x, 0));
  const state = { nights: T.areas.map(a => a.d), star: 0, adults: 2, children: 0 };
  const total = () => state.nights.reduce((s, n) => s + n, 0);

  /* Months: flexible + the next 12 */
  const month = $("#b-month");
  for (let i = 1; i <= 12; i++){
    const d = new Date(); d.setDate(1); d.setMinutes(0); d.setMonth(d.getMonth() + i);
    const m = d.getMonth() + 1, o = document.createElement("option");
    o.value = d.getFullYear() + "-" + m;
    o.textContent = d.toLocaleString("en-GB", { month: "long", year: "numeric" }) + (T.peak.includes(m) ? " (busy, higher prices)" : T.months[m - 1] === 1 ? " (quieter, lower prices)" : "");
    month.appendChild(o);
  }
  const season = () => {
    if (!month.value) return 1;
    const m = +month.value.split("-")[1];
    return T.peak.includes(m) ? 1.25 : T.months[m - 1] === 1 ? 0.92 : 1;
  };

  /* Spread a total number of nights across the places */
  function setTotal(n){
    n = Math.max(1, Math.min(MAX_NIGHTS, n));
    while (total() < n){
      const open = T.areas.map((a, i) => i).filter(i => state.nights[i] < T.areas[i].x);
      const used = open.filter(i => state.nights[i] > 0), pool = used.length ? used : open;
      pool.sort((a, b) => state.nights[a] / (T.areas[a].d || 1) - state.nights[b] / (T.areas[b].d || 1));
      state.nights[pool[0]]++;
    }
    while (total() > n){
      let k = 0;
      state.nights.forEach((v, i) => { if (v >= state.nights[k]) k = i; });
      state.nights[k]--;
    }
  }

  function price(){
    const A = state.adults, C = state.children, P = A + C, N = total(), S = season();
    const rooms = Math.max(Math.ceil(A / 2), Math.ceil(P / 3));
    const beds = Math.max(0, P - rooms * 2);
    const roomSum = state.nights.reduce((s, n, i) => s + n * T.areas[i].r[state.star], 0) * S;
    const kids = w => A + C * w;
    const on = n => $(`[name="${n}"]`)?.checked;
    const extras = $$('[name="extra"]:checked').map(e => ({ n: e.value, p: +e.dataset.price }));
    const parts = [
      ["Hotels with breakfast", roomSum * (rooms + beds * .3)],
      ["Transfers and sightseeing", T.day * (N + 1) * kids(.6)],
      ["Flights from Mumbai", on("flights") ? T.flight * S * kids(.8) : 0],
      ["Visa", on("visa") ? T.visaFee * P : 0],
      ["Dinners", on("dinners") ? T.dinner * N * kids(.6) : 0],
      ["Extras", extras.reduce((s, e) => s + e.p, 0) * kids(.7)]
    ].map(([k, v]) => [k, Math.round(v / P / 100) * 100]).filter(([, v]) => v);
    const low = parts.reduce((s, [, v]) => s + v, 0), high = Math.round(low * 1.12 / 500) * 500;
    return { parts, low, high, rooms, P, N, extras };
  }

  /* Day-by-day plan for the chosen nights */
  function plan(){
    const days = [];
    T.areas.forEach((a, i) => {
      for (let k = 0; k < state.nights[i]; k++){
        const d = a.days[k];
        days.push({ place: a.n, t: d ? d[0] : "Free day in " + a.n, d: d ? d[1] : "Rest, shop or add something from the extras list.", stay: k === 0 });
      }
    });
    const last = days[days.length - 1];
    days.push({ place: "Home", t: "Fly home", d: "Breakfast, checkout and a transfer from " + (last ? last.place : T.name) + " for your flight to Mumbai." });
    return days;
  }

  /* The route above the form: a stop for each place, with the plane flying between them */
  const legs = document.querySelector(".legs"), legList = legs.querySelector("ol"), legSvg = legs.querySelector("svg.legs__route"), legPath = legSvg.querySelector("path"), legPlane = legs.querySelector(".plane");
  let legKey = "";
  function drawLegs(animate){
    const stops = [["Mumbai", "Take off"], ...T.areas.map((a, i) => [a.n, state.nights[i]]).filter(s => s[1]).map(([n, k]) => [n, plural(k, "night")]), ["Mumbai", "Home"]];
    const key = stops.map(s => s[0]).join("|");
    if (key !== legKey) legList.innerHTML = stops.map(([n], i) => `<li${i % 2 ? ' class="low"' : ""}><span class="leg-dot"></span><b></b><i></i></li>`).join("");
    [...legList.children].forEach((li, i) => { li.querySelector("b").textContent = stops[i][0]; li.querySelector("i").textContent = stops[i][1]; });
    const box = legs.querySelector(".legs__in"), W = box.scrollWidth, H = box.offsetHeight, br = box.getBoundingClientRect();
    const pts = [...legList.querySelectorAll(".leg-dot")].map(d => { const r = d.getBoundingClientRect(); return [r.left - br.left + r.width / 2, r.top - br.top + r.height / 2]; });
    let d = "M" + pts[0].map(v => v.toFixed(1)).join(",");
    for (let k = 1; k < pts.length; k++){ const a = pts[k - 1], b = pts[k], mx = (a[0] + b[0]) / 2; d += ` C${mx.toFixed(1)},${a[1].toFixed(1)} ${mx.toFixed(1)},${b[1].toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`; }
    legSvg.setAttribute("viewBox", `0 0 ${W} ${H}`); legSvg.style.width = W + "px"; legSvg.style.height = H + "px";
    legPath.setAttribute("d", d);
    if (key !== legKey && animate && !reduceMotion) fly(legPath, legPlane, { dur: 1600, draw: true });
    else legPath.style.strokeDashoffset = 0;
    legKey = key;
  }

  let current = null;
  function render(animate = true){
    const N = total(), p = current = price();
    $("#b-total").textContent = plural(N, "night") + ", " + plural(N + 1, "day");
    $('[data-total="-1"]').disabled = N <= 1; $('[data-total="1"]').disabled = N >= MAX_NIGHTS;
    $$(".place").forEach((row, i) => {
      const n = state.nights[i];
      row.classList.toggle("is-off", !n);
      row.querySelector("output").textContent = n;
      row.querySelector('[data-step="-1"]').disabled = !n || N <= 1;
      row.querySelector('[data-step="1"]').disabled = n >= T.areas[i].x || N >= MAX_NIGHTS;
    });
    $("#b-adults").textContent = state.adults; $("#b-children").textContent = state.children;
    $('[data-who="adults"][data-by="-1"]').disabled = state.adults <= 1; $('[data-who="adults"][data-by="1"]').disabled = state.adults >= 12;
    $('[data-who="children"][data-by="-1"]').disabled = state.children <= 0; $('[data-who="children"][data-by="1"]').disabled = state.children >= 8;
    $("#b-rooms").textContent = plural(p.rooms, "room");
    $("#est-low").textContent = inr(p.low); $("#est-high").textContent = inr(p.high);
    $("#est-total").textContent = p.P === 1 ? "For 1 traveller in a single room" : `${inr(p.low * p.P)} to ${inr(p.high * p.P)} for ${p.P} travellers`;
    $("#est-parts").innerHTML = p.parts.map(([k, v]) => `<div><dt>${k}</dt><dd>${inr(v)}</dd></div>`).join("");
    $("#bar-price").textContent = inr(p.low) + " to " + inr(p.high);
    $("#plan-days").innerHTML = plan().map((d, i) => `<li><b>Day ${i + 1}</b><div><h4></h4><p></p></div></li>`).join("");
    plan().forEach((d, i) => { const li = $("#plan-days").children[i]; li.querySelector("h4").textContent = d.t; li.querySelector("p").textContent = d.d; });
    $("#est-sum").textContent = summary();
    drawLegs(animate);
  }

  /* What the price covers, shown on the printed plan */
  function summary(){
    const inc = [["flights", "flights"], ["visa", "visa"], ["dinners", "dinners"]].filter(([n]) => $(`[name="${n}"]`)?.checked).map(x => x[1]).concat(current.extras.map(e => e.n));
    return [plural(current.N, "night") + " in " + ["3-star", "4-star", "5-star"][state.star] + " hotels",
      plural(state.adults, "adult") + (state.children ? " and " + plural(state.children, "child", "children") : "") + " in " + plural(current.rooms, "room"),
      month.value ? month.selectedOptions[0].textContent.replace(/ \(.*/, "") : "Flexible dates",
      inc.length ? "Also includes " + inc.join(", ") : "Flights and visa not included"].join(". ") + ".";
  }

  function message(){
    const p = current, stars = ["3-star", "4-star", "5-star"][state.star];
    const inc = [["flights", "flights"], ["visa", "visa"], ["dinners", "dinners"]].filter(([n]) => $(`[name="${n}"]`)?.checked).map(x => x[1]);
    const lines = [
      `Hi Kipson Holidays! I'd like this ${T.name} trip.`,
      `Trip: ${plural(p.N, "night")}, ${plural(p.N + 1, "day")}`,
      "Route: " + T.areas.map((a, i) => state.nights[i] ? `${a.n} (${state.nights[i]})` : "").filter(Boolean).join(", "),
      "Hotels: " + stars,
      `Travellers: ${plural(state.adults, "adult")}${state.children ? ", " + plural(state.children, "child", "children") : ""}, ${plural(p.rooms, "room")}`,
      "Month: " + (month.value ? month.selectedOptions[0].textContent.replace(/ \(.*/, "") : "Flexible"),
      "Also include: " + (inc.join(", ") || "nothing extra")
    ];
    if (p.extras.length) lines.push("Extras: " + p.extras.map(e => e.n).join(", "));
    lines.push(`Website estimate: ${inr(p.low)} to ${inr(p.high)} per person`);
    if (location.protocol === "https:") lines.push("My plan: " + link());
    return lines.join("\n");
  }
  function link(){
    const q = new URLSearchParams({ n: state.nights.join("-"), h: state.star + 3, a: state.adults, c: state.children });
    if (month.value) q.set("m", month.value);
    const on = ["flights", "visa", "dinners"].filter(n => $(`[name="${n}"]`)?.checked).map(n => n[0]).join("");
    if (on) q.set("i", on);
    const ex = $$('[name="extra"]').map((e, i) => e.checked ? i : "").filter(v => v !== "").join("-");
    if (ex) q.set("x", ex);
    return location.href.split(/[?#]/)[0] + "?" + q + "#build";
  }
  /* Open a shared plan, or a length picked on the home page */
  (() => {
    const q = new URLSearchParams(location.search), num = (k, lo, hi, or) => { const v = parseInt(q.get(k), 10); return Number.isNaN(v) ? or : Math.max(lo, Math.min(hi, v)); };
    if (q.get("n")){
      const n = q.get("n").split("-").map(Number);
      if (n.length === T.areas.length && n.every((v, i) => Number.isInteger(v) && v >= 0 && v <= T.areas[i].x) && n.some(Boolean)) state.nights = n;
    } else if (q.get("nights")) setTotal(num("nights", 1, MAX_NIGHTS, total()));
    state.star = num("h", 3, 5, 3) - 3; state.adults = num("a", 1, 12, 2); state.children = num("c", 0, 8, 0);
    const s = $(`[name="star"][value="${state.star}"]`); if (s) s.checked = true;
    if (q.get("m") && [...month.options].some(o => o.value === q.get("m"))) month.value = q.get("m");
    ["flights", "visa", "dinners"].forEach(n => { const el = $(`[name="${n}"]`); if (el && (q.get("i") || "").includes(n[0])) el.checked = true; });
    (q.get("x") || "").split("-").filter(Boolean).forEach(i => { const el = $$('[name="extra"]')[+i]; if (el) el.checked = true; });
  })();

  form.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.total) setTotal(total() + +b.dataset.total);
    else if (b.dataset.step) { const i = +b.closest(".place").dataset.i; state.nights[i] = Math.max(0, Math.min(T.areas[i].x, state.nights[i] + +b.dataset.step)); }
    else if (b.dataset.who) state[b.dataset.who] += +b.dataset.by;
    else return;
    render();
  });
  form.addEventListener("change", e => { if (e.target.name === "star") state.star = +e.target.value; render(); });
  form.addEventListener("submit", e => e.preventDefault());
  $("#b-send").addEventListener("click", () => window.open(waLink(message()), "_blank", "noopener"));
  $("#b-visit").addEventListener("click", () => { try { sessionStorage.setItem("kh-plan", message().split("\n").slice(1).join("\n")); } catch (e) {} });
  $("#b-print").addEventListener("click", () => print());
  $("#b-copy").addEventListener("click", async () => {
    const out = $("#b-copied");
    try { await navigator.clipboard.writeText(link()); out.textContent = "Link copied. Anyone who opens it sees this plan."; }
    catch (e) { out.textContent = "Couldn't copy. Here's the link: " + link(); }
  });
  render(false);
  /* On phones the price bar sits at the bottom, so the WhatsApp button moves out of its way */
  const float = document.querySelector(".wa-float"), panel = document.querySelector(".bpanel");
  if (float && panel && "IntersectionObserver" in window) new IntersectionObserver(([en]) => float.classList.toggle("is-away", en.isIntersecting && !wide.matches), { rootMargin: "-88% 0px 0px 0px" }).observe(panel);
  addEventListener("resize", () => drawLegs(false));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => drawLegs(false));
  if (!reduceMotion) onReveal.set(legs, () => fly(legPath, legPlane, { dur: 2200, draw: true }));
})();
