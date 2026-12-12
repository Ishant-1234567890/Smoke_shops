let tf = "open", dsel = "", sel = getStore(), byLabel;
const dkey = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const tloc = t => t.loc || "capitol";
const inScope = t => sel === "all" || tloc(t) === sel;
function buildLists() {
  byLabel = new Map(data.items.map(i => [label(i).toLowerCase(), i]));
  $("olist").innerHTML = data.items.map(i => `<option value="${esc(label(i))}" label="${esc(catOf(i.cat).name)}">`)
    .concat(data.catalog.map(e => `<option value="${esc(e.n)}" label="${esc(e.c)}">`), data.vaporizers.filter(v => !v.hdr).map(v => `<option value="${esc(v.n)}" label="Vaporizers">`)).join("");
  $("vc").innerHTML = data.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  $("lines").innerHTML = [...new Set(data.items.map(i => i.brand || i.line))].map(l => `<option value="${esc(l)}">`).join("");
  $("store").innerHTML = `<option value="all">All stores (view only)</option>` + stores().map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
  $("store").value = sel;
}
function groupHtml(list, rowFn) {   // category > sub-category
  const g = {};
  list.forEach(t => { const c = t.cat || "Other", s = t.sub || ""; ((g[c] = g[c] || {})[s] = g[c][s] || []).push(t); });
  return Object.keys(g).sort().map(c => `<h3 class="line">${esc(c)}</h3>` + Object.keys(g[c]).sort().map(s =>
    `${s && s !== c ? `<h4 class="subh">${esc(s)}</h4>` : ""}<ul class="todos">${g[c][s].map(rowFn).join("")}</ul>`).join("")).join("");
}
const infoHtml = t => stockHtml(t.iid && data.byId.get(t.iid) || byLabel.get((t.name || "").toLowerCase()));
const colorOf = id => id === "home" ? "#0f766e" : (data.locations.find(l => l.id === id) || {}).color || "#334155";
const longDate = k => new Date(k + "T12:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
function openRow(t) {
  return `<li class="td"><div class="tdtop"><input class="tn" data-id="${t.id}" value="${esc(t.name)}" aria-label="Product name"><input class="tq" type="number" inputmode="numeric" min="1" data-id="${t.id}" value="${t.qty}" aria-label="Quantity"></div>
    <div class="stk">${infoHtml(t)}</div>
    <div class="tdm"><small>${sel === "all" ? esc(storeName(tloc(t))) + " · " : ""}${esc(t.by)} · ${new Date(t.t).toLocaleDateString()}</small><button class="ghost del" data-id="${t.id}">Remove</button><button class="done dn1" data-id="${t.id}">Done</button></div></li>`;
}
function render() {
  mountHeader("todo");
  const open = data.todos.filter(t => !t.done && inScope(t)), done = data.todos.filter(t => t.done && inScope(t));
  $("datebar").hidden = tf !== "done"; $("copybar").hidden = tf !== "open";
  $("oadd").disabled = sel === "all";
  let h = "";
  if (tf === "open") {
    h = open.length ? (sel === "all" ? stores().filter(s => open.some(t => tloc(t) === s.id)).map(s => `<h2 class="storeh">${esc(s.name)}</h2>` + groupHtml(open.filter(t => tloc(t) === s.id), openRow)).join("") : groupHtml(open, openRow))
      : `<p class="msg">Nothing to order for ${sel === "all" ? "any store" : esc(storeName(sel))}. Add a product above, or use "Add to order list" on the Shops page.</p>`;
  } else {
    const g = {};   // one card per store per day
    done.filter(t => !dsel || dkey(t.doneAt) === dsel).forEach(t => { const k = tloc(t) + "|" + dkey(t.doneAt); (g[k] = g[k] || []).push(t); });
    const keys = Object.keys(g).sort((a, b) => b.split("|")[1].localeCompare(a.split("|")[1]) || a.localeCompare(b));
    h = keys.length ? `<div class="ocards">${keys.map(k => { const [l, d] = k.split("|"), n = g[k].length, q = g[k].reduce((a, t) => a + (Number(t.qty) || 0), 0);
      return `<button class="ocard" style="--bc:${colorOf(l)}" data-loc="${l}" data-day="${d}"><b>${esc(storeName(l))}</b><span class="od">${longDate(d)}</span><small>${n} item${n > 1 ? "s" : ""} · ${q} to order</small></button>`; }).join("")}</div>`
      : `<p class="msg">No previous orders${dsel ? " on that date" : " yet. Tap Done on an item when it has been ordered."}</p>`;
  }
  $("olistbox").innerHTML = h;
}
function blockText(name, list, d) {
  const g = {}; list.forEach(t => { const c = t.cat || "Other", s = t.sub || ""; ((g[c] = g[c] || {})[s] = g[c][s] || []).push(t); });
  let o = `${name} order list (${d})\n`;
  Object.keys(g).sort().forEach(c => { o += `\n${c.toUpperCase()}\n`; Object.keys(g[c]).sort().forEach(s => { if (s && s !== c) o += `${s}\n`; g[c][s].forEach(t => o += `- ${t.name} x${t.qty}\n`); }); });
  return o;
}
function openDay(l, day) {
  let d = $("pod"); if (!d) { d = document.createElement("dialog"); d.id = "pod"; document.body.appendChild(d); }
  const row = t => `<li class="td done"><div class="tdtop"><span class="tn2">${esc(t.name)}</span><b class="tq2">× ${t.qty}</b></div><div class="tdm"><small>${esc(t.by)} · ${new Date(t.doneAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</small><button class="ghost reopen" data-id="${t.id}">Undo</button></div></li>`;
  const list = () => data.todos.filter(t => t.done && tloc(t) === l && dkey(t.doneAt) === day).sort((a, b) => a.doneAt - b.doneAt);
  const draw = () => { const L = list(); if (!L.length) { d.close(); render(); return; }
    $("podbody").innerHTML = groupHtml(L, row); };
  d.innerHTML = `<div class="repbox"><div class="row1"><h2>${esc(storeName(l))}</h2><button class="ghost" id="podx" aria-label="Close">✕</button></div><p class="hint">${longDate(day)}</p>
    <div class="btnrow"><button id="podcopy">Copy list</button></div><p class="formmsg" id="podmsg" role="status" hidden></p><div id="podbody"></div></div>`;
  $("podx").onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); };
  $("podcopy").onclick = async () => { const ok = await copyText(blockText(storeName(l), list(), new Date(day + "T12:00").toLocaleDateString())); $("podmsg").textContent = ok ? "List copied." : "Could not copy."; $("podmsg").hidden = false; setTimeout(() => $("podmsg").hidden = true, 2200); };
  $("podbody").onclick = e => { const r = e.target.closest(".reopen"); if (!r) return; const t = data.todos.find(x => String(x.id) === r.dataset.id); if (t) { t.done = false; delete t.doneAt; save(); draw(); render(); } };
  draw(); if (list().length) d.showModal();
}
function listText() {
  const open = data.todos.filter(t => !t.done && inScope(t)), d = new Date().toLocaleDateString();
  const block = (name, list) => { const g = {}; list.forEach(t => { const c = t.cat || "Other", s = t.sub || ""; ((g[c] = g[c] || {})[s] = g[c][s] || []).push(t); });
    let o = `${name} order list (${d})\n`;
    Object.keys(g).sort().forEach(c => { o += `\n${c.toUpperCase()}\n`; Object.keys(g[c]).sort().forEach(s => { if (s && s !== c) o += `${s}\n`; g[c][s].forEach(t => o += `- ${t.name} x${t.qty}\n`); }); });
    return o; };
  if (sel === "all") return stores().filter(s => open.some(t => tloc(t) === s.id)).map(s => block(s.name, open.filter(t => tloc(t) === s.id))).join("\n");
  return block(storeName(sel), open);
}
function peek() {
  const v = $("on").value.trim().toLowerCase(), it = byLabel && byLabel.get(v);
  $("oinfo").textContent = it ? stockInfo(it) : (v && (data.catalog.some(e => e.n.toLowerCase() === v) || data.vaporizers.some(x => x.n && x.n.toLowerCase() === v)) ? "Reference item · stock not tracked" : "");
}
function add() {
  const raw = $("on").value.trim(); if (!raw || sel === "all") return;
  const it = byLabel.get(raw.toLowerCase()), lc = raw.toLowerCase();
  const ref = data.catalog.find(e => e.n.toLowerCase() === lc), vp = data.vaporizers.find(v => v.n && v.n.toLowerCase() === lc);
  if (it) addOrder(shortName(it), $("oq").value, catOf(it.cat).name, subOf(it), it.id, sel);
  else if (ref) addOrder(ref.n, $("oq").value, ref.c, ref.s, null, sel);
  else if (vp) addOrder(vp.n, $("oq").value, "Vaporizers", vp.s, null, sel);
  else addOrder(raw, $("oq").value, "Other", "", null, sel);
  $("on").value = ""; $("oq").value = 1; $("oinfo").textContent = ""; tf = "open"; setTabs(); render();
}
function setTabs() { document.querySelectorAll("#tf button").forEach(x => x.classList.toggle("on", x.dataset.f === tf)); }
function msg(m) { $("cmsg").textContent = m; $("cmsg").hidden = !m; setTimeout(() => $("cmsg").hidden = true, 2500); }
$("store").onchange = () => { sel = $("store").value; if (sel !== "all") setStore(sel); render(); };
$("oadd").onclick = add; $("on").addEventListener("input", peek); $("on").addEventListener("keydown", e => { if (e.key === "Enter") add(); });
$("copy").onclick = async () => { const t = listText(); msg(!t.trim() || t.split("\n").length < 3 ? "Nothing to copy yet." : (await copyText(t)) ? "List copied. Paste it into a text message." : "Could not copy. Select the text manually."); };
$("share").onclick = () => { const t = listText(); if (navigator.share) navigator.share({ text: t }).catch(() => {}); else location.href = "sms:?&body=" + encodeURIComponent(t); };
$("olistbox").addEventListener("change", e => {
  const t = data.todos.find(x => String(x.id) === e.target.dataset.id); if (!t) return;
  if (e.target.classList.contains("tn")) t.name = e.target.value.trim() || t.name;
  if (e.target.classList.contains("tq")) t.qty = Math.max(1, Math.floor(Number(e.target.value) || 1));
  save();
});
$("olistbox").addEventListener("click", e => {
  const oc = e.target.closest(".ocard"); if (oc) { openDay(oc.dataset.loc, oc.dataset.day); return; }
  const id = (e.target.closest("[data-id]") || {}).dataset?.id, t = id && data.todos.find(x => String(x.id) === id); if (!t) return;
  if (e.target.closest(".dn1")) { t.done = true; t.doneAt = Date.now(); save(); render(); }
  else if (e.target.closest(".del")) { data.todos = data.todos.filter(x => x !== t); save(); render(); }
});
document.querySelectorAll("#tf button").forEach(b => b.addEventListener("click", () => { tf = b.dataset.f; setTabs(); render(); }));
$("dsel").onchange = () => { dsel = $("dsel").value; render(); }; $("dclr").onclick = () => { dsel = ""; $("dsel").value = ""; render(); };
const say = m => { $("vmsg").textContent = m; $("vmsg").hidden = !m; };
$("vadd").onclick = () => {
  const n = $("vn").value.trim(), c = $("vc").value, line = $("vl").value.trim() || catOf(c).name;
  if (!n) return say("Type the product name first.");
  if (data.items.some(i => i.cat === c && i.name.toLowerCase() === n.toLowerCase() && i.line === line)) return say("That product is already in the list.");
  const stock = {}; data.locations.forEach(l => stock[l.id] = { front: 0, back: 0 });
  const it = { id: "n" + Date.now().toString(36), name: n, cat: c, line, home: 0, stock }; if (c === "vapes") it.brand = line;
  let at = -1; data.items.forEach((x, k) => { if (x.cat === c && x.line === line) at = k; }); at = at < 0 ? data.items.length : at + 1;
  data.items.splice(at, 0, it); data.byId = new Map(data.items.map(i => [i.id, i]));
  if (sel !== "all") addOrder(shortName(it), 1, catOf(c).name, subOf(it), it.id, sel); save(); buildLists(); say(n + " added to all stores" + (sel !== "all" ? " and to the order list." : ".")); $("vn").value = ""; render();
};
loadState().then(() => { buildLists(); render(); }).catch(() => { $("olistbox").innerHTML = "<p class='msg'>Could not load data/inventory.json.</p>"; });
