(function () {
  if (location.hash !== '#note') return;
  var face = document.querySelector('img[onclick*="openRoomLight"]'), box = document.querySelector('#room-light .room-light-inner');
  var spot = [].filter.call(document.querySelectorAll('.room-hotspot'), function (b) { return /openDiaryHotspot|-notebook-popup/.test(b.getAttribute('onclick')); })[0];
  if (!face || !box || !spot) return;
  var c = getComputedStyle(document.querySelector('h1')).color, st = document.createElement('style');
  st.textContent = '.rg{position:absolute;z-index:5;width:46px;height:46px;margin:-23px 0 0 -23px;padding:0;border:2px solid var(--rg);border-radius:50%;background:color-mix(in srgb,var(--rg) 22%,transparent);box-shadow:0 0 18px 3px var(--rg),inset 0 0 10px var(--rg);cursor:pointer}' +
    '.rg::before,.rg::after{content:"";position:absolute;inset:-2px;border:2px solid var(--rg);border-radius:50%;animation:rg 2s ease-out infinite}.rg::after{animation-delay:1s}' +
    '.rg span{position:absolute;left:50%;bottom:calc(100% + 12px);transform:translateX(-50%);white-space:nowrap;padding:5px 14px;border-radius:99px;background:#0b1120;border:1px solid var(--rg);color:#fff;font:600 14px/1.5 "Noto Serif JP",serif;letter-spacing:.08em}' +
    '.rg.soft{border-color:transparent;width:84px;height:84px;margin:-42px 0 0 -42px;background:radial-gradient(closest-side,#fff,color-mix(in srgb,var(--rg) 85%,transparent) 16%,color-mix(in srgb,var(--rg) 38%,transparent) 42%,transparent);box-shadow:none;animation:rgs 3.2s ease-in-out infinite}.rg.soft::before,.rg.soft::after{display:none}@keyframes rgs{0%,100%{opacity:.3;transform:scale(.8)}50%{opacity:.95;transform:scale(1.15)}}' +
    '@keyframes rg{from{transform:scale(1);opacity:.9}to{transform:scale(2.3);opacity:0}}@media(prefers-reduced-motion:reduce){.rg.soft{animation:none}.rg::before,.rg::after{animation:none;opacity:0}}';
  document.head.appendChild(st);
  function ring(text, x, y, act) { var b = document.createElement('button'); b.type = 'button'; b.className = 'rg'; b.style.cssText = '--rg:' + c + ';left:' + x + ';top:' + y; if (text) b.innerHTML = '<span>' + text + '</span>'; else { b.classList.add('soft'); b.setAttribute('aria-label', '光っている場所を見る'); } b.onclick = function (e) { e.stopPropagation(); act(); }; return b; }
  var one = ring('', 0, 0, function () { window.openRoomLight(); }); document.body.appendChild(one);
  function put() { var q = face.getBoundingClientRect(); one.style.left = q.left + scrollX + q.width / 2 + 'px'; one.style.top = q.top + scrollY + q.height * .86 + 'px'; }
  put(); window.addEventListener('load', put); window.addEventListener('resize', put); if (window.ResizeObserver) new ResizeObserver(put).observe(face);
  var two = ring('', spot.style.left, spot.style.top, function () { spot.click(); two.remove(); one.remove(); }); box.appendChild(two);
})();
