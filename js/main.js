// Điền địa chỉ liên hệ ở đây. Để trống thì nút vẫn hiện nhưng chưa bấm được.
const CONTACT = {
  email: '',
  linkedin: 'https://linkedin.com/in/hogggtamm/',
  instagram: '',
}

const HERO_TITLES = {
  vi: [
    'Ý tưởng của bạn giải quyết chuyện gì, cho ai?',
    'Mình gỡ rối vấn đề trước, rồi mới vẽ giao diện',
    'Ra mắt rồi, mình vẫn xem mọi người dùng ra sao',
  ],
  en: [
    'What does your idea solve, and who is it for?',
    'I untangle the problem first, then draw the interface',
    'After launch, I keep learning from how people use it',
  ],
}

// Chữ tiếng Anh lấy thẳng từ index.html.
const VI = {
  about: 'Giới thiệu',
  projects: 'Dự án',
  blog: 'Blog',
  contact: 'Liên hệ',
  resume: 'Lý lịch',
  emailMe: 'Gửi email cho mình',
  heroDesc: 'Mình là Hồng Tâm, Product Designer. Đây là cách mình nghĩ trước, trong và sau mỗi bản thiết kế.',
  aboutTitle: 'Mình học phần mềm, rồi chọn thiết kế',
  aboutIntro: 'Mình học Kỹ thuật phần mềm tại HUFLIT và làm thiết kế từ năm 2021.',
  aboutExperience: 'Mình từng làm luồng thanh toán, nền tảng tuyển dụng và hệ thống nhân sự.',
  aboutNow: 'Hiện ở OceanLabs, mình giúp người không biết dựng phim làm video bằng AI.',
  certificates: 'Học vấn & Chứng chỉ',
  journeyTitle: 'Hành trình của mình',
  journeyDesc: 'Mỗi chặng cho mình một cách nhìn mới về thiết kế.',
  stage1Role: 'Bắt đầu với thiết kế',
  stage1Desc: 'Thiết kế luồng thanh toán BuyMed để người dùng yên tâm trả tiền.',
  stage2Role: 'Đi sâu vào sản phẩm',
  stage2Desc: 'Khảo sát 10 lập trình viên để chọn bố cục cho nền tảng tuyển dụng.',
  stage3Role: 'Dẫn dắt đội nhóm',
  stage3Desc: 'Đặt quy tắc thiết kế và duyệt từng module cho đội có tối đa 5 designer.',
  stage4Role: 'Bước vào mảng AI',
  stage4Desc: 'Thiết kế công cụ làm video AI, từ lúc nhập ý tưởng đến khi báo lỗi.',
  workTitle: 'Cách mình làm việc',
  workDesc: 'Ba nguyên tắc mình theo, kèm ví dụ từ dự án thật.',
  rule1Title: 'Hỏi lại những luồng tốn công',
  rule1Desc: 'Phiếu lương Paydaes bớt 40% số bước sau khi mình thuyết phục khách đổi kéo thả sang chọn nhiều.',
  rule2Title: 'Chứng minh bằng con số',
  rule2Desc: 'Số liệu giúp mình chốt thiết kế. Ở phần phiếu lương, số request giảm từ 5 xuống còn 1.',
  rule3Title: 'Giữ hệ thống nhất quán',
  rule3Desc: 'Sửa một chỗ trong design system là cả 124 module cùng cập nhật.',
  footerTitle: 'Ngồi xuống, kể mình nghe ý tưởng của bạn',
  footerDesc: 'Mình sẽ bắt đầu bằng câu hỏi: nó giải quyết chuyện gì, và cho ai?',
  pages: 'Trang',
  social: 'Mạng xã hội',
  copyright: '© 2026 TM Studio. Thiết kế và xây dựng bởi mình.',
  backToTop: 'Lên đầu trang',
}

// Chữ trong tooltip của con trỏ, nối với index.html bằng data-tip.
const TIPS = {
  en: {
    soon: 'Coming soon',
    home: 'Go to home page',
    here: 'You are here',
    contact: 'See contact info',
    email: 'Write me an email',
    linkedin: 'Open LinkedIn',
    instagram: 'Open Instagram',
    english: 'Read in English',
    vietnamese: 'Đọc tiếng Việt',
    menu: 'Open or close menu',
    top: 'Back to top',
    huflit: 'Software Engineering, HUFLIT',
    colorme: 'ColorME',
    coursera: 'Coursera',
  },
  vi: {
    soon: 'Sắp có',
    home: 'Về trang chủ',
    here: 'Bạn đang ở đây',
    contact: 'Xem cách liên hệ',
    email: 'Viết email cho mình',
    linkedin: 'Mở LinkedIn',
    instagram: 'Mở Instagram',
    english: 'Read in English',
    vietnamese: 'Đọc tiếng Việt',
    menu: 'Mở hoặc đóng menu',
    top: 'Lên đầu trang',
    huflit: 'Kỹ thuật phần mềm, HUFLIT',
    colorme: 'ColorME',
    coursera: 'Coursera',
  },
}

const REVEAL_MS = 1200
const TITLE_MS = 4000
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const all = (selector) => [...document.querySelectorAll(selector)]

/** Hiện chữ dần từng ký tự, từ trái sang phải. */
function reveal(el, text) {
  const chars = [...text.normalize('NFC')]
  const spoken = document.createElement('span')
  spoken.className = 'visually-hidden'
  spoken.textContent = text
  const shown = document.createElement('span')
  shown.className = 'reveal'
  shown.ariaHidden = 'true'
  chars.forEach((char, i) => {
    const span = document.createElement('span')
    span.textContent = char
    span.style.animationDelay = `${Math.round((i * REVEAL_MS) / chars.length)}ms`
    shown.append(span)
  })
  el.replaceChildren(spoken, shown)
}

/* ---------- Tiêu đề hero ---------- */
const heroTitle = document.getElementById('hero-title')
let titleTimer

function startHero(lang) {
  clearInterval(titleTimer)
  const titles = HERO_TITLES[lang]
  // Mọi tiêu đề nằm chung một ô, câu dài nhất giữ chiều cao nên trang không bị nhảy.
  const sizers = titles.map((title) => {
    const span = document.createElement('span')
    span.className = 'hero__sizer'
    span.ariaHidden = 'true'
    span.textContent = title
    return span
  })
  const current = document.createElement('span')
  heroTitle.replaceChildren(...sizers, current)
  let index = 0
  reveal(current, titles[0])
  if (calm) return
  titleTimer = setInterval(() => {
    index = (index + 1) % titles.length
    reveal(current, titles[index])
  }, TITLE_MS)
}

/* ---------- Tooltip của con trỏ ---------- */
const tip = document.createElement('div')
tip.className = 'cursor-tip'
tip.ariaHidden = 'true'
document.body.append(tip)

function hideTip() {
  tip.classList.remove('is-shown')
}

/** Đặt tooltip dưới bàn tay; sát mép màn hình thì đẩy vào trong hoặc lật lên trên. */
function showTip(action, x, y) {
  tip.textContent = TIPS[document.documentElement.lang][action.dataset.tip]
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

/* ---------- Ngôn ngữ ---------- */
const EN = {}
for (const el of all('[data-i18n]')) EN[el.dataset.i18n] = el.textContent
for (const el of all('[data-i18n-label]')) EN[el.dataset.i18nLabel] = el.ariaLabel

function setLang(lang) {
  const strings = lang === 'en' ? EN : VI
  document.documentElement.lang = lang
  for (const el of all('[data-i18n]')) {
    const text = strings[el.dataset.i18n]
    if ('reveal' in el.dataset) reveal(el, text)
    else el.textContent = text
  }
  for (const el of all('[data-i18n-label]')) el.ariaLabel = strings[el.dataset.i18nLabel]
  for (const el of all('[aria-disabled]')) el.ariaDescription = TIPS[lang].soon
  for (const button of all('[data-lang]')) button.ariaPressed = String(button.dataset.lang === lang)
  startHero(lang)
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

setLang(savedLang())
