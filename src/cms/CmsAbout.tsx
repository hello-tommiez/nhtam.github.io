import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, ButtonLink } from '../components/Button'
import type { AboutContent } from '../content/types'
import { useAboutContent } from '../content/useAboutContent'
import { saveContent } from './api'
import { pendingByTab, SECTION_TITLE, TAB_LABEL, TABS, type Tab } from './pending'
import { Preview } from './Preview'
import { ReviewDialog } from './ReviewDialog'
import { Sidebar } from './Sidebar'
import { StatusPill } from './StatusPill'
import { AboutTab, GuidelinesTab, HeroTab, JourneyTab, type TabProps } from './tabs'
import './cms.css'

const TAB_FORM: Record<Tab, (props: TabProps) => React.ReactNode> = {
  hero: HeroTab,
  about: AboutTab,
  journey: JourneyTab,
  guidelines: GuidelinesTab,
}

export default function CmsAbout() {
  const { content, error } = useAboutContent()
  useEffect(() => {
    document.title = 'TM CMS'
  }, [])
  return (
    <div className="cms">
      <Sidebar />
      {error && <p className="cms__error">Couldn’t load the content: {error}</p>}
      {content && <Editor initial={content} />}
    </div>
  )
}

type SaveState = { status: 'idle' | 'saving' | 'saved' } | { status: 'failed'; reason: string }

function Editor({ initial }: { initial: AboutContent }) {
  const [content, setContent] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [tab, setTab] = useState<Tab>('hero')
  const [asking, setAsking] = useState(false)
  const [save, setSave] = useState<SaveState>({ status: 'idle' })
  /** Counts "Review" clicks; a new one rebuilds the form so it opens on the pending item. */
  const [review, setReview] = useState(0)
  const form = useRef<HTMLElement>(null)

  const pending = useMemo(() => pendingByTab(content), [content])
  const total = TABS.reduce((sum, t) => sum + pending[t].length, 0)
  const dirty = useMemo(() => content !== saved && JSON.stringify(content) !== JSON.stringify(saved), [content, saved])

  const edit = useCallback((change: (draft: AboutContent) => void) => {
    setContent((current) => {
      const draft = structuredClone(current)
      change(draft)
      return draft
    })
    setSave((s) => (s.status === 'saving' ? s : { status: 'idle' }))
  }, [])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])

  useEffect(() => {
    if (review) form.current?.querySelector<HTMLElement>('[data-pending] .input')?.focus()
  }, [review])

  async function commit() {
    setAsking(false)
    setSave({ status: 'saving' })
    try {
      await saveContent(content)
      setSaved(content)
      setSave({ status: 'saved' })
    } catch (e) {
      setSave({ status: 'failed', reason: e instanceof Error ? e.message : 'Unknown error' })
    }
  }

  const Form = TAB_FORM[tab]
  return (
    <div className="cms__main">
      <header className="cms__header">
        <h1>About</h1>
        <p role="status" className={save.status === 'failed' ? 'error' : undefined}>
          {save.status === 'saved' && !dirty && 'Saved'}
          {save.status === 'failed' && `Not saved: ${save.reason}`}
          {save.status === 'idle' && dirty && 'Unsaved changes'}
        </p>
        <ButtonLink tone="neutral" href="/" target="_blank">
          View page
        </ButtonLink>
        <Button disabled={save.status === 'saving'} onClick={() => (total ? setAsking(true) : commit())}>
          {save.status === 'saving' ? 'Saving…' : 'Save Changes'}
        </Button>
      </header>

      <div className="cms__tabs">
        <div role="tablist" aria-label="Sections">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={t === tab} aria-controls="section-form" onClick={() => setTab(t)}>
              {TAB_LABEL[t]}
              {pending[t].length > 0 && <span aria-label={`${pending[t].length} pending`}>{pending[t].length}</span>}
            </button>
          ))}
        </div>
        {total ? <StatusPill tone="warning">{total} sens pending</StatusPill> : <StatusPill tone="success">Approved</StatusPill>}
      </div>

      <div className="cms__body">
        <section ref={form} key={`${tab}-${review}`} id="section-form" role="tabpanel" className="card form">
          <h2>{SECTION_TITLE[tab]}</h2>
          <Form content={content} edit={edit} />
        </section>
        <Preview content={content} tab={tab} />
      </div>

      {asking && (
        <ReviewDialog
          pending={pending}
          onClose={() => setAsking(false)}
          onSave={commit}
          onReview={(t) => {
            setAsking(false)
            setTab(t)
            setReview((n) => n + 1)
          }}
        />
      )}
    </div>
  )
}
