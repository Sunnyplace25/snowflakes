(function () {
  var L = window.SF_LINES, ARCS = window.SF_ARCS || [], EPS = window.SF_EPISODES || {}, last = window.SF_EPISODE_LAST ? SF_EPISODE_LAST() : 0;
  var NAROU = 'https://ncode.syosetu.com/n9009lo/', box = document.getElementById('line'), who = document.getElementById('who'), KEY = 'sf_lines', cur, rows = [];
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function link(u, t) { return '<a class="go" href="' + u + '"' + (/^https/.test(u) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + t + '</a>'; }
  var done = get(KEY, {});
  function idOf(x) { return x.arc ? x.arc + (x.p ? '-' + x.p : '') : x.id; }
  function spread(id, u) {
    var out = []; Object.keys(L).forEach(function (k) { if (L[k].items.some(function (x) { return !x.q && !x.era && !x.hk && idOf(x) === id && (x.arc ? !u : x.u === u); })) { var a = done[k] = done[k] || []; if (a.indexOf(id) < 0) { a.push(id); out.push(k); } } }); return out;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} }
  Object.keys(L).forEach(function (k) { L[k].items.forEach(function (x) { if (!x.q && !x.era && !x.hk && (done[k] || []).indexOf(idOf(x)) >= 0) spread(idOf(x), x.u); }); });
  save();
  function has(id) { return (done[cur] || []).indexOf(id) >= 0; }
  var GIFT = window.SF_LINE_GIFTS || {}, HAVE = 'sf_unlocked', CNT = 'sf_monthly_items';
  function gift(k, id) { return (GIFT[k] || {})[id]; }
  function own(g) { return get(HAVE, []).indexOf(g.id) >= 0 || (g.count && (get(CNT, {})[g.id] || 0) > 0); }
  function give(g) {
    if (!g || own(g)) return false;
    try { if (g.count) { var c = get(CNT, {}); c[g.id] = 1; localStorage.setItem(CNT, JSON.stringify(c)); } else { var u = get(HAVE, []); u.push(g.id); localStorage.setItem(HAVE, JSON.stringify(u)); } } catch (e) { return false; }
    return true;
  }
  function pic(g) { return '../../item/' + (g.img || g.id) + '.webp'; }
  Object.keys(GIFT).forEach(function (k) { Object.keys(GIFT[k]).forEach(function (id) { if ((done[k] || []).indexOf(id) >= 0) give(GIFT[k][id]); }); });
  function show_gift(g) {
    var e = document.createElement('div'); e.className = 'got'; e.setAttribute('role', 'status'); e.innerHTML = '<img src="' + pic(g) + '" alt=""><div><small>もらったもの</small><b>' + esc(g.n) + '</b><p>' + esc(g.w) + '</p></div><button type="button" aria-label="閉じる">×</button>';
    document.body.appendChild(e); var off = function () { e.remove(); }; e.querySelector('button').onclick = off; setTimeout(off, 9000);
  }
  var DISCO = window.SF_DISCO || { songs: {}, releases: {} }, today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), OUT = {}, REL = {};
  Object.keys(DISCO.releases).forEach(function (k) { var v = DISCO.releases[k]; if (v.status === 'public' && v.releaseDate && v.releaseDate <= today) (v.tracks || []).forEach(function (t) { var id = typeof t === 'string' ? t : t && t.id; if (id && !OUT[id]) OUT[id] = v.jacket || '', REL[id] = v.id; }); });
  function songs(d, from, to, extra) {
    if (!window.SF_LINE_SONGS_ON) return d;
    var ids = (extra || []).concat((window.SF_LINE_SONGS || {})[d.id] || []);
    Object.keys(DISCO.songs).forEach(function (id) { (DISCO.songs[id].stories || []).forEach(function (s) {
      var m = /n9009lo\/(\d+)/.exec(s.url || ''), n = m ? +m[1] : 0, u = String(s.url || '').replace(/^(\.\.\/)+/, '');
      if (from ? n >= from && n <= to : !n && d.u && u && String(d.u).replace(/^(\.\.\/)+/, '') === u) ids.push(id); }); });
    ids = ids.filter(function (id, i) { return id in OUT && DISCO.songs[id] && ids.indexOf(id) === i; });
    d.n = ids.length;
    d.songs = ids.map(function (id) { var S = DISCO.songs[id], own = S.spotify || S.apple || S.amazon || S.mv || S.soundcloud;
      return '<a class="song" data-song="' + id + '" href="../../releases/' + (own ? 'song.html?id=' + id : 'release.html?id=' + REL[id]) + '" target="_blank" rel="noopener">' + (OUT[id] ? '<img src="../../' + encodeURI(OUT[id]) + '" alt="" loading="lazy">' : '') + '<span><small>この話の曲</small>' + esc(DISCO.songs[id].title) + '</span><b>♪ 聴く</b></a>'; }).join('');
    return d;
  }
  function chapter(x) {
    var a = ARCS.filter(function (v) { return v.id === x.arc; })[0]; if (!a) return null;
    var p = a.parts[x.p || 0], to = Math.min(p.to == null ? last : p.to, last); if (p.from > last) return { q: 1 };
    var name = a.parts.length > 1 ? (a.id === 'after-the-snow' ? a.title + ' ' + p.name : p.name) : a.title, li = '';
    var pick = x.eps, first = pick ? pick[0] : p.from; for (var i = p.from; i <= to; i++) if (EPS[i] && (!pick || pick.indexOf(i) >= 0)) li += '<li><a href="' + NAROU + i + '/" target="_blank" rel="noopener noreferrer"><span>' + i + '</span>' + esc(EPS[i]) + '</a></li>';
    var own = x.p ? [] : (a.songs || []).map(function (s) { return (/song\.html\?id=([\w-]+)/.exec(s.url || '') || [])[1]; }).filter(Boolean);
    return songs({ id: a.id + (x.p ? '-' + x.p : ''), t: 'Snow flakes　' + name, k: pick ? '本編 第' + (pick.length > 1 ? first + '話から ' + pick.length + '話' : first + '話') : '本編 第' + p.from + '〜' + to + '話' + (p.to == null ? '・連載中' : ''), x: ((window.SF_LINE_X || {})[cur] || {})[a.id + (x.p ? '-' + x.p : '')] || a.lead.split('\n\n')[x.l || 0].replace(/\n/g, ''),
      trunk: 1, u: NAROU + first + '/', go: pick ? '読む' : 'はじめから読む', more: pick && pick.length < 2 ? '' : '<details><summary>話を選ぶ</summary><ol>' + li + '</ol></details>' }, p.from, to, own);
  }
  function hakodate(x) {
    var n = { hayate: 1, kouta: 2, hinata: 3 }[x.hk], ok = false; try { ok = localStorage.getItem('se-hakodate-key') === '1' || +(localStorage.getItem('se-hakodate-open') || 0) >= n; } catch (e) {}
    return { id: x.id, t: 'Sweet Encore 幕間', k: ['それぞれの夜', '開演前の街', 'この街に響く音'][n - 1] + '（SWEETs 限定）', x: ok ? '『Sweet Encore』の合間、道内ツアーの函館の夜。' : '『Sweet Encore』の合間、道内ツアーの函館の夜。フォトギャラリーで写真に ♡ を押していくと読めます。', u: ok ? '../hakodate/side.html?ep=' + n : '../hakodate/', go: ok ? '読む' : 'フォトギャラリーへ' };
  }
  function draw(fresh) {
    var sky = box.querySelector('.sky'), svg = sky.querySelector('svg'), o = sky.getBoundingClientRect(), py = null, h = '';
    rows.forEach(function (r, i) {
      var s = r.el.querySelector('.star').getBoundingClientRect(), y = s.top - o.top + s.height / 2, x = s.left - o.left + s.width / 2, X = 20;
      var on = r.d.q ? (function () { for (var j = i + 1; j < rows.length; j++) if (!rows[j].d.q) return has(rows[j].d.id); return false; })() : has(r.d.id);
      var hot = fresh && (r.d.id === fresh || (r.d.q && on && (function () { for (var j = i + 1; j < rows.length; j++) if (!rows[j].d.q) return rows[j].d.id === fresh; })()));
      var c = on ? (hot ? 'lit draw' : 'lit') : '', jy = r.d.trunk ? y : y - 22;
      if (py != null) h += '<path pathLength="1" class="' + c + '" d="M' + X + ' ' + py + 'V' + jy + '"/>';
      if (!r.d.trunk) h += '<path pathLength="1" class="' + (r.d.q ? '' : c) + '" d="M' + X + ' ' + jy + 'C' + X + ' ' + y + ' ' + X + ' ' + y + ' ' + x + ' ' + y + '"/>';
      py = jy;
    });
    svg.innerHTML = h;
  }
  function count(k) { return (done[k] || []).length; }
  var OPEN = 'sf_lines_open', open = get(OPEN, []);
  function total(k) { return L[k].items.filter(function (x) { return !x.q && !x.era; }).length; }
  function own_count(k) { return L[k].items.filter(function (x) { return !x.q && !x.era && !x.arc && (done[k] || []).indexOf(x.id) >= 0; }).length; }
  function can(k) { return !L[k].need || (!L[k].hold && open.indexOf(k) >= 0); }
  function unlock() {
    var hit = null; Object.keys(L).forEach(function (k) { var n = L[k].need; if (n && !L[k].hold && !can(k) && can(n) && !hit && own_count(n) >= L[k].min) { open.push(k); hit = k; } });
    if (hit) try { localStorage.setItem(OPEN, JSON.stringify(open)); } catch (e) {}
    return hit;
  }
  function tabs(fresh) {
    who.innerHTML = ['hayate', 'hinata', 'kouta', 'koyuki', 'saku'].filter(function (k) { return L[k] && !L[k].hold; }).map(function (k) { var p = L[k];
      if (!can(k)) return '<button type="button" class="hid" style="--w:' + L[k].c + '" disabled><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z"/></svg>？？？</span></button>';
      return '<button type="button" data-k="' + k + '" class="' + (p.need ? 'sub' : '') + (k === fresh ? ' come' : '') + '" style="--w:' + p.c + '" aria-pressed="' + (k === cur) + '"><img src="' + p.face + '" alt=""' + (p.pos ? ' style="object-position:' + p.pos + '"' : '') + '><b>' + p.name + '</b><small>★ ' + count(k) + '／' + total(k) + '</small></button>'; }).join('');
  }
  function show(k) {
    cur = k; var p = L[k], R = p.room; document.body.style.setProperty('--c', p.c); document.documentElement.style.setProperty('--c', p.c); rows = []; tabs();
    box.innerHTML = (R ? '<div class="room"><div><b>' + R.t + '</b><p>' + R.x + '</p></div>' + link(R.url, '部屋へ') + '</div>' : '') + '<div class="sky"><svg aria-hidden="true"></svg></div><p class="end"></p>';
    var sky = box.querySelector('.sky');
    p.items.forEach(function (x) {
      var e = document.createElement('div');
      if (x.era) { e.className = 'era'; e.innerHTML = (x.img ? '<img src="' + x.img + '" alt="' + p.name + '" style="object-position:' + x.pos + '">' : x.f ? '<div class="frame"><i>画像の枠</i>' + esc(x.f) + '</div>' : '') + '<span>' + esc(x.era) + '</span>'; sky.appendChild(e); return; }
      var d = x.arc ? chapter(x) : x.hk ? hakodate(x) : x.q ? x : songs(x); if (!d) return;
      e.className = 'row' + (d.trunk ? '' : ' br') + (d.q ? ' q' : has(d.id) ? ' on' : '');
      e.innerHTML = '<i class="star"></i><div class="card">' + (d.q ? '<svg viewBox="0 0 24 24" role="img" aria-label="未公開"><path d="M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z"/></svg><span>' + (d.t ? '<b>' + esc(d.t) + '</b>' : '？？？') + (d.k ? '<small>（' + d.k + '）</small>' : d.t ? '' : '<small class="soon">順次公開予定です</small>') + '</span>' : '<button type="button" aria-expanded="false"><b>' + esc(d.t) + '</b><small>' + esc(d.k).replace(/（.*）/, '<span>$&</span>') + (d.n ? '　♪ ' + d.n + '曲' : '') + '</small>' + (gift(cur, d.id) ? '<img class="gift' + (own(gift(cur, d.id)) ? ' own' : '') + '" src="' + pic(gift(cur, d.id)) + '" alt="' + (own(gift(cur, d.id)) ? esc(gift(cur, d.id).n) : 'まだもらっていない品') + '">' : '') + '</button><div class="in" hidden><p>' + esc(d.x) + '</p>' + link(d.u, d.go || '読む') + (d.songs || '') + (d.more || '') + '</div>') + '</div>';
      if (!d.q) e.querySelector('button').onclick = function () {
        var b = e.querySelector('.in'); b.hidden = !b.hidden; this.setAttribute('aria-expanded', !b.hidden);
        draw();
      };
      e.addEventListener('click', function (v) { var a = v.target.closest('.in a'); if (a && !a.dataset.song && !(d.hk && /hakodate\/$/.test(d.u))) put({ line: cur, id: d.id, at: Date.now() }); if (a && window.gtag) gtag('event', a.dataset.song ? 'line_listen' : 'line_read', { line: cur, item: a.dataset.song || d.id }); });
      var dt = e.querySelector('details'); if (dt) dt.ontoggle = function () { draw(); };
      rows.push({ el: e, d: d }); sky.appendChild(e);
    });
    end(); draw();
  }
  var MIN = 40, GO = 'sf_lines_reading';
  function put(v) { try { v ? localStorage.setItem(GO, JSON.stringify(v)) : localStorage.removeItem(GO); } catch (e) {} }
  function light(id) {
    if (has(id)) return;
    (done[cur] = done[cur] || []).push(id); var src = L[cur].items.filter(function (x) { return !x.q && !x.era && idOf(x) === id; })[0], also = src && !src.hk ? spread(id, src.u) : []; save();
    if (get(GO, {}).id === id) put(null);
    var r = rows.filter(function (x) { return x.d.id === id; })[0]; tabs(); end(); if (!r) return;
    r.el.classList.add('on', 'pop');
    var g = gift(cur, id); if (g) { var nu = give(g), im = r.el.querySelector('.gift'); if (im) { im.classList.add('own'); im.alt = g.n; } if (nu) setTimeout(function () { show_gift(g); }, 900); }
    also.forEach(function (k) { var o = gift(k, id); if (o && give(o)) setTimeout(function () { show_gift(o); }, 900); });
    r.el.scrollIntoView({ block: 'center' }); draw(id);
    var nw = unlock(); if (nw) setTimeout(function () { tabs(nw); end(nw); who.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 2600);
  }
  function back() {
    var g = get(GO, null); if (!g || !L[g.line] || document.visibilityState !== 'visible') return;
    if (Date.now() - g.at < MIN * 1000) return put(null);
    done = get(KEY, {}); if (cur !== g.line) { history.replaceState(null, '', '#' + g.line); show(g.line); }
    put(null); setTimeout(function () { light(g.id); }, 500);
  }
  document.addEventListener('visibilitychange', back); addEventListener('pageshow', back);
  function end(nw) { var n = rows.filter(function (r) { return !r.d.q; }).length; box.querySelector('.end').textContent = count(cur) >= n ? L[cur].name + 'の線が、ぜんぶつながりました。' : 'この線は、まだ続きます。'; if (nw) box.querySelector('.end').textContent += 'もう一人、' + L[nw].name + 'の線が見えます。'; }
  who.onclick = function (e) { var b = e.target.closest('button'); if (b && b.dataset.k) { history.replaceState(null, '', '#' + b.dataset.k); show(b.dataset.k); } };
  addEventListener('resize', function () { draw(); }); addEventListener('load', function () { draw(); }); if (document.fonts) document.fonts.ready.then(function () { draw(); });
  addEventListener('hashchange', function () { var k = location.hash.slice(1); if (L[k] && can(k)) show(k); });
  unlock(); show(L[location.hash.slice(1)] && can(location.hash.slice(1)) ? location.hash.slice(1) : 'hinata');
})();
