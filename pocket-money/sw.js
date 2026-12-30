// スノフレのおこづかい帳：オフラインでも開けるように、ページ・画像・曲をためておく（2026-12-14）
// 中身を変えたら VERSION を上げる（古いものは消えて入れ直される）
const VERSION = 'pocket-money-1.19'
const FILES = ["./","index.html","notebook.js","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","chibi_hayate.webp","chibi_hinata.webp","chibi_kouta.webp","face_hayate.webp","face_hinata.webp","face_kouta.webp","music/okozukai-kakumei.mp3","music/sono-toki-no-tameni.mp3","game/","game/index.html","game/coin.webp","game/title.webp","game/st_mikoto.webp","game/st_yuuki.webp","game/st_hikari.webp","game/st_rin.webp","game/st_kouta.webp","game/st_hinata.webp","game/st_hayate.webp","game/st2_kouta.webp","game/st_akari.webp","game/bgm.mp3","game/bgm_sweets_h.mp3","game/bgm_oitaoto.mp3","game/bgm_littlesnow.mp3","game/bgm_bounce.mp3","game/sc_hinata.webp","game/dn_kouta.webp","game/sc_hayate.webp","game/up_kouta.webp","game/up_hayate.webp","game/up_hinata.webp","game/rest_hinata.webp","game/sp_kouta.webp","game/sp_hinata.webp","game/sp_hayate.webp","game/dn_hayate.webp","game/dn_hinata.webp","game/c_hinata.webp","game/c_kouta.webp","game/c_hayate.webp","game/i_hinata1.webp","game/i_mikoto.webp","game/i_hinata3.webp","game/i_kouta1.webp","game/i_yuuki.webp","game/i_kouta3.webp","game/i_hayate1.webp","game/i_hikari.webp","game/i_hayate3.webp","game/i_hinata4.webp","game/i_kouta2.webp","game/i_hayate4.webp","game/i_guitar.webp","game/i_potato.webp","game/i_pick.webp","game/i_cassette.webp","game/i_pendant.webp","game/i_book.webp","game/i_strings.webp","game/i_yakisoba.webp","game/i_nikuman.webp","game/i_takoyaki.webp","game/i_karaage.webp","game/i_onigiri.webp","game/i_chocobar.webp","game/i_ramen.webp","game/i_gyudon.webp","game/i_sticks.webp","game/i_key.webp","game/i_note.webp"]
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('pocket-money-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())
))
// 曲の早送り（Range）にも、ためてある曲から答える
async function ranged(request, response) {
  const m = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') || '')
  const buf = await response.arrayBuffer(), size = buf.byteLength
  const start = m && m[1] ? Number(m[1]) : 0, end = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': response.headers.get('Content-Type') || 'audio/mpeg', 'Content-Length': String(end - start + 1),
    'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Accept-Ranges': 'bytes' } })
}
// 画面（ページ・プログラム）は、つながっていれば最新を先に取る。4 秒待っても来なければ、ためてあるものを出す（2026-12-30 ことりさん「PCで古い画面しか出ない」）
async function newest(request) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 4000)
  try {
    const r = await fetch(request.url, { cache: 'no-cache', signal: stop.signal })
    if (r.ok) { const body = await r.blob(); return new Response(body, { status: 200, headers: r.headers }) }
  } catch {} finally { clearTimeout(timer) }
  return null
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  e.respondWith((async () => {
    if (e.request.mode === 'navigate' || /\.(html|js)$/.test(url.pathname)) { const r = await newest(e.request); if (r) return r }
    const cached = await caches.match(e.request, { ignoreSearch: true })
    if (cached) return e.request.headers.has('range') ? ranged(e.request, cached) : cached
    try { return await fetch(e.request) } catch { return (await caches.match('./')) || Response.error() }
  })())
})
