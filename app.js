const OWN = me().role === "owner";
let view, cat = "vapes", filter = "all"; const subSel = {};
const drafts = {};            // unsaved edits: "id|view" -> {front, back} or {home}
const loc = id => data.locations.find(l => l.id === id);
const canEdit = v => v !== "all" && (v === "home" ? OWN : true);
function status(i, v) {
  if ((i.needed || []).includes(v)) return "needed";
  const t = tot(i, v); return t === 0 ? "out" : t <= (v === "home" ? 10 : LOW) ? "low" : "ok";
}
const lab = { ok: "In stock", low: "Low", out: "Out", needed: "Needed" }, cls = { ok: "ok", low: "low", out: "out", needed: "out" };
const brands = () => [...new Set(data.items.filter(i => i.cat === "vapes").map(i => i.brand))];
const dkey = it => it.id + "|" + view;
const saved = it => view === "home" ? { home: it.home || 0 } : fb(it, view);
const cur = it => drafts[dkey(it)] || saved(it);
const dirty = it => !!drafts[dkey(it)];
function setDraft(it, k, v) {
  const d = { ...cur(it) }; d[k] = Math.max(0, Number(v) || 0);
  const s = saved(it); if (Object.keys(d).every(x => d[x] === s[x])) delete drafts[dkey(it)]; else drafts[dkey(it)] = d;
}
async function init() {
  mountHeader("shops");
  try { await loadState(); } catch (e) { $("list").innerHTML = "<p class='msg'>Could not load data/inventory.json. Check that the data folder is uploaded.</p>"; return; }
  const ids = ["all", "home", ...data.locations.map(l => l.id)], h = location.hash.slice(1);
  view = ids.includes(h) ? h : "all"; subSel.vapes = brands()[0];
  $("cats").innerHTML = data.categories.map(c => `<button data-c="${c.id}">${esc(c.name)}</button>`).join("");
  $("views").innerHTML = ids.map(id => `<button data-v="${id}">${id === "all" ? "All stores" : id === "home" ? "Home" : esc(loc(id).name)}</button>`).join("");
  $("foot").innerHTML = `<button id="export" class="ghost">Backup JSON</button>` + (OWN ? `<button id="importb" class="ghost">Import JSON</button><button id="reset" class="ghost">Reset edits</button>` : "");
  $("export").onclick = exportJSON;
  if (OWN) {
    $("importb").onclick = () => $("imp").click();
    $("imp").onchange = e => e.target.files[0] && importFile(e.target.files[0], ok => { alert(ok ? "Imported." : "That file is not a valid inventory.json."); render(); });
    $("reset").onclick = async () => { if (confirm("Throw away edits on this phone and reload from the JSON file?")) { resetState(); await loadState(); render(); } };
  }
  render();
}
function stepper(id, k, v, name, text, off, mark) {
  return `<div class="step${mark ? " chg" : ""}"><span>${text}</span>
    <button data-id="${id}" data-k="${k}" data-d="-1" aria-label="Remove one ${name} ${text}" ${off ? "disabled" : ""}>−</button>
    <input type="number" inputmode="decimal" min="0" step="any" value="${v || 0}" data-id="${id}" data-k="${k}" aria-label="${name} ${text}" ${off ? "disabled" : ""}>
    <button data-id="${id}" data-k="${k}" data-d="1" aria-label="Add one ${name} ${text}" ${off ? "disabled" : ""}>+</button></div>`;
}
function render() {
  document.querySelectorAll("#views button").forEach(b => b.classList.toggle("on", b.dataset.v === view));
  document.querySelectorAll("#cats button").forEach(b => b.classList.toggle("on", b.dataset.c === cat));
  const q = $("search").value.trim().toLowerCase(), C = catOf(cat), single = C.single;
  const key = i => cat === "vapes" ? i.brand : i.line, names = [...new Set(data.items.filter(i => i.cat === cat).map(key))];
  const sel = subSel[cat] && names.includes(subSel[cat]) ? subSel[cat] : (cat === "vapes" ? names[0] : "all"); subSel[cat] = sel;
  $("subs").hidden = names.length < 2;
  $("subs").innerHTML = (cat === "vapes" ? "" : `<button data-s="all" class="${sel === "all" ? "on" : ""}">All</button>`) + names.map(n => `<button data-s="${esc(n)}" class="${n === sel ? "on" : ""}">${esc(n)}</button>`).join("");
  const isAll = view === "all", isHome = view === "home", off = !canEdit(view), L = loc(view);
  const scope = sel !== "all" && !q ? sel : C.name;
  $("banner").style.setProperty("--bc", isAll ? "#334155" : isHome ? "#0f766e" : L.color);
  $("banner").innerHTML = `<div><h2>${isAll ? "All stores" : isHome ? "Home stock" : esc(L.name)}</h2><p>${esc(scope)} · ${isAll ? "front / back at every store" : isHome ? "owner storage" : "shop stock"}${off && !isAll ? " · view only" : ""}</p></div>` +
    (OWN ? `<button class="brep" id="brep">Report: ${esc(scope)}</button>` : "");
  const mine = data.items.filter(i => i.cat === cat), homeTotal = mine.reduce((a, i) => a + (i.home || 0), 0);
  $("homebar").innerHTML = `<b>${homeTotal}</b> ${esc(C.name.toLowerCase())} units at home` + (isAll || isHome ? "" : " · each card shows what is left at home");
  $("refbox").hidden = isAll || isHome || off || single;
  const pool = mine.filter(i => q || sel === "all" || key(i) === sel);
  $("mxwrap").hidden = !isAll; $("list").hidden = isAll;
  if (isAll) { $("empty").hidden = renderMatrix($("mx"), pool, q, filter) > 0; $("list").innerHTML = ""; return; }
  const rows = pool.filter(it => label(it).toLowerCase().includes(q) &&
    (filter === "all" || status(it, view) === filter || (filter === "out" && (it.needed || []).includes(view))));
  let html = "", last = "";
  rows.forEach(it => {
    const g = (it.brand && q ? it.brand + " · " : "") + it.line;
    if (g !== last) { html += `<h3 class="line">${esc(g)}</h3>`; last = g; }
    const s = status(it, view), n = esc(it.name), c = cur(it), d = dirty(it), lastU = it.undo && it.undo[it.undo.length - 1];
    const canU = !d && lastU && lastU.l === view && !off;
    html += `<article class="item${d ? " unsaved" : ""}"><div class="row1"><h2>${n}</h2><span class="tag ${cls[s]}">${lab[s]}</span></div>` +
      (isHome ? `<div class="row2 one">${stepper(it.id, "home", c.home, n, "At home", off, d)}</div>`
        : `<div class="row2${single ? " one" : ""}">${stepper(it.id, "front", c.front, n, single ? "In stock" : "Front", off, d)}${single ? "" : stepper(it.id, "back", c.back, n, "Back", off, d)}${single ? "" : `<div class="tot"><span>Total</span><b>${c.front + c.back}</b></div>`}</div>
           <div class="row3"><span class="homeline">At home: <b>${it.home || 0}</b></span>${off || single ? "" : `<button class="refill" data-id="${it.id}" ${c.back ? "" : "disabled"}>↑ Refill from back</button>`}</div>`) +
      (d ? `<div class="dn"><small>Not saved yet</small><button class="ghost undo-d" data-id="${it.id}">Undo</button><button class="done" data-id="${it.id}">Done</button></div>` :
        canU ? `<div class="dn"><small>Saved${lastU.sold ? ` · sold ${lastU.sold}` : ""}${lastU.R ? ` · refilled ${lastU.R}` : ""}</small><button class="ghost undo-l" data-id="${it.id}">Undo last save</button></div>` : "") +
      `<div class="row4"><label>Order <input class="oq" type="number" inputmode="numeric" min="1" value="1" aria-label="How many to order of ${n}"></label><button class="addo" data-id="${it.id}">Add to order list</button>${OWN ? `<button class="ghost rep" data-id="${it.id}">Report</button>` : ""}</div></article>`;
  });
  $("list").innerHTML = html; $("empty").hidden = rows.length > 0;
}
$("banner").addEventListener("click", e => { if (!e.target.closest("#brep")) return;
  const q = $("search").value.trim(), s = subSel[cat];
  if (s && s !== "all" && !q) openReport(cat === "vapes" ? { b: s } : { c: cat, ln: s }, s + " · " + catOf(cat).name);
  else openReport({ c: cat }, catOf(cat).name); });
$("list").addEventListener("click", e => {
  const id = (e.target.closest("[data-id]") || {}).dataset?.id, it = id && data.byId.get(id); if (!it) return;
  if (e.target.closest(".addo")) { const o = e.target.closest(".addo");
    orderClick(o, [shortName(it), o.closest(".row4").querySelector(".oq").value, catOf(it.cat).name, subOf(it), it.id, view]); return; }
  if (e.target.closest(".rep")) { openReport(id); return; }
  if (!canEdit(view)) return;
  if (e.target.closest(".done")) { const d = drafts[dkey(it)]; if (d) { view === "home" ? commitStock(it, "home", d.home, 0) : commitStock(it, view, d.front, d.back); delete drafts[dkey(it)]; save(); render(); } return; }
  if (e.target.closest(".undo-d")) { delete drafts[dkey(it)]; render(); return; }
  if (e.target.closest(".undo-l")) { undoStock(it); save(); render(); return; }
  if (e.target.closest(".refill")) { const c = cur(it), n = Math.min(c.back, Math.max(1, Math.floor(Number($("refamt").value) || 1)));
    setDraft(it, "back", c.back - n); setDraft(it, "front", c.front + n); drafts[dkey(it)] = drafts[dkey(it)] || { ...cur(it) }; render(); return; }
  const b = e.target.closest("button[data-d]"); if (!b) return;
  setDraft(it, b.dataset.k, (cur(it)[b.dataset.k] || 0) + Number(b.dataset.d)); render();
});
$("list").addEventListener("change", e => { const t = e.target; if (!t.dataset.k || !canEdit(view)) return; const it = data.byId.get(t.dataset.id); setDraft(it, t.dataset.k, t.value); render(); });
$("views").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (b) { view = b.dataset.v; history.replaceState(null, "", "#" + view); render(); scrollTo(0, 0); } });
$("cats").addEventListener("click", e => { const b = e.target.closest("button[data-c]"); if (b) { cat = b.dataset.c; render(); } });
$("subs").addEventListener("click", e => { const b = e.target.closest("button[data-s]"); if (b) { subSel[cat] = b.dataset.s; render(); } });
$("search").addEventListener("input", render);
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  filter = b.dataset.f; document.querySelectorAll(".tabs button").forEach(x => x.classList.toggle("on", x === b)); render(); }));
init();
