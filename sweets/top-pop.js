(function () {
  var KEY = 'sf_sweets_renewal_popup', me = document.currentScript, url = me.dataset.href;
  function get(s) { try { return s.getItem(KEY); } catch (e) { return null; } }
  function set(s) { try { s.setItem(KEY, '1'); } catch (e) {} }
  var look = location.hash === '#sw-pop';
  if (!look && (window.SF_HOME_POPUP === 'np' || get(localStorage) || get(sessionStorage))) return;
  window.SF_HOME_POPUP = 'sw';
  var st = document.createElement('style');
  st.textContent = '#sw-pop{position:fixed;inset:0;margin:auto;width:min(420px,calc(100% - 32px));max-height:calc(100% - 32px);padding:0;border:1px solid rgba(249,168,212,.45);border-radius:20px;background:#101927;color:#f8fafc;text-align:center;overflow:auto;scrollbar-width:none}#sw-pop::backdrop{background:rgba(8,13,24,.84)}' +
    '#sw-pop .st{position:relative;aspect-ratio:3/2;background:url(sweets/studio.webp) center/cover;overflow:hidden}#sw-pop .st img{position:absolute;height:auto}#sw-pop .st img:nth-child(1){width:26%;left:4%;bottom:13%}#sw-pop .st img:nth-child(2){width:29.5%;left:37.4%;bottom:5%}#sw-pop .st img:nth-child(3){width:43.5%;left:56.5%;bottom:2%}' +
    '#sw-pop form{position:absolute;right:8px;top:8px;z-index:2;margin:0}#sw-pop button{width:44px;height:44px;border:0;border-radius:50%;background:rgba(8,13,24,.72);color:#fff;font-size:22px;cursor:pointer}' +
    '#sw-pop h2{margin:20px 12px 8px;font-size:22px;font-weight:700;letter-spacing:.04em;color:#f9a8d4}#sw-pop p{margin:0 18px 14px;color:#dbe7f5;font-size:14px;line-height:1.9}#sw-pop p.n{font-size:12.5px;color:#a9b8cc}#sw-pop p span{display:inline-block}' +
    '#sw-pop a{display:block;margin:4px 18px 20px;padding:14px;border-radius:999px;background:#f9a8d4;color:#1b1220;font-weight:700;font-size:15px;text-decoration:none}#sw-pop :focus-visible{outline:2px solid #fff;outline-offset:3px}';
  document.head.appendChild(st);
  var d = document.createElement('dialog'); d.id = 'sw-pop'; d.setAttribute('aria-labelledby', 'sw-pop-t');
  d.innerHTML = '<form method="dialog"><button type="submit" aria-label="閉じる">×</button></form><div class="st"></div><h2 id="sw-pop-t">SWEETs リニューアル</h2>' +
    '<p><span>三人の物語を、</span><span>時間の順に読めるようになりました。</span><br><span>手帳や日記も、</span><span>最初から読めます。</span></p>' +
    '<p class="n"><span>Snow ポイントとガチャは終了しました。</span><span>アイテムはそのまま残っています。</span></p><a autofocus href="' + url + '">SWEETs を見る</a>';
  function ready() {
    if (typeof d.showModal !== 'function') return; document.body.appendChild(d);
    d.addEventListener('close', function () { set(sessionStorage); });
    d.querySelector('a').addEventListener('click', function () { set(localStorage); if (typeof gtag === 'function') gtag('event', 'popup_click', { campaign: 'sweets_renewal', source: 'homepage_popup' }); });
    d.addEventListener('click', function (e) { if (e.target !== d) return; var b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); });
    var open = function () { if (d.open) return;
      d.querySelector('.st').innerHTML = ['hayate', 'hinata', 'kouta'].map(function (n) { return '<img src="sweets/chibi_' + n + '_s.webp" alt="">'; }).join('');
      d.showModal(); if (typeof gtag === 'function') gtag('event', 'popup_view', { campaign: 'sweets_renewal', source: 'homepage_popup' });
    };
    if (look) setTimeout(open, 1200); else document.addEventListener('sf:daily-oracle-finished', open, { once: true });
  }
  if (document.body) ready(); else document.addEventListener('DOMContentLoaded', ready);
})();
