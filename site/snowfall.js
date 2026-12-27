/* HP 共通の雪
   大きさ・濃さ・速さはここで決める。ページ側の canvas（#snow など）をそのまま使い、なければ作る。
   人物の絵や文字にかからないよう、いちばん後ろに降らせる。色だけ変えるページは canvas に data-color="r,g,b" */
(function () {
  var c = document.querySelector('canvas#snow, canvas#sf-snow, canvas#snow-canvas');
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { if (c) c.style.display = 'none'; return; }   /* 動きを減らす設定の人には降らせない */
  if (!c) { c = document.createElement('canvas'); c.id = 'snow'; document.body.prepend(c); }
  if (c.dataset.on) return; c.dataset.on = '1'; c.setAttribute('aria-hidden', 'true');
  c.style.cssText += ';position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:1;z-index:' + (c.dataset.z || '-1');
  var x = c.getContext('2d'), color = 'rgb(' + (c.dataset.color || '255,255,255') + ')', W, H, F = [], last = 0, on = 0;
  function flake(top) { var d = Math.random(); return { x: Math.random() * W, y: top ? -8 : Math.random() * H, r: .8 + d * 2.4, v: 14 + d * 30, s: Math.random() * 6.3, w: 6 + Math.random() * 16, a: .25 + d * .5 }; }
  function size() {
    var q = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; if (w === W && Math.abs(h - H) < 120) return;   /* スマホのアドレスバーの出入りでは作り直さない */
    W = w; H = h; c.width = W * q; c.height = H * q; x.setTransform(q, 0, 0, q, 0, 0);
    F = []; for (var i = Math.min(110, Math.round(W * H / 9000)); i--;) F.push(flake());
  }
  function draw(t) {
    if (!on) return; var d = Math.min(.05, (t - last) / 1000), b = window._snowBurst && Date.now() < window._snowBurst;   /* _snowBurst：Under tone で雪が強くなる演出 */
    last = t; x.clearRect(0, 0, W, H); x.fillStyle = b ? '#fff' : color;
    F.forEach(function (f, i) { f.y += f.v * d * (b ? 2.8 : 1); f.s += d * .7; if (f.y > H + 8) f = F[i] = flake(1); x.globalAlpha = b ? .85 : f.a; x.beginPath(); x.arc(f.x + Math.sin(f.s) * f.w, f.y, f.r * (b ? 1.3 : 1), 0, 6.3); x.fill(); });
    requestAnimationFrame(draw);
  }
  function run() { var v = !document.hidden; if (v && !on) { on = 1; last = performance.now(); requestAnimationFrame(draw); } else if (!v) on = 0; }
  size(); addEventListener('resize', size); document.addEventListener('visibilitychange', run); run();
})();
