const fmtD = t => new Date(t).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
const fmtT = t => new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
function render() {
  mountHeader("track");
  $("vlist").innerHTML = data.items.filter(i => !data.tracked.some(t => t.i === i.id)).map(i => `<option value="${esc(label(i))}">`).join("");
  $("cards").innerHTML = data.tracked.length
    ? `<div class="trk head"><span>Product</span><span>Date</span><span>Time</span></div>` + data.tracked.map((t, k) => { const it = data.byId.get(t.i); if (!it) return "";
      return `<button class="trk" data-k="${k}" aria-label="Open report for ${esc(label(it))}"><b>${esc(label(it))}</b><span>${fmtD(t.t)}</span><span>${fmtT(t.t)}</span></button>`; }).join("")
    : `<p class="msg">Nothing tracked yet. Add a product above.</p>`;
}
function reportHtml(t, mode) {
  const it = data.byId.get(t.i), now = Date.now(), sold = soldSince(t.t, { i: t.i }), d = Math.max((now - t.t) / DAY, 1), rate = sold / d;
  const F = sumLocs(it, "front"), B = sumLocs(it, "back"), left = rate > 0 ? (F + B) / rate : null;
  const speed = sold === 0 ? "No sales yet" : rate >= 3 ? "Fast" : rate >= 1 ? "Steady" : "Slow", bk = buckets(mode), S = storeSeries(bk, { i: t.i });
  const per = data.locations.map(l => soldSince(t.t, { i: t.i, l: l.id }));
  return `<p class="hint">${esc(catOf(it.cat).name)} · tracking since ${fmtD(t.t)}, ${fmtT(t.t)}</p>
    <div class="mini"><div><b>${sold}</b><span>sold</span></div><div><b>${rate.toFixed(1)}</b><span>per day</span></div><div><b>${left === null ? "—" : left < 1 ? "<1" : left.toFixed(1)}</b><span>days of stock left</span></div></div>
    <p class="hint"><b>Speed:</b> ${speed}</p>${lineChart(bk.map(b => b.l), S)}
    <h3 class="sub2 tight">Sold since tracking started</h3>
    <div class="shopgrid">${data.locations.map((l, k) => `<div style="--bc:${l.color}"><small>${esc(l.name)}</small><b>${per[k]}</b></div>`).join("")}</div>
    <h3 class="sub2 tight">Stock now (front / back)</h3>
    <div class="shopgrid">${data.locations.map(l => { const c = fb(it, l.id); return `<div style="--bc:${l.color}"><small>${esc(l.name)}</small><b>${c.front}<i>/</i>${c.back}</b></div>`; }).join("")}<div><small>Home</small><b>${it.home || 0}</b></div></div>`;
}
function openTrack(k) {
  const t = data.tracked[k], it = t && data.byId.get(t.i); if (!it) return;
  let d = $("tkd"); if (!d) { d = document.createElement("dialog"); d.id = "tkd"; document.body.appendChild(d); }
  let mode = "day";
  const draw = () => { $("tkbody").innerHTML = reportHtml(t, mode); d.querySelectorAll(".rt button").forEach(b => b.classList.toggle("on", b.dataset.m === mode)); };
  d.innerHTML = `<div class="repbox"><div class="row1"><h2>${esc(label(it))}</h2><button class="ghost" id="tkx" aria-label="Close">✕</button></div>
    <div class="tabs three rt" role="group" aria-label="Period"><button data-m="day" class="on">Days</button><button data-m="week">Weeks</button><button data-m="month">Months</button></div>
    <div id="tkbody"></div><div class="btnrow"><button id="tkpdf">Download PDF</button><button class="ghost" id="tkstop">Stop tracking</button></div></div>`;
  d.querySelectorAll(".rt button").forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
  $("tkx").onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); };
  $("tkpdf").onclick = () => printHtml(`<h1>Pulse Stock · Tracking report</h1><h2>${esc(label(it))}</h2>` + reportHtml(t, mode));
  $("tkstop").onclick = () => { if (confirm("Stop tracking " + label(it) + "?")) { data.tracked.splice(k, 1); save(); d.close(); render(); } };
  draw(); d.showModal();
}
function say(m) { $("tmsg").textContent = m; $("tmsg").hidden = !m; }
$("tadd").onclick = () => {
  const n = $("tq").value.trim().toLowerCase(), it = data.items.find(i => label(i).toLowerCase() === n) || data.items.find(i => i.name.toLowerCase() === n);
  if (!it) return say("Pick a product from the suggestions.");
  if (data.tracked.some(t => t.i === it.id)) return say("Already tracking that one.");
  data.tracked.push({ i: it.id, t: Date.now() }); save(); say(""); $("tq").value = ""; render();
};
$("cards").onclick = e => { const b = e.target.closest(".trk[data-k]"); if (b) openTrack(Number(b.dataset.k)); };
loadState().then(render).catch(() => { $("cards").innerHTML = "<p class='msg'>Could not load data/inventory.json.</p>"; });
