const $ = id => document.getElementById(id)
const assetUrl = path => globalThis.pocketMoneyAssets?.[path] || path
const money = value => (Object.is(value, -0) ? 0 : value).toLocaleString('ja-JP') + '円'
const pad = value => String(value).padStart(2, '0')
const dateKey = value => value.getFullYear() + '-' + pad(value.getMonth() + 1) + '-' + pad(value.getDate())
const today = dateKey(new Date())
const storageKey = 'snowflakes-pocket-money-v1'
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
function showFavorite(person) {
  const favorite = Object.hasOwn(people, person) ? person : 'hinata'
  document.documentElement.dataset.theme = favorite
  $('portrait').dataset.character = favorite
  $('favorite-image').src = assetUrl('face_' + favorite + '.webp')
  $('favorite-image').alt = people[favorite]
}
function showProfile() {
  showFavorite(profile.favorite)
  $('favorite').value = $('portrait').dataset.character
  $('nickname').value = profile.nickname
  $('goal-amount').value = profile.goal || ''
  $('saving-plan').value = profile.plan
}
function greet() {
  const favorite = Object.hasOwn(people, profile.favorite) ? profile.favorite : 'hinata'
  const message = profile.goal && !profile.plan
    ? '目標まで、どんなことができそう？'
    : 'おこづかい、いっしょに記録しよう。'
  speak(favorite, message)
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
function speak(person, text) {
  $('speaker').textContent = people[person]
  $('speaker-image').src = assetUrl('chibi_' + person + '.webp')
  $('speech').textContent = profile.nickname ? profile.nickname + '、' + text : text
}
function react(entry, previousBalance) {
  const entries = state.entries.filter(item => item.date.startsWith(entry.date.slice(0, 7) + '-'))
  const income = sum(entries.filter(item => item.kind === 'in'))
  const spending = -sum(entries.filter(item => item.kind === 'out'))
  const balance = sum(state.entries)
  if (entry.kind === 'in' && profile.goal && previousBalance < profile.goal && balance >= profile.goal) {
    speak($('portrait').dataset.character, 'ちょきんの目標、達成だね！')
  } else if (entry.kind === 'in' && balance >= 1000 && Math.floor(balance / 1000) > Math.floor(previousBalance / 1000)) {
    speak('hayate', 'ちょきん、だいぶたまったな！ ' + money(balance) + 'だ！')
  } else if (entry.kind === 'out' && income > 0 && spending > income) {
    speak('kouta', '今月、使いすぎてない？ まとめを見てみよう。')
  } else if (entry.kind === 'out' && balance < 0) {
    speak('kouta', 'おさいふがマイナスだ。いっしょに確認しよう。')
  } else if (entry.kind === 'in') {
    speak('hinata', 'おこづかいが増えたね。何に使おうか？')
  } else {
    speak('hayate', 'つかったお金、ちゃんと書けたな！')
  }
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
function renderReport(entries) {
  renderTrend(entries)
  const byCategory = new Map()
  for (const entry of entries.filter(item => item.kind === reportKind)) {
    const name = categoryName(entry)
    byCategory.set(name, (byCategory.get(name) || 0) + entry.amount)
  }
  const total = [...byCategory.values()].reduce((sum, value) => sum + value, 0)
  const rows = [...byCategory].sort((a, b) => b[1] - a[1]).flatMap(([name, value]) => {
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
  $('settings').hidden = page !== 'settings'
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
  if (page === 'report') renderReport(entries)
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
  const entries = [...state.entries.filter(item => item.id !== entry.id), entry]
  if (!persist({ ...state, entries }, $('entry-error'))) return
  selected = entry.date
  month = selected.slice(0, 7)
  if (page === 'settings') showProfile()
  page = 'calendar'
  $('editor').close()
  render()
  react(entry, previousBalance)
  announceUnlock()
}
$('delete').onclick = () => {
  if (!editing || !confirm('この記録をけしますか？')) return
  const entries = state.entries.filter(item => item.id !== editing.id)
  if (!persist({ ...state, entries }, $('entry-error'))) return
  $('editor').close()
  render()
  speak('hinata', '記録をけしたよ。')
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
$('favorite').onchange = event => showFavorite(event.target.value)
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
  speak($('portrait').dataset.character, 'ちょきんの目標、達成だね！「その時のために」がきけるようになったよ♪')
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
