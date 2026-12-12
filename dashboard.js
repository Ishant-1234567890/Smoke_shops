const COL = { vapes: "#2563eb", tobacco: "#f59e0b", pods: "#10b981", speciosa: "#e8412e", pouches: "#8b5cf6" };
const PD = { h24: 1, d7: 7, d30: 30 }, PT = { h24: "24 hours", d7: "7 days", d30: "30 days" };
let mode = "d7";
function render() {
  mountHeader("dashboard");
  const B = buckets(mode), since = B[0].s, L = data.locations;
  let F = 0, Bk = 0, home = 0, out = 0;
  data.items.forEach(i => { F += sumLocs(i, "front"); Bk += sumLocs(i, "back"); home += i.home || 0; if (needed(i)) out++; });
  $("kpis").innerHTML = [["Total units", F + Bk + home], ["Front (shops)", F], ["Back (shops)", Bk], ["At home", home], ["Sold " + PT[mode], soldSince(since)], ["Marked needed", out]]
    .map(([k, v]) => `<div class="kpi"><b>${v}</b><span>${k}</span></div>`).join("");
  $("catchart").innerHTML = lineChart(B.map(b => b.l), data.categories.map(c => ({ n: c.name, c: COL[c.id] || "#64748b", v: salesSeries(B, { c: c.id }) })));
  // locations: number of different flavors in stock (not unit totals)
  const tracked = data.items.filter(activeItem), card = (id, name, color, n, sub) =>
    `<a class="loc" href="shops.html#${id}" style="--bc:${color}"><h3>${esc(name)}</h3><b>${n}</b><span>flavors</span><p>of ${tracked.length} in the list</p><p>${sub}</p></a>`;
  $("locs").innerHTML = card("home", "Home", "#0f766e", data.items.filter(i => (i.home || 0) > 0).length, "Owner storage") +
    L.map(l => card(l.id, l.name, l.color, data.items.filter(i => tot(i, l.id) > 0).length,
      `${tracked.filter(i => { const t = tot(i, l.id); return t > 0 && t <= LOW; }).length} low · ${tracked.filter(i => tot(i, l.id) === 0).length} empty · ${soldSince(since, { l: l.id })} sold`)).join("");
}
function openTop() {
  const since = buckets(mode)[0].s, days = PD[mode], m = {}, refill = {};
  soldEv(since).forEach(e => { m[e.i] = (m[e.i] || 0) + e.a - e.b; });
  data.log.filter(e => e.t >= since && e.f === "back" && e.b < e.a).forEach(e => refill[e.i] = (refill[e.i] || 0) + e.a - e.b);
  let d = $("topd"); if (!d) { d = document.createElement("dialog"); d.id = "topd"; document.body.appendChild(d); }
  const tabs = [{ id: "all", name: "Everything" }, ...data.categories];
  const draw = tab => {
    const list = Object.entries(m).map(([id, s]) => [data.byId.get(id), s]).filter(([it]) => it && (tab === "all" || it.cat === tab)).sort((a, b) => b[1] - a[1]).slice(0, 10), max = list[0]?.[1] || 1;
    $("topbody").innerHTML = list.length ? list.map(([it, s], k) => `<div class="tr"><span class="rank">${k + 1}</span><div class="trb"><div class="trh"><b>${esc(label(it))}</b><span>${s} sold · ${(s / days).toFixed(1)}/day</span></div>
      <div class="bar"><i style="width:${Math.round(s / max * 100)}%"></i></div>
      <small>${esc(catOf(it.cat).name)} · Refilled from back: ${refill[it.id] || 0} · Now: front ${sumLocs(it, "front")}, back ${sumLocs(it, "back")}</small></div></div>`).join("")
      : `<p class="msg">No sales recorded in the last ${PT[mode]}. A drop in a Front number (after Done) counts as a sale.</p>`;
    d.querySelectorAll(".views button").forEach(b => b.classList.toggle("on", b.dataset.t === tab));
  };
  d.innerHTML = `<div class="repbox"><div class="row1"><h2>Top 10 · last ${PT[mode]}</h2><button class="ghost" id="topx" aria-label="Close">✕</button></div>
    <nav class="views" aria-label="Category">${tabs.map(t => `<button data-t="${t.id}">${esc(t.name)}</button>`).join("")}</nav><div id="topbody"></div></div>`;
  d.querySelectorAll(".views button").forEach(b => b.onclick = () => draw(b.dataset.t));
  $("topx").onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); };
  draw("all"); d.showModal();
}
document.querySelectorAll("#per button").forEach(b => b.addEventListener("click", () => {
  mode = b.dataset.m; document.querySelectorAll("#per button").forEach(x => x.classList.toggle("on", x === b)); render(); }));
$("catchart").addEventListener("click", openTop);
$("catchart").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openTop(); } });
$("pdf").onclick = () => print();
loadState().then(render).catch(() => { $("kpis").innerHTML = "<p class='msg'>Could not load data/inventory.json.</p>"; });
