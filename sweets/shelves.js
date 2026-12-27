(function () {
  var $ = function (id) { return document.getElementById(id); }, content = $('content'), gate = $('gate');
  if (!content || !gate) return;
  function isDown0(x) { return (window.SH_DOWN || []).indexOf(x) >= 0; }
  var SHELVES = [
    { key: 'home',    name: '部屋',     c: '#f9a8d4', ids: ['rooms-section', 'sh-lines-top', 'sh-list', 'sw-goal-sec', 'sw-top'] },
    { key: 'play',    name: 'あそぶ',   c: '#f9a8d4', lead: '物語の路地裏と、占い。', ids: ['sh-play', 'undertone-section'] },
    { key: 'read',    name: 'よむ',     c: '#f9a8d4', lead: isDown0('note') ? '三人の物語と、特別編、インタビュー。' : '作品の裏側をつづった NOTES と、特集。', ids: ['sh-lines', 'sw-notes', 'sw-another', 'sh-season'] },
    { key: 'listen',  name: 'きく',     c: '#f9a8d4', lead: isDown0('song') ? 'ライブの記録。' : 'ここだけのデモ音源と、ライブの記録。', ids: ['music-section', 'live-archive-section'] },
    { key: 'collect', name: 'アイテム', c: '#f9a8d4', lead: 'これまでに集めたアイテム。', ids: ['items-section', 'sw-exchange'] }
  ];
  var DOWN = (window.SH_DOWN || []);
  function isDown(x) { return DOWN.indexOf(x) >= 0; }
  function make(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function card(href, c, title, text) { return '<a class="sh-card" style="--c:' + c + '" href="' + href + '"><b>' + title + '</b><span>' + text + '</span></a>'; }
  gate.classList.add('sh-gate');
  var input = $('pw-input'), err = $('gate-error'), btn = gate.querySelector('.gate-btn'), form = gate.querySelector('.gate-form');
  gate.querySelector('.gate-sub').textContent = '言葉にならない感情を、音に。';
  var stage = make('div', 'sh-stage', '<img src="chibi_hayate_s.webp" alt="ハヤテ"><img src="chibi_hinata_s.webp" alt="ヒナタ"><img src="chibi_kouta_s.webp" alt="コウタ">');
  gate.insertBefore(stage, form);
  btn.textContent = 'スタジオへ';
  var keep = $('keep-login-label'); if (keep) { keep.lastChild.textContent = ' 次から、この画面をとばす'; keep.style.color = '#cbd5e1'; keep.style.fontSize = '13px'; }
  var code = make('details', 'sh-code', '<summary>Snow・ガチャ終了のお知らせ</summary><p>❄ Snow ポイントとガチャは終了しました。部屋や手帳、特別編を最初から読めます。</p><p>これまでに集めたアイテムは、そのまま残っています。SWEETs コードの受付も終了しました。</p>');
  input.type = 'hidden';
  form.insertBefore(btn, form.firstChild); if (keep) btn.after(keep);
  form.append(input); (keep || btn).after(code); code.after(err);
  var open = [].filter.call(gate.children, function (e) { return /GATE OPEN/.test(e.textContent) && e !== form; })[0]; if (open) open.classList.add('sh-off');
  ['nav-season-label', 'gate-season', 'ase-section'].forEach(function (id) { if ($(id)) $(id).classList.add('sh-down'); });
  [].forEach.call(document.querySelectorAll('#ut-panel-b>p,#undertone-coming-popup p'), function (e) { if (/公開予定/.test(e.textContent)) e.classList.add('sh-down'); });
  if ($('se-section')) $('se-section').querySelector('.section-label').textContent = 'special episode';
  var ar = document.querySelector('#archive-section-acc>button .itv-section-title'); if (ar) { ar.textContent = 'interview'; ar.style.color = '#f9a8d4'; }
  [['itv-summer-section-acc', 2], ['itv-section-acc', 1]].forEach(function (x) { var t = $(x[0]) && $(x[0]).querySelector('.itv-section-title'); if (t) t.textContent = 'Special Interview ' + x[1]; });
  var season = make('div', 'section'); season.id = 'sh-season';
  ['ase-section', 'se-section', 'archive-section'].forEach(function (id) { var e = $(id); if (e) season.appendChild(e); });
  content.insertBefore(season, content.querySelector('footer'));
  var play = make('div', 'section', '<div class="sh-cards">' + card('#rooms-section', '#f9a8d4', '三人の部屋', '部屋を探索して、物語の欠片を見つける') + '</div>'); play.id = 'sh-play';
  content.insertBefore(play, $('undertone-section'));
  function lines(id) { var e = make('div', 'section sh-lines', '<h3>プリズム</h3><p>角度が変われば、見えるものも変わる。<br><span>同じ時間を過ごした</span><span>三人の物語を、</span><span>一人ずつ追えます。</span></p><div>' +
    [['hayate', 'ハヤテ', '#fde68a'], ['hinata', 'ヒナタ', '#93c5fd'], ['kouta', 'コウタ', '#fca5a5']].map(function (x) { return '<a style="--c:' + x[2] + '" href="lines/#' + x[0] + '"><img src="' + (x[0] === 'hayate' ? 'lines/img/face_hayate' : '../portfolio/' + x[0]) + '.webp" alt=""><b>' + x[1] + '</b></a>'; }).join('') + '</div>'); e.id = id; return e; }
  var list = make('div', 'section', '<div class="sh-cards">' +
    card('#play', '#f9a8d4', 'あそぶ', 'Under tone・占い') + card('#read', '#f9a8d4', 'よむ', isDown('note') ? '三人の物語・特別編・インタビュー' : 'NOTES・特集') +
    card('#listen', '#f9a8d4', 'きく', isDown('song') ? 'LIVE ARCHIVE' : 'デモ音源・LIVE ARCHIVE') + card('#collect', '#f9a8d4', 'アイテム', 'これまでに集めたもの') +
    '</div>'); list.id = 'sh-list';
  $('rooms-section').after(lines('sh-lines-top'), list); content.insertBefore(lines('sh-lines'), content.querySelector('#sw-another,#sw-notes')); list.after($('sw-goal-sec')); $('sw-goal-sec').after($('sw-top'));
  if (isDown('note')) ['sw-notes', 'horror-notes-campaign'].forEach(function (id) { if ($(id)) $(id).classList.add('sh-down'); });
  if (isDown('song') && $('music-section')) $('music-section').classList.add('sh-down');
  [].forEach.call(document.querySelectorAll('#notice-acc-body>*'), function (a) { var t = a.textContent.trim(); if ((isDown('song') && /^MUSIC/.test(t)) || (isDown('note') && /^NOTE/.test(t))) a.classList.add('sh-down'); });
  var nb = $('notice-acc-body'); if (nb) {
    [].forEach.call(nb.children, function (a) { var t = a.textContent.trim(); if (/^(EXCHANGE|GACHA)/.test(t)) a.classList.add('sh-down'); });
    var nw = nb.children[0].cloneNode(true); nw.removeAttribute('href'); nw.style.borderLeftColor = '#f9a8d4';
    var np = nw.querySelectorAll('p'); np[0].textContent = 'RENEWAL'; np[0].style.color = '#f9a8d4'; np[1].textContent = 'SWEETs をリニューアルしました。❄ Snow ポイントとガチャは終了し、部屋や手帳、特別編は最初から読めます。これまでに集めたアイテムは、そのまま残っています。';
    nb.prepend(nw);
  }
  ['sw-goal-sec', 'sw-exchange', 'summer-candy-popup'].forEach(function (id) { if ($(id)) $(id).classList.add('sh-down'); });
  var bal = $('sf-snow-balance'); if (bal) bal.closest('div').classList.add('sh-down');
  [].forEach.call(gate.children, function (e) { if (/GATE OPEN/.test(e.textContent) && e !== form) e.classList.add('sh-down'); });
  [].forEach.call(content.querySelectorAll('#rooms-section .section-req,#items-section p'), function (e) { if (/解放すると、三人の部屋|集めよう/.test(e.textContent)) e.classList.add('sh-down'); });
  if ($('exch-req')) $('exch-req').classList.add('sh-down');
  var tabs = make('div'); tabs.id = 'sh-tabs'; tabs.setAttribute('role', 'navigation'); tabs.setAttribute('aria-label', 'SWEETs の棚');
  tabs.innerHTML = SHELVES.map(function (s) { return '<a href="#' + s.key + '" style="--c:' + s.c + '">' + s.name + '</a>'; }).join('');
  var head = make('div', 'sh-head'); content.prepend(tabs, head);
  var nav = document.querySelector('body>nav'), fit = function () { if (nav) { document.documentElement.style.setProperty('--sh-nav', nav.offsetHeight + 'px'); content.style.paddingTop = nav.offsetHeight + 'px'; } };
  fit(); window.addEventListener('resize', fit);
  if (nav && nav.children[1]) nav.children[1].classList.add('sh-hide-sp');
  function shelfOf(id) {
    if (id === 'season') id = 'sh-season';
    var i, el = id && $(id);
    for (i = 0; i < SHELVES.length; i++) if (SHELVES[i].key === id) return { s: SHELVES[i], el: null };
    if (el) for (i = 0; i < SHELVES.length; i++) for (var k = 0; k < SHELVES[i].ids.length; k++) { var b = $(SHELVES[i].ids[k]); if (b && b.contains(el)) return { s: SHELVES[i], el: el }; }
    return null;
  }
  var now = null;
  function show(s) {
    now = s.key;
    var ln = $('sh-lines'), an = $('sw-another'); if (ln && an && (an.compareDocumentPosition(ln) & 4)) an.before(ln);
    SHELVES.forEach(function (x) { x.ids.forEach(function (id) { var e = $(id); if (e) e.classList.toggle('sh-off', x !== s); }); });
    [].forEach.call(tabs.children, function (a, i) { if (SHELVES[i] === s) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    head.classList.toggle('sh-off', !s.lead); head.style.setProperty('--c', s.c);
    head.innerHTML = s.lead ? '<h2>' + s.name + '</h2><p>' + s.lead + '</p>' : '';
    window.dispatchEvent(new Event('resize'));
  }
  function go(first) {
    var id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    var t = shelfOf(id); if (!t && !first && id) return;
    t = t || { s: SHELVES[0] }; show(t.s);
    if (!content.classList.contains('visible')) return;
    if (t.el && t.el.offsetHeight) window.scrollTo(0, t.el.getBoundingClientRect().top + scrollY - tabs.offsetHeight - (nav ? nav.offsetHeight : 0) - 12);
    else window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { go(false); });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash && shelfOf(location.hash.slice(1))) { e.preventDefault(); go(false); } });
  go(true);
  new MutationObserver(function (m, o) { if (content.classList.contains('visible')) { o.disconnect(); setTimeout(function () { fit(); go(true); }, 300); } }).observe(content, { attributes: true, attributeFilter: ['class'] });
  window.goToItems = function () { var e = $('items-section'); if (e && e.style.display === 'none') e.style.display = ''; if (location.hash === '#items-section') go(false); else location.hash = 'items-section'; };
  var sp = $('sf-player'), open0 = window.sfOpen;
  if (window.matchMedia('(max-width:719px)').matches && sp && typeof open0 === 'function') { sp.classList.add('sh-min'); window.sfClose(); window.sfOpen = function () { sp.classList.remove('sh-min'); open0(); }; }
  var goal = $('sw-goal'), WHERE = { '部屋': 'collect', '曲': 'listen', 'NOTE': 'read', 'ストーリー': 'read', 'アプリ': 'collect' };
  function goalLink() {
    var r = goal && goal.querySelector('.goal-ready'), t = goal && goal.querySelector('.goal-type'); if (!r || goal.querySelector('.sh-goal-go')) return;
    var k = WHERE[t && t.textContent] || 'collect', s = SHELVES.filter(function (x) { return x.key === k; })[0];
    r.textContent = '交換できます。'; r.after(make('a', 'sh-goal-go', '「' + s.name + '」の棚へ')); goal.querySelector('.sh-goal-go').href = '#' + k;
  }
  if (goal) { goalLink(); new MutationObserver(goalLink).observe(goal, { childList: true, subtree: true }); }
})();
