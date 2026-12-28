/* 部屋を開いたら、プロフィールを通らずにすぐ部屋の中へ */
(function () {
  var room = document.getElementById('room-light'), nav = document.querySelector('.nav');
  if (!room || !nav) return;
  var st = document.createElement('style');
  st.textContent = 'html.in,html.in body{overflow:hidden;height:100%}html.in .room-light{display:flex;z-index:90;cursor:default;background:#080f1e}html.in .nav{z-index:95}html.in .main>:not(.room-hs-popup),html.in footer,html.in body>.rg{visibility:hidden}';
  document.head.appendChild(st);
  document.documentElement.classList.add('in');
  function pad() { room.style.paddingTop = nav.offsetHeight + 'px'; }
  pad(); addEventListener('resize', pad);
  room.classList.add('open');
  new MutationObserver(function () { if (!room.classList.contains('open')) room.classList.add('open'); }).observe(room, { attributes: true, attributeFilter: ['class'] });
  var im = room.querySelector('img'); if (im) im.loading = 'eager';
})();
