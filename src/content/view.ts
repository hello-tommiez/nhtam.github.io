import { draftText, liveText } from './field'
import type { AboutContent, CertificateId, Field, HotspotKey, Lang } from './types'

export interface HeroView {
  titles: string[]
  desc: string
  actions: Record<HotspotKey, { label: string; link: string }>
}
export interface AboutView {
  avatar: string
  title: string
  intro: string
  experience: string
  now: string
  certTitle: string
  certificates: CertificateId[]
}
export interface StageView {
  id: string
  role: string
  start: string
  company: string
  desc: string
  current: boolean
}
export interface JourneyView {
  title: string
  desc: string
  stages: StageView[]
}
export interface GuidelinesView {
  title: string
  desc: string
  rules: { id: string; title: string; example: string }[]
}
export interface PageView {
  hero: HeroView
  about: AboutView
  journey: JourneyView
  guidelines: GuidelinesView
}

/** "10 / 2025" → a number that sorts by date; anything unreadable goes last. */
function startOrder(start: string) {
  const match = /^(\d{1,2})\s*\/\s*(\d{4})$/.exec(start.trim())
  return match ? Number(match[2]) * 12 + Number(match[1]) : Number.MAX_SAFE_INTEGER
}

/** Flattens the content to one language. Items without a title are left out. */
export function toView(c: AboutContent, lang: Lang, mode: 'live' | 'draft'): PageView {
  const text = (f: Field) => (mode === 'live' ? liveText : draftText)(f, lang)
  const action = (key: HotspotKey) => ({ label: text(c.hero.actions[key].label), link: c.hero.actions[key].link })
  return {
    hero: {
      titles: c.hero.titles.map(text).filter(Boolean),
      desc: text(c.hero.desc),
      actions: { laptop: action('laptop'), paper: action('paper'), cup: action('cup') },
    },
    about: {
      avatar: c.about.avatar,
      title: text(c.about.title),
      intro: text(c.about.intro),
      experience: text(c.about.experience),
      now: text(c.about.now),
      certTitle: text(c.about.certTitle),
      certificates: c.about.certificates,
    },
    journey: {
      title: text(c.journey.title),
      desc: text(c.journey.desc),
      stages: c.journey.stages
        .map((s) => ({ ...s, role: text(s.role), desc: text(s.desc) }))
        .filter((s) => s.role)
        .sort((a, b) => startOrder(a.start) - startOrder(b.start)),
    },
    guidelines: {
      title: text(c.guidelines.title),
      desc: text(c.guidelines.desc),
      rules: c.guidelines.rules.map((r) => ({ id: r.id, title: text(r.title), example: text(r.example) })).filter((r) => r.title),
    },
  }
}

/** Whether a section has anything to show. */
export function hasContent({ hero, about, journey, guidelines }: PageView, key: keyof PageView): boolean {
  switch (key) {
    case 'hero':
      return Boolean(hero.titles.length || hero.desc || Object.values(hero.actions).some((a) => a.label))
    case 'about':
      return Boolean(about.avatar || about.title || about.intro || about.experience || about.now || about.certTitle)
    case 'journey':
      return Boolean(journey.title || journey.desc || journey.stages.length)
    case 'guidelines':
      return Boolean(guidelines.title || guidelines.desc || guidelines.rules.length)
  }
}
