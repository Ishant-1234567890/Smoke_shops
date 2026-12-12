const KEY = "pulse-state-v4", LOW = 8, DAY = 864e5;
let data;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const me = () => { try { return JSON.parse(sessionStorage.getItem("bt-user")); } catch (e) { return null; } };
function guard(roles) {
  const u = me();
  if (!u) { location.replace("index.html"); return false; }
  if (!roles.includes(u.role)) { location.replace(u.role === "owner" ? "dashboard.html" : "shops.html"); return false; }
  return true;
}
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
async function loadJSON(path, key) {
  try { const r = await fetch(path, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  catch (e) { if (!window.FALLBACK) await loadScript("data/fallback.js"); if (window.FALLBACK && window.FALLBACK[key]) return window.FALLBACK[key]; throw e; }
}
async function sha256(text) {
  if (!window.crypto || !crypto.subtle) throw new Error("secure");
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function loadState() {
  data = await loadJSON("data/inventory.json", "inventory");
  ["log", "tracked", "todos", "catalog", "vaporizers"].forEach(k => data[k] = data[k] || []);
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.items) Object.assign(data, s); } catch (e) {}
  data.byId = new Map(data.items.map(i => [i.id, i]));
  return data;
}
function save() {
  if (data.log.length > 8000) data.log = data.log.slice(-8000);
  try { localStorage.setItem(KEY, JSON.stringify({ items: data.items, log: data.log, tracked: data.tracked, todos: data.todos })); } catch (e) {}
}
function resetState() { try { localStorage.removeItem(KEY); } catch (e) {} }
function exportJSON() {
  const { byId, ...out } = data;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" }));
  a.download = "inventory.json"; a.click();
}
function importFile(file, done) {
  const r = new FileReader();
  r.onload = () => { try { const j = JSON.parse(r.result); if (!Array.isArray(j.items)) throw 0;
    ["items", "log", "tracked", "todos", "catalog", "vaporizers"].forEach(k => { if (j[k]) data[k] = j[k]; });
    data.byId = new Map(data.items.map(i => [i.id, i])); save(); done(true);
  } catch (e) { done(false); } };
  r.readAsText(file);
}
function mountHeader(active) {
  const u = me(), own = u.role === "owner";
  const pages = [...(own ? [["dashboard", "Dashboard"]] : []), ["shops", "Shops"], ["vaporizers", "Vaporizers"], ...(own ? [["track", "Tracking"]] : []), ["todo", "Orders"]];
  $("top").innerHTML = `<div class="brand"><img src="logo.svg" alt="" width="34" height="34"><nav class="nav" aria-label="Pages">${pages.map(([p, n]) => `<a href="${p}.html"${p === active ? ' class="on" aria-current="page"' : ""}>${n}</a>`).join("")}</nav></div><button id="logout" class="ghost">Sign out</button>`;
  $("logout").onclick = () => { sessionStorage.removeItem("bt-user"); location.replace("index.html"); };
}
const catOf = id => data.categories.find(c => c.id === id) || { id, name: id, single: false };
const fb = (i, l) => ({ front: i.stock?.[l]?.front || 0, back: i.stock?.[l]?.back || 0 });
const tot = (i, l) => l === "home" ? (i.home || 0) : fb(i, l).front + fb(i, l).back;
const sumLocs = (i, k) => data.locations.reduce((a, l) => a + fb(i, l.id)[k], 0);
const needed = i => (i.needed || []).length > 0;
const activeItem = i => sumLocs(i, "front") + sumLocs(i, "back") + (i.home || 0) > 0 || needed(i);
function label(i) {
  const p = [];
  if (i.brand) p.push(i.brand);
  if (i.line && i.line !== i.brand && !i.name.toLowerCase().includes(i.line.toLowerCase()) && i.line !== "Roll your own") p.push(i.line);
  p.push(i.name); return p.join(" · ");
}
// ---- sales log: a drop in Front = sold, a drop in Back = refilled ----
function logEv(it, l, f, a, b) { if (a !== b) data.log.push({ t: Date.now(), i: it.id, c: it.cat, l, f, a, b }); }
const soldEv = (since, o = {}) => data.log.filter(e => e.t >= since && e.f === "front" && e.b < e.a && (!o.i || e.i === o.i) && (!o.l || e.l === o.l) && (!o.c || e.c === o.c) && (!o.b || data.byId.get(e.i)?.brand === o.b) && (!o.ln || data.byId.get(e.i)?.line === o.ln));
const soldSince = (since, o) => soldEv(since, o).reduce((s, e) => s + e.a - e.b, 0);
function buckets(mode) {
  const sod = new Date().setHours(0, 0, 0, 0), B = [], fmt = (t, o) => new Date(t).toLocaleDateString(undefined, o);
  if (mode === "h24") { const eh = new Date().setMinutes(0, 0, 0) + 36e5; for (let n = 23; n >= 0; n--) { const e = eh - n * 36e5; B.push({ s: e - 36e5, e, l: new Date(e - 36e5).getHours() + "h" }); } }
  else if (mode === "week") { for (let n = 7; n >= 0; n--) { const e = sod + DAY - n * 7 * DAY; B.push({ s: e - 7 * DAY, e, l: fmt(e - 7 * DAY, { month: "numeric", day: "numeric" }) }); } }
  else if (mode === "month") { const d = new Date(); for (let n = 5; n >= 0; n--) { const s = new Date(d.getFullYear(), d.getMonth() - n, 1), e = new Date(d.getFullYear(), d.getMonth() - n + 1, 1); B.push({ s: +s, e: +e, l: s.toLocaleDateString(undefined, { month: "short" }) }); } }
  else { const N = mode === "d30" ? 30 : mode === "d7" ? 7 : 14; for (let n = N - 1; n >= 0; n--) { const s = sod - n * DAY; B.push({ s, e: s + DAY, l: fmt(s, { month: "numeric", day: "numeric" }) }); } }
  return B;
}
function salesSeries(B, o) {
  const v = B.map(() => 0);
  soldEv(B[0].s, o).forEach(e => { const k = B.findIndex(b => e.t >= b.s && e.t < b.e); if (k >= 0) v[k] += e.a - e.b; });
  return v;
}
// ---- charts (SVG) ----
function lineChart(labels, series) {
  const W = 320, H = 160, pl = 30, pr = 10, pt = 10, pb = 24, mx = Math.max(0, ...series.flatMap(s => s.v));
  const top = Math.max(4, Math.ceil(mx / 4) * 4), n = labels.length;
  const x = i => pl + (n < 2 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1)), y = v => pt + (H - pt - pb) * (1 - v / top);
  let g = "";
  for (let k = 0; k <= 4; k++) { const v = top * k / 4; g += `<line class="g" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl - 4}" y="${y(v) + 3}" text-anchor="end">${v}</text>`; }
  const step = Math.ceil(n / 6);
  labels.forEach((l, i) => { if (i % step === 0 || i === n - 1) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`; });
  series.forEach(s => {
    g += `<polyline fill="none" stroke="${s.c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${s.v.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}"/>`;
    if (n <= 14) g += s.v.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.6" fill="${s.c}"/>`).join("");
  });
  const none = mx === 0 ? `<text x="${W / 2}" y="${H / 2 - 4}" text-anchor="middle" class="none">No sales recorded yet</text>` : "";
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of units sold">${g}${none}</svg>` +
    `<div class="legend">${series.map(s => `<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join("")}</div>`;
}
const storeSeries = (B, o = {}) => data.locations.map(l => ({ n: l.name, c: l.color, v: salesSeries(B, { ...o, l: l.id }) }));
// ---- sales report dialog: sel = item id, or {b: brand} / {c: category}; one color per store ----
function openReport(sel, title) {
  const o = typeof sel === "string" ? { i: sel } : sel;
  if (!title) { const it = data.byId.get(o.i); title = it ? label(it) : "Report"; }
  let d = $("rep"); if (!d) { d = document.createElement("dialog"); d.id = "rep"; document.body.appendChild(d); }
  const draw = mode => {
    const B = buckets(mode), S = storeSeries(B, o), t2 = S.map(s => s.v.reduce((a, b) => a + b, 0));
    $("repbody").innerHTML = lineChart(B.map(b => b.l), S) +
      `<div class="shopgrid">${S.map((s, k) => `<div style="--bc:${s.c}"><small>${esc(s.n)}</small><b>${t2[k]}</b></div>`).join("")}<div><small>All stores</small><b>${t2.reduce((a, b) => a + b, 0)}</b></div></div>`;
    d.querySelectorAll(".rt button").forEach(b => b.classList.toggle("on", b.dataset.m === mode));
  };
  d.innerHTML = `<div class="repbox"><div class="row1"><h2>${esc(title)}</h2><button class="ghost" id="repx" aria-label="Close">✕</button></div>
    <p class="hint">Units sold per store. Only saved changes (after Done) are counted.</p>
    <div class="tabs three rt" role="group" aria-label="Period"><button data-m="day" class="on">Days</button><button data-m="week">Weeks</button><button data-m="month">Months</button></div><div id="repbody"></div></div>`;
  d.querySelectorAll(".rt button").forEach(b => b.onclick = () => draw(b.dataset.m));
  $("repx").onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); };
  draw("day"); d.showModal();
}
// ---- saving stock changes: sales are calculated only when Done is pressed, and Undo removes them again ----
function commitStock(it, l, nf, nb) {
  const k = "k" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t = Date.now();
  it.undo = it.undo || [];
  if (l === "home") { it.undo.push({ k, l, h: it.home || 0 }); it.home = nf; }
  else {
    const o = it.stock[l] || (it.stock[l] = { front: 0, back: 0 }), f0 = o.front || 0, b0 = o.back || 0;
    const R = Math.max(0, b0 - nb), sold = Math.max(0, f0 + R - nf);
    if (sold > 0) data.log.push({ t, i: it.id, c: it.cat, l, f: "front", a: sold, b: 0, k });
    if (R > 0) data.log.push({ t, i: it.id, c: it.cat, l, f: "back", a: R, b: 0, k });
    it.undo.push({ k, l, f: f0, b: b0, sold, R });
    o.front = nf; o.back = nb;
    if ((it.needed || []).includes(l) && nf + nb > 0) it.needed = it.needed.filter(x => x !== l);
  }
  if (it.undo.length > 5) it.undo.shift();
}
function undoStock(it) {
  const u = it.undo && it.undo.pop(); if (!u) return;
  if (u.l === "home") it.home = u.h; else it.stock[u.l] = { front: u.f, back: u.b };
  data.log = data.log.filter(e => e.k !== u.k);
}
// ---- order list (per store, grouped by category > sub-category) ----
const subOf = i => i.brand || i.line;
function shortName(i) { const p = []; if (i.brand && i.line && i.line !== i.brand && !i.name.toLowerCase().includes(i.line.toLowerCase())) p.push(i.line); p.push(i.name); return p.join(" · "); }
const stores = () => [...data.locations.map(l => ({ id: l.id, name: l.name })), { id: "home", name: "Home" }];
const storeName = id => (stores().find(s => s.id === id) || { name: id }).name;
const getStore = () => { try { return localStorage.getItem("pulse-store") || "capitol"; } catch (e) { return "capitol"; } };
const setStore = v => { try { localStorage.setItem("pulse-store", v); } catch (e) {} };
function addOrder(name, qty, cat, sub, iid, loc) {
  qty = Math.max(1, Math.floor(Number(qty) || 1)); loc = loc || getStore();
  const ex = data.todos.find(t => !t.done && (t.loc || "capitol") === loc && ((iid && t.iid === iid) || (!iid && t.name.toLowerCase() === name.toLowerCase())));
  let h;
  if (ex) { h = { id: ex.id, prev: Number(ex.qty) || 0 }; ex.qty = h.prev + qty; }
  else { const t = { id: Date.now() + Math.random(), name, qty, cat: cat || "Other", sub: sub || "", iid: iid || null, loc, by: me().name, t: Date.now(), done: false }; data.todos.unshift(t); h = { id: t.id, created: true }; }
  save(); return h;
}
function undoAdd(h) { if (h.created) data.todos = data.todos.filter(t => t.id !== h.id); else { const t = data.todos.find(x => x.id === h.id); if (t) t.qty = h.prev; } save(); }
function orderClick(btn, args) {
  if (btn._u) { undoAdd(btn._u); btn._u = null; btn.textContent = "Add to order list"; clearTimeout(btn._tm); return; }
  btn._u = addOrder(...args); btn.textContent = "Added ✓ · tap to undo";
  btn._tm = setTimeout(() => { btn._u = null; btn.textContent = "Add to order list"; }, 5000);
}
async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch (e) {
    const ta = document.createElement("textarea"); ta.value = txt; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch (e2) {} ta.remove(); return ok; }
}
function stockInfo(it) {
  if (!it) return "Reference item · stock not tracked";
  const single = catOf(it.cat).single;
  return (single ? "In stock: " : "Front / Back: ") + data.locations.map(l => { const x = fb(it, l.id); return `${l.name} ${single ? x.front : x.front + " / " + x.back}`; }).join(" · ");
}
function stockHtml(it) {
  if (!it) return `<span class="stk-l">Reference item · stock not tracked</span>`;
  const single = catOf(it.cat).single;
  return `<span class="stk-l">${single ? "In stock" : "Front / Back"}</span>` + data.locations.map(l => { const x = fb(it, l.id);
    return `<span class="chip" style="--bc:${l.color}">${esc(l.name)} <b>${single ? x.front : x.front + " / " + x.back}</b></span>`; }).join("");
}
function renderMatrix(table, items, q, filter) {
  const L = data.locations, cls = t => t === 0 ? "z" : t <= LOW ? "l" : "", cells = i => L.map(l => tot(i, l.id));
  const rows = items.filter(i => label(i).toLowerCase().includes(q) && (filter === "all" ||
    (filter === "low" && cells(i).some(t => t > 0 && t <= LOW)) ||
    ((filter === "out" || filter === "needed") && activeItem(i) && (needed(i) || cells(i).some(t => t === 0)))));
  let h = `<thead><tr><th>Item</th><th>Home</th>${L.map(l => `<th style="--bc:${l.color}">${esc(l.name)}<small>Front / Back</small></th>`).join("")}</tr></thead><tbody>`, last = "";
  rows.forEach(i => {
    const g = (i.brand ? i.brand + " · " : "") + i.line;
    if (g !== last) { h += `<tr class="grp"><td colspan="${L.length + 2}">${esc(g)}</td></tr>`; last = g; }
    const single = catOf(i.cat).single;
    h += `<tr><td>${esc(i.name)}</td><td class="${cls(i.home || 0)}">${i.home || 0}</td>` + L.map(l => { const c = fb(i, l.id), t = c.front + c.back;
      return `<td class="${cls(t)}${(i.needed || []).includes(l.id) ? " nd" : ""}">${single ? c.front : `${c.front}<i>/</i>${c.back}`}</td>`; }).join("") + `</tr>`;
  });
  table.innerHTML = h + "</tbody>"; return rows.length;
}

// ---- print just one report (Save as PDF from the phone's print sheet) ----
function printHtml(html) {
  let p = $("pa"); if (!p) { p = document.createElement("div"); p.id = "pa"; p.className = "printarea"; document.body.appendChild(p); }
  p.innerHTML = html; document.body.classList.add("print-rep");
  const done = () => { document.body.classList.remove("print-rep"); p.innerHTML = ""; };
  window.addEventListener("afterprint", done, { once: true }); setTimeout(() => print(), 50);
}
