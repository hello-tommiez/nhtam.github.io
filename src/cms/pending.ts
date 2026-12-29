import { isPending } from '../content/field'
import type { AboutContent, Field } from '../content/types'

export const TABS = ['hero', 'about', 'journey', 'guidelines'] as const
export type Tab = (typeof TABS)[number]

export const TAB_LABEL: Record<Tab, string> = { hero: 'Hero', about: 'About', journey: 'Journey', guidelines: 'Guidelines' }
export const SECTION_TITLE: Record<Tab, string> = { hero: 'Hero', about: 'About', journey: 'My journey', guidelines: 'How I work' }

const itemName = (f: Field, fallback: string) => f.en || f.vi || fallback

/** Every sentence of a tab, with the name an editor would recognise. */
function labelled(c: AboutContent, tab: Tab): [string, Field][] {
  switch (tab) {
    case 'hero':
      return [
        ...c.hero.titles.map((f, i): [string, Field] => [`Title ${i + 1}`, f]),
        ['Description', c.hero.desc],
        ['Laptop', c.hero.actions.laptop.label],
        ['Paper', c.hero.actions.paper.label],
        ['Cup', c.hero.actions.cup.label],
      ]
    case 'about':
      return [
        ['Title', c.about.title],
        ['Highlight', c.about.highlight],
        ['Intro', c.about.intro],
        ['Experience', c.about.experience],
        ['Now', c.about.now],
        ['Header Certificate', c.about.certTitle],
      ]
    case 'journey':
      return [
        ['Title', c.journey.title],
        ['Description', c.journey.desc],
        ...c.journey.stages.flatMap((s): [string, Field][] => {
          const name = itemName(s.role, 'New journey')
          return [
            [`${name} · Journey name`, s.role],
            [`${name} · Description`, s.desc],
          ]
        }),
      ]
    case 'guidelines':
      return [
        ['Title', c.guidelines.title],
        ['Description', c.guidelines.desc],
        ...c.guidelines.rules.flatMap((r): [string, Field][] => {
          const name = itemName(r.title, 'New guideline')
          return [
            [`${name} · Guideline`, r.title],
            [`${name} · Example`, r.example],
          ]
        }),
      ]
  }
}

export function pendingByTab(c: AboutContent): Record<Tab, string[]> {
  const names = (tab: Tab) =>
    labelled(c, tab)
      .filter(([, field]) => isPending(field))
      .map(([name]) => name)
  return { hero: names('hero'), about: names('about'), journey: names('journey'), guidelines: names('guidelines') }
}
