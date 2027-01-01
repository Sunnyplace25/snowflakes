const $ = id => document.getElementById(id)
const assetUrl = path => globalThis.pocketMoneyAssets?.[path] || path
const money = value => (Object.is(value, -0) ? 0 : value).toLocaleString('ja-JP') + '円'
const pad = value => String(value).padStart(2, '0')
const dateKey = value => value.getFullYear() + '-' + pad(value.getMonth() + 1) + '-' + pad(value.getDate())
const today = dateKey(new Date())
const storageKey = 'snowflakes-pocket-money-v1'
// 2026-12-17 ことりさん「DLした人いるか知りたい」：回数だけをアナリティクスへ（金額やメモは送らない）
function track(name) {
  try { window.gtag?.('event', name) } catch {}
}
function trackOnce(name) {
  try {
    const key = 'snowflakes-pocket-money-sent-' + name
    if (localStorage.getItem(key)) return
    localStorage.setItem(key, '1')
  } catch { return }
  track(name)
}
window.addEventListener('appinstalled', () => trackOnce('pm_installed'))
if (window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone) trackOnce('pm_home_screen')
const initial = {
  entries: [],
  categories: [
    { id: 'allowance', kind: 'in', label: 'おこづかい' },
    { id: 'gift', kind: 'in', label: 'プレゼント' },
    { id: 'help', kind: 'in', label: 'おてつだい' },
    { id: 'snack', kind: 'out', label: 'おやつ' },
    { id: 'game', kind: 'out', label: 'ゲーム' },
    { id: 'books', kind: 'out', label: '本・文房具' },
    { id: 'trip', kind: 'out', label: 'おでかけ' },
  ],
}
const people = { hinata: 'ヒナタ', kouta: 'コウタ', hayate: 'ハヤテ' }
const favoriteKey = 'snowflakes-pocket-money-favorite'
const settingsKey = 'snowflakes-pocket-money-settings'
let profile = { nickname: '', favorite: 'hinata', goal: 0, plan: '' }
try {
  const saved = JSON.parse(localStorage.getItem(settingsKey))
  profile = { ...profile, favorite: localStorage.getItem(favoriteKey) || profile.favorite, ...saved }
} catch {
  $('storage-error').hidden = false
  $('storage-error').textContent = '設定を読み込めませんでした。'
}
// もらったアイコン（2026-12-28 ことりさん「もらったアイコンはどこでみるのさ」）：小銭キャッチでもらった分を並べ、押すとおさいふの顔が替わる。推しごとに覚える
// 選ぶ一覧の順はヒナタ・コウタ・ハヤテ
const ICONS = { hinata: ['hinata1', 'mikoto', 'hinata3', 'hinata4'], kouta: ['kouta1', 'yuuki', 'kouta3', 'kouta2'], hayate: ['hayate1', 'hikari', 'hayate3', 'hayate4'] }
// シークレットは、選ぶとおさいふの顔が四角くなり、絵が言葉ごと出る（2026-12-28 ことりさん「Special はアイコンが四角になって文字ごと出る」）。棚の丸いアイコンはそのまま
const SPECIAL = { hinata4: 'sc_hinata.webp', kouta2: 'dn_kouta.webp', hayate4: 'sc_hayate.webp' }
const iconKey = 'snowflakes-pocket-money-icon'
function readKey(key) { try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} } }
// その人のアイコンだけを、その人の顔に使う（2026-12-28 ことりさん「推しキャラ選択とアイコンがちぐはぐになる」）
function iconOf(who) {
  const name = readKey(iconKey)[who], at = ICONS[who].indexOf(name)
  if (isStamp(name)) return stampWho(name) === who && ownedStamps().some(item => item[0] === name) ? name : ''
  return at >= 0 && readKey('snowflakes-coin-catch-icons')[who]?.[at] ? name : ''
}
function showIcon() {
  const favorite = $('portrait').dataset.character, name = iconOf(favorite)
  $('portrait').classList.toggle('special', !!bigIcon(name)) // ノーマルは丸・シークレットだけ四角で絵を全部見せる（12/28 ことりさん）
  $('portrait').classList.toggle('full', /3$/.test(name || '')) // 1万円の絵は端が切れているので、丸いっぱいに広げる
  $('favorite-image').src = assetUrl(bigIcon(name) ? 'game/' + bigIcon(name) : name ? 'game/i_' + name + '.webp' : 'face_' + favorite + '.webp')
}
// 推しは選んだその場で決まる（名前や目標の書きかけには触らない）
function setFavorite(who) {
  profile = { ...profile, favorite: who }
  try { localStorage.setItem(settingsKey, JSON.stringify(profile)) } catch {}
  $('favorite').value = who
  showFavorite(who)
  showIcons()
  greet()
}
function chooseIcon(who, name) {
  const all = readKey(iconKey)
  all[who] = name
  try { localStorage.setItem(iconKey, JSON.stringify(all)) } catch {}
  setFavorite(who)
}
// 「変更しますか？」と聞いてから替え、棚を閉じて顔の見える所へ戻る（2026-12-28 ことりさん「変更しますかってひとこと」「じどうでとじる」）
function countIcons() {
  const got = readKey('snowflakes-coin-catch-icons')
  return Object.keys(ICONS).reduce((sum, who) => sum + ICONS[who].filter((name, i) => got[who]?.[i]).length, 0)
}
// まだ見ていないアイコンがあるときだけ、顔に赤い丸を出す。棚を開いたら消える
const iconSeenKey = 'snowflakes-pocket-money-icon-seen'
function showNewIcon() {
  let seen = 0
  try { seen = Number(localStorage.getItem(iconSeenKey)) || 0 } catch {}
  const count = countIcons(), fresh = count > seen
  if (seen > count) try { localStorage.setItem(iconSeenKey, String(count)) } catch {}
  $('icon-new').hidden = !fresh
  $('portrait').setAttribute('aria-label', fresh ? '顔を替える（新しいアイコンがあります）' : '顔を替える')
}
function askIcon(who, name, src) {
  if (who === favoriteOf() && name === iconOf(who)) return closeIcons()
  $('icon-ask-image').src = SPECIAL[name] ? assetUrl('game/' + SPECIAL[name]) : src
  $('icon-ask-image').classList.toggle('special', !!SPECIAL[name])
  $('icon-ask-who').textContent = who === favoriteOf() ? '' : '推しキャラも' + people[who] + 'に替わります。'
  $('icon-ok').onclick = () => {
    $('icon-ask').close()
    chooseIcon(who, name)
    closeIcons()
  }
  $('icon-ask').showModal()
}
function closeIcons() {
  $('icons').open = false
  page = 'calendar'
  render()
  window.scrollTo(0, 0)
}
function showIcons() {
  const got = readKey('snowflakes-coin-catch-icons')
  const cell = (who, src, label, name, ok) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.disabled = !ok
    button.setAttribute('aria-pressed', String(ok && who === favoriteOf() && name === iconOf(who)))
    button.setAttribute('aria-label', label)
    const image = document.createElement('img')
    image.src = src
    image.alt = ''
    button.append(image)
    button.onclick = () => askIcon(who, name, src)
    return button
  }
  // 4 つめはシークレット：もらうまでは何も出さない
  const rows = Object.keys(ICONS).map(who => [people[who], [
    cell(who, assetUrl('face_' + who + '.webp'), people[who] + 'のいつもの顔', '', true),
    ...ICONS[who].flatMap((name, i) => i < 3 || got[who]?.[i] ? [cell(who, assetUrl('game/i_' + name + '.webp'), people[who] + 'のアイコン ' + (i + 1) + (got[who]?.[i] ? '' : '（まだもらっていません）'), name, !!got[who]?.[i])] : []),
  ]])
  $('icon-list').replaceChildren(...rows.map(([label, cells]) => {
    const row = document.createElement('div')
    row.append(element('strong', label), ...cells)
    return row
  }))
}
// スタンプ（2026-12-29 ことりさん「スタンプギャラリーとか 条件満たしたらスタンプの画像もコレクションできる」）
// アイコンが 9 つ（三人とも 3,000円・6,000円・10,000円）そろうと始まる。そこから、月曜から日曜までに 3 日つけた週に 1 枚（ことりさん「１しゅうかんに１かいでいいかなぁ」）
// だれでも 0 枚から始まる（ことりさん「いきなりすたんぷはいったらだめ」「スタンプは０から」）。シークレットの 3 枚は 18 枚のあと、ゲームで見つけた分だけ週に 1 枚入る
const STAMPS = [['up_hinata', 'おこづかいUP！'], ['up_kouta', '悪くない'], ['up_hayate', '残るもんってさ、だいたい後から効いてくるんだよ'], ['dn_hinata', 'やりたいならやればいい'], ['dn_hayate', '俺、今、結構幸せだわ'], ['rest_hinata', 'んじゃ、一旦休憩'], ['sp_hinata', 'それ込みでも、いい日だろ'], ['sp_kouta', 'わかるやつにだけ、届けばいい'], ['sp_hayate', '守りたい方を、ちゃんと守る'], ['st_mikoto', 'お手伝いがんばるね'], ['st_yuuki', '目標まであとすこし'], ['st_hikari', 'おこづかいほしいな'], ['st_rin', '悪いクセだね'], ['st_kouta', '急いで選ばなくて、いいんじゃないかな'], ['st_hinata', '必要だと思った時が、タイミングだろ'], ['st_hayate', 'それで十分だろ'], ['st2_kouta', 'ちゃんと一日が終わった感じする'], ['st_akari', 'がんばったね']]
const SECRET_STAMPS = { hinata: ['sc_hinata', '別に'], kouta: ['dn_kouta', 'ゆっくりでいいか'], hayate: ['sc_hayate', '……ポテト、ひとつちょうだい'] }
// スタンプもおさいふの顔にできる（ことりさん「スタンプもアイコンにできるようにする？」）。家族は、アイコンと同じ組の推しに合わせる
const STAMP_FAMILY = { st_mikoto: 'hinata', st_yuuki: 'kouta', st_akari: 'kouta', st_hikari: 'hayate', st_rin: 'hayate' }
const stampWho = name => STAMP_FAMILY[name] || name.split('_')[1]
const isStamp = name => !!name && [...STAMPS, ...Object.values(SECRET_STAMPS)].some(item => item[0] === name)
const bigIcon = name => SPECIAL[name] || (isStamp(name) ? name + '.webp' : '')
const WEEK_DAYS = 3 // 1 週間にこの日数つけると、その週の 1 枚
const stampKey = 'snowflakes-pocket-money-stamps'
const readStamps = () => { const saved = readKey(stampKey); return { days: Array.isArray(saved.days) ? saved.days : null, seen: Array.isArray(saved.seen) ? saved.seen : [] } }
const writeStamps = value => { try { localStorage.setItem(stampKey, JSON.stringify(value)) } catch {} }
// 数えるのは、この機能が入ってから実際につけた日だけ（ことりさん「きょうから数える機能でいいよ」）。前の日付をまとめて入れても増えない
const plainIcons = () => { const got = readKey('snowflakes-coin-catch-icons'); return Object.keys(ICONS).reduce((sum, who) => sum + [0, 1, 2].filter(i => got[who]?.[i]).length, 0) }
const weekOf = key => { const [y, m, d] = key.split('-').map(Number), date = new Date(y, m - 1, d); date.setDate(date.getDate() - (date.getDay() + 6) % 7); return dateKey(date) } // その週の月曜日
const goodWeeks = () => { const weeks = {}; stampDays().forEach(day => { const week = weekOf(day); weeks[week] = (weeks[week] || 0) + 1 }); return Object.values(weeks).filter(count => count >= WEEK_DAYS).length }
const stampsOpen = () => plainIcons() >= 9
const stampCount = () => Math.min(STAMPS.length, goodWeeks())
function stampDays() {
  return readStamps().days || []
}
function addStampDay() {
  if (!stampsOpen()) return
  const days = stampDays(), now = dateKey(new Date())
  if (!days.includes(now)) writeStamps({ ...readStamps(), days: [...days, now] })
}
function ownedStamps() {
  if (!stampsOpen()) return []
  const got = readKey('snowflakes-coin-catch-icons')
  return [...STAMPS.slice(0, stampCount()), ...Object.keys(SECRET_STAMPS).filter(who => got[who]?.[3]).map(who => SECRET_STAMPS[who]).slice(0, Math.max(0, goodWeeks() - STAMPS.length))]
}
function showFavorite(person) {
  const favorite = Object.hasOwn(people, person) ? person : 'hinata'
  document.documentElement.dataset.theme = favorite
  $('portrait').dataset.character = favorite
  $('favorite-image').alt = people[favorite]
  showIcon()
}
function showProfile() {
  showFavorite(profile.favorite)
  $('favorite').value = $('portrait').dataset.character
  $('nickname').value = profile.nickname
  $('goal-amount').value = profile.goal || ''
  $('saving-plan').value = profile.plan
}
// 2026-12-15 ことりさん「コウタはじゃんっていわない」：3人の口調で（本編の名言から）
const lines = {
  hinata: { hello: '今日のぶんも、書いとこうか。', plan: '目標まで、どうやって近づこうか。', unlock: '目標、届いたな。「その時のために」、聴いてみて。' },
  kouta: { hello: '書いとくか。ゆっくりでいいよ。', plan: '目標までのやり方、考えてみるか。', unlock: '達成か。「その時のために」、聴けるようになった。' },
  hayate: { hello: 'よし、今日もつけとこうぜ。', plan: '目標までどうする？ 作戦、決めとこうぜ。', unlock: '目標達成！ 「その時のために」、聴けるようになったぞ！' },
}
function favoriteOf() { return Object.hasOwn(people, profile.favorite) ? profile.favorite : 'hinata' }
// セリフ（2027-01-01 ことりさん「セリフ足したい」・ユトの案をもとに口調をそろえた）。[ヒナタ, コウタ, ハヤテ] の順
const WHO = ['hinata', 'kouta', 'hayate']
const TALK = {
  in: {
    hinata: ['お、やったな。', 'おこづかい、増えたな。何に使う？', 'ちょっと嬉しいよな。', '欲しいもの、近づいたな。', 'うまいもの、食べたいな。', '今日、いい日だな。', 'なんか、わくわくするな。', 'なんか買いに行く？', '……増えたな。', '俺まで嬉しくなってきた。'],
    kouta: ['よかったな。', '楽しみが増えたな。', '少しずつでいいんだ。', 'また一歩、前進だな。', '大切に使えよ。', '嬉しいよな、こういうの。', '頑張ったな。', '楽しみに取っておくか。', '焦らなくていいからな。', 'それで十分だろ。'],
    hayate: ['お、入ったな。', 'で、何に使うんだよ。', '今日、飯おごってくれんの？', 'こういうのさ、後から効いてくるんだよ。', '顔、にやけてないか？', '別に、今すぐ決めなくてもよくね？', 'なくす前に書いたの、正解だろ。', 'プリン、食いに行くか。', 'いいぞ、リズムできてきたな！', 'ヒナタには内緒にしとけよ。ひと口って言われるぞ。'],
  },
  out: {
    hinata: ['いいもの、あった？', '何買ったの？', '嬉しいことに使えた？', '俺にも見せて。', 'たまには、いいよな。', '楽しかったなら、いいと思う。', 'なんか、俺も欲しくなってきた。', '今度、いっしょに買いに行く？', 'また、楽しいこと見つけような。', '今日もおつかれ。'],
    kouta: ['満足できたか。', '大事にしろよ。', '楽しめたなら、いいな。', '欲しかったものか。', '自分へのごほうびか。', 'そういう日もあるさ。', '気に入ったなら、よかった。', '必要なものもあるからな。', 'また少しずつ貯めればいい。', '今日も、よく書いたな。'],
    hayate: ['お、買ったな。', 'それ、当たりだった？', '使うときは使う。それでよくね？', '欲しかったんだろ。ならいいって。', '食いもんなら、ひとつちょうだい。', '楽しかったなら、元は取れてる。', '忘れないうちに書いたな。偉いぞ！', 'レシート、ポケットで丸まってない？', 'まあ、そういう日もあるって。', 'コウタなら、ここで一時間は迷ってる。'],
  },
  // ほめる：その日の最初の記録で 3 回に 1 回と、「きょうはつかっていない」を押したとき
  praise: {
    hinata: ['すごいな。', 'えらいな、ちゃんと書いてて。', 'やったな。', '俺も、いっしょに喜んでいい？', '頑張ってるの、わかるよ。', 'なんか、俺が嬉しい。', 'もっと褒めたいけど、言葉が出てこない。', '今日も会えて、嬉しい。', 'すごい。ほんとに、すごい。'],
    kouta: ['頑張ったな。', 'よくやったな。', '大したもんだ。', 'ちゃんと見てるよ。', '自信持っていいぞ。', '今日は胸張っていい。', '今日もお疲れさん。', '誇っていいんだぞ。'],
    hayate: ['お、やるじゃん！', '偉いぞ！', 'さすがだな！', 'なかなかやるなぁ。', 'いいぞ、その調子！', 'よしよし、上出来！', 'よーし、拍手！', '今日も満点！', '天才か？'],
  },
  // 続いた日（3・5・14・50・100 日）
  keep: {
    hinata: ['おめでとう。ちゃんと続いてるな。', '頑張ってるの、わかるよ。'],
    kouta: ['積み重ねてきたな。', 'よく続けたな。'],
    hayate: ['やればできるじゃん！', 'よーし、拍手！'],
  },
  goal: {
    hinata: ['目標、届いたな。', '目標、届いたな。俺まで嬉しい。'],
    kouta: ['……達成か。悪くない。', '目標、達成か。よく頑張ったな。'],
    hayate: ['目標達成！ やるな！', 'よし！ 今日は祝おうぜ。'],
  },
}
// 1 人 1 つのもの
const ONCE = {
  first: ['これから、よろしくな。', 'いっしょに続けていこうな。', 'お、来たな。まあ、気楽にやろうぜ。'],
  day7: ['もう一週間、毎日会ってるな。', '一週間、よく続いたな。', '一週間か。やるなぁ。'],
  day30: ['毎日会えて、嬉しい。', '一か月か。頑張ったな。', '一か月も続いたのか。偉いじゃん。'],
  count100: ['え、100回？ すごいな。', 'ここまで続けたんだな。', '100回？ 俺、そんなに続いたのドラムくらいだわ。'],
  back: ['あ、久しぶり。', 'おかえり。', 'お、生きてたか。'],
  year: ['もう一年、いっしょにいるんだな。', '一年間、ありがとな。', 'もう一年か。早いな。'],
  plus: ['あ、戻ってる。よかった。', '戻ったな。ちゃんと見てたからだ。', 'おかえり、黒字！ よくやった！'],
  rare: ['……あ、歌詞思いついた。', 'コーヒー淹れるけど、飲むか。', '実は今、二人とも寝てる。'],
}
// 残高がマイナスのとき。4 番目と 6 番目は三人の掛け合い。最後のヒナタは、はじめてのときだけ
const MINUS = [
  ['あれ、計算合ってる？', '一度、確認してみるか。', 'おーい、赤字だぞ。'],
  ['お金、どこいった？', 'ちょっと使いすぎたか？', 'おっと、マイナス突入。'],
  ['え、足りないの？', '慌てなくていいからな。', '収入の入れ忘れじゃない？'],
  ['……見なかったことにする？', '見なかったことにするな。', 'ヒナタみたいなことするなよ。'],
  ['もう使えない？', '次の収入まで待つか。', '一旦ストップな。'],
  ['なんとかなるかな。', 'まずは確認しよう。', 'なんとかするためのおこづかい帳だろ？'],
  ['マイナスって、初めて見たかも。', 'どこか、記録が抜けてないか？', '電卓持ってくるか？'],
]
const AMOUNTS = [
  [/^7{3,4}$/, ['ラッキーセブンだ。', '何かいいことあるかもな。', '運いいなあ、今日。']],
  [/^123$/, ['いち、に、さん。並んでる。', 'きれいに並んだな。', 'ワン、ツー、スリー……おい、四つ目は？']],
  [/^1234$/, ['いち、に、さん……って、続いてる。', 'きれいに並んだな。', 'ワン、ツー、スリー、フォー！']],
  [/^(39){1,2}$/, ['サンキュー、だって。', 'ありがとな。', 'どういたしまして。……俺じゃないか。']],
  [/^2525$/, ['にこにこ、だな。', '……ふっ。', 'ほら、笑っとけ。']],
  [/^4649$/, ['よろしく。', 'よろしくな。', 'こちらこそ。']],
  [/^10000$/, ['おお、桁が違う。', 'ずいぶん大きいな。', 'お、でかいな。']],
  [/^(\d)\1{2,}$/, ['あ、数字そろってる。', 'お、珍しいな。', 'お、揃ったな。こういうの好きだわ。']],
  [/^(?=\d{3})(\d)(\d?)\d?\2\1$/, ['これ、逆から読んでも同じだ。', 'よく見ると、面白い数字だな。', '逆から読んでみ。……な？']],
]
// 季節（月日の始まり・終わり）。もらった／つかった
const SEASONS = [
  [101, 107, [['新年から、いいことあったな。', 'お年玉かな。すぐ決めなくていいと思う。'], ['いい一年の始まりだな。', 'お年玉か。少し残しとくと、あとで助かる。'], ['お年玉？ いいなあ、俺もう配る側だよ。', 'お、幸先いいな！']], [['いいもの、買えた？'], ['正月くらい、楽しんでいいだろ。'], ['福袋か？ 中身、あとで教えて。']]],
  [207, 214, [['チョコも、もらえたらいいな。'], ['嬉しい贈り物だな。'], ['お返し、忘れると怖いぞ。']], [['甘いもの、食べたくなってきた。'], ['喜んでくれるといいな。'], ['それ、自分用だろ。わかる。']]],
  [320, 331, [['春って、なんか始まりそうだよな。'], ['次の楽しみが増えたな。'], ['あったかくなると、財布もゆるむんだよな。']], [['春の買い物だな。'], ['新しい季節だもんな。'], ['花見だろ。で、花は見た？']]],
  [401, 410, [['最初の一歩だな。'], ['ここから少しずつだな。'], ['最初くらい、ちょっと残しとこうぜ。']], [['新しいものって、嬉しいよな。'], ['大切に使えよ。'], ['新しいのって、無駄に触るよな。']]],
  [429, 506, [['どこか、行けそう？'], ['楽しみが増えたな。'], ['休みの前に入るの、強いな。']], [['楽しかった？'], ['いい思い出になったか。'], ['遊んだ？ じゃあ明日は寝とけ。']]],
  [601, 615, [['雨の日にも、いいことあるんだな。'], ['ちょっと気分が晴れたな。'], ['雨でも、これはテンション上がるわ。']], [['雨の日の楽しみも、いるよな。'], ['少し気分転換できたか。'], ['まさか、また傘買った？']]],
  [720, 731, [['アイス、何個買えるかな。'], ['夏の楽しみが増えたな。'], ['夏休み終わるまで、もつか？']], [['夏、楽しんでるな。'], ['暑いし、無理するなよ。'], ['宿題は？……いや、聞かなかったことにする。']]],
  [801, 815, [['祭り、行きたいな。'], ['屋台でも見て回るか。'], ['屋台三軒はいけるな。']], [['焼きそば、食べたいな。'], ['楽しめたなら、いいだろ。'], ['焼きそば？ ひと口ちょうだい。']]],
  [915, 930, [['うまいもの、食べたいな。'], ['秋の楽しみに取っておくか。'], ['食欲の秋だろ。もう顔に書いてある。']], [['秋って、誘惑が多いよな。'], ['いい買い物だったか。'], ['うまかった？ そこ大事だろ。']]],
  [1024, 1031, [['お菓子、買えるな。'], ['いいことあったな。'], ['仮装しないで稼いだのか。やるな。']], [['俺のお菓子は？'], ['……ヒナタにも買ってやるか。'], ['ヒナタに見つかる前に食えよ。']]],
  [1115, 1130, [['あったかいもの、買えるな。'], ['冬に向けて心強いな。'], ['鍋だな。肉、多めで。']], [['あったかいの、買えた？'], ['暖かくして過ごせよ。'], ['あったかいのは正義だろ。']]],
  [1218, 1225, [['サンタ、来た？'], ['嬉しいプレゼントだな。'], ['サンタ、仕事早いな。']], [['メリークリスマス。'], ['いいクリスマスをな。'], ['ケーキのいちご、最初に食う派？']]],
  [1226, 1231, [['今年最後のごほうびかな。'], ['いい締めくくりだな。'], ['最後に決めてくるじゃん。']], [['今年も、いっぱい楽しんだな。'], ['一年間、お疲れさん。'], ['今年の分、これで締めな。……まだ買う？']]],
]
// 開いたときの挨拶
const HELLOS = [
  [101, 103, ['あけましておめでとう。今年も、いっしょに書いていこうか。', 'あけましておめでとう。今年も、ゆっくりやろう。', 'あけましておめでとう！ 今年もつけていこうぜ。']],
  [210, 214, ['チョコ、買った？ それも書いとこうか。', 'チョコ、自分の分も買っていいと思う。', 'チョコ、誰にやるんだ？ 言わなくていいけど。']],
  [401, 410, ['新しいノートみたいで、いいな。今日から書こうか。', '新しいこと、始まる頃か。無理すんなよ。', '新学期だな。ノート、名前書いた？']],
  [720, 831, ['暑いな。アイス買ったら、書いとこうか。', '暑いから、飲み物代はけちるなよ。', '夏は財布、溶けるぞ。アイスといっしょに。']],
  [1025, 1031, ['お菓子、もう買った？', 'お菓子、買いすぎてないか。まあ、いいけど。', 'お菓子の予算、決めた？ 俺は破る気しかない。']],
  [1201, 1217, ['雪、降ってる？ あったかくして書こうか。', '寒いな。手、あっためてからでいいよ。', '寒いな。肉まん、買って帰ろうぜ。']],
  [1218, 1225, ['プレゼント、誰にあげるか決めた？', 'プレゼントは、金額じゃないと思う。', 'プレゼント代、足りてるか？ 今ならまだ間に合う。']],
  [1231, 1231, ['今年のぶん、ここまで書いたんだな。', '一年、よく続いたな。', '今年もおつかれ！ よくここまでつけたな。']],
]
const inSeason = list => { const now = new Date(), day = (now.getMonth() + 1) * 100 + now.getDate(); return list.find(([from, to]) => day >= from && day <= to) }
const mine = list => list[WHO.indexOf(favoriteOf())]
// セリフの覚え書き（この端末の中だけ）。days＝実際に開いてつけた日
const talkKey = 'snowflakes-pocket-money-talk'
const readTalk = () => { const saved = readKey(talkKey); return { ...saved, days: Array.isArray(saved.days) ? saved.days : [] } }
const writeTalk = value => { try { localStorage.setItem(talkKey, JSON.stringify({ ...readTalk(), ...value })) } catch {} }
// 記録の id の頭には、つけた時刻が入っている。前からの人も、そこから続いた日を数えられる
function writtenDays() {
  const days = new Set(readTalk().days), now = Date.now()
  for (const entry of state.entries) {
    const time = parseInt(String(entry.id).slice(0, 8), 36)
    if (time > 1735657200000 && time <= now) days.add(dateKey(new Date(time)))
  }
  return days
}
const dayBefore = (key, count = 1) => { const [y, m, d] = key.split('-').map(Number); return dateKey(new Date(y, m - 1, d - count)) }
function streak() {
  const days = writtenDays()
  let count = 0, day = dateKey(new Date())
  while (days.has(day)) { count++; day = dayBefore(day) }
  return count
}
// 同じセリフは続けて出さない
function sayOne(pool) {
  const last = readTalk().last
  const rest = pool.filter(text => text !== last)
  const text = (rest.length ? rest : pool)[Math.floor(Math.random() * (rest.length || pool.length))]
  writeTalk({ last: text })
  speak(favoriteOf(), text)
}
let chatTimers = []
function sayMinus() {
  const first = !readTalk().minusSeen, pool = MINUS.map((_, i) => i).filter(i => i < 6 || first || favoriteOf() !== 'hinata')
  const index = first && favoriteOf() === 'hinata' ? 6 : pool[Math.floor(Math.random() * pool.length)]
  writeTalk({ minusSeen: true, minusDay: dateKey(new Date()) })
  if (index !== 3 && index !== 5) return speak(favoriteOf(), mine(MINUS[index]))
  speak('hinata', MINUS[index][0])
  chatTimers = [1, 2].map(i => setTimeout(() => say(WHO[i], MINUS[index][i]), i * 2600))
}
// 続いた日のお祝い。その日の最初の 1 回だけ
function sayStreak() {
  const count = streak()
  if (count === 7) speak(favoriteOf(), mine(ONCE.day7))
  else if (count === 30) speak(favoriteOf(), mine(ONCE.day30))
  else if ([3, 5, 14, 50, 100].includes(count)) sayOne(TALK.keep[favoriteOf()])
  else return false
  return true
}
function greet() {
  const favorite = favoriteOf(), now = dateKey(new Date()), talk = readTalk(), days = [...writtenDays()].sort()
  const latest = days[days.length - 1], season = inSeason(HELLOS)
  const [y, m, d] = (days[0] || now).split('-').map(Number), year = dateKey(new Date(y + 1, m - 1, d))
  if (days.length && !talk.year && now >= year && now <= dayBefore(year, -30)) {
    writeTalk({ year: true })
    speak(favorite, mine(ONCE.year))
  } else if (latest && latest <= dayBefore(now, 7) && talk.backDay !== now) {
    writeTalk({ backDay: now })
    speak(favorite, mine(ONCE.back))
  } else if (sum(state.entries) < 0 && talk.minusDay !== now) sayMinus()
  else if (season && (!profile.goal || profile.plan || Math.random() < .5)) speak(favorite, mine(season[2]))
  else speak(favorite, profile.goal && !profile.plan ? lines[favorite].plan : lines[favorite].hello)
}
let state = initial
try {
  const saved = localStorage.getItem(storageKey)
  if (saved) state = JSON.parse(saved)
} catch {
  $('storage-error').hidden = false
  $('storage-error').textContent = '記録を読み込めませんでした。'
}
let selected = today
let month = today.slice(0, 7)
let page = 'calendar'
let reportKind = 'out'
let editing = null
let kind = 'in'
const form = $('entry-form')
const catForm = $('category-form')
const signed = entry => entry.kind === 'in' ? entry.amount : -entry.amount
const sum = entries => entries.reduce((total, entry) => total + signed(entry), 0)
const categoryName = entry => state.categories.find(item => item.id === entry.category)?.label || 'そのほか'
const activeCategories = type => state.categories.filter(item => item.kind === type && !item.archived)
const monthEntries = () => state.entries.filter(entry => entry.date.startsWith(month + '-'))
const monthParts = () => month.split('-').map(Number)
const lastDay = () => {
  const [year, number] = monthParts()
  return new Date(year, number, 0).getDate()
}
function element(tag, content = '', className = '') {
  const node = document.createElement(tag)
  node.textContent = content
  node.className = className
  return node
}
function persist(next, error) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next))
    state = next
    error.textContent = ''
    return true
  } catch {
    error.textContent = 'このブラウザに保存できませんでした。もう一度ためしてください。'
    return false
  }
}
function say(person, text, name = '') {
  $('speaker').textContent = people[person]
  $('speaker-image').src = assetUrl('chibi_' + person + '.webp')
  $('speech').textContent = name + text
}
// 「お、」「……」などで始まるセリフとひとりごとには、名前を付けない
function speak(person, text) {
  chatTimers.forEach(clearTimeout)
  const alone = ONCE.rare.includes(text) || /^(……|お、|あ、|え、|おお、|おっと|おーい|よし|よーし)/.test(text)
  say(person, text, profile.nickname && !alone ? profile.nickname + '、' : '')
}
// 出す順：はじめて・達成・続いた日 → マイナス・使いすぎ（なったときだけ） → 特別な金額 → ちょきん → 激レア → ほめる → 季節 → 通常
function react(entry, previousBalance, isNew = true, isFirst = false) {
  const favorite = favoriteOf(), now = dateKey(new Date()), firstToday = isNew && !readTalk().days.includes(now)
  if (isNew) markDay()
  const entries = state.entries.filter(item => item.date.startsWith(entry.date.slice(0, 7) + '-'))
  const income = sum(entries.filter(item => item.kind === 'in'))
  const spending = -sum(entries.filter(item => item.kind === 'out'))
  const balance = sum(state.entries), monthKey = entry.date.slice(0, 7)
  const amount = AMOUNTS.find(([pattern]) => pattern.test(String(entry.amount)))
  const season = inSeason(SEASONS), seasonal = season ? mine(season[entry.kind === 'in' ? 2 : 3]).filter(text => text !== readTalk().last) : []
  if (entry.kind === 'in' && profile.goal && previousBalance < profile.goal && balance >= profile.goal) return sayOne(TALK.goal[favorite])
  if (balance < 0 && previousBalance >= 0) return sayMinus()
  if (isFirst) return speak(favorite, mine(ONCE.first))
  if (firstToday && sayStreak()) return
  if (isNew && state.entries.length === 100 && !readTalk().count100) {
    writeTalk({ count100: true })
    return speak(favorite, mine(ONCE.count100))
  }
  if (balance >= 0 && previousBalance < 0) return speak(favorite, mine(ONCE.plus))
  if (entry.kind === 'out' && income > 0 && spending > income && readTalk().over !== monthKey) {
    writeTalk({ over: monthKey })
    return speak('kouta', '今月、使いすぎてるかもな。まとめ、見てみるか。')
  }
  if (amount) return speak(favorite, mine(amount[1]))
  if (entry.kind === 'in' && balance >= 1000 && Math.floor(balance / 1000) > Math.floor(previousBalance / 1000) && Math.random() < 1 / 3) return speak('hayate', 'ちょきん、' + money(balance) + 'か。やるな！')
  if (Math.random() < .02) return speak(favorite, mine(ONCE.rare))
  if (firstToday && Math.random() < 1 / 3) return sayOne(TALK.praise[favorite])
  if (seasonal.length && Math.random() < .5) return sayOne(seasonal)
  sayOne(TALK[entry.kind][favorite])
}
function markDay() {
  const now = dateKey(new Date()), days = readTalk().days
  if (!days.includes(now)) writeTalk({ days: [...days, now] })
}
function renderCalendar(entries) {
  const [year, number] = monthParts()
  const cells = Array.from('日月火水木金土', day => element('span', day, 'weekday'))
  for (let i = 0; i < new Date(year, number - 1, 1).getDay(); i++) cells.push(element('span'))
  for (let day = 1; day <= lastDay(); day++) {
    const date = month + '-' + pad(day)
    const daily = entries.filter(entry => entry.date === date)
    const income = sum(daily.filter(entry => entry.kind === 'in'))
    const out = sum(daily.filter(entry => entry.kind === 'out'))
    const button = element('button', '', date === today ? 'day today' : 'day')
    button.setAttribute('aria-pressed', String(selected === date))
    button.setAttribute('aria-label', day + '日' + (income ? ' もらった ' + money(income) : '') + (out ? ' つかった ' + money(-out) : ''))
    button.append(element('span', day))
    if (income) button.append(element('small', '+' + income.toLocaleString('ja-JP'), 'positive'))
    if (out) button.append(element('small', '−' + (-out).toLocaleString('ja-JP'), 'negative'))
    button.onclick = () => { selected = date; render(); $('days').querySelector('[aria-pressed=true]')?.focus() }
    cells.push(button)
  }
  $('days').replaceChildren(...cells)
  $('record-title').textContent = number + '月' + Number(selected.slice(-2)) + '日の記録'
  const records = entries.filter(entry => entry.date === selected)
  $('record-list').replaceChildren(...records.map(entry => {
    const button = element('button', '', 'row')
    const label = element('span', categoryName(entry))
    if (entry.memo) label.append(element('small', entry.memo))
    button.append(label, element('span', (entry.kind === 'in' ? '+' : '−') + money(entry.amount), entry.kind === 'in' ? 'positive' : 'negative'))
    button.onclick = () => openEditor(entry.kind, entry)
    return button
  }))
  if (!records.length) $('record-list').append(element('p', 'この日の記録はまだありません。', 'empty'))
}
function renderTrend(entries) {
  const canvas = $('trend')
  const width = canvas.clientWidth
  if (!width) return
  const height = 145
  const ratio = window.devicePixelRatio || 1
  canvas.width = width * ratio
  canvas.height = height * ratio
  const ctx = canvas.getContext('2d')
  ctx.scale(ratio, ratio)
  let balance = sum(state.entries.filter(item => item.date < month + '-01'))
  const values = [balance]
  for (let day = 1; day <= lastDay(); day++) {
    balance += sum(entries.filter(item => item.date === month + '-' + pad(day)))
    values.push(balance)
  }
  const low = Math.min(0, ...values)
  const high = Math.max(1, ...values)
  const y = value => 9 + (high - value) / (high - low) * (height - 34)
  ctx.strokeStyle = '#d7e6ee'
  ctx.beginPath()
  ctx.moveTo(4, y(0))
  ctx.lineTo(width - 4, y(0))
  ctx.stroke()
  ctx.beginPath()
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--theme-accent').trim()
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  values.forEach((value, index) => ctx.lineTo(5 + index / (values.length - 1) * (width - 10), y(value)))
  ctx.stroke()
  ctx.fillStyle = '#526a7b'
  ctx.font = '12px sans-serif'
  ctx.fillText('月はじめ', 5, height - 4)
  ctx.textAlign = 'right'
  ctx.fillText('月おわり', width - 5, height - 4)
  $('trend-summary').textContent = '月はじめ ' + money(values[0]) + ' → 月おわり ' + money(balance)
}
function categoryTotals(entries, type) {
  const byCategory = new Map()
  for (const entry of entries.filter(item => item.kind === type)) {
    const name = categoryName(entry)
    byCategory.set(name, (byCategory.get(name) || 0) + entry.amount)
  }
  return [...byCategory].sort((a, b) => b[1] - a[1])
}
function renderReport(entries) {
  renderTrend(entries)
  const categories = categoryTotals(entries, reportKind)
  const total = categories.reduce((sum, [, value]) => sum + value, 0)
  const rows = categories.flatMap(([name, value]) => {
    const line = element('div', '', 'line')
    line.append(element('span', name), element('strong', money(value)))
    const bar = element('div', '', reportKind === 'out' ? 'bar negative' : 'bar')
    bar.setAttribute('aria-hidden', 'true')
    const fill = element('span')
    fill.style.width = (value / total * 100) + '%'
    bar.append(fill)
    return [line, bar]
  })
  $('breakdown').replaceChildren(...rows)
  if (!rows.length) $('breakdown').append(element('p', 'この月の記録はまだありません。', 'empty'))
}
const shareButton = $('share-report')
const shareStatus = $('share-report-status')
const encouragement = {
  hinata: '今月も、ちゃんと続いたな。',
  kouta: '今月も書けてる。悪くない。',
  hayate: '今月もしっかり書けたな！',
}
let preparedReport

async function drawReport({ label, nickname, totals, categories, goal, plan, balance, favorite, theme }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  function box(x, y, width, height, color, radius = 26) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, radius)
    ctx.fill()
  }
  function text(value, x, y, size, { color = theme.ink, weight = 600, width = 940, align = 'left' } = {}) {
    ctx.font = weight + ' ' + size + 'px "Hiragino Maru Gothic ProN", "Yu Gothic", Meiryo, sans-serif'
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(value, x, y, width)
  }
  box(0, 0, 1080, 1350, theme.paper, 0)
  // 2026-12-15 記録が少ない月でも空きが目立たないよう、欄の高さを中身に合わせ、全体を上下の中央に置く
  const planLines = []
  if (goal && plan) {
    const chars = Array.from('ためる作戦　' + plan)
    for (let start = 0; start < chars.length; start += 31) planLines.push(chars.slice(start, start + 31).join(''))
  }
  const rows = Math.max(categories.length, 1)
  const heights = [162, 110 + (rows - 1) * 47 + 45]
  if (goal) heights.push(planLines.length ? 134 + (planLines.length - 1) * 35 + 40 : 110)
  heights.push(150)
  const used = 228 + heights.reduce((total, value) => total + value, 0)
  const gap = Math.max(24, Math.min(48, (1242 - used) / heights.length))
  let top = 48 + Math.max(0, (1242 - used - gap * heights.length) / 2)
  box(48, top, 984, 228, theme.hero)
  text('スノフレのおこづかい帳', 88, top + 69, 38, { color: theme.accent })
  text(label, 88, top + 140, 61, { weight: 800 })
  if (nickname) text(nickname, 88, top + 199, 34)
  top += 228 + gap
  totals.forEach(([title, value], index) => {
    const left = 48 + index * 334
    box(left, top, 316, 162, index === 2 ? theme.hero : '#ffffff')
    text(title, left + 22, top + 54, 30, { width: 272 })
    text(money(value), left + 22, top + 123, 52, { color: theme.accent, width: 272, weight: 800 })
  })
  top += 162 + gap
  box(48, top, 984, heights[1], '#ffffff')
  text('つかったお金', 88, top + 59, 36)
  if (!categories.length) text('この月は つかった記録がありません。', 88, top + 115, 29)
  categories.forEach(([name, amount], index) => {
    const y = top + 110 + index * 47
    text(name, 88, y, 29, { width: 570 })
    text(money(amount), 984, y, 32, { color: theme.accent, width: 288, align: 'right' })
  })
  top += heights[1] + gap
  if (goal) {
    box(48, top, 984, heights[2], '#ffffff')
    text('目標 ' + money(goal) + 'まで あと' + money(Math.max(0, goal - balance)), 88, top + 54, 37)
    box(88, top + 76, 904, 20, theme.hero, 10)
    const fill = 904 * Math.max(0, Math.min(1, balance / goal))
    if (fill > 0) box(88, top + 76, fill, 20, theme.accent, 10)
    planLines.forEach((line, index) => text(line, 88, top + 134 + index * 35, 28))
    top += heights[2] + gap
  }
  const bottom = top
  box(48, bottom, 984, 150, theme.hero)
  const chibi = new Image()
  chibi.src = assetUrl('chibi_' + favorite + '.webp')
  await chibi.decode()
  const scale = Math.min(138 / chibi.naturalWidth, 134 / chibi.naturalHeight)
  const w = chibi.naturalWidth * scale, h = chibi.naturalHeight * scale
  ctx.drawImage(chibi, 148 - w / 2, bottom + 75 - h / 2, w, h)
  text(people[favorite], 238, bottom + 61, 28, { color: theme.accent })
  text(encouragement[favorite], 238, bottom + 108, 38, { width: 744 })
  text('スノフレのおこづかい帳', 540, 1321, 24, { align: 'center' })
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('PNGを作れませんでした')
  return blob
}

function reportMessage(value) {
  shareStatus.textContent = value
  shareStatus.hidden = !value
}

async function prepareReportShare(entries, balance) {
  const [year, number] = monthParts()
  const selectedMonth = month
  const favorite = Object.hasOwn(people, profile.favorite) ? profile.favorite : 'hinata'
  const vars = getComputedStyle(document.documentElement)
  const theme = {
    paper: vars.getPropertyValue('--theme-paper').trim(),
    hero: vars.getPropertyValue('--theme-hero').trim(),
    accent: vars.getPropertyValue('--theme-accent').trim(),
    ink: vars.getPropertyValue('--ink').trim(),
  }
  const income = sum(entries.filter(entry => entry.kind === 'in'))
  const spending = -sum(entries.filter(entry => entry.kind === 'out'))
  const { nickname, goal, plan } = profile
  const summary = {
    label: year + '年' + number + '月のまとめ', nickname, favorite, goal, plan, balance, theme,
    totals: [['もらった', income], ['つかった', spending], ['いまのおさいふ', balance]],
    categories: categoryTotals(entries, 'out').slice(0, 5),
  }
  const report = {
    text: number + '月のおこづかい：もらった ' + money(income) + '／つかった ' + money(spending) + '／いまのおさいふ ' + money(balance) + '。'
      + (goal ? '目標 ' + money(goal) + 'まで あと' + money(Math.max(0, goal - balance)) : ''),
  }
  preparedReport = report
  shareButton.disabled = true
  shareButton.textContent = 'じゅんびしています…'
  reportMessage('')
  try {
    const blob = await drawReport(summary)
    if (preparedReport !== report) return
    report.file = new File([blob], 'おこづかい帳-' + selectedMonth + '.png', { type: 'image/png' })
    shareButton.disabled = false
    shareButton.textContent = 'おうちの人に見せる'
  } catch {
    if (preparedReport === report) shareButton.textContent = 'おうちの人に見せる'
    if (preparedReport === report) reportMessage('画像を作れませんでした。まとめを開きなおしてください。')
  }
}

async function copyReportText(value) {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    const field = element('textarea')
    field.value = value
    field.style.cssText = 'position:fixed;left:-9999px;top:0'
    document.body.append(field)
    try {
      field.select()
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
      shareButton.focus()
    }
  }
}

shareButton.onclick = async () => {
  const report = preparedReport
  if (!report?.file) return
  reportMessage('')
  const files = [report.file]
  if (navigator.share && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, text: report.text })
      track('pm_share_report')
      return
    } catch (error) {
      if (error.name === 'AbortError') return
      reportMessage('共有を開けませんでした。もう一度ためしてください。')
      return
    }
  }
  const copying = copyReportText(report.text)
  const url = URL.createObjectURL(report.file)
  const link = element('a')
  link.href = url
  link.download = report.file.name
  document.body.append(link)
  link.click()
  link.remove()
  track('pm_share_report')
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  const copied = await copying
  if (preparedReport === report) reportMessage(copied ? '画像を保存しました。文章もコピーしました' : '画像を保存しました。' + report.text)
}

function renderCategories() {
  const rows = ['out', 'in'].flatMap(type => [
    element('h2', type === 'out' ? 'つかった' : 'もらった'),
    ...activeCategories(type).map(item => {
      const row = element('div', '', 'category')
      const button = element('button', '一覧から外す', 'danger')
      button.setAttribute('aria-label', item.label + 'を一覧から外す')
      button.onclick = () => {
        const categories = state.categories.map(category => category.id === item.id ? { ...category, archived: true } : category)
        if (persist({ ...state, categories }, $('category-error'))) renderCategories()
      }
      row.append(element('span', item.label), button)
      return row
    }),
  ])
  $('category-list').replaceChildren(...rows)
}
function render() {
  const balance = sum(state.entries)
  $('balance').textContent = money(balance)
  $('goal').hidden = !profile.goal
  checkUnlock(balance)
  updateMusicLock()
  if (profile.goal) {
    const remaining = Math.max(0, profile.goal - balance)
    $('goal-status').textContent = remaining
      ? '目標 ' + money(profile.goal) + 'まで あと' + money(remaining)
      : '目標 ' + money(profile.goal) + 'を達成！'
    $('goal-progress').max = profile.goal
    $('goal-progress').value = Math.max(0, Math.min(balance, profile.goal))
    $('goal-plan').textContent = profile.plan ? 'ためる作戦　' + profile.plan : 'そのためにどうする？ 設定に書いてみよう。'
  }
  $('month-controls').hidden = page !== 'calendar' && page !== 'report'
  $('calendar').hidden = $('records').hidden = page !== 'calendar'
  $('report').hidden = page !== 'report'
  $('categories').hidden = page !== 'categories'
  $('settings').hidden = $('icons').hidden = $('stamps').hidden = page !== 'settings'
  if (page === 'settings') showIcons()
  else $('icons').open = $('stamps').open = false
  document.querySelectorAll('[data-page]').forEach(button => {
    if (button.dataset.page === page) button.setAttribute('aria-current', 'page')
    else button.removeAttribute('aria-current')
  })
  const entries = monthEntries()
  const [year, number] = monthParts()
  $('month-label').textContent = year + '年' + number + '月'
  $('income').textContent = money(sum(entries.filter(entry => entry.kind === 'in')))
  $('expense').textContent = money(-sum(entries.filter(entry => entry.kind === 'out')))
  if (page === 'calendar') renderCalendar(entries)
  if (page === 'report') {
    renderReport(entries)
    prepareReportShare(entries, balance)
  }
  if (page === 'categories') renderCategories()
}
function openEditor(type, entry = null) {
  editing = entry
  kind = type
  $('editor-title').textContent = entry ? '記録をなおす' : type === 'in' ? 'もらったお金' : 'つかったお金'
  $('delete').hidden = !entry
  $('entry-error').textContent = ''
  form.amount.value = entry?.amount ?? ''
  form.elements.date.value = entry?.date ?? (page === 'calendar' ? selected : today)
  form.memo.value = entry?.memo ?? ''
  const categories = state.categories.filter(item => item.kind === type && (!item.archived || item.id === entry?.category))
  form.category.replaceChildren(...categories.map(item => new Option(item.label, item.id)), new Option('そのほか', 'other'))
  if (entry) form.category.value = entry.category
  $('editor').showModal()
  form.amount.focus()
}
function changeMonth(step) {
  const [year, number] = monthParts()
  const next = new Date(year, number - 1 + step, 1)
  if (next.getFullYear() < 1900 || next.getFullYear() > 9999) return
  month = dateKey(next).slice(0, 7)
  selected = month === today.slice(0, 7) ? today : month + '-01'
  render()
}
form.onsubmit = event => {
  event.preventDefault()
  const entry = {
    id: editing?.id || Date.now().toString(36) + Math.random().toString(36).slice(2),
    kind,
    amount: Number(form.amount.value),
    date: form.elements.date.value,
    category: form.category.value,
    memo: form.memo.value.trim(),
  }
  const previousBalance = sum(state.entries)
  const firstEntry = !editing && state.entries.length === 0
  const wasEditing = !!editing
  const entries = [...state.entries.filter(item => item.id !== entry.id), entry]
  if (!persist({ ...state, entries }, $('entry-error'))) return
  if (firstEntry) trackOnce('pm_first_entry')
  selected = entry.date
  month = selected.slice(0, 7)
  if (page === 'settings') showProfile()
  page = 'calendar'
  $('editor').close()
  render()
  react(entry, previousBalance, !wasEditing, firstEntry)
  announceUnlock()
  if (!wasEditing) openGame()
}
$('delete').onclick = () => {
  if (!editing || !confirm('この記録をけしますか？')) return
  const entries = state.entries.filter(item => item.id !== editing.id)
  if (!persist({ ...state, entries }, $('entry-error'))) return
  $('editor').close()
  render()
  speak('hinata', '記録、けしといた。')
}
catForm.onsubmit = event => {
  event.preventDefault()
  const label = catForm.label.value.trim()
  const type = catForm.kind.value
  if (!label) return
  const existing = state.categories.find(item => item.kind === type && item.label === label)
  if (label === 'そのほか' || (existing && !existing.archived)) {
    $('category-error').textContent = '同じ名前のカテゴリがあります。'
    return
  }
  const categories = existing
    ? state.categories.map(item => item.id === existing.id ? { ...item, archived: false } : item)
    : [...state.categories, { id: Date.now().toString(36) + Math.random().toString(36).slice(2), kind: type, label }]
  if (!persist({ ...state, categories }, $('category-error'))) return
  catForm.label.value = ''
  renderCategories()
}
$('settings-form').onsubmit = event => {
  event.preventDefault()
  const next = {
    nickname: $('nickname').value.trim(),
    favorite: $('favorite').value,
    goal: Number($('goal-amount').value),
    plan: $('saving-plan').value.trim(),
  }
  try {
    localStorage.setItem(settingsKey, JSON.stringify(next))
  } catch {
    $('settings-error').textContent = 'このブラウザに設定を保存できませんでした。'
    return
  }
  $('settings-error').textContent = ''
  profile = next
  showProfile()
  page = 'calendar'
  render()
  greet()
  announceUnlock()
}
$('cancel').onclick = () => $('editor').close()
$('prev').onclick = () => changeMonth(-1)
$('next').onclick = () => changeMonth(1)
document.querySelectorAll('[data-add]').forEach(button => { button.onclick = () => openEditor(button.dataset.add) })
$('favorite').onchange = event => setFavorite(event.target.value)
// 2026-12-14 ことりさん「曲はロックしとく？目標が達成したらひらく」：2 曲目はちょきんの目標をはじめて達成したらひらく（一度ひらいたらずっと）
const unlockKey = 'snowflakes-pocket-money-unlocked'
let goalUnlocked = false
try { goalUnlocked = localStorage.getItem(unlockKey) === 'goal' } catch {}
let justUnlocked = false
function checkUnlock(balance) {
  if (goalUnlocked || !profile.goal || balance < profile.goal) return
  goalUnlocked = true
  justUnlocked = true
  try { localStorage.setItem(unlockKey, 'goal') } catch {}
}
function announceUnlock() {
  if (!justUnlocked) return
  justUnlocked = false
  speak(favoriteOf(), lines[favoriteOf()].unlock)
}
function updateMusicLock() {
  const track = $('music-track')
  for (const option of track.options) {
    if (option.dataset.lock !== 'goal') continue
    option.disabled = !goalUnlocked
    option.textContent = (goalUnlocked ? '' : '🔒 ') + option.dataset.title
  }
  if (track.selectedOptions[0]?.disabled) { track.selectedIndex = 0; loadMusic() }
  const hint = $('music-lock')
  hint.hidden = goalUnlocked
  hint.textContent = profile.goal
    ? '🔒 ちょきんの目標（' + money(profile.goal) + '）を達成すると、もう1曲ひらくよ。'
    : '🔒 歯車（⚙）でちょきんの目標を決めて達成すると、もう1曲ひらくよ。'
}
const musicTrack = $('music-track')
const musicPlayer = $('music-player')
function loadMusic() {
  $('music-error').hidden = true
  musicPlayer.src = assetUrl(musicTrack.value)
}
musicTrack.onchange = loadMusic
musicPlayer.onerror = () => { $('music-error').hidden = false }
loadMusic()
document.querySelectorAll('[data-page]').forEach(button => {
  button.onclick = () => {
    if (page === 'settings' && button.dataset.page !== 'settings') showProfile()
    page = button.dataset.page
    render()
  }
})
document.querySelectorAll('[data-report]').forEach(button => {
  button.onclick = () => {
    reportKind = button.dataset.report
    document.querySelectorAll('[data-report]').forEach(item => item.setAttribute('aria-pressed', String(item === button)))
    renderReport(monthEntries())
  }
})
window.addEventListener('resize', () => { if (page === 'report') renderTrend(monthEntries()) })
window.addEventListener('storage', event => {
  if (event.key === settingsKey && event.newValue) {
    try { profile = JSON.parse(event.newValue) } catch { return }
    showProfile()
    render()
    greet()
    return
  }
  if (event.key !== storageKey) return
  try { state = event.newValue ? JSON.parse(event.newValue) : initial } catch { return }
  render()
})
showProfile()
greet()
render()
announceUnlock()
function openIcons() {
  page = 'settings'
  render()
  $('icons').open = true
  $('icons').scrollIntoView({ block: 'center' })
}
$('portrait').onclick = openIcons
$('icon-no').onclick = () => $('icon-ask').close()
$('icons').addEventListener('toggle', () => {
  if (!$('icons').open) return
  try { localStorage.setItem(iconSeenKey, String(countIcons())) } catch {}
  showNewIcon()
})
window.addEventListener('pageshow', () => {
  showNewIcon()
  showIcon()
  showIcons()
  if (location.hash === '#icons') {
    history.replaceState(null, '', location.pathname + location.search)
    openIcons()
  }
})
showIcon()
showIcons()
showNewIcon()
// 小銭キャッチ（2026-12-28 ことりさん「記録をつけるとミニゲームができるとか？」「回数はせいげんあり」）
// その日の記録を1つつけるか「きょうはつかっていない」を押すと、その日は5回まで遊べる。何度記録しても回数は増えない
const gameKey = 'snowflakes-coin-catch-day'
const GAME_MAX = 5
function gameDay() {
  try {
    const day = JSON.parse(localStorage.getItem(gameKey))
    return day && day.d === dateKey(new Date()) ? day : null
  } catch { return null }
}
function showGame() {
  const day = gameDay(), left = day ? Math.max(0, GAME_MAX - day.n) : 0
  $('game-hint').hidden = $('game-none').hidden = !!day
  $('game-link').hidden = !day
  $('game-left').textContent = left ? '小銭キャッチ　あと' + left + '回' : '小銭キャッチ　きょうはおしまい'
}
function openGame() {
  if (!gameDay()) try { localStorage.setItem(gameKey, JSON.stringify({ d: dateKey(new Date()), n: 0 })) } catch {}
  addStampDay()
  showGame()
  announceStamps()
}
$('game-none').onclick = () => { markDay(); if (!sayStreak()) sayOne(TALK.praise[favoriteOf()]); openGame(); if (!$('stamp-view').open) $('game-link').focus() }
window.addEventListener('pageshow', showGame)
document.addEventListener('visibilitychange', () => { if (!document.hidden) showGame() })
showGame()
function openStamp([name, words], title) {
  $('stamp-title').textContent = title
  $('stamp-title').hidden = !title
  $('stamp-image').src = assetUrl('game/' + name + '.webp')
  $('stamp-image').alt = words
  const who = stampWho(name), using = who === favoriteOf() && iconOf(who) === name
  $('stamp-who').textContent = who === favoriteOf() ? '' : '推しキャラも' + people[who] + 'に替わります。'
  $('stamp-use').disabled = using
  $('stamp-use').textContent = using ? 'いまのおさいふの顔です' : 'おさいふの顔にする'
  $('stamp-use').onclick = () => {
    $('stamp-view').close()
    chooseIcon(who, name)
    showStamps()
    closeIcons()
  }
  if (!$('stamp-view').open) $('stamp-view').showModal()
}
function showStamps() {
  const owned = ownedStamps(), names = owned.map(item => item[0])
  const icons = plainIcons(), found = Object.keys(SECRET_STAMPS).filter(who => readKey('snowflakes-coin-catch-icons')[who]?.[3]).length
  const now = new Date(), days = stampDays(), week = weekOf(dateKey(now)), need = WEEK_DAYS - days.filter(day => weekOf(day) === week).length
  const left = 7 - (now.getDay() + 6) % 7 - (days.includes(dateKey(now)) ? 1 : 0) // 今週、これから記録できる日
  const guide = owned.length >= STAMPS.length + found ? '' : need <= 0 ? '今週のスタンプはもらいました。' : need > left ? 'つぎは月曜日から数えます。' : '今週のスタンプまで、あと' + need + '日です。'
  $('stamp-next').textContent = stampsOpen() ? '1週間に3日記録すると、スタンプが1枚もらえます。' + (guide && '\n' + guide) : 'アイコンが9つそろうと、スタンプを集められます。いまは' + icons + 'つです。'
  // シークレットの 3 枚も、はじめから影で出す（ことりさん「シークレットもかげだそうか」）
  $('stamp-list').replaceChildren(...[...STAMPS, ...Object.values(SECRET_STAMPS)].map((item, i) => {
    const button = document.createElement('button'), image = document.createElement('img'), ok = names.includes(item[0])
    button.type = 'button'
    button.disabled = !ok
    button.setAttribute('aria-label', ok ? item[1] : (i < STAMPS.length ? 'スタンプ ' + (i + 1) : 'シークレットのスタンプ') + '（まだもらっていません）')
    button.setAttribute('aria-pressed', String(ok && stampWho(item[0]) === favoriteOf() && iconOf(favoriteOf()) === item[0]))
    image.src = assetUrl('game/' + item[0] + '.webp')
    image.alt = ''
    button.append(image)
    button.onclick = () => openStamp(item, '')
    return button
  }))
}
// 新しいスタンプは、もらったときに 1 回だけ大きく見せる
function announceStamps() {
  showStamps()
  const saved = readStamps(), owned = ownedStamps(), fresh = owned.filter(item => !saved.seen.includes(item[0]))
  if (!fresh.length || document.querySelector('dialog[open]')) return
  writeStamps({ ...saved, seen: owned.map(item => item[0]) })
  openStamp(fresh[fresh.length - 1], fresh.length > 1 ? 'スタンプが' + fresh.length + '枚入りました！' : 'スタンプをもらいました！')
}
$('stamp-close').onclick = () => $('stamp-view').close()
window.addEventListener('pageshow', announceStamps)
