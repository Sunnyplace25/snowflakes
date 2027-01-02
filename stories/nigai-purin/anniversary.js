(function () {
  var data = window.SF_DISCO;
  var target = document.getElementById('music-services');
  if (!data || !target) return;

  var song = data.songs['nigai-purin'];
  var single = data.releases.find(function (release) { return release.id === 'mada-natteru'; });
  if (!song || !single) return;

  [
    ['youtubeMusic', 'YouTube Music'],
    ['spotify', 'Spotify'],
    ['apple', 'Apple Music'],
    ['lineMusic', 'LINE MUSIC'],   // 12/19 Apple Music は data.js の鍵が apple・LINE MUSIC も出す
    ['amazon', 'Amazon Music']
  ].forEach(function (service) {
    var url = song[service[0]] || single[service[0]] || (service[0] === 'apple' && (song.appleMusic || single.appleMusic));
    if (!url) return;

    var item = document.createElement('li');
    var link = document.createElement('a');
    link.href = url;
    link.textContent = service[1];
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    item.appendChild(link);
    target.appendChild(item);
  });
})();

// ── シェアとアナリティクス（2026-12-19）
(function () {
  var URL_ = 'https://sunnyplace25.github.io/snowflakes/stories/nigai-purin/';
  var TEXT = '「苦いプリン」幕間 前編・後編｜Snow flakes 連載1周年記念　2027年1月2日（土）21:00 公開';
  function ga(name, params) { try { if (typeof gtag === 'function') gtag('event', name, params || {}); } catch (e) {} }
  var x = document.querySelector('[data-share="x"]');
  if (x) x.href = 'https://x.com/intent/post?text=' + encodeURIComponent(TEXT) + '&url=' + encodeURIComponent(URL_);
  var line = document.querySelector('[data-share="line"]');
  if (line) line.href = 'https://social-plugins.line.me/lineit/share?url=' + encodeURIComponent(URL_);
  var nat = document.querySelector('[data-share="native"]');
  if (nat && navigator.share) nat.hidden = false;
  var toast = document.querySelector('.pp-share-toast');
  function say(t) { if (!toast) return; toast.textContent = t; setTimeout(function () { toast.textContent = ''; }, 2200); }
  document.querySelectorAll('[data-share]').forEach(function (el) {
    el.addEventListener('click', function (ev) {
      var m = el.getAttribute('data-share');
      ga('share', { method: m, content_type: 'special_page', item_id: 'nigai-purin' });
      if (m === 'copy') {
        ev.preventDefault();
        if (navigator.clipboard) navigator.clipboard.writeText(URL_).then(function () { say('リンクをコピーしました'); }, function () { say('コピーできませんでした'); });
      } else if (m === 'native') {
        ev.preventDefault();
        navigator.share({ title: document.title, text: TEXT, url: URL_ }).catch(function () {});
      }
    });
  });
  // 話の一覧（なろう）・配信サービス・楽曲詳細などのクリック
  document.querySelectorAll('.pp-layers a').forEach(function (a) {
    a.addEventListener('click', function () { var n = (a.querySelector('.pp-no') || {}).textContent || ''; ga('nigai_purin_episode_click', { episode: n.replace(/[^0-9]/g, '') }); });
  });
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('#music-services a');
    if (a) ga('nigai_purin_service_click', { service: a.textContent });
  });
  document.querySelectorAll('.pp-end a, .pp-hero .pp-button, .pp-coffee .pp-button, .pp-about .pp-button').forEach(function (a) {
    a.addEventListener('click', function () { ga('nigai_purin_button_click', { label: a.textContent.trim().slice(0, 40) }); });
  });
})();
