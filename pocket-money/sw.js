// スノフレのおこづかい帳：オフラインでも開けるように、ページ・画像・曲をためておく（2026-12-14）
// 中身を変えたら VERSION を上げる（古いものは消えて入れ直される）
const VERSION = 'pocket-money-1.01-1'
const FILES = ["./","index.html","notebook.js","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","chibi_hayate.webp","chibi_hinata.webp","chibi_kouta.webp","face_hayate.webp","face_hinata.webp","face_kouta.webp","music/okozukai-kakumei.mp3","music/sono-toki-no-tameni.mp3"]
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())))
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
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  e.respondWith((async () => {
    const cached = await caches.match(e.request, { ignoreSearch: true })
    if (cached) return e.request.headers.has('range') ? ranged(e.request, cached) : cached
    try { return await fetch(e.request) } catch { return (await caches.match('./')) || Response.error() }
  })())
})
