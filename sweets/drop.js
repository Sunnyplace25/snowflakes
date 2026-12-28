(function () {
  // data-items＝そのページで出すアイテム（空なら全部）・data-rate＝もらえる割合
  var me = document.currentScript, RATE = +me.dataset.rate || 0.25, root = me.dataset.root, KEY = 'sf_monthly_items';
  var L = [['chocolate_hayate', 'chocolate', 'チョコレート'], ['beer', 'beer', 'ビール'], ['cookie', 'cookie', 'クッキー'],
    ['drinkcoin_hinata', 'drinkcoin_hinata', 'ドリンクコイン', 'hinata'], ['shiori_kouta', 'shiori_kouta', '本のしおり', 'kouta'], ['coaster_hayate', 'coaster_hayate', 'STARSの紙製コースター', 'hayate']];
  if (me.dataset.items) L = L.filter(function (i) { return me.dataset.items.split(' ').indexOf(i[0]) >= 0; });
  if (Math.random() >= RATE) return;
  var x = L[Math.floor(Math.random() * L.length)];
  function busy() {
    var c = document.getElementById('content'), r = document.getElementById('room-light');
    return document.hidden || (c && !c.classList.contains('visible')) || (r && r.checkVisibility({ opacityProperty: true })) || !!document.querySelector('dialog[open], #chara-popup.show, .itv-popup.show');
  }
  function give() {
    if (busy()) { setTimeout(give, 3000); return; }
    var m; try { m = JSON.parse(localStorage.getItem(KEY) || '{}'); m[x[0]] = (m[x[0]] || 0) + 1; localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { return; }
    if (window.SfSnow) SfSnow.updateUI();
    var st = document.createElement('style');
    st.textContent = '#ut-drop{position:fixed;left:16px;right:16px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:900;max-width:380px;margin:auto;display:flex;align-items:center;gap:12px;padding:12px 8px 12px 14px;box-sizing:border-box;border:1px solid rgba(196,181,253,.5);border-radius:18px;background:#15132a;color:#f1f5f9;font-family:"Noto Serif JP",serif;box-shadow:0 10px 40px rgba(0,0,0,.5);opacity:0;transform:translateY(16px);transition:opacity .4s,transform .4s}#ut-drop.on{opacity:1;transform:none}' +
      '#ut-drop img{width:56px;height:56px;object-fit:contain;flex:none;transform:scale(1.6)}#ut-drop div{flex:1;min-width:0;line-height:1.7}#ut-drop b{display:block;font-size:15px}#ut-drop a{display:inline-block;padding:4px 0;color:#c4b5fd;font-size:13px;text-decoration:underline;text-underline-offset:4px}#ut-drop button{flex:none;width:44px;height:44px;border:0;background:none;color:#cbd5e1;font-size:20px;cursor:pointer}@media(prefers-reduced-motion:reduce){#ut-drop{transition:none}}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'ut-drop'; d.setAttribute('role', 'status');
    // 三人のアイテムはインタビューへ、ほかは Under tone へ。インタビューのページの中ではリンクを出さない
    var link = me.dataset.items ? '' : x[3] ? '<a href="' + root + 'sweets/itv_' + x[3] + '.html">インタビューを読む →</a>' : '<a href="' + root + me.dataset.ut + '">Under tone で遊んでみよう →</a>';
    d.innerHTML = '<img src="' + root + 'item/' + x[1] + '.webp" alt=""><div><b>' + x[2] + 'をゲット！</b>' + link + '</div><button type="button" aria-label="閉じる">×</button>';
    document.body.appendChild(d);
    var off = function () { d.classList.remove('on'); setTimeout(function () { d.remove(); }, 450); }, t = setTimeout(off, 9000);
    d.onpointerenter = d.onfocusin = function () { clearTimeout(t); };
    d.querySelector('button').onclick = off;
    var a = d.querySelector('a'); if (a) a.onclick = function () { if (window.gtag) gtag('event', 'ut_drop_click', { item: x[0] }); };
    setTimeout(function () { d.classList.add('on'); }, 30);
    if (window.gtag) gtag('event', 'ut_drop', { item: x[0] });
  }
  setTimeout(give, 3000 + Math.random() * 12000);
})();
