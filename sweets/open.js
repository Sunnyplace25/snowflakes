(function () {
  function get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var P = ['hinata', 'kouta', 'hayate'], room = (document.currentScript.dataset.room || '');
  if (room) {
    var k = 'sf_pf_' + room + '_v2', s = get(k, []);
    if (!localStorage.getItem('sf_pf_' + room + '_refund_v1')) {
      var t = { hinata: 'milk', kouta: 'honey', hayate: 'cassis' }[room], q = get('sf_candy', {}), add = s.reduce(function (n, x) { return n + (x === 'mini' ? 50 : 20); }, 0);
      if (add) { q[t] = (q[t] || 0) + add; set('sf_candy', JSON.stringify(q)); } set('sf_pf_' + room + '_refund_v1', 'done');
    }
    ['pf-sign', 'pf-blood', 'pf-height', 'pf-likes', 'pf-dislikes', 'pf-hobby', 'pf-food', 'pf-room', 'pf-habit', 'pf-smoke', 'mini'].forEach(function (x) { if (s.indexOf(x) < 0) s.push(x); });
    set(k, JSON.stringify(s)); if (!localStorage.getItem('mi_extra_' + room)) set('mi_extra_' + room, 'done');
    return;
  }
  var u = get('sf_unlocked', []);
  if (!localStorage.getItem('sf_candy_refund_v2')) {
    var c = get('sf_candy', {}), T = { hinata: 'milk', kouta: 'honey', hayate: 'cassis' }, n = 0;
    P.forEach(function (p) { [u.indexOf('room_' + p) >= 0, localStorage.getItem('sf_interview_' + p), localStorage.getItem('sf_interview_s_' + p)].forEach(function (y) { if (y) { c[T[p]] = (c[T[p]] || 0) + 50; n++; } }); });
    if (n) set('sf_candy', JSON.stringify(c)); set('sf_candy_refund_v2', '1');
  }
  P.forEach(function (p, i) { if (u.indexOf('room_' + p) < 0) u.push('room_' + p); set('sf_interview_' + p, 'true'); set('sf_interview_s_' + p, 'true'); set('sf_se_block_' + (i + 1), 'true'); });
  set('sf_unlocked', JSON.stringify(u));
})();
