// CMS của trang About. Bản tiếng Việt là bản gốc; bản tiếng Anh do máy dịch nháp và chỉ lên website sau khi duyệt.
const $ = (id) => document.getElementById(id)
const MAX_IMAGE = 500 * 1024
const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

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
let newPortrait // { path, base64, url } khi vừa chọn ảnh mới
let tab = 'hero'
let titleShown = 0
const opened = new WeakSet() // các mục đang mở trong Journey và Guidelines
const views = new WeakMap() // câu → hàm vẽ lại trạng thái của câu đó

const isDirty = () => edit && JSON.stringify(toSave(edit)) !== savedJson

/* ---------- Danh sách câu trong từng tab ---------- */
const stageName = ({ role }) => role.en || role.vi || 'New journey'
const ruleName = ({ title }) => title.en || title.vi || 'New guideline'

const TABS = {
  hero: {
    label: 'Hero',
    heading: 'Hero',
    texts: ({ hero }) => [
      ...hero.titles.map((text, i) => ({ name: `Title ${i + 1}`, text })),
      { name: 'Description', text: hero.desc },
      { name: 'Laptop', text: hero.actions.laptop.label },
      { name: 'Paper', text: hero.actions.paper.label },
      { name: 'Cup', text: hero.actions.cup.label },
    ],
    render: renderHero,
  },
  about: {
    label: 'About',
    heading: 'About',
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
    heading: 'My journey',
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
    heading: 'How I work',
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
}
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
    const english = await translate(source)
    if (run !== text.run) return
    if (fill) Object.assign(text, { en: english, state: 'pending' })
    else text.suggestion = english === keep ? '' : english
  } catch {
    if (run !== text.run) return
    if (fill) Object.assign(text, { en: keep, state: 'error' })
  }
  refresh(text)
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

function bilingual(label, text, { long = false, extra, onfocus } = {}) {
  const input = (language) =>
    h(long ? 'textarea' : 'input', { className: 'input', value: text[language], ariaLabel: `${label}, ${language === 'vi' ? 'Vietnamese' : 'English'}`, lang: language })
  const vi = input('vi')
  const en = input('en')
  vi.placeholder = 'Enter Vietnamese'
  const status = h('span', { ariaLive: 'polite' })
  const after = h('div', { className: 'field__after' })
  let timer

  function accept() {
    if (text.suggestion) text.en = text.suggestion
    text.run++
    Object.assign(text, { suggestion: '', state: 'approved' })
    refresh(text)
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
    for (const [el, language] of [[vi, 'vi'], [en, 'en']]) if (el.value !== text[language]) el.value = text[language]
    en.readOnly = text.state === 'translating'
    en.classList.toggle('is-translating', en.readOnly)
    en.placeholder = { translating: 'Translating...', error: 'Enter English' }[text.state] ?? 'Auto translate'
    status.replaceChildren(...(STATUS[text.state] ? [statusBadge(...STATUS[text.state])] : []))

    const parts = []
    const actions = []
    if (text.state === 'error') {
      const help = 'Translator' in self ? 'Thử lại hoặc tự nhập bản EN.' : 'Trình duyệt này chưa có bộ dịch. Dùng Chrome trên máy tính hoặc tự nhập bản EN.'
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
      if (text.vi.trim() && text.en.trim()) actions.push(smallButton('Accept', accept))
      if (text.vi.trim()) actions.push(linkButton('Retranslate', () => draftEnglish(text, { replace: true })))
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
  h('div', { className: 'add' }, h('button', { type: 'button', className: 'button button--neutral button--sm', onclick }, `+ ${label}`))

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

/* ---------- Bốn tab ---------- */
function renderHero({ hero }) {
  const shows = (i) => () => {
    titleShown = i
    updatePreview()
  }
  return [
    ...hero.titles.map((text, i) =>
      bilingual(`Title ${i + 1}`, text, {
        long: true,
        onfocus: shows(i),
        extra: hero.titles.length > 1 ? linkButton('Remove', () => removeItem(hero.titles, text, `Title ${i + 1}`)) : null,
      }),
    ),
    addButton('Add Title', () => {
      const text = newText()
      hero.titles.push(text)
      renderTab()
      views.get(text).focus()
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

function renderAbout({ about }) {
  const certificates = about.certificates.map((item) => {
    const row = h(
      'label',
      { className: 'certificate' },
      h('img', { src: `../${item.image}`, alt: '' }),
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
      { className: 'about-top' },
      uploadTile(about),
      h('div', { className: 'about-top__texts' }, bilingual('Title', about.title, { long: true }), bilingual('Highlight', about.highlight)),
    ),
    bilingual('Intro', about.intro, { long: true }),
    bilingual('Experience', about.experience, { long: true }),
    bilingual('Now', about.now, { long: true }),
    divider('Certificates'),
    bilingual('Header Certificate', about.certTitle),
    h('div', { className: 'stack' }, ...certificates),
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
    ;[name.textContent, meta.textContent] = title()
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
    divider('Journey'),
    h(
      'div',
      { className: 'stack' },
      ...sorted.map((item) => {
        const start = plainField('Start', showStart(item.start), {
          placeholder: 'MM / YYYY',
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
          () => [stageName(item), [item.company, showStart(item.start)].filter(Boolean).join(' · ')],
          bilingual('Journey name', item.role),
          h(
            'div',
            { className: 'field__columns' },
            start,
            plainField('Company', item.company, {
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
            toggle('Current', item.current, (on) => {
              item.current = on
              changed()
            }),
            linkButton('Remove', () => removeItem(stages, item, stageName(item))),
          ),
        )
      }),
    ),
    addButton('Add Journey', () => {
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
    divider('Rules'),
    h(
      'div',
      { className: 'stack' },
      ...rules.map((item) =>
        accordion(
          item,
          () => [ruleName(item), ''],
          bilingual('Guideline', item.title),
          bilingual('Example', item.desc, { long: true }),
          h('div', { className: 'form__foot form__foot--end' }, linkButton('Remove', () => removeItem(rules, item, ruleName(item)))),
        ),
      ),
    ),
    addButton('Add Guideline', () => {
      const item = { title: newText(), desc: newText() }
      rules.push(item)
      opened.add(item)
      renderTab()
      views.get(item.title).focus()
    }),
  ]
}

/* ---------- Ảnh chân dung ---------- */
function uploadTile(about) {
  const picker = h('input', { type: 'file', accept: Object.keys(IMAGE_TYPES).join(','), hidden: true, onchange: () => pick(picker.files[0]) })
  const tile = h('div', { className: 'upload' })
  const root = h('div', { ariaLive: 'polite' }, tile, picker)

  function face(state, iconName, title, ...lines) {
    tile.className = `upload upload--${state}`
    tile.replaceChildren(
      h('button', { type: 'button', className: 'upload__button', onclick: () => picker.click() },
        h('span', { className: 'upload__coin' }, icon(iconName)),
        h('strong', {}, title),
        ...lines.map((line) => h('small', {}, line))),
    )
  }
  function draw() {
    if (!about.portrait) return face('empty', 'upload', 'Avatar', '448 × 560', 'Max 500KB')
    tile.className = 'upload upload--done'
    tile.replaceChildren(
      h('img', { src: newPortrait?.url ?? `../${about.portrait}`, alt: 'Avatar' }),
      h('span', { className: 'upload__check' }, icon('check')),
      h('div', { className: 'upload__actions' },
        h('button', { type: 'button', ariaLabel: 'Replace image', onclick: () => picker.click() }, icon('refresh')),
        h('button', { type: 'button', ariaLabel: 'Remove image', onclick: remove }, icon('trash'))),
    )
  }
  function remove() {
    const before = [about.portrait, newPortrait]
    about.portrait = ''
    newPortrait = null
    draw()
    changed()
    toast('Removed the avatar', 'Undo', () => {
      ;[about.portrait, newPortrait] = before
      renderTab()
    })
  }
  function pick(file) {
    picker.value = ''
    if (!file) return
    if (!IMAGE_TYPES[file.type]) return face('error', 'image-off', 'Wrong file', 'Use a JPG, PNG or WebP image.')
    if (file.size > MAX_IMAGE) return face('error', 'image-off', 'Too large', 'Max 500KB. Try a smaller image.')
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        await h('img', { src: reader.result }).decode()
      } catch {
        return face('error', 'image-off', 'Can’t open it', 'Try another image.')
      }
      const path = `assets/portrait.${IMAGE_TYPES[file.type]}`
      newPortrait = { path, url: reader.result, base64: reader.result.split(',')[1] }
      // Số phiên bản ở cuối để trình duyệt của khách tải ảnh mới.
      about.portrait = `${path}?v=${Date.now()}`
      draw()
      changed()
    }
    reader.readAsDataURL(file)
  }

  root.addEventListener('dragover', (event) => {
    event.preventDefault()
    tile.classList.add('is-over')
  })
  root.addEventListener('dragleave', () => tile.classList.remove('is-over'))
  root.addEventListener('drop', (event) => {
    event.preventDefault()
    tile.classList.remove('is-over')
    pick(event.dataTransfer.files[0])
  })
  draw()
  return root
}

/* ---------- Tab, trạng thái chung ---------- */
function drawStatus() {
  let total = 0
  for (const button of $('tabs').children) {
    const count = pendingIn(button.dataset.tab).length
    total += count
    const selected = button.dataset.tab === tab
    button.ariaSelected = String(selected)
    button.tabIndex = selected ? 0 : -1
    button.replaceChildren(TABS[button.dataset.tab].label, ...(count ? [h('span', { className: 'count', ariaLabel: `${count} to review` }, String(count))] : []))
  }
  const [color, label] = total ? ['warning', `${total} sens pending`] : ['success', 'Approved']
  if ($('page-status').textContent !== label) $('page-status').replaceChildren(statusBadge(color, label))
}

function changed() {
  drawStatus()
  updatePreview()
}

function refresh(text) {
  views.get(text)?.draw()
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
  renderTab()
}

for (const key of Object.keys(TABS)) {
  const button = h('button', { type: 'button', id: `tab-${key}`, onclick: () => openTab(key) })
  button.setAttribute('role', 'tab')
  button.setAttribute('aria-controls', 'panel')
  button.dataset.tab = key
  $('tabs').append(button)
}
$('tabs').addEventListener('keydown', ({ key }) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[key]
  if (!step) return
  const keys = Object.keys(TABS)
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

function updatePreview() {
  const show = frame.contentWindow?.previewAbout
  if (!edit || !show) return
  const draft = toPreview(edit)
  if (newPortrait) draft.about.portrait = newPortrait.url
  // Tiêu đề trống không được vẽ, nên phải đếm lại vị trí.
  const title = draft.hero.titles.slice(0, titleShown).filter((text) => text[look.lang]).length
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
  const image = newPortrait
  try {
    await repo.save(content, image && !image.saved ? [image] : [])
    savedJson = json
    if (image) image.saved = true
    for (const { text, vi, en, approved } of texts) if (approved) text.live = { vi, en }
    toast('Saved. Your website updates in 1–2 minutes.')
  } catch (error) {
    toast(explain(error))
  }
  button.disabled = false
  button.textContent = 'Save Changes'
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
  edit = toEdit(content)
  savedJson = JSON.stringify(toSave(edit))
  const latest = [...edit.journey.stages].sort((a, b) => b.start.localeCompare(a.start))[0]
  for (const item of [latest, edit.guidelines.rules[0]]) if (item) opened.add(item)
  $('account-photo').src = user.avatar_url
  $('account-name').textContent = `@${user.login}`
  $('login').hidden = true
  $('app').hidden = false
  renderTab()
  frame.src = '../index.html?preview'
}

$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault()
  const name = $('repo').value.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, '')
  const token = $('token').value.trim()
  const error = $('login-error')
  error.hidden = true
  if (!/^[\w.-]+\/[\w.-]+$/.test(name)) {
    error.textContent = 'Nhập repo theo dạng owner/repository.'
    error.hidden = false
    return
  }
  $('login-submit').disabled = true
  try {
    await start(name, token)
    localStorage.setItem('cms-repo', name)
    sessionStorage.setItem('cms-token', token)
    $('token').value = ''
  } catch (reason) {
    error.textContent = explain(reason)
    error.hidden = false
  }
  $('login-submit').disabled = false
})

$('logout').addEventListener('click', () => {
  sessionStorage.removeItem('cms-token')
  location.reload()
})

async function resume() {
  $('repo').value = localStorage.getItem('cms-repo') ?? guessRepo()
  const token = sessionStorage.getItem('cms-token')
  if (token) {
    try {
      return await start($('repo').value, token)
    } catch (reason) {
      if (reason.status === 401) sessionStorage.removeItem('cms-token')
      $('login-error').textContent = explain(reason)
      $('login-error').hidden = false
    }
  }
  $('login').hidden = false
}
resume()
