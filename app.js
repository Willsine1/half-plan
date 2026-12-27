(() => {
  "use strict";
  const P = window.PLAN;
  const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const STORE = "halfplan.done.v1";
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  // ── dates (local time, no time-zone surprises) ──
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const diffDays = (a, b) => Math.round((b - a) / 864e5);
  const sameDay = (a, b) => diffDays(a, b) === 0;
  const fmt = (d, o) => d.toLocaleDateString(undefined, o);
  const START = parse(P.start);
  const RACE = parse(P.raceDate);
  const N = P.totalWeeks;
  const END = addDays(START, N * 7 - 1);
  const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
  const clamp = d => d < START ? START : d > END ? END : d;
  const weekOf = d => Math.floor(diffDays(START, d) / 7) + 1;
  const dayIdx = d => diffDays(START, d) % 7;

  // ── plan model ──
  const weekData = n => P.weeks.find(w => w.week === n) || { week: n, days: {} };
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function strengthItem(s, id) {
    const key = typeof s === "string" ? s : s.key;
    const base = P.strength[key] || { name: key, exercises: [] };
    const o = typeof s === "object" ? s : {};
    return { id, kind: "strength", name: o.name || base.name, when: o.when || base.when, note: o.note,
      length: o.length || base.length, pick: o.pick || base.pick, fitness: !!base.fitness, detail: o.detail || base.detail,
      optional: !!(o.optional || base.optional), exercises: o.exercises || base.exercises || [] };
  }
  const runList = d => d.runs || (d.run ? [d.run] : []);
  function dayItems(n, i) {
    const w = weekData(n);
    if (w.flexible) return [];
    const d = (w.days || {})[DAYS[i]] || {};
    const items = [];
    runList(d).forEach((r, k) => items.push({ id: `w${n}-${DAYS[i]}-run${k}`, kind: "run", ...r }));
    [].concat(d.strength || []).filter(Boolean).forEach((st, k) =>
      items.push(strengthItem(st, `w${n}-${DAYS[i]}-str${k ? k + 1 : ""}`)));
    return items;
  }
  function fitItems(n) {
    const f = weekData(n).fitness;
    return f ? Array.from({ length: f.count }, (_, k) => ({ id: `w${n}-fit${k}`, kind: "strength",
      name: `Fitness+ workout ${k + 1}`, exercises: [] })) : [];
  }
  function weekItems(n) {
    const w = weekData(n);
    if (w.flexible) return [
      ...(w.runs || []).map((r, k) => ({ id: `w${n}-flex-run${k}`, kind: "run", ...r })),
      ...(w.strength || []).filter(Boolean).map((s, k) => strengthItem(s, `w${n}-flex-str${k}`)),
      ...fitItems(n),
    ];
    return [...DAYS.flatMap((_, i) => dayItems(n, i)), ...fitItems(n)];
  }
  // One card with the week's Fitness+ checklist
  function fitHTML(n) {
    const items = fitItems(n); if (!items.length) return "";
    const f = weekData(n).fitness, c = items.filter(x => done[x.id]).length;
    const info = view === "day" ? `<p class="fit-info">${esc(P.fitnessPick)}</p>${P.strengthRule ? `<p class="fit-info">${esc(P.strengthRule)}</p>` : ""}` : "";
    return `<section class="card week-day"><header><b>Fitness+ this week</b><span>${c} of ${items.length}</span></header>
      ${f.note ? `<p class="snote fit-note">${esc(f.note)}</p>` : ""}${info}${items.map(it => strip(itemHTML(it))).join("")}</section>`;
  }
  // Optional morning walks: not part of any progress bar or day status
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  function walkFor(d, title) {
    const W = P.walks;
    if (!W || d < parse(W.from) || d > parse(W.to)) return null;
    return { id: `walk-${iso(d)}`, kind: "walk", type: title || W.label, mins: W.minutes(d), pace: W.pace };
  }
  const walkHTML = (d, title) => { const it = walkFor(d, title); return it ? itemHTML(it) : ""; };
  const strip = h => h.replace(/^<div class="card">|<\/div>$/g, "");
  const allItems = () => Array.from({ length: N }, (_, k) => weekItems(k + 1)).flat();
  const req = items => items.filter(x => !x.optional);

  // ── storage ──
  let done = {};
  try { done = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { done = {}; }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(done)); } catch {} };
  const pct = items => items.length ? Math.round(100 * items.filter(x => done[x.id]).length / items.length) : 0;

  // ── state ──
  let sel = clamp(today());
  let view = "day";
  const $ = id => document.getElementById(id);

  // ── rendering ──
  // Which explanations apply to a run, worked out from its type and workout
  function termsFor(r) {
    const t = r.type || "", p = r.pace || "", out = [];
    if (/^Easy run/.test(t)) out.push("easy");
    if (/^Tempo/.test(t)) out.push("tempo");
    if (/^Intervals/.test(t) && !/strides/.test(p)) out.push("intervals");
    if (/hill strides/.test(p)) out.push("hills");
    else if (/strides/.test(p)) out.push("strides");
    if (/^Long run/.test(t)) out.push("long");
    if (/^Shakeout/.test(t)) out.push("shakeout");
    if (/^Checkpoint/.test(t)) out.push("checkpoint");
    if (r.sub && /warm-up/.test(r.sub)) out.push("warmup");
    return out;
  }
  const explainHTML = r => termsFor(r).map(k => (P.glossary || {})[k]).filter(Boolean).map(g =>
    `<details class="explain"><summary>${esc(g.q)}</summary>${g.a.map(x => `<p>${esc(x)}</p>`).join("")}</details>`).join("");

  function itemHTML(it) {
    const isDone = !!done[it.id];
    let body;
    if (it.kind === "walk") {
      body = `<span class="kind walk">Walk · optional</span><h3>${esc(it.type)}</h3>
        <div class="meta"><b>${esc(it.mins)}</b> · ${esc(it.pace)}</div>`;
    } else if (it.kind === "run") {
      const label = (it.race ? "Race" : "Run") + (it.when ? ` · ${it.when}` : "");
      body = `<span class="kind${it.race ? " race" : ""}">${label}</span><h3>${esc(it.type || "Run")}</h3>
        <div class="meta"><b>${esc(it.km)} km</b>${it.pace ? ` · ${esc(it.pace)}` : ""}</div>${it.sub ? `<div class="sub">${esc(it.sub)}</div>` : ""}`;
    } else {
      const meta = [it.length && `<b>${esc(it.length)}</b>`, esc(it.when)].filter(Boolean).join(" · ");
      body = `<span class="kind str">Strength${it.optional ? " · optional" : ""}</span><h3>${esc(it.name)}</h3>${meta ? `<div class="meta">${meta}</div>` : ""}${it.detail ? `<div class="sub">${esc(it.detail)}</div>` : ""}`;
    }
    const ex = it.kind === "run" && view === "day" ? explainHTML(it) : it.kind === "strength" && view === "day"
      ? (it.pick ? `<p class="spick">${esc(it.pick)}</p>` : "") +
        (it.note ? `<p class="snote">${esc(it.note)}</p>` : "") +
        (P.strengthRule && it.fitness ? `<p class="spick">${esc(P.strengthRule)}</p>` : "") +
        (it.exercises.length ? `<ul class="ex">${it.exercises.map(e => `<li>${esc(e)}</li>`).join("")}</ul>` : "")
      : "";
    return `<div class="card"><button class="item${it.kind === "walk" || it.optional ? " walk" : ""}${isDone ? " done" : ""}" data-id="${it.id}" role="checkbox" aria-checked="${isDone}">
      <span class="check">${CHECK}</span><span class="what">${body}</span></button>${ex}</div>`;
  }

  function dayStatus(n, i) {
    const items = req(dayItems(n, i));
    if (!items.length) return "";
    const c = items.filter(x => done[x.id]).length;
    return c === items.length ? "done" : c ? "part" : "todo";
  }

  function render() {
    const n = weekOf(sel), w = weekData(n), ws = addDays(START, (n - 1) * 7), t = today();
    const all = req(allItems()), wkAll = weekItems(n), wk = req(wkAll);

    $("title").textContent = "Half Plan";
    const toRace = diffDays(t, RACE);
    $("planLabel").textContent = toRace > 0 ? `Whole plan · ${toRace} days to race` : toRace === 0 ? "Whole plan · Race day!" : "Whole plan";
    $("planPct").textContent = `${pct(all)}%`;
    $("planBar").style.width = `${pct(all)}%`;
    $("weekPct").textContent = wk.length ? `${wk.filter(x => done[x.id]).length} of ${wk.length}` : "—";
    $("weekBar").style.width = `${pct(wk)}%`;
    const walks = DAYS.filter((_, i) => done[`walk-${iso(addDays(ws, i))}`]).length;
    $("walkCount").textContent = `🚶 ${walks} morning walk${walks === 1 ? "" : "s"} this week`;
    $("weekTitle").textContent = `Week ${n} of ${N}`;
    $("weekRange").textContent = [`${fmt(ws, { month: "short", day: "numeric" })} – ${fmt(addDays(ws, 6), { month: "short", day: "numeric" })}`,
      w.phase, w.totalKm && `${w.totalKm} km`].filter(Boolean).join(" · ");
    $("prevWeek").disabled = n <= 1;
    $("nextWeek").disabled = n >= N;
    $("todayBtn").style.visibility = sameDay(sel, clamp(t)) && view === "day" ? "hidden" : "visible";
    $("segDay").classList.toggle("on", view === "day");
    $("segWeek").classList.toggle("on", view === "week");

    $("strip").innerHTML = DAYS.map((_, i) => {
      const d = addDays(ws, i);
      const st = w.flexible ? "" : dayStatus(n, i);
      const cls = ["day-pill", sameDay(d, t) && "today", sameDay(d, sel) && view === "day" && "sel"].filter(Boolean).join(" ");
      return `<button class="${cls}" data-day="${i}" role="tab" aria-label="${fmt(d, { weekday: "long", month: "long", day: "numeric" })}">
        <span class="dn">${DAY_NAMES[i]}</span><span class="dd">${d.getDate()}</span><span class="dot ${st}"></span></button>`;
    }).join("");

    let html = "";
    if (!all.length) html += `<div class="banner">The training plan hasn't been loaded yet. Add the weeks to <b>plan.js</b>.</div>`;
    if (t < START && view === "day" && sameDay(sel, START))
      html += `<div class="banner">The plan starts on ${fmt(START, { weekday: "long", month: "long", day: "numeric" })}: ${diffDays(t, START)} days to go.</div>`;

    if (view === "day") {
      const isRace = sameDay(sel, RACE);
      html += `<div class="day-head"><h2>${isRace ? "🏁 Race day" : fmt(sel, { weekday: "long" })}</h2>
        <p>${fmt(sel, { month: "long", day: "numeric", year: "numeric" })}${sameDay(sel, t) ? " · Today" : ""}</p></div>`;
      html += walkHTML(sel);
      if (w.flexible) {
        html += `<div class="card note">${esc(w.note || "Flexible week")}. Fit these in on any days you like and tick them off as you go.</div>`;
        html += wkAll.filter(x => !/-fit\d+$/.test(x.id)).map(itemHTML).join("");
      } else {
        const items = dayItems(n, dayIdx(sel)), note = ((w.days || {})[DAYS[dayIdx(sel)]] || {}).note;
        html += items.length ? items.map(itemHTML).join("") : restHTML("Rest day", note || (fitItems(n).length ? "No run today. A good day for a Fitness+ workout." : ""));
      }
      html += fitHTML(n);
    } else if (w.flexible) {
      html += `<div class="card note">${esc(w.note || "Flexible week")}</div>` + wkAll.filter(x => !/-fit\d+$/.test(x.id)).map(itemHTML).join("") + fitHTML(n);
      html += `<section class="card week-day"><header><b>Morning walks (optional)</b></header>${DAYS.map((_, i) => {
        const d = addDays(ws, i);
        return strip(walkHTML(d, fmt(d, { weekday: "long", month: "short", day: "numeric" })));
      }).join("")}</section>`;
    } else {
      html += DAYS.map((_, i) => {
        const d = addDays(ws, i), items = dayItems(n, i);
        const walk = strip(walkHTML(d));
        const rows = items.map(it => strip(itemHTML(it))).join("");
        return `<section class="card week-day${sameDay(d, t) ? " is-today" : ""}"><header>
          <button data-goto="${i}">${fmt(d, { weekday: "long" })}</button><span>${fmt(d, { month: "short", day: "numeric" })}</span></header>
          ${walk}${rows || `<div class="empty">Rest${(w.days[DAYS[i]] || {}).note ? ` · ${esc(w.days[DAYS[i]].note.replace(/^Optional: /, "optional "))}` : ""}</div>`}</section>`;
      }).join("") + fitHTML(n);
    }
    $("main").innerHTML = html;
  }
  const restHTML = (msg, note) => `<div class="card rest"><div class="big">😌</div><h3>${msg}</h3><div>${note ? esc(note) : "Nothing to tick off."}</div></div>`;

  // ── navigation ──
  const go = d => { sel = clamp(d); render(); };
  const step = k => view === "day" ? go(addDays(sel, k)) : go(addDays(sel, 7 * k));

  $("prevWeek").onclick = () => go(addDays(sel, -7));
  $("nextWeek").onclick = () => go(addDays(sel, 7));
  $("todayBtn").onclick = () => { view = "day"; go(today()); };
  $("segDay").onclick = () => { view = "day"; render(); };
  $("segWeek").onclick = () => { view = "week"; render(); };
  $("strip").onclick = e => {
    const b = e.target.closest("[data-day]"); if (!b) return;
    view = "day";
    go(addDays(START, (weekOf(sel) - 1) * 7 + Number(b.dataset.day)));
  };
  $("main").onclick = e => {
    const g = e.target.closest("[data-goto]");
    if (g) { view = "day"; go(addDays(START, (weekOf(sel) - 1) * 7 + Number(g.dataset.goto))); scrollTo(0, 0); return; }
    const b = e.target.closest("[data-id]"); if (!b) return;
    const id = b.dataset.id;
    if (done[id]) delete done[id]; else done[id] = true;
    save();
    if (navigator.vibrate) navigator.vibrate(10);
    render();
  };

  // swipe left/right on the content to change day (or week, in week view)
  let sx = 0, sy = 0, st = 0;
  const main = $("main");
  main.addEventListener("touchstart", e => { const p = e.touches[0]; sx = p.clientX; sy = p.clientY; st = Date.now(); }, { passive: true });
  main.addEventListener("touchend", e => {
    const p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 800) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  // reopen on today's date when the app comes back after a while
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (Date.now() - hiddenAt > 30 * 60e3) { view = "day"; go(today()); }
  });

  render();

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
