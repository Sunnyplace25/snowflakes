/* ============================================================
   site/search.js — サイト内のキーワード検索（2026-12-27 ことりさん「HPに検索欄欲しいな」「キーワードで検索できるやつ！」）
   ・メニュー（nav）の右に虫めがねを足す。押すと検索の窓が開く。元データ site/search-index.js は、初めて開いたときだけ読む
   ・ひらがな／カタカナ／大文字小文字／全角半角の違いは同じとみなす。空白で区切ると、全部を含むものだけ
   ・読み込み：<script src="（ルート）/site/search.js" data-root="（ルートまでの相対パス）" defer></script>
   ============================================================ */
(function () {
  var me = document.currentScript, ROOT = (me && me.getAttribute('data-root')) || '';
  var LIMIT = 40, data = null, box, input, list, note, opener, timer, loading = false;
  function norm(s) {
    return String(s || '').normalize('NFKC').toLowerCase()
      .replace(/[\u30a1-\u30f6]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); })
      .replace(/篇/g, '編').replace(/[’‘]/g, "'");
  }
  function tight(s) { return norm(s).replace(/[\s・｜|「」『』（）()、。!?~〜\-–—]/g, ''); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var css = '.sfs-btn{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;border-radius:50%;background:rgba(147,197,253,.08);border:1.5px solid rgba(147,197,253,.35);color:#93c5fd;cursor:pointer;flex-shrink:0;transition:background .2s}'
    + '.sfs-btn:hover{background:rgba(147,197,253,.2)}.sfs-btn svg{width:17px;height:17px;display:block}'
    + '.sfs-btn.sfs-out{position:fixed;left:14px;z-index:99;background:rgba(12,18,32,.85)}'
    + '.sfs{position:fixed;inset:0;z-index:9990;display:none;justify-content:center;align-items:flex-start;padding:9vh 16px 16px;background:rgba(5,9,18,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}'
    + '.sfs.open{display:flex}.sfs-panel{width:100%;max-width:620px;max-height:80vh;max-height:80dvh;display:flex;flex-direction:column;box-sizing:border-box;border-radius:16px;background:#0f172a;border:1px solid rgba(147,197,253,.28);box-shadow:0 20px 60px rgba(0,0,0,.55);font-family:"Noto Serif JP",serif;color:#e2e8f0;text-align:left;overflow:hidden}'
    + '.sfs-top{display:flex;align-items:center;gap:8px;padding:12px 12px 12px 18px;border-bottom:1px solid rgba(255,255,255,.1)}.sfs-top svg{width:18px;height:18px;color:#93c5fd;flex-shrink:0}'
    + '.sfs-in{flex:1;min-width:0;font:inherit;font-size:16px;color:#f1f5f9;background:none;border:0;outline:0;padding:8px 4px;-webkit-appearance:none;appearance:none}.sfs-in::placeholder{color:#94a3b8}.sfs-in::-webkit-search-cancel-button{display:none}'
    + '.sfs-x{width:40px;height:40px;font-size:20px;line-height:1;color:#cbd5e1;background:none;border:0;cursor:pointer;flex-shrink:0}'
    + '.sfs-top:focus-within{box-shadow:inset 0 -2px 0 #93c5fd}'
    + '.sfs-note{margin:0;padding:12px 18px;font-size:13px;line-height:1.8;color:#a8b5c8}.sfs-list{overflow-y:auto;overscroll-behavior:contain;margin:0;padding:0 8px 10px;list-style:none}'
    + '.sfs-list a{display:grid;grid-template-columns:76px 1fr;gap:2px 10px;align-items:baseline;padding:11px 10px;border-radius:10px;text-decoration:none;color:inherit}.sfs-list a:hover,.sfs-list a:focus{background:rgba(147,197,253,.12);outline:none}'
    + '.sfs-k{font-size:11px;color:#93c5fd;border:1px solid rgba(147,197,253,.3);border-radius:100px;text-align:center;padding:1px 4px;white-space:nowrap}.sfs-t{font-size:15px;line-height:1.6;overflow-wrap:anywhere}'
    + '.sfs-d{grid-column:2;font-size:12px;line-height:1.7;color:#a8b5c8;overflow-wrap:anywhere}.sfs-d mark,.sfs-t mark{background:rgba(253,230,138,.22);color:#fde68a;border-radius:3px}'
    + '@media(max-width:680px){.sfs{padding-top:12px}.sfs-btn{width:36px;height:36px}.sfs-list a{grid-template-columns:66px 1fr}}';
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';

  function prepare(raw) {
    var now = Date.now();
    return raw.filter(function (i) { return !i.f || i.f <= now; }).map(function (i) {
      return { i: i, t: tight(i.t), d: tight(i.d), x: tight(i.x), w: ' ' + norm(i.w) + ' ' };
    });
  }
  var RANK = { '人物': 9, 'アーティスト': 8, '小説': 7, '曲': 6, 'EP': 5, 'アルバム': 5, 'ゲーム': 5, 'ページ': 4, '動画': 3, '章': 3, '話': 0 };
  function find(q) {
    var words = norm(q).split(/\s+/).map(tight).filter(Boolean);
    if (!words.length) return null;
    var out = [];
    data.forEach(function (r, n) {
      var score = 0;
      for (var w = 0; w < words.length; w++) {
        var k = words[w], p = r.t.indexOf(k);
        if (r.t === k) score += 100; else if (p === 0) score += 60; else if (p > 0) score += 45;
        else if (r.x.indexOf(k) >= 0) score += 14; else if (r.d.indexOf(k) >= 0) score += 12; else if (r.w.indexOf(' ' + k) >= 0) score += 6; else return;
      }
      out.push({ r: r.i, s: score + (RANK[r.i.k] || 0), n: n });
    });
    return out.sort(function (a, b) { return b.s - a.s || a.n - b.n; }).map(function (o) { return o.r; });
  }
  /** 打った言葉をそのまま含む所に印を付ける（かなの違いは文字数が同じなので位置がそのまま使える） */
  function mark(node, text, words) {
    var low = norm(text), at = -1, len = 0;
    if (low.length === text.length) words.some(function (w) { var p = low.indexOf(w); if (p >= 0) { at = p; len = w.length; return true; } });
    if (at < 0) { node.textContent = text; return; }
    node.appendChild(document.createTextNode(text.slice(0, at)));
    node.appendChild(el('mark', '', text.slice(at, at + len)));
    node.appendChild(document.createTextNode(text.slice(at + len)));
  }
  /** 歌詞や紹介文の中で見つかったときは、その前後を見せる */
  function snippet(i, words) {
    if (!i.x) return i.d || '';
    var inT = norm(i.t + ' ' + (i.d || '')), low = norm(i.x);
    for (var n = 0; n < words.length; n++) {
      if (inT.indexOf(words[n]) >= 0) continue;
      var p = low.indexOf(words[n]);
      if (p >= 0 && low.length === i.x.length && i.x.length > 60) return (i.d ? i.d + '　' : '') + (p > 12 ? '…' : '') + i.x.slice(Math.max(0, p - 12), p + words[n].length + 26) + '…';
    }
    return i.d || '';
  }
  /** 本文に出てくる言葉で見つかったとき */
  function hitWord(i, words) {
    if (!i.w) return '';
    var seen = norm(i.t + ' ' + (i.d || '') + ' ' + (i.x || '')), ws = i.w.split(' '), got = [];
    words.forEach(function (q) { if (seen.indexOf(q) < 0) { var w = ws.filter(function (v) { return norm(v).indexOf(q) === 0; })[0]; if (w && got.indexOf(w) < 0) got.push(w); } });
    return got.length ? '「' + got.join('」「') + '」が出てきます' : '';
  }
  function draw() {
    list.textContent = '';
    if (!data) { note.textContent = loading ? '読み込んでいます…' : '読み込めませんでした。少し待ってから、もう一度開いてください。'; return; }
    var q = input.value, hits = find(q);
    if (!hits) { note.textContent = '曲名、歌詞、話の題、お話に出てくる言葉で探せます。例：クリスマス、コーヒー、ヒナタ'; return; }
    note.textContent = hits.length ? hits.length + '件見つかりました' + (hits.length > LIMIT ? '（上から' + LIMIT + '件を表示。言葉を足すと絞れます）' : '') : '見つかりませんでした。短い言葉や、ひらがなでも試してみてください。';
    var words = norm(q).split(/\s+/).filter(Boolean);
    hits.slice(0, LIMIT).forEach(function (i) {
      var li = el('li'), a = el('a'), ext = /^https?:/.test(i.u);
      a.href = ext ? i.u : ROOT + i.u;
      if (ext) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      a.appendChild(el('span', 'sfs-k', i.k));
      var t = el('span', 'sfs-t'); mark(t, i.t, words); a.appendChild(t);
      var s = snippet(i, words), hw = hitWord(i, words); if (hw) s = (s ? s + '　' : '') + hw; if (s) { var d = el('span', 'sfs-d'); mark(d, s, words); a.appendChild(d); }
      a.addEventListener('click', function () { if (!ext) setTimeout(close, 0); });
      li.appendChild(a); list.appendChild(li);
    });
    list.scrollTop = 0;
  }
  function loadData() {
    if (data || loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = ROOT + 'site/search-index.js?d=' + new Date().toISOString().slice(0, 10);
    s.onload = function () { loading = false; data = prepare(window.SF_SEARCH || []); draw(); };
    s.onerror = function () { loading = false; s.remove(); draw(); };
    document.head.appendChild(s);
  }
  function build() {
    box = el('div', 'sfs'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'サイト内を検索');
    var p = el('div', 'sfs-panel'), top = el('div', 'sfs-top'), x = el('button', 'sfs-x', '×');
    top.innerHTML = ICON;
    input = el('input', 'sfs-in'); input.type = 'search'; input.placeholder = 'キーワードで探す'; input.setAttribute('aria-label', 'キーワード'); input.autocomplete = 'off'; input.enterKeyHint = 'search';
    x.type = 'button'; x.setAttribute('aria-label', '閉じる');
    note = el('p', 'sfs-note'); note.setAttribute('role', 'status'); list = el('ul', 'sfs-list');
    top.appendChild(input); top.appendChild(x); p.appendChild(top); p.appendChild(note); p.appendChild(list); box.appendChild(p); document.body.appendChild(box);
    x.addEventListener('click', close);
    box.addEventListener('mousedown', function (e) { if (e.target === box) close(); });
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(draw, 80); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.isComposing || e.keyCode === 229) return;   // 日本語の変換中は動かさない
      var links = [].slice.call(list.querySelectorAll('a')), at = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && links.length) { e.preventDefault(); links[Math.min(at + 1, links.length - 1)].focus(); }
      else if (e.key === 'ArrowUp' && at >= 0) { e.preventDefault(); (at ? links[at - 1] : input).focus(); }
      else if (e.key === 'Enter' && document.activeElement === input) { clearTimeout(timer); draw(); if (window.matchMedia('(pointer:coarse)').matches) input.blur(); }
      else if (e.key === 'Tab') {   // 窓の外へ出さない
        var f = [input, x].concat(links), k = f.indexOf(document.activeElement);
        if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); input.focus(); }
      }
    });
  }
  function open() {
    if (!box) build();
    box.classList.add('open'); document.documentElement.style.overflow = 'hidden';
    loadData(); draw(); input.focus(); input.select();
  }
  function close() {
    if (!box || !box.classList.contains('open')) return;
    box.classList.remove('open'); document.documentElement.style.overflow = '';
    if (opener) opener.focus();
  }
  function init() {
    var nav = document.querySelector('body > nav, header nav, nav'); if (!nav || document.querySelector('.sfs-btn')) return;
    var st = el('style'); st.textContent = css; document.head.appendChild(st);
    opener = el('button', 'sfs-btn'); opener.type = 'button'; opener.title = 'サイト内を検索'; opener.setAttribute('aria-label', 'サイト内を検索'); opener.innerHTML = ICON;
    opener.addEventListener('click', open);
    var right = nav.querySelector('.nav-right') || nav;
    if (right.classList.contains('nav-right')) right.insertBefore(opener, right.firstChild); else right.appendChild(opener);
    // メニューに入りきらない幅（スマホのトップなど）では、メニューのすぐ下の左に置く
    function place() {
      if (opener.classList.contains('sfs-out')) { opener.classList.remove('sfs-out'); right.insertBefore(opener, right.classList.contains('nav-right') ? right.firstChild : null); }
      var over = [].some.call(nav.querySelectorAll('a,button,span'), function (e) { var r = e.getBoundingClientRect(); return r.width && (r.right > document.documentElement.clientWidth - 4 || r.left < 0); });
      var back = nav.querySelector('.nav-back'); if (back && back.getBoundingClientRect().right > opener.getBoundingClientRect().left - 6) over = true;
      if (over) { opener.style.top = Math.round(nav.getBoundingClientRect().height + 10) + 'px'; opener.classList.add('sfs-out'); document.body.appendChild(opener); }
    }
    place(); window.addEventListener('load', place);
    var W = window.innerWidth; window.addEventListener('resize', function () { if (window.innerWidth !== W) { W = window.innerWidth; place(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
