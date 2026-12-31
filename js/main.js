// Điền địa chỉ liên hệ ở đây. Để trống thì nút vẫn hiện nhưng chưa bấm được.
const CONTACT = {
  email: '',
  linkedin: 'https://linkedin.com/in/hogggtamm/',
  instagram: '',
}

// Chữ của menu và footer. Bản tiếng Anh lấy thẳng từ index.html.
// Nội dung 4 phần chính nằm trong content/saved.js (CMS lưu) hoặc content/about.js (bản gốc).
const VI = {
  about: 'Giới thiệu',
  projects: 'Dự án',
  blog: 'Blog',
  contact: 'Liên hệ',
  resume: 'Lý lịch',
  emailMe: 'Gửi email cho mình',
  footerTitle: 'Ngồi xuống, kể mình nghe ý tưởng của bạn',
  footerDesc: 'Mình sẽ bắt đầu bằng câu hỏi: nó giải quyết chuyện gì, và cho ai?',
  pages: 'Trang',
  social: 'Mạng xã hội',
  copyright: '© 2026 TM Studio. Thiết kế và xây dựng bởi mình.',
  backToTop: 'Lên đầu trang',
}

const REVEAL_MS = 1200
const TITLE_MS = 4000
// CMS mở trang này với ?preview để xem thử từng phần, không chạy hiệu ứng.
const preview = new URLSearchParams(location.search).has('preview')
const calm = preview || matchMedia('(prefers-reduced-motion: reduce)').matches
const all = (selector) => [...document.querySelectorAll(selector)]

/** Bỏ qua khác biệt chữ hoa, kiểu dấu nháy và khoảng trắng khi tìm cụm Highlight. Giữ nguyên số ký tự. Giống js/cms.js. */
const plain = (text) => text.normalize('NFC').replace(/[‘’]/g, "'").replace(/\s/g, ' ').toLowerCase()

/** Hiện chữ dần từng ký tự, từ trái sang phải. Cụm `mark` trong câu được gạch chân bằng nét cọ. */
function reveal(el, text, mark = '') {
  text = text.normalize('NFC')
  mark = mark.normalize('NFC').trim()
  const chars = [...text]
  const at = mark ? plain(text).indexOf(plain(mark)) : -1
  const from = at < 0 ? -1 : [...text.slice(0, at)].length
  const to = from + [...mark].length
  const spoken = document.createElement('span')
  spoken.className = 'visually-hidden'
  spoken.textContent = text
  const shown = document.createElement('span')
  shown.className = 'reveal'
  shown.ariaHidden = 'true'
  const marked = document.createElement('span')
  marked.className = 'brushed'
  marked.style.animationDelay = `${Math.round((to * REVEAL_MS) / chars.length)}ms`
  chars.forEach((char, i) => {
    const span = document.createElement('span')
    span.textContent = char
    span.style.animationDelay = `${Math.round((i * REVEAL_MS) / chars.length)}ms`
    if (at < 0 || i < from || i >= to) return shown.append(span)
    if (i === from) shown.append(marked)
    marked.append(span)
  })
  el.replaceChildren(spoken, shown)
}

/* ---------- Tiêu đề hero ---------- */
const heroTitle = document.getElementById('hero-title')
let titleTimer

function startHero(lang, index = 0) {
  clearInterval(titleTimer)
  // Nội dung lưu trước khi có ô Highlight thì mỗi tiêu đề chỉ là một câu { vi, en }.
  const titles = content.hero.titles.map((title) => ({ text: (title.text ?? title)[lang], mark: title.highlight?.[lang] })).filter(({ text }) => text)
  if (!titles.length) return heroTitle.replaceChildren()
  // Mọi tiêu đề nằm chung một ô, câu dài nhất giữ chiều cao nên trang không bị nhảy.
  const sizers = titles.map(({ text }) => {
    const span = document.createElement('span')
    span.className = 'hero__sizer'
    span.ariaHidden = 'true'
    span.textContent = text
    return span
  })
  const current = document.createElement('span')
  heroTitle.replaceChildren(...sizers, current)
  const show = () => reveal(current, titles[index].text, titles[index].mark)
  index = Math.min(index, titles.length - 1)
  show()
  if (calm || titles.length === 1) return
  titleTimer = setInterval(() => {
    index = (index + 1) % titles.length
    show()
  }, TITLE_MS)
}

/* ---------- Tooltip của con trỏ ---------- */
const tip = document.createElement('div')
tip.className = 'cursor-tip'
tip.ariaHidden = 'true'
document.body.append(tip)
let { tips } = CURSOR

function hideTip() {
  tip.classList.remove('is-shown')
}

/** Đặt tooltip dưới bàn tay; sát mép màn hình thì đẩy vào trong hoặc lật lên trên. */
function showTip(action, x, y) {
  const { lang } = document.documentElement
  tip.textContent = action.dataset[`tip${lang === 'vi' ? 'Vi' : 'En'}`] ?? tips[action.dataset.tip][lang]
  if (!tip.textContent) return hideTip()
  const left = Math.max(8, Math.min(x - 12, document.documentElement.clientWidth - tip.offsetWidth - 8))
  const below = y + 33
  const top = below + tip.offsetHeight + 8 > innerHeight ? y - tip.offsetHeight - 11 : below
  tip.style.translate = `${left}px ${top}px`
  tip.classList.add('is-shown')
}

document.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return
  const action = event.target.closest('[data-tip]')
  if (action) showTip(action, event.clientX, event.clientY)
  else hideTip()
})
// Đi bằng phím Tab cũng thấy tooltip, nằm ngay dưới nút đang chọn.
document.addEventListener('focusin', (event) => {
  const action = event.target.closest('[data-tip]')
  if (!action?.matches(':focus-visible')) return hideTip()
  const box = action.getBoundingClientRect()
  showTip(action, box.left + 12, box.bottom - 23)
})
document.addEventListener('focusout', hideTip)
document.addEventListener('scroll', hideTip, { passive: true })
document.documentElement.addEventListener('pointerleave', hideTip)

/* ---------- Nhân vật nhìn theo chuột ---------- */
const desk = document.querySelector('.hero__desk')
// x, y chạy từ -1 đến 1: trái/phải, trên/dưới. Phần càng gần mặt trước càng đi xa.
const MOVES = {
  head: (x, y) => `translate(${x * 3} ${y * 2}) rotate(${x * 4} 708 485)`,
  ears: (x, y) => `translate(${x * -2} ${y * -1.5})`,
  hair: (x, y) => `translate(${x * 1.5} ${y})`,
  face: (x, y) => `translate(${x * 5} ${y * 4})`,
  pupils: (x, y) => `translate(${x * 3.5} ${y * 4})`,
  'arm-left': (x, y) => `rotate(${x * 1.2 + y * 0.8} 618 520)`,
  'arm-right': (x, y) => `rotate(${x * 1.5 - y} 825 640)`,
}
const parts = [...desk.querySelectorAll('[data-move]')]
const gaze = { x: 0, y: 0, toX: 0, toY: 0, frame: 0 }

function moveCharacter() {
  gaze.x += (gaze.toX - gaze.x) * 0.12
  gaze.y += (gaze.toY - gaze.y) * 0.12
  const settled = Math.abs(gaze.toX - gaze.x) + Math.abs(gaze.toY - gaze.y) < 0.002
  if (settled) Object.assign(gaze, { x: gaze.toX, y: gaze.toY })
  for (const part of parts) part.setAttribute('transform', MOVES[part.dataset.move](gaze.x, gaze.y))
  gaze.frame = settled ? 0 : requestAnimationFrame(moveCharacter)
}

function lookAt(x, y) {
  gaze.toX = Math.max(-1, Math.min(1, x))
  gaze.toY = Math.max(-1, Math.min(1, y))
  gaze.frame ||= requestAnimationFrame(moveCharacter)
}

if (!calm) {
  document.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return
    const box = desk.getBoundingClientRect()
    if (box.bottom < 0) return
    // Mắt nằm ở khoảng 48.5% chiều ngang, 24% chiều cao của hình.
    lookAt(
      (event.clientX - box.left - box.width * 0.485) / (innerWidth * 0.4),
      (event.clientY - box.top - box.height * 0.24) / (innerHeight * 0.4),
    )
  })
  document.documentElement.addEventListener('pointerleave', () => lookAt(0, 0))
}

/* ---------- Hành trình: chạy một lần từ trái sang phải rồi dừng ---------- */
const stages = document.querySelector('.journey ol')
if (!calm) {
  stages.classList.add('is-waiting')
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      stages.classList.replace('is-waiting', 'is-running')
      seen.disconnect()
    },
    { rootMargin: '0px 0px -30% 0px' },
  )
  seen.observe(stages)
}

/* ---------- Nội dung từ CMS ---------- */
let content

function make(tag, className, text) {
  const el = document.createElement(tag)
  if (className) el.className = className
  if (text) el.textContent = text
  return el
}

/** Chỉ nhận link web, email, hoặc đường dẫn trong trang. "/projects" tính từ thư mục của trang này. */
function safeLink(link) {
  link = link.trim()
  if (/^(https?:|mailto:)/i.test(link)) return link
  if (/^[a-z][a-z\d+.-]*:|^[/\\]{2}/i.test(link)) return ''
  return link.replace(/^\//, './')
}

const ACTION_TIPS = { laptop: 'projects', paper: 'resume', cup: 'contact' }

/** Nút chưa có link thì hiện "Sắp có" và chưa bấm được. */
function renderAction(el, lang) {
  const { label, link } = content.hero.actions[el.dataset.action]
  const href = safeLink(link)
  el.firstElementChild.textContent = label[lang]
  el.hidden = !label[lang]
  el.dataset.tip = href ? ACTION_TIPS[el.dataset.action] : 'soon'
  if (href) {
    el.href = href
    el.ariaDisabled = null
    el.ariaDescription = null
  } else {
    el.removeAttribute('href')
    el.ariaDisabled = 'true'
  }
}

function badge({ id, alt, tip: name }) {
  const item = make('li')
  Object.assign(item.dataset, { tip: 'badge', tipVi: name.vi, tipEn: name.en })
  const img = make('img')
  img.src = `assets/illustrations/medal-${id}.svg`
  img.alt = alt
  item.append(img)
  return item
}

function stage({ role, start, company, desc }, i, { lang, current, count }) {
  const item = make('li', 'stage')
  item.classList.toggle('stage--current', i === current)
  item.classList.toggle('stage--last', i === count - 1)
  item.style.setProperty('--at', i)
  const time = make('time', '', start.split('-').reverse().join(' / '))
  time.dateTime = start
  item.append(time, make('div', 'stage__track'), make('h3', '', role[lang]), make('p', 'stage__company', company), make('p', '', desc[lang]))
  return item
}

function rule({ title, desc }, lang) {
  const item = make('li')
  item.append(make('h3', '', title[lang]), make('p', '', desc[lang]))
  return item
}

function renderContent(lang) {
  const cursor = fillCursor(content.cursor)
  tips = cursor.tips
  setCursors(document.documentElement, cursor, (image) => new URL(image, document.baseURI).href)

  for (const el of all('[data-text]')) {
    const [section, key] = el.dataset.text.split('.')
    const text = content[section][key][lang]
    el.hidden = !text
    if ('reveal' in el.dataset) reveal(el, text, content.about.highlight[lang])
    else el.textContent = text
  }
  for (const el of all('[data-action]')) renderAction(el, lang)

  // Ảnh tải lên từ CMS (data: là bản đang xem thử), không có thì dùng ảnh gốc.
  const photo = content.about.portrait
  const portrait = document.querySelector('.portrait__frame img')
  const source = /^(assets\/uploads\/|data:)/.test(photo) ? photo : 'assets/illustrations/portrait.jpg'
  if (portrait.getAttribute('src') !== source) portrait.src = source

  const badges = content.about.certificates.filter((item) => item.show)
  document.querySelector('.about__badges').replaceChildren(...badges.map(badge))
  if (!badges.length) document.querySelector('[data-text="about.certTitle"]').hidden = true

  // Mục mới chưa duyệt thì chưa có tên, nên chưa hiện trên website.
  const shown = content.journey.stages.filter((item) => item.role[lang]).sort((a, b) => a.start.localeCompare(b.start))
  const current = shown.findLastIndex((item) => item.current)
  stages.replaceChildren(...shown.map((item, i) => stage(item, i, { lang, current, count: shown.length })))

  const rules = content.guidelines.rules.filter((item) => item.title[lang])
  document.querySelector('.guidelines ul').replaceChildren(...rules.map((item) => rule(item, lang)))
}

/** CMS gọi hàm này để vẽ bản đang sửa. */
function previewAbout(draft, { lang, section, title }) {
  content = draft
  document.documentElement.dataset.preview = section
  setLang(lang, title)
}

/* ---------- Ngôn ngữ ---------- */
const EN = {}
for (const el of all('[data-i18n]')) EN[el.dataset.i18n] = el.textContent
for (const el of all('[data-i18n-label]')) EN[el.dataset.i18nLabel] = el.ariaLabel

function setLang(lang, title) {
  const strings = lang === 'en' ? EN : VI
  document.documentElement.lang = lang
  for (const el of all('[data-i18n]')) {
    el.textContent = strings[el.dataset.i18n]
  }
  for (const el of all('[data-i18n-label]')) el.ariaLabel = strings[el.dataset.i18nLabel]
  renderContent(lang)
  for (const el of all('[aria-disabled]')) el.ariaDescription = tips.soon[lang]
  for (const button of all('[data-lang]')) button.ariaPressed = String(button.dataset.lang === lang)
  startHero(lang, title)
  hideTip()
}

function savedLang() {
  try {
    return localStorage.getItem('lang') === 'vi' ? 'vi' : 'en'
  } catch {
    return 'en'
  }
}

for (const button of all('[data-lang]')) {
  button.addEventListener('click', () => {
    setLang(button.dataset.lang)
    try {
      localStorage.setItem('lang', button.dataset.lang)
    } catch {
      // Trình duyệt chặn lưu trữ: trang vẫn chạy, chỉ không nhớ ngôn ngữ.
    }
  })
}

/* ---------- Liên hệ ---------- */
for (const link of all('[data-contact]')) {
  const kind = link.dataset.contact
  const value = CONTACT[kind]
  if (!value) {
    link.ariaDisabled = 'true'
    link.dataset.tip = 'soon'
  } else if (kind === 'email') {
    link.href = `mailto:${value}`
  } else {
    link.href = value
    link.target = '_blank'
    link.rel = 'noreferrer'
  }
}

/* ---------- Menu mobile, nút lên đầu trang ---------- */
const navbar = document.querySelector('.navbar')
const toggle = document.querySelector('.navbar__toggle')

function setMenu(open) {
  navbar.toggleAttribute('data-open', open)
  toggle.ariaExpanded = String(open)
}
toggle.addEventListener('click', () => setMenu(!navbar.hasAttribute('data-open')))
navbar.addEventListener('keydown', (event) => event.key === 'Escape' && setMenu(false))
for (const link of all('.navbar__menu a')) link.addEventListener('click', () => setMenu(false))

document.getElementById('back-to-top').addEventListener('click', () => {
  scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
})

aboutReady.then(() => {
  content ??= window.ABOUT
  // Không tải được nội dung: giữ chữ tiếng Anh có sẵn trong index.html, ẩn nút đổi ngôn ngữ.
  if (!content) document.querySelector('.segmented').hidden = true
  else if (!preview) setLang(savedLang())
})
