import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { pendingByTab } from '../cms/pending'
import { applyTranslation, approve, editEn, editVi, emptyField, isPending, liveText } from './field'
import type { AboutContent, Field } from './types'
import { isAboutContent } from './validate'
import { hasContent, toView } from './view'

const file = (): unknown => JSON.parse(readFileSync('public/content/about.json', 'utf8'))
const pair = (text: string): Field => ({ vi: text, en: text, status: 'approved' })
const stage = (id: string, start: string) => ({ id, role: pair(id), start, company: '', desc: pair(id), current: false })
/** Made-up content, so the tests do not depend on what is in about.json. */
const seed = (): AboutContent => {
  const action = () => ({ label: pair('Label'), link: '/' })
  return {
    hero: { titles: [pair('One'), pair('Two')], desc: pair('Desc'), actions: { laptop: action(), paper: action(), cup: action() } },
    about: {
      avatar: '',
      title: pair('Title'),
      highlight: pair('Title'),
      intro: pair('Intro'),
      experience: pair('Experience'),
      now: pair('Now'),
      certTitle: pair('Certificates'),
      certificates: [],
    },
    journey: { title: pair('Journey'), desc: pair('Desc'), stages: [stage('First', '01 / 2021'), stage('Second', '10 / 2025')] },
    guidelines: { title: pair('Rules'), desc: pair('Desc'), rules: [{ id: 'r', title: pair('Rule'), example: pair('Example') }] },
  }
}
const field: Field = { vi: 'Xin chào', en: 'Hello', status: 'approved' }

describe('field review', () => {
  it('keeps the approved pair live while a new version waits', () => {
    const f = editVi(editVi(field, 'Chào'), 'Chào bạn')
    expect(isPending(f)).toBe(true)
    expect(f.live).toEqual({ vi: 'Xin chào', en: 'Hello' })
    expect(liveText(f, 'vi')).toBe('Xin chào')
  })
  it('goes back to approved when the edit is undone', () => {
    expect(editVi(editVi(field, 'Chào'), 'Xin chào')).toEqual(field)
  })
  it('publishes on approve, but only with both languages', () => {
    const f = editVi(field, 'Chào')
    expect(approve(editEn(f, 'Hi'))).toEqual({ vi: 'Chào', en: 'Hi', status: 'approved' })
    expect(approve(editEn(f, ' ')).status).toBe('pending')
  })
  it('shows nothing live for a brand-new sentence', () => {
    const f = editVi(emptyField(), 'Mới')
    expect(isPending(f)).toBe(true)
    expect(liveText(f, 'vi')).toBe('')
  })
  it('drops a translation of text that has changed since', () => {
    const f = editVi(field, 'B')
    expect(applyTranslation(f, 'A', 'stale')).toBe(f)
    expect(applyTranslation(f, 'B', 'fresh').en).toBe('fresh')
  })
  it('clearing the Vietnamese does not wipe the English or the live version', () => {
    const f = editVi(field, '')
    expect(f).toMatchObject({ en: 'Hello', status: 'pending', live: { vi: 'Xin chào' } })
  })
  it('clearing both languages removes the sentence', () => {
    const f = editEn(editVi(field, ''), '')
    expect(editVi(f, '').status).toBe('approved')
    expect(liveText(f, 'vi')).toBe('')
  })
})

describe('content file', () => {
  it('is valid, and a broken one is refused', () => {
    expect(isAboutContent(file())).toBe(true)
    expect(isAboutContent(seed())).toBe(true)
    expect(isAboutContent({ ...seed(), journey: {} })).toBe(false)
    expect(isAboutContent(null)).toBe(false)
  })
  it('hides unapproved items from the site and sorts the journey by date', () => {
    const c = seed()
    c.journey.stages.push({ id: 'x', role: editVi(emptyField(), 'Mới'), start: '01 / 2019', company: '', desc: emptyField(), current: false })
    expect(toView(c, 'vi', 'live').journey.stages).toHaveLength(2)
    expect(toView(c, 'vi', 'draft').journey.stages[0].id).toBe('x')
  })
  it('counts a section as empty until something in it is approved', () => {
    const c = seed()
    c.hero = { titles: [emptyField()], desc: emptyField(), actions: c.hero.actions }
    for (const action of Object.values(c.hero.actions)) action.label = emptyField()
    expect(hasContent(toView(c, 'vi', 'live'), 'hero')).toBe(false)
    c.hero.titles[0] = editVi(emptyField(), 'Mới')
    expect(hasContent(toView(c, 'vi', 'live'), 'hero')).toBe(false)
    expect(hasContent(toView(c, 'vi', 'draft'), 'hero')).toBe(true)
    expect(hasContent(toView(c, 'vi', 'live'), 'journey')).toBe(true)
  })
  it('names what is pending per tab', () => {
    const c = seed()
    c.hero.titles[1] = editVi(c.hero.titles[1], 'khác')
    c.journey.stages[1].desc = editVi(c.journey.stages[1].desc, 'khác')
    expect(pendingByTab(c)).toEqual({ hero: ['Title 2'], about: [], journey: ['Second · Description'], guidelines: [] })
  })
})
