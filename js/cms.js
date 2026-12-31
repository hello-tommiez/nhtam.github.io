// CMS của website: trang About và Site settings. Bản tiếng Việt là bản gốc; bản tiếng Anh do máy dịch nháp và chỉ lên website sau khi duyệt.
const $ = (id) => document.getElementById(id)

/** Tạo phần tử: h('p', { className: 'note' }, 'chữ', phần tử con…) */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value)
    else if (key in el) el[key] = value
    else el.setAttribute(key, value)
  }
  el.append(...children.filter((child) => child != null))
  return el
}
const icon = (name) => h('span', { className: `icon icon--${name}`, ariaHidden: 'true' })

/* ---------- Dữ liệu ---------- */
// Một câu đang sửa: { live: bản trên website, vi, en, state, suggestion }
// state: empty · translating · pending · approved · error
const isText = (value) => typeof value?.vi === 'string' && typeof value?.en === 'string'
const newText = () => openText({ vi: '', en: '' })

function openText({ vi, en, draft }) {
  const text = { live: { vi, en }, vi, en, state: 'approved', suggestion: '', run: 0, ...draft }
  if (draft) text.state = 'pending'
  else settle(text)
  return text
}

/** Câu trống, hoặc giống hệt bản trên website, thì không cần duyệt. */
function settle(text) {
  const same = text.vi === text.live.vi && text.en === text.live.en
  text.state = !text.vi && !text.en ? 'empty' : same ? 'approved' : 'pending'
}

function mapTexts(value, test, change) {
  if (test(value)) return change(value)
  if (Array.isArray(value)) return value.map((item) => mapTexts(item, test, change))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapTexts(item, test, change)]))
  }
  return value
}
const isOpen = (value) => isText(value?.live)
const needsReview = (text) => text.state !== 'approved' && text.state !== 'empty'

const toEdit = (content) => mapTexts(content, isText, openText)
const toPreview = (edit) => mapTexts(edit, isOpen, ({ vi, en }) => ({ vi, en }))
const toSave = (edit) =>
  mapTexts(edit, isOpen, (text) =>
    needsReview(text) ? { ...text.live, draft: { vi: text.vi, en: text.en } } : { vi: text.vi, en: text.en },
  )

let repo
let edit
let savedJson
let tab = 'hero'
let titleShown = 0
let tipShown = 'projects'
const opened = new WeakSet() // các mục đang mở trong Journey và Guidelines
const views = new WeakMap() // câu → hàm vẽ lại trạng thái của câu đó

const imageUrl = (image) => new URL(`../${image}`, location.href).href

/* ---------- Ảnh đại diện ---------- */
const UPLOADS = 'assets/uploads/' // cùng tên thư mục với js/main.js
const DEFAULT_PHOTO = 'assets/illustrations/portrait.jpg'
const photos = new Map() // đường dẫn → ảnh vừa chọn (data URL), vì website cần 1–2 phút mới có file
const uploaded = new Set() // ảnh đã ghi lên GitHub
const isCustomPhoto = (path) => Boolean(path?.startsWith(UPLOADS))

/** Cắt giữa và thu về 896 × 1120 (gấp đôi khung 448 × 560), để file nhẹ. */
async function readPhoto(file) {
  if (!file.type.startsWith('image/')) throw new Error('Hãy chọn một file ảnh.')
  if (file.size > 10 * 1024 * 1024) throw new Error('Ảnh lớn hơn 10 MB. Hãy chọn ảnh nhỏ hơn.')
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Không đọc được ảnh này. Hãy dùng JPG, PNG hoặc WebP.')
  })
  const canvas = h('canvas', { width: 896, height: 1120 })
  const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height)
  const [width, height] = [bitmap.width * scale, bitmap.height * scale]
  const context = canvas.getContext('2d')
  context.fillStyle = '#ffffff' // JPEG không có nền trong suốt
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
  return canvas.toDataURL('image/jpeg', 0.86)
}

const isDirty = () => edit && JSON.stringify(toSave(edit)) !== savedJson

/* ---------- Danh sách câu trong từng tab ---------- */
const stageName = ({ role }) => role.en || role.vi || 'New journey'
const ruleName = ({ title }) => title.en || title.vi || 'New guideline'

// Tooltip nằm ở đâu trên website. Tên khóa khớp với CURSOR.tips trong js/cursor.js.
const TIP_GROUPS = [
  { name: 'Hero', tips: { projects: 'Laptop', resume: 'Paper', contact: 'Cup' } },
  { name: 'Navigation', tips: { home: 'Logo', here: 'Current page', english: 'EN button', vietnamese: 'VN button', menu: 'Menu button' } },
  { name: 'Footer', tips: { email: 'Email', linkedin: 'LinkedIn', instagram: 'Instagram', top: 'Back to top' } },
  { name: 'Coming soon', tips: { soon: 'Links not ready yet' } },
]

const TABS = {
  hero: {
    label: 'Hero',
    heading: 'Hero',
    texts: ({ hero }) => [
      ...hero.titles.flatMap(({ text, highlight }, i) => [
        { name: `Title ${i + 1}`, text },
        { name: `Highlight ${i + 1}`, text: highlight },
      ]),
      { name: 'Description', text: hero.desc },
      { name: 'Laptop', text: hero.actions.laptop.label },
      { name: 'Paper', text: hero.actions.paper.label },
      { name: 'Cup', text: hero.actions.cup.label },
    ],
    render: renderHero,
  },
  about: {
    label: 'Introduce',
    heading: 'Introduce',
    texts: ({ about }) => [
      { name: 'Title', text: about.title },
      { name: 'Highlight', text: about.highlight },
      { name: 'Intro', text: about.intro },
      { name: 'Experience', text: about.experience },
      { name: 'Now', text: about.now },
      { name: 'Header Certificate', text: about.certTitle },
    ],
    render: renderAbout,
  },
  journey: {
    label: 'Journey',
    heading: 'Journey',
    texts: ({ journey }) => [
      { name: 'Title', text: journey.title },
      { name: 'Description', text: journey.desc },
      ...journey.stages.flatMap((item) => [
        { name: `${stageName(item)} · Journey name`, text: item.role, item },
        { name: `${stageName(item)} · Description`, text: item.desc, item },
      ]),
    ],
    render: renderJourney,
  },
  guidelines: {
    label: 'Guidelines',
    heading: 'Guidelines',
    texts: ({ guidelines }) => [
      { name: 'Title', text: guidelines.title },
      { name: 'Description', text: guidelines.desc },
      ...guidelines.rules.flatMap((item) => [
        { name: `${ruleName(item)} · Guideline`, text: item.title, item },
        { name: `${ruleName(item)} · Example`, text: item.desc, item },
      ]),
    ],
    render: renderGuidelines,
  },
  cursor: {
    label: 'Cursor',
    heading: 'Cursor',
    texts: ({ cursor }) =>
      TIP_GROUPS.flatMap((item) => Object.entries(item.tips).map(([key, name]) => ({ name: `${item.name} · ${name}`, text: cursor.tips[key], item }))),
    render: renderCursor,
  },
}
const PAGES = {
  about: { title: 'About', tabs: ['hero', 'about', 'journey', 'guidelines'] },
  settings: { title: 'Site settings', tabs: ['cursor'] },
}
const pageOf = (key) => Object.keys(PAGES).find((name) => PAGES[name].tabs.includes(key))
const pendingIn = (key) => TABS[key].texts(edit).filter(({ text }) => needsReview(text))

/* ---------- Dịch tự động: dùng bộ dịch có sẵn trong Chrome, chạy ngay trên máy ---------- */
let translator

async function translate(text) {
  if (!('Translator' in self)) throw new Error('unsupported')
  translator ??= Translator.create({ sourceLanguage: 'vi', targetLanguage: 'en' })
  try {
    return (await (await translator).translate(text)).trim()
  } catch (error) {
    translator = null
    throw error
  }
}

/* ---------- Highlight: luôn là một cụm có sẵn trong Title ---------- */
/** Bỏ qua khác biệt chữ hoa, kiểu dấu nháy và khoảng trắng. Giống js/main.js. */
const plain = (text) => text.normalize('NFC').replace(/[‘’]/g, "'").replace(/\s/g, ' ').toLowerCase()
const contains = (title, phrase) => plain(title).includes(plain(phrase).trim())
const SMALL_WORDS = new Set('a an the and or but then to of in on at for from with by it its is are be i my me you your'.split(' '))
const weight = (word) => (SMALL_WORDS.has(word) ? 0.3 : 1)

/** Hai từ giống nhau bao nhiêu, từ 0 đến 1: "choose" và "chose" là 0.83. */
function likeness(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  const score = 1 - row[b.length] / Math.max(a.length, b.length)
  return score < 0.65 ? 0 : score
}

/** Tìm trong `title` cụm từ gần với một trong các bản dịch `guesses` nhất. Không có cụm nào đủ giống thì trả về ''. */
function closestPhrase(title, guesses) {
  const split = (text) => [...text.matchAll(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)].map((match) => ({ word: plain(match[0]), from: match.index, to: match.index + match[0].length }))
  const sum = (words) => words.reduce((total, { word }) => total + weight(word), 0)
  const words = split(title)
  let best = { score: 0.5, phrase: '' }
  for (const guess of guesses.map(split).filter((list) => list.length)) {
    for (let from = 0; from < words.length; from++) {
      for (let to = from + 1; to <= words.length; to++) {
        const part = words.slice(from, to)
        const left = [...guess]
        let same = 0
        for (const { word } of part) {
          const scores = left.map((item) => likeness(word, item.word) * Math.min(weight(word), weight(item.word)))
          const top = Math.max(0, ...scores)
          if (!top) continue
          same += top
          left.splice(scores.indexOf(top), 1)
        }
        const score = (2 * same) / (sum(part) + sum(guess))
        if (score > best.score) best = { score, phrase: title.slice(part[0].from, part.at(-1).to) }
      }
    }
  }
  return best.phrase
}

/** Dịch riêng cụm từ dễ lệch với Title ("choose a design" thay vì "chose design"), nên chỉ dùng bản dịch để dò cụm có sẵn trong Title EN. */
async function translateHighlight(phrase, title) {
  if (!title.en.trim()) throw new Error('no title')
  const guesses = [await translate(phrase)]
  const at = plain(title.vi).indexOf(plain(phrase))
  if (at >= 0) {
    // Dịch cả câu với cụm từ nằm trong ngoặc kép để bộ dịch hiểu đúng ngữ cảnh.
    const vi = title.vi.normalize('NFC')
    const end = at + phrase.normalize('NFC').length
    const sentence = await translate(`${vi.slice(0, at)}"${vi.slice(at, end)}"${vi.slice(end)}`)
    const quoted = sentence.match(/["“”](.+?)["“”]/)?.[1]
    if (quoted) guesses.push(quoted)
  }
  const found = closestPhrase(title.en, guesses)
  if (!found) throw new Error('no match')
  return found
}

/** Title EN vừa đổi mà cụm Highlight không còn trong đó: đề xuất cụm mới. */
function followTitle({ en, mark }) {
  if (!mark?.vi.trim() || !en.trim() || (mark.en.trim() && contains(en, mark.en))) return
  mark.state = 'pending'
  draftEnglish(mark)
}

/** Bản EN đang có thì không ghi đè, chỉ đề xuất. `replace` là khi bấm Retranslate. */
async function draftEnglish(text, { replace = false } = {}) {
  const run = ++text.run
  const source = text.vi.trim()
  if (!source) return
  const keep = text.en
  const fill = replace || !keep
  if (fill) Object.assign(text, { en: '', suggestion: '', state: 'translating' })
  refresh(text)
  try {
    const english = text.title ? await translateHighlight(source, text.title) : await translate(source)
    if (run !== text.run) return
    if (fill) Object.assign(text, { en: english, state: 'pending' })
    else text.suggestion = english === keep ? '' : english
  } catch {
    if (run !== text.run) return
    if (fill || text.title) Object.assign(text, { en: keep, state: 'error' })
  }
  refresh(text)
  if (fill) followTitle(text)
}

/* ---------- Ô song ngữ ---------- */
const STATUS = {
  translating: ['info', 'Translating'],
  pending: ['warning', 'Pending approval'],
  approved: ['success', 'Approved'],
  error: ['danger', 'Translation error'],
}
const statusBadge = (color, label) => h('span', { className: `status status--${color}` }, label)
const smallButton = (label, onclick) => h('button', { type: 'button', className: 'button button--brand button--sm', onclick }, label)
const linkButton = (label, onclick) => h('button', { type: 'button', className: 'link', onclick }, label)

/* Trình duyệt không có field-sizing: tự đặt chiều cao textarea theo nội dung. */
function fitHeight(area) {
  // Đang bị ẩn (mục đóng) thì chưa đo được, ResizeObserver sẽ gọi lại khi hiện ra.
  if (!area.offsetParent) return
  const scrollers = [document.querySelector('.editor__body'), document.scrollingElement]
  const tops = scrollers.map((el) => el.scrollTop)
  area.style.height = 'auto'
  area.style.height = `${area.scrollHeight + area.offsetHeight - area.clientHeight}px`
  scrollers.forEach((el, i) => (el.scrollTop = tops[i]))
}
const areaWidths = new WeakMap()
const areaSizes = CSS.supports('field-sizing', 'content')
  ? null
  : new ResizeObserver((entries) => {
      for (const { target } of entries) {
        if (areaWidths.get(target) === target.offsetWidth) continue
        areaWidths.set(target, target.offsetWidth)
        fitHeight(target)
      }
    })
// Font tải xong thì chữ xuống dòng khác đi.
if (areaSizes) document.fonts.addEventListener('loadingdone', () => document.querySelectorAll('textarea.input').forEach(fitHeight))

/** `title`: ô này là Highlight của Title đó. `name`: tên cho trình đọc màn hình khi nhãn bị trùng. */
function bilingual(label, text, { long = false, name = label, extra, onfocus, title } = {}) {
  if (title) {
    text.title = title
    title.mark = text
  }
  const input = (language) =>
    h(long ? 'textarea' : 'input', { className: 'input', value: text[language], ariaLabel: `${name}, ${language === 'vi' ? 'Vietnamese' : 'English'}`, lang: language })
  const vi = input('vi')
  const en = input('en')
  vi.placeholder = 'Enter Vietnamese'
  if (long && areaSizes) {
    for (const area of [vi, en]) {
      area.addEventListener('input', () => fitHeight(area))
      areaSizes.observe(area)
    }
  }
  const status = h('span', { ariaLive: 'polite' })
  const after = h('div', { className: 'field__after' })
  let timer

  function accept() {
    if (text.suggestion) text.en = text.suggestion
    text.run++
    Object.assign(text, { suggestion: '', state: 'approved' })
    refresh(text)
    followTitle(text)
    vi.focus()
  }
  function note(color, title, body) {
    return h('div', { className: `note note--${color}` }, h('strong', {}, title), body)
  }

  vi.addEventListener('input', () => {
    clearTimeout(timer)
    text.run++
    text.vi = vi.value
    text.suggestion = ''
    settle(text)
    refresh(text)
    if (text.state === 'pending') timer = setTimeout(draftEnglish, 900, text)
  })
  en.addEventListener('input', () => {
    clearTimeout(timer)
    text.run++
    text.en = en.value
    text.suggestion = ''
    settle(text)
    refresh(text)
  })

  function draw() {
    for (const [el, language] of [[vi, 'vi'], [en, 'en']]) {
      if (el.value === text[language]) continue
      el.value = text[language]
      if (long && areaSizes) fitHeight(el)
    }
    en.readOnly = text.state === 'translating'
    en.classList.toggle('is-translating', en.readOnly)
    en.placeholder = { translating: 'Translating...', error: 'Enter English' }[text.state] ?? 'Auto translate'
    en.dataset.state = text.state
    status.replaceChildren(...(STATUS[text.state] ? [statusBadge(...STATUS[text.state])] : []))

    const parts = []
    const actions = []
    // Ngôn ngữ có cụm Highlight không nằm trong Title, nên website không gạch chân được.
    const lost = title && text.state !== 'translating' ? ['vi', 'en'].filter((language) => text[language].trim() && !contains(title[language], text[language])) : []
    if (text.state === 'error') {
      const help = title && 'Translator' in self ? 'Chưa tìm thấy cụm tương ứng trong Title EN. Chép cụm cần nhấn từ Title EN vào đây.' : 'Translator' in self ? 'Thử lại hoặc tự nhập bản EN.' : 'Trình duyệt này chưa có bộ dịch. Dùng Chrome trên máy tính hoặc tự nhập bản EN.'
      parts.push(note('danger', 'Chưa dịch được!', help))
      actions.push(linkButton('Try again', () => draftEnglish(text, { replace: true })))
    } else if (text.state === 'pending' && text.suggestion) {
      parts.push(note('warning', 'Bạn vừa thay nội dung. TM’s đề xuất:', text.suggestion))
      actions.push(
        smallButton('Accept', accept),
        linkButton('Keep original', () => {
          text.suggestion = ''
          accept()
        }),
      )
    } else if (text.state === 'pending') {
      if (text.vi.trim() && text.en.trim() && !lost.length) actions.push(smallButton('Accept', accept))
      if (text.vi.trim()) actions.push(linkButton('Retranslate', () => draftEnglish(text, { replace: true })))
    } else if (lost.includes('en') && text.vi.trim()) {
      actions.push(linkButton('Retranslate', () => draftEnglish(text, { replace: true })))
    }
    if (lost.length && text.state !== 'error' && !text.suggestion) {
      const names = lost.map((language) => (language === 'vi' ? 'VN' : 'EN')).join(' và ')
      parts.push(note('warning', `Cụm này không có trong Title ${names}`, 'Website sẽ không gạch chân. Dùng đúng cụm chữ có trong Title.'))
    }
    if (actions.length) parts.push(h('div', { className: 'field__actions' }, ...actions))
    after.replaceChildren(...parts)
    after.dispatchEvent(new Event('redraw', { bubbles: true }))
  }
  views.set(text, { draw, focus: () => (text.vi ? en : vi).focus() })
  draw()

  const field = h(
    'div',
    { className: 'field' },
    h('div', { className: 'field__row' }, h('span', { className: 'field__label' }, label), h('span', { className: 'field__side' }, extra, status)),
    h('div', { className: 'field__columns' }, vi, h('div', {}, en, after)),
  )
  if (onfocus) field.addEventListener('focusin', onfocus)
  return field
}

function plainField(label, value, { onchange, ...props }) {
  const input = h('input', { className: 'input', value, ...props })
  input.addEventListener('input', () => onchange(input))
  return h('label', { className: 'field' }, h('span', { className: 'field__row' }, h('span', { className: 'field__label' }, label)), input)
}

function toggle(label, checked, onchange, className = '') {
  const input = h('input', { type: 'checkbox', className: `switch ${className}`, checked, onchange: () => onchange(input.checked) })
  input.setAttribute('role', 'switch')
  if (className) input.ariaLabel = label
  return className ? input : h('label', { className: 'switch-row' }, input, label)
}

const divider = (label) => h('p', { className: 'divider' }, label)
const addButton = (label, onclick) =>
  h('div', { className: 'add' }, h('button', { type: 'button', className: 'button button--neutral button--sm', onclick }, icon('plus'), label))

/** Bỏ một mục khỏi danh sách, có nút Undo để lấy lại. */
function removeItem(list, item, name) {
  const at = list.indexOf(item)
  list.splice(at, 1)
  renderTab()
  toast(`Removed ${name}`, 'Undo', () => {
    list.splice(at, 0, item)
    renderTab()
  })
}

/* ---------- Các tab ---------- */
function renderHero({ hero }) {
  const shows = (i) => () => {
    titleShown = i
    updatePreview()
  }
  return [
    ...hero.titles.flatMap((title, i) => [
      bilingual(`Title-${i + 1}`, title.text, {
        long: true,
        onfocus: shows(i),
        extra: hero.titles.length > 1 ? linkButton('Remove', () => removeItem(hero.titles, title, `Title ${i + 1}`)) : null,
      }),
      bilingual('Highlight', title.highlight, { name: hero.titles.length > 1 ? `Highlight-${i + 1}` : 'Highlight', onfocus: shows(i), title: title.text }),
    ]),
    addButton('Add title', () => {
      const title = { text: newText(), highlight: newText() }
      hero.titles.push(title)
      renderTab()
      views.get(title.text).focus()
    }),
    bilingual('Description', hero.desc, { long: true }),
    divider('Actions'),
    ...['laptop', 'paper', 'cup'].map((key) => {
      const action = hero.actions[key]
      return h(
        'div',
        { className: 'action-row' },
        bilingual(key[0].toUpperCase() + key.slice(1), action.label),
        plainField('Link', action.link, {
          placeholder: 'Coming soon',
          spellcheck: false,
          onchange: (input) => {
            action.link = input.value.trim()
            changed()
          },
        }),
      )
    }),
  ]
}

function photoField(about) {
  const custom = isCustomPhoto(about.portrait)
  const path = custom ? about.portrait : DEFAULT_PHOTO
  const input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true })
  const set = (value) => {
    about.portrait = value
    renderTab()
  }
  async function pick(file) {
    if (!file) return
    try {
      const data = await readPhoto(file)
      const name = `${UPLOADS}portrait-${Date.now()}.jpg`
      photos.set(name, data)
      set(name)
    } catch (error) {
      toast(error.message)
    }
  }
  input.addEventListener('change', () => pick(input.files[0]))
  const round = (name, label, onclick, className = '') =>
    h('button', { type: 'button', className: `round round--face ${className}`, ariaLabel: label, title: label, onclick }, icon(name))
  const box = h(
    'div',
    { className: 'upload' },
    h('img', { className: 'upload__photo', src: photos.get(path) ?? imageUrl(path), alt: 'Ảnh đại diện' }),
    h('span', { className: 'upload__badge' }, icon('tick')),
    h(
      'div',
      { className: 'upload__actions' },
      round('refresh', 'Đổi ảnh (448 × 560, tối đa 10 MB)', () => input.click()),
      // Xoá ảnh đã tải lên thì website quay về ảnh gốc đi kèm code.
      custom ? round('trash', 'Xoá ảnh này, dùng lại ảnh gốc', () => {
        const old = about.portrait
        set('')
        toast('Removed photo', 'Undo', () => set(old))
      }, 'round--danger') : null,
    ),
    input,
  )
  box.addEventListener('dragover', (event) => event.preventDefault())
  box.addEventListener('drop', (event) => {
    event.preventDefault()
    pick(event.dataTransfer.files[0])
  })
  return box
}

function renderAbout({ about }) {
  const certificates = about.certificates.map((item) => {
    const row = h(
      'label',
      { className: 'certificate' },
      h('img', { src: `../assets/illustrations/medal-${item.id}.svg`, alt: '' }),
      h('span', {}, h('strong', {}, item.name), h('small', {}, item.org)),
      toggle(item.name, item.show, (on) => {
        item.show = on
        row.classList.toggle('is-off', !on)
        changed()
      }, 'switch--sm'),
    )
    row.classList.toggle('is-off', !item.show)
    return row
  })
  return [
    h(
      'div',
      { className: 'intro-head' },
      photoField(about),
      h('div', {}, bilingual('Title', about.title, { long: true }), bilingual('Highlight', about.highlight, { title: about.title })),
    ),
    bilingual('Intro', about.intro, { long: true }),
    bilingual('Experience', about.experience, { long: true }),
    bilingual('Now', about.now, { long: true }),
    divider('Certificates'),
    bilingual('Header Certificate', about.certTitle),
    h('div', { className: 'stack stack--tight' }, ...certificates),
    h(
      'div',
      { className: 'form__foot' },
      h('p', {}, certificates.length ? 'Enable to display the badge on your website.' : 'No certificates yet. Add one in Certificates.'),
      h('span', { className: 'link', ariaDisabled: 'true', title: 'Sắp có' }, 'Manage certificates'),
    ),
  ]
}

/** Mục đóng mở được. `title` trả về [tên, dòng phụ] để cập nhật khi đang gõ. */
function accordion(item, title, ...children) {
  const name = h('strong')
  const meta = h('small')
  const body = h('div', { className: 'accordion__body' }, ...children)
  const button = h('button', { type: 'button', className: 'accordion__head' }, h('span', {}, name, meta), icon('chevron'))
  const draw = () => {
    ;[name.textContent, meta.textContent = ''] = title()
    meta.hidden = !meta.textContent
    button.ariaExpanded = String(opened.has(item))
    body.hidden = !opened.has(item)
  }
  button.addEventListener('click', () => {
    if (!opened.delete(item)) opened.add(item)
    draw()
  })
  const box = h('div', { className: 'accordion' }, h('h3', {}, button), body)
  box.addEventListener('input', draw)
  box.addEventListener('redraw', draw)
  draw()
  return box
}

const showStart = (start) => start.split('-').reverse().join(' / ')
function readStart(value) {
  const [, month, year] = value.trim().match(/^(0?[1-9]|1[0-2])\s*\/\s*(\d{4})$/) ?? []
  return month && `${year}-${month.padStart(2, '0')}`
}

function renderJourney({ journey }) {
  const { stages } = journey
  // Chặng mới nhất nằm trên cùng.
  const sorted = [...stages].sort((a, b) => b.start.localeCompare(a.start))
  return [
    bilingual('Title', journey.title),
    bilingual('Description', journey.desc, { long: true }),
    divider('Journeys'),
    h(
      'div',
      { className: 'stack' },
      ...sorted.map((item) => {
        const start = plainField('Start', showStart(item.start), {
          placeholder: 'mm / yyyy',
          inputMode: 'numeric',
          onchange: (input) => {
            const value = readStart(input.value)
            input.setAttribute('aria-invalid', String(!value))
            if (value) item.start = value
            changed()
          },
        })
        // Gõ dở hoặc sai thì trả về tháng hợp lệ gần nhất.
        start.querySelector('input').addEventListener('blur', ({ target }) => {
          target.value = showStart(item.start)
          target.setAttribute('aria-invalid', 'false')
        })
        return accordion(
          item,
          () => [stageName(item)],
          bilingual('Journey name', item.role),
          h(
            'div',
            { className: 'field__columns field__columns--plain' },
            start,
            plainField('Company', item.company, {
              placeholder: 'TM Studio',
              onchange: (input) => {
                item.company = input.value
                changed()
              },
            }),
          ),
          bilingual('Description', item.desc, { long: true }),
          h(
            'div',
            { className: 'form__foot' },
            toggle('Current journey', item.current, (on) => {
              item.current = on
              changed()
            }),
            linkButton('Remove', () => removeItem(stages, item, stageName(item))),
          ),
        )
      }),
    ),
    addButton('Add journey', () => {
      const now = new Date()
      const item = { role: newText(), start: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, company: '', current: false, desc: newText() }
      stages.push(item)
      opened.add(item)
      renderTab()
      views.get(item.role).focus()
    }),
  ]
}

function renderGuidelines({ guidelines }) {
  const { rules } = guidelines
  return [
    bilingual('Title', guidelines.title),
    bilingual('Description', guidelines.desc, { long: true }),
    divider('Guidelines'),
    h(
      'div',
      { className: 'stack' },
      ...rules.map((item) =>
        accordion(
          item,
          () => [ruleName(item)],
          bilingual('Guideline name', item.title),
          bilingual('Real example', item.desc, { long: true }),
          h('div', { className: 'form__foot form__foot--end' }, linkButton('Remove', () => removeItem(rules, item, ruleName(item)))),
        ),
      ),
    ),
    addButton('Add guideline', () => {
      const item = { title: newText(), desc: newText() }
      rules.push(item)
      opened.add(item)
      renderTab()
      views.get(item.title).focus()
    }),
  ]
}

function renderCursor({ cursor }) {
  const point = (item, axis) => {
    const field = plainField(`Click point ${axis.toUpperCase()}`, item[axis], {
      inputMode: 'numeric',
      onchange: (input) => {
        const value = input.value.trim()
        const valid = /^\d+$/.test(value) && Number(value) < CURSOR_SIZE
        input.setAttribute('aria-invalid', String(!valid))
        if (valid) item[axis] = Number(value)
        changed()
      },
    })
    // Gõ dở hoặc sai thì trả về số hợp lệ gần nhất.
    field.querySelector('input').addEventListener('blur', ({ target }) => {
      target.value = item[axis]
      target.setAttribute('aria-invalid', 'false')
    })
    return field
  }
  const picture = (kind, name) =>
    h(
      'div',
      { role: 'group', ariaLabel: `${name} cursor` },
      h('p', { className: 'field__label' }, name),
      h('div', { className: 'cursor-row' }, point(cursor[kind], 'x'), point(cursor[kind], 'y')),
    )
  return [
    h('div', { className: 'cursor-pictures' }, picture('default', 'Default'), picture('pointer', 'Pointer')),
    h('p', { className: 'form__hint' }, `Click point is measured in pixels, 0 to ${CURSOR_SIZE - 1}, from the top left corner of the 32 × 32 image.`),
    divider('Tooltips'),
    h(
      'div',
      { className: 'stack' },
      ...TIP_GROUPS.map((group) => {
        const tips = Object.entries(group.tips)
        return accordion(
          group,
          () => [group.name, `${tips.length} tooltip${tips.length > 1 ? 's' : ''}`],
          ...tips.map(([key, name]) =>
            bilingual(name, cursor.tips[key], {
              onfocus: () => {
                tipShown = key
                updatePreview()
              },
            }),
          ),
        )
      }),
    ),
    h(
      'div',
      { className: 'form__foot' },
      h('p', {}, 'Badge tooltips are edited in Certificates.'),
      h('span', { className: 'link', ariaDisabled: 'true', title: 'Sắp có' }, 'Manage certificates'),
    ),
  ]
}

/* ---------- Tab, trạng thái chung ---------- */
function drawStatus() {
  for (const button of $('tabs').children) {
    const count = pendingIn(button.dataset.tab).length
    const selected = button.dataset.tab === tab
    button.ariaSelected = String(selected)
    button.tabIndex = selected ? 0 : -1
    button.replaceChildren(TABS[button.dataset.tab].label, ...(count ? [h('span', { className: 'count', ariaLabel: `${count} to review` }, String(count))] : []))
  }
}

function changed() {
  drawStatus()
  updatePreview()
}

function refresh(text) {
  views.get(text)?.draw()
  if (text.mark) views.get(text.mark)?.draw()
  changed()
}

function renderTab() {
  $('panel').setAttribute('aria-labelledby', `tab-${tab}`)
  $('panel').replaceChildren(h('h2', {}, TABS[tab].heading), ...TABS[tab].render(edit))
  changed()
}

function openTab(key) {
  if (key !== tab) titleShown = 0
  tab = key
  const page = pageOf(key)
  if ($('tabs').dataset.page !== page) drawPage(page)
  renderTab()
}

/** Tên trang, menu và các tab của trang đang mở. */
function drawPage(page) {
  const { title, tabs } = PAGES[page]
  $('tabs').dataset.page = page
  $('page-title').textContent = title
  document.title = `TM CMS · ${title}`
  for (const link of document.querySelectorAll('.sidebar nav a')) link.ariaCurrent = link.hash === `#${page}` ? 'page' : null
  $('tabs').replaceChildren(
    ...tabs.map((key) => {
      const button = h('button', { type: 'button', id: `tab-${key}`, onclick: () => openTab(key) })
      button.setAttribute('role', 'tab')
      button.setAttribute('aria-controls', 'panel')
      button.dataset.tab = key
      return button
    }),
  )
  if (location.hash !== `#${page}`) history.replaceState(null, '', `#${page}`)
}
const pageInLink = () => PAGES[location.hash.slice(1)] ?? PAGES.about

// Đổi trang bằng #about, #settings nên phần đang sửa vẫn còn nguyên.
addEventListener('hashchange', () => {
  if (!edit || pageInLink().tabs.includes(tab)) return
  openTab(pageInLink().tabs[0])
  scrollTo(0, 0)
  document.querySelector('.editor__body').scrollTop = 0
})
$('tabs').addEventListener('keydown', ({ key }) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[key]
  if (!step) return
  const keys = PAGES[pageOf(tab)].tabs
  openTab(keys.at((keys.indexOf(tab) + step) % keys.length))
  $(`tab-${tab}`).focus()
})

/* ---------- Xem thử: chính trang thật, thu nhỏ lại ---------- */
const frame = $('preview-frame')
const screen_ = $('preview-screen')
const look = { device: 'desktop', lang: 'en' }
const WIDTHS = { desktop: 1440, mobile: 390 }

function fitPreview() {
  const page = frame.contentDocument?.querySelector('.page')
  if (!page) return
  const scale = screen_.clientWidth / WIDTHS[look.device]
  frame.style.width = `${WIDTHS[look.device]}px`
  const height = page.offsetHeight
  frame.style.height = `${height}px`
  frame.style.transform = `scale(${scale})`
  screen_.style.height = `${height * scale + 2}px`
}

/** CMS dùng cùng con trỏ với website, theo bản đã lưu. */
const useSavedCursors = () => setCursors(document.documentElement, edit.cursor, imageUrl)

/** Xem thử con trỏ: hai hình nằm yên để so, rê chuột vào khung thì thấy con trỏ thật. */
function drawCursorStage({ default: arrow, pointer, tips }) {
  const stage = $('cursor-stage')
  setCursors(stage, { default: arrow, pointer }, imageUrl)
  const picture = ({ image }) => (image ? h('img', { src: imageUrl(image), alt: '' }) : null)
  const place = TIP_GROUPS.find((group) => group.tips[tipShown]).tips[tipShown]
  const text = tips[tipShown][look.lang]
  stage.replaceChildren(
    h('div', {}, picture(arrow)),
    h('div', {}, h('span', { className: 'cursor-stage__button' }, place), picture(pointer), text ? h('span', { className: 'cursor-tip is-shown' }, text) : null),
  )
}

function updatePreview() {
  const isCursor = tab === 'cursor'
  $('cursor-stage').hidden = !isCursor
  screen_.hidden = $('preview-device').hidden = isCursor
  if (!edit) return
  if (isCursor) return drawCursorStage(toPreview(edit).cursor)
  const show = frame.contentWindow?.previewAbout
  if (!show) return
  const draft = toPreview(edit)
  draft.about = { ...draft.about, portrait: photos.get(draft.about.portrait) ?? draft.about.portrait }
  // Tiêu đề trống không được vẽ, nên phải đếm lại vị trí.
  const title = draft.hero.titles.slice(0, titleShown).filter(({ text }) => text[look.lang]).length
  show(draft, { lang: look.lang, section: tab, title })
  fitPreview()
}

frame.addEventListener('load', () => {
  const page = frame.contentDocument?.querySelector('.page')
  if (!page) return
  updatePreview()
  new ResizeObserver(fitPreview).observe(page)
})
new ResizeObserver(fitPreview).observe(screen_)

for (const [id, key] of [['preview-device', 'device'], ['preview-lang', 'lang']]) {
  $(id).addEventListener('click', ({ target }) => {
    if (!target.value) return
    look[key] = target.value
    for (const button of $(id).children) button.ariaPressed = String(button === target)
    fitPreview()
    updatePreview()
  })
}

/* ---------- Thông báo ---------- */
let toastTimer

function toast(message, action, onclick) {
  const [label, button] = $('toast').children
  label.textContent = message
  button.hidden = !action
  button.textContent = action ?? ''
  button.onclick = () => {
    $('toast').hidden = true
    onclick()
  }
  $('toast').hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').hidden = true), 8000)
}

function explain({ status, message }) {
  if (status === 401) return 'Token sai hoặc đã hết hạn. Hãy tạo token mới.'
  if (status === 403) return 'Token chưa có quyền ghi, hoặc GitHub đang giới hạn lượt gọi. Kiểm tra quyền Contents: Read and write.'
  if (status === 404) return message.startsWith('Repo') ? message : 'Không tìm thấy repo, hoặc token chưa được cấp quyền vào repo này.'
  if (status === 409) return 'Nội dung trên GitHub vừa thay đổi ở nơi khác nên chưa lưu. Chép lại phần vừa sửa rồi tải lại trang.'
  return message || 'Có lỗi xảy ra. Thử lại sau ít phút.'
}

/* ---------- Lưu ---------- */
function reviewText({ text, item }, key) {
  $('review').close()
  if (item) opened.add(item)
  openTab(key)
  views.get(text).focus()
}

function askReview() {
  const groups = Object.keys(TABS).map((key) => ({ key, list: pendingIn(key) })).filter(({ list }) => list.length)
  const total = groups.reduce((sum, { list }) => sum + list.length, 0)
  $('review-title').textContent = total === 1 ? '1 sentence left to review' : `${total} sentences left to review`
  $('review-list').replaceChildren(
    ...groups.map(({ key, list }) =>
      h('li', {}, h('button', { type: 'button', onclick: () => reviewText(list[0], key) },
        h('span', {}, TABS[key].heading, h('small', {}, list.map(({ name }) => name).join(', '))),
        h('span', { className: 'dialog__count' }, `${list.length} sens`),
        icon('chevron-right'))),
    ),
  )
  $('review-open').onclick = () => reviewText(groups[0].list[0], groups[0].key)
  $('review').showModal()
}

async function save() {
  const button = $('save')
  button.disabled = true
  button.textContent = 'Saving…'
  const content = toSave(edit)
  const json = JSON.stringify(content)
  const texts = Object.keys(TABS).flatMap((key) => TABS[key].texts(edit).map(({ text }) => ({ text, vi: text.vi, en: text.en, approved: !needsReview(text) })))
  try {
    const photo = content.about.portrait
    const files = photos.has(photo) && !uploaded.has(photo) ? [{ path: photo, base64: photos.get(photo).split(',')[1] }] : []
    await repo.save(content, files)
    for (const { path } of files) uploaded.add(path)
    savedJson = json
    useSavedCursors()
    for (const { text, vi, en, approved } of texts) if (approved) text.live = { vi, en }
    const held = texts.filter(({ approved }) => !approved).length
    toast(held ? `Saved. ${held} ${held === 1 ? 'sentence is' : 'sentences are'} not on the website until you accept ${held === 1 ? 'it' : 'them'}.` : 'Saved. Your website updates in 1–2 minutes.')
  } catch (error) {
    toast(explain(error))
  }
  button.disabled = false
  button.textContent = 'Save changes'
}

$('save').addEventListener('click', () => {
  if (!isDirty()) toast('No changes to save.')
  else if (Object.keys(TABS).some((key) => pendingIn(key).length)) askReview()
  else save()
})
$('review-save').addEventListener('click', () => {
  $('review').close()
  save()
})
$('review-close').addEventListener('click', () => $('review').close())
addEventListener('beforeunload', (event) => {
  if (isDirty()) event.preventDefault()
})

/* ---------- Menu bên: máy tính thì thu gọn, điện thoại thì mở ra ---------- */
const narrow = matchMedia('(max-width: 800px)')
function drawSidebar() {
  const expanded = narrow.matches ? $('app').classList.contains('is-menu') : !$('app').classList.contains('is-collapsed')
  for (const button of document.querySelectorAll('[data-sidebar]')) button.ariaExpanded = String(expanded)
}
for (const button of document.querySelectorAll('[data-sidebar]')) {
  button.addEventListener('click', () => {
    $('app').classList.toggle(narrow.matches ? 'is-menu' : 'is-collapsed')
    drawSidebar()
  })
}
for (const link of document.querySelectorAll('.sidebar nav a')) {
  link.addEventListener('click', () => {
    $('app').classList.remove('is-menu')
    drawSidebar()
  })
}
narrow.addEventListener('change', drawSidebar)
drawSidebar()

/* ---------- Đăng nhập ---------- */
/** Website ở ten.github.io/repo thì đoán được tên repo. */
function guessRepo() {
  const owner = location.hostname.match(/^(.+)\.github\.io$/)?.[1]
  if (!owner) return ''
  const folder = location.pathname.split('/')[1]
  return `${owner}/${folder === 'admin' ? location.hostname : folder}`
}

async function start(name, token) {
  repo = new Repo(name, token)
  const user = await repo.signIn()
  const content = await repo.load()
  // Nội dung lưu trước khi có ô Highlight thì mỗi tiêu đề chỉ là một câu { vi, en }.
  const titles = content.hero.titles.map((title) => (title.text ? title : { text: title, highlight: { vi: '', en: '' } }))
  edit = toEdit({ ...content, hero: { ...content.hero, titles }, cursor: fillCursor(content.cursor) })
  savedJson = JSON.stringify(toSave(edit))
  useSavedCursors()
  const latest = [...edit.journey.stages].sort((a, b) => b.start.localeCompare(a.start))[0]
  for (const item of [latest, edit.guidelines.rules[0], TIP_GROUPS[0]]) if (item) opened.add(item)
  $('account-photo').src = user.avatar_url
  $('account-name').textContent = `@${user.login}`
  $('login').hidden = true
  $('app').hidden = false
  openTab(pageInLink().tabs[0])
  frame.src = '../index.html?preview'
}

const REPO_NAME = guessRepo() || 'hello-tommiez/nhtam.github.io'

/** "Remember me" giữ token trong trình duyệt, còn lại token mất khi đóng tab. */
function forgetToken() {
  sessionStorage.removeItem('cms-token')
  localStorage.removeItem('cms-token')
}

function showLoginError(message) {
  $('login-error').textContent = message
  $('login-error').hidden = !message
  $('token').setAttribute('aria-invalid', String(Boolean(message)))
}

$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault()
  if ($('login-submit').disabled) return
  const token = $('token').value.trim()
  showLoginError('')
  $('login-submit').disabled = true
  try {
    await start(REPO_NAME, token)
    forgetToken()
    const storage = $('remember').checked ? localStorage : sessionStorage
    storage.setItem('cms-token', token)
    $('token').value = ''
  } catch (reason) {
    showLoginError(explain(reason))
  }
  $('login-submit').disabled = false
})

$('logout').addEventListener('click', () => {
  forgetToken()
  location.reload()
})

async function resume() {
  $('login-repo').textContent = REPO_NAME
  const token = sessionStorage.getItem('cms-token') ?? localStorage.getItem('cms-token')
  if (token) {
    try {
      return await start(REPO_NAME, token)
    } catch (reason) {
      if (reason.status === 401) forgetToken()
      showLoginError(explain(reason))
    }
  }
  $('login').hidden = false
}
resume()
