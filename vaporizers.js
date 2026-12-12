function render() {
  mountHeader("vaporizers");
  const q = $("search").value.trim().toLowerCase(); let h = "";
  data.vaporizers.forEach((v, k) => {
    if (v.hdr) { h += `<h3 class="line">${esc(v.n)}</h3>`; return; }
    if (!v.n.toLowerCase().includes(q)) return;
    const p = [v.queen != null ? `Queen $${v.queen}` : "", v.capitol != null ? `Capitol $${v.capitol}` : ""].filter(Boolean).join(" · ");
    h += `<article class="item"><div class="row1"><h2>${esc(v.n)}</h2></div><p class="hint">${p || "No price listed"}</p>
      <div class="row4"><label>Order <input class="oq" type="number" inputmode="numeric" min="1" value="1" aria-label="How many ${esc(v.n)}"></label><button class="addo" data-k="${k}">Add to order list</button></div></article>`;
  });
  $("list").innerHTML = h || `<p class="msg">No vaporizers match.</p>`;
}
$("list").addEventListener("click", e => {
  const o = e.target.closest(".addo"); if (!o) return;
  const v = data.vaporizers[o.dataset.k];
  orderClick(o, [v.n, o.closest(".row4").querySelector(".oq").value, "Vaporizers", v.s || "", null, $("store").value]);

});
$("search").addEventListener("input", render);
$("store").onchange = () => setStore($("store").value);
loadState().then(() => { $("store").innerHTML = stores().map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join(""); $("store").value = getStore(); render(); }).catch(() => { $("list").innerHTML = "<p class='msg'>Could not load data/inventory.json.</p>"; });
