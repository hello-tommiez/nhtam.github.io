import type { AboutContent } from './types'

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isPair = (v: unknown) => isObj(v) && isStr(v.vi) && isStr(v.en)
const isField = (v: unknown) =>
  isObj(v) && isPair(v) && (v.status === 'approved' || v.status === 'pending') && (v.live === undefined || isPair(v.live))
const fields = (v: Obj, keys: string[]) => keys.every((k) => isField(v[k]))
const list = (v: unknown, test: (item: Obj) => boolean) => Array.isArray(v) && v.every((i) => isObj(i) && test(i))

export function isAboutContent(v: unknown): v is AboutContent {
  if (!isObj(v)) return false
  const { hero, about, journey, guidelines } = v
  if (!isObj(hero) || !isObj(about) || !isObj(journey) || !isObj(guidelines)) return false
  const { actions } = hero
  return (
    list(hero.titles, isField) &&
    isField(hero.desc) &&
    isObj(actions) &&
    ['laptop', 'paper', 'cup'].every((k) => {
      const a = actions[k]
      return isObj(a) && isField(a.label) && isStr(a.link)
    }) &&
    isStr(about.avatar) &&
    fields(about, ['title', 'highlight', 'intro', 'experience', 'now', 'certTitle']) &&
    Array.isArray(about.certificates) &&
    about.certificates.every(isStr) &&
    fields(journey, ['title', 'desc']) &&
    list(
      journey.stages,
      (s) => isStr(s.id) && fields(s, ['role', 'desc']) && isStr(s.start) && isStr(s.company) && typeof s.current === 'boolean',
    ) &&
    fields(guidelines, ['title', 'desc']) &&
    list(guidelines.rules, (r) => isStr(r.id) && fields(r, ['title', 'example']))
  )
}
