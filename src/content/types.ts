export type Lang = 'vi' | 'en'
export type Pair = Record<Lang, string>

/**
 * A bilingual sentence. While `pending`, the website keeps showing `live`,
 * the last approved version.
 */
export interface Field extends Pair {
  status: 'approved' | 'pending'
  live?: Pair
}

export type HotspotKey = 'laptop' | 'paper' | 'cup'
export type CertificateId = string

export interface Stage {
  id: string
  role: Field
  start: string
  company: string
  desc: Field
  current: boolean
}

export interface Rule {
  id: string
  title: Field
  example: Field
}

export interface AboutContent {
  hero: { titles: Field[]; desc: Field; actions: Record<HotspotKey, { label: Field; link: string }> }
  about: {
    avatar: string
    title: Field
    highlight: Field
    intro: Field
    experience: Field
    now: Field
    certTitle: Field
    /** Badges shown on the website. */
    certificates: CertificateId[]
  }
  /** Oldest first. */
  journey: { title: Field; desc: Field; stages: Stage[] }
  guidelines: { title: Field; desc: Field; rules: Rule[] }
}
