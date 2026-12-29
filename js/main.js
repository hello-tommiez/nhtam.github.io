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

// Chữ tiếng Việt lấy thẳng từ index.html.
const EN = {
  about: 'About',
  projects: 'Projects',
  blog: 'Blogs',
  contact: 'Contact',
  resume: 'Resume',
  emailMe: 'Email me',
  heroDesc: 'I’m Tommiez, a Product Designer. This is how I think before, during and after every design.',
  aboutTitle: 'I studied software, then chose design',
  aboutIntro: 'I studied Software Engineering at HUFLIT and have been designing since 2021.',
  aboutExperience: 'I’ve designed a payment flow, a hiring platform and an HR system.',
  aboutNow: 'Now at OceanLabs, I help people with no editing skills make videos with AI.',
  certificates: 'Education & Certificates',
  journeyTitle: 'My design journey',
  journeyDesc: 'Each stage gave me a new way of looking at design.',
  stage1Role: 'Starting in design',
  stage1Desc: 'Designed BuyMed’s payment flow so people feel safe when they pay.',
  stage2Role: 'Deeper into product',
  stage2Desc: 'Asked 10 developers how they work, then set the hiring platform’s layout.',
  stage3Role: 'Leading a team',
  stage3Desc: 'Set design rules and reviewed every module for a team of up to 5 designers.',
  stage4Role: 'Stepping into AI',
  stage4Desc: 'Designing an AI video tool, from the first idea to the error messages.',
  workTitle: 'How I work',
  workDesc: 'Three rules I follow, with examples from real work.',
  rule1Title: 'Challenge tedious flows',
  rule1Desc: 'Paydaes payslips take 40% fewer steps since I got the client to swap drag-and-drop for multi-select.',
  rule2Title: 'Back it with numbers',
  rule2Desc: 'Numbers help me settle design choices. On payslips, requests dropped from 5 to just 1.',
  rule3Title: 'Keep systems consistent',
  rule3Desc: 'One change in the design system updates all 124 modules at once.',
  footerTitle: 'Sit down and tell me about your idea',
  footerDesc: 'I’ll start with a question: what does it solve, and who is it for?',
  pages: 'Pages',
  social: 'Socials',
  copyright: '© 2026 TM Studio. Designed and built by me.',
  backToTop: 'Back to top',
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

/* ---------- Ngôn ngữ ---------- */
const VI = {}
for (const el of all('[data-i18n]')) VI[el.dataset.i18n] = el.textContent
for (const el of all('[data-i18n-label]')) VI[el.dataset.i18nLabel] = el.ariaLabel

function setLang(lang) {
  const strings = lang === 'en' ? EN : VI
  document.documentElement.lang = lang
  for (const el of all('[data-i18n]')) {
    const text = strings[el.dataset.i18n]
    if ('reveal' in el.dataset) reveal(el, text)
    else el.textContent = text
  }
  for (const el of all('[data-i18n-label]')) el.ariaLabel = strings[el.dataset.i18nLabel]
  for (const el of all('[aria-disabled]')) el.title = lang === 'en' ? 'Coming soon' : 'Sắp có'
  for (const button of all('[data-lang]')) button.ariaPressed = String(button.dataset.lang === lang)
  startHero(lang)
}

function savedLang() {
  try {
    return localStorage.getItem('lang') === 'en' ? 'en' : 'vi'
  } catch {
    return 'vi'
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
