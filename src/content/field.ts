import type { Field, Lang } from './types'

export const emptyField = (): Field => ({ vi: '', en: '', status: 'approved' })

export const isEmpty = (f: Field) => !f.vi.trim() && !f.en.trim()
export const isPending = (f: Field) => f.status === 'pending' && !isEmpty(f)
export const canApprove = (f: Field) => Boolean(f.vi.trim() && f.en.trim())

/** Changing the Vietnamese makes the English stale, so it needs review again. */
export function editVi(f: Field, vi: string): Field {
  const live = f.live ?? (f.status === 'approved' && !isEmpty(f) ? { vi: f.vi, en: f.en } : undefined)
  if (live && live.vi === vi && live.en === f.en) return { ...live, status: 'approved' }
  if (!vi.trim() && !f.en.trim()) return { ...emptyField() }
  return { vi, en: f.en, status: 'pending', ...(live && { live }) }
}

/** English typed by the editor needs no review unless the pair is already waiting. */
export function editEn(f: Field, en: string): Field {
  if (!f.vi.trim() && !en.trim()) return emptyField()
  if (f.status === 'approved' && !f.vi.trim()) return { ...f, en, status: 'pending' }
  return { ...f, en }
}

/** A finished translation; ignored if the Vietnamese changed while waiting. */
export function applyTranslation(f: Field, source: string, en: string): Field {
  return f.vi === source && f.status === 'pending' ? { ...f, en } : f
}

export const approve = (f: Field): Field => (canApprove(f) ? { vi: f.vi, en: f.en, status: 'approved' } : f)

/** What the website shows. */
export const liveText = (f: Field, lang: Lang) => (f.status === 'approved' ? f[lang] : (f.live?.[lang] ?? ''))
/** What the CMS preview shows. */
export const draftText = (f: Field, lang: Lang) => f[lang]
