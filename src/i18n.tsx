import { createContext, useContext, type ReactNode } from 'react'
import type { Lang, Pair } from './content/types'

const strings = {
  portraitAlt: { vi: 'Ảnh chân dung', en: 'Portrait' },
  menu: { vi: 'Menu', en: 'Menu' },
  openMenu: { vi: 'Mở menu', en: 'Open menu' },
  closeMenu: { vi: 'Đóng menu', en: 'Close menu' },
  language: { vi: 'Ngôn ngữ', en: 'Language' },
  about: { vi: 'Giới thiệu', en: 'About' },
  projects: { vi: 'Dự án', en: 'Projects' },
  blog: { vi: 'Blog', en: 'Blogs' },
  contact: { vi: 'Liên hệ', en: 'Contact' },
  resume: { vi: 'Lý lịch', en: 'Resume' },
  pages: { vi: 'Trang', en: 'Pages' },
  social: { vi: 'Mạng xã hội', en: 'Social' },
  emailMe: { vi: 'Gửi email cho mình', en: 'Email me' },
  soon: { vi: 'Sắp có', en: 'Coming soon' },
  footerTitle: { vi: 'Ngồi xuống, kể mình nghe ý tưởng của bạn', en: 'Sit down and tell me about your idea' },
  footerDesc: {
    vi: 'Mình sẽ bắt đầu bằng câu hỏi: nó giải quyết chuyện gì, và cho ai?',
    en: 'I’ll start with a question: what does it solve, and who is it for?',
  },
  copyright: { vi: '© 2026 TM Studio. Thiết kế và xây dựng bởi mình.', en: '© 2026 TM Studio. Designed and built by me.' },
  backToTop: { vi: 'Lên đầu trang', en: 'Back to top' },
  loadError: { vi: 'Không tải được nội dung.', en: 'Couldn’t load the content.' },
  retry: { vi: 'Thử lại', en: 'Try again' },
} satisfies Record<string, Pair>

export type StringKey = keyof typeof strings

const LangContext = createContext<Lang>('vi')

/** Sets the language for everything inside: the page, or the CMS preview. */
export function FixedLang({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>
}

export function useLang() {
  const lang = useContext(LangContext)
  return { lang, t: (key: StringKey) => strings[key][lang] }
}

const LANG_KEY = 'lang'

/** The language picked on an earlier visit. Storage can be blocked, so failing is fine. */
export function savedLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'vi'
  } catch {
    return 'vi'
  }
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    // Not remembered; the page still works.
  }
}
