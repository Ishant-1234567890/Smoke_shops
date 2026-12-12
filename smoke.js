(function () {
  const c = document.getElementById("smoke"), x = c.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W, H, puffs = [];
  const tints = ["125,249,255", "139,92,255", "200,210,255", "90,120,255"];
  const sprites = tints.map(t => {
    const s = document.createElement("canvas"); s.width = s.height = 256;
    const g = s.getContext("2d"), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, `rgba(${t},.55)`); r.addColorStop(.45, `rgba(${t},.18)`); r.addColorStop(1, `rgba(${t},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); return s;
  });
  function size() { W = c.width = innerWidth; H = c.height = innerHeight; }
  function mk(initial) {
    const r = 140 + Math.random() * 220;
    return { x: Math.random() * W, y: initial ? Math.random() * (H + r) : H + r, r,
      vx: (Math.random() - .5) * .3, vy: -(.15 + Math.random() * .4), a: .25 + Math.random() * .45,
      s: sprites[Math.floor(Math.random() * sprites.length)], p: Math.random() * 6.28 };
  }
  function frame(t) {
    x.globalCompositeOperation = "source-over"; x.fillStyle = "#070a12"; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = "lighter";
    puffs.forEach((p, i) => {
      if (!still) { p.x += p.vx + Math.sin(t / 2600 + p.p) * .35; p.y += p.vy; p.r += .06; }
      if (p.y < -p.r) puffs[i] = mk(false);
      x.globalAlpha = p.a; x.drawImage(p.s, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    });
    x.globalAlpha = 1;
    if (!still) requestAnimationFrame(frame);
  }
  size(); addEventListener("resize", size);
  for (let i = 0; i < 26; i++) puffs.push(mk(true));
  requestAnimationFrame(frame);
})();
