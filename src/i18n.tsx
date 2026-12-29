import { createContext, useContext, type ReactNode } from 'react'
import type { Lang, Pair } from './content/types'

const strings = {
  portraitAlt: { vi: 'Ảnh chân dung', en: 'Portrait' },
} satisfies Record<string, Pair>

export type StringKey = keyof typeof strings

const LangContext = createContext<Lang>('vi')

/** Sets the language for a subtree, used by the CMS preview. */
export function FixedLang({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>
}

export function useLang() {
  const lang = useContext(LangContext)
  return { lang, t: (key: StringKey) => strings[key][lang] }
}
