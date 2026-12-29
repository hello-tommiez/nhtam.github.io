import { useState } from 'react'
import { Button } from '../components/Button'
import { certificates } from '../content/certificates'
import { emptyField, isPending } from '../content/field'
import type { AboutContent, Field, HotspotKey } from '../content/types'
import { AvatarUpload } from './AvatarUpload'
import { BilingualField, type FieldUpdate } from './BilingualField'
import { AccordionItem, AddButton, Divider, Switch, TextField } from './controls'

export interface TabProps {
  content: AboutContent
  /** Changes a draft copy of the content in place. */
  edit: (change: (draft: AboutContent) => void) => void
}

/** Connects a field to its input. `find` returns undefined once the item has been removed. */
const bind =
  (edit: TabProps['edit'], find: (draft: AboutContent) => Field | undefined): FieldUpdate =>
  (update) =>
    edit((draft) => {
      const field = find(draft)
      if (!field) return
      const next = update({ ...field })
      if (!next.live) delete field.live
      Object.assign(field, next)
    })

const ACTIONS: { key: HotspotKey; label: string }[] = [
  { key: 'laptop', label: 'Laptop' },
  { key: 'paper', label: 'Paper' },
  { key: 'cup', label: 'Cup' },
]

export function HeroTab({ content, edit }: TabProps) {
  const { hero } = content
  const last = hero.titles.length - 1
  return (
    <>
      {hero.titles.map((title, i) => (
        <BilingualField key={i} multiline label={`Title ${i + 1}`} field={title} onChange={bind(edit, (d) => d.hero.titles[i])} />
      ))}
      {last > 0 && (
        <Button text className="remove-last" onClick={() => edit((d) => void d.hero.titles.pop())}>
          Remove Title {last + 1}
        </Button>
      )}
      <AddButton onClick={() => edit((d) => void d.hero.titles.push(emptyField()))}>Add Title</AddButton>
      <BilingualField multiline label="Description" field={hero.desc} onChange={bind(edit, (d) => d.hero.desc)} />
      <Divider>Actions</Divider>
      {ACTIONS.map(({ key, label }) => (
        <div key={key} className="action">
          <BilingualField label={label} field={hero.actions[key].label} onChange={bind(edit, (d) => d.hero.actions[key].label)} />
          <TextField
            label="Link"
            placeholder="/connect"
            value={hero.actions[key].link}
            onChange={(link) => edit((d) => void (d.hero.actions[key].link = link))}
          />
        </div>
      ))}
    </>
  )
}

export function AboutTab({ content, edit }: TabProps) {
  const { about } = content
  return (
    <>
      <div className="about-top">
        <AvatarUpload value={about.avatar} onChange={(path) => edit((d) => void (d.about.avatar = path))} />
        <div className="about-top__fields">
          <BilingualField multiline label="Title" field={about.title} onChange={bind(edit, (d) => d.about.title)} />
          <BilingualField label="Highlight" field={about.highlight} onChange={bind(edit, (d) => d.about.highlight)} />
        </div>
      </div>
      <BilingualField multiline label="Intro" field={about.intro} onChange={bind(edit, (d) => d.about.intro)} />
      <BilingualField multiline label="Experience" field={about.experience} onChange={bind(edit, (d) => d.about.experience)} />
      <BilingualField multiline label="Now" field={about.now} onChange={bind(edit, (d) => d.about.now)} />
      <Divider>Certificates</Divider>
      <BilingualField label="Header Certificate" field={about.certTitle} onChange={bind(edit, (d) => d.about.certTitle)} />
      <ul className="certs">
        {certificates.map((c) => {
          const on = about.certificates.includes(c.id)
          return (
            <li key={c.id} data-on={on || undefined}>
              <img src={c.medal} alt="" />
              <Switch
                small
                checked={on}
                onChange={(checked) =>
                  edit((d) => {
                    d.about.certificates = d.about.certificates.filter((id) => id !== c.id)
                    if (checked) d.about.certificates.push(c.id)
                  })
                }
              >
                <span>
                  <b>{c.name.en}</b>
                  <small>{c.issuer.en}</small>
                </span>
              </Switch>
            </li>
          )
        })}
      </ul>
      <div className="certs__foot">
        <p>Enable to display the badge on your website.</p>
        <Button text disabled title="The Certificates page isn’t built yet">
          Manage certificates
        </Button>
      </div>
    </>
  )
}

/** Opens the first item that still needs review, else the first one. */
function useAccordion<T extends { id: string }>(items: T[], fields: (item: T) => Field[]) {
  const [openId, setOpenId] = useState<string | undefined>(() => (items.find((item) => fields(item).some(isPending)) ?? items[0])?.id)
  return { openId, setOpenId, toggle: (id: string) => setOpenId(openId === id ? undefined : id) }
}

export function JourneyTab({ content, edit }: TabProps) {
  const { journey } = content
  const newestFirst = [...journey.stages].reverse()
  const { openId, setOpenId, toggle } = useAccordion(newestFirst, (s) => [s.role, s.desc])
  const stage = (draft: AboutContent, id: string) => draft.journey.stages.find((s) => s.id === id)
  return (
    <>
      <BilingualField label="Title" field={journey.title} onChange={bind(edit, (d) => d.journey.title)} />
      <BilingualField multiline label="Description" field={journey.desc} onChange={bind(edit, (d) => d.journey.desc)} />
      <Divider>Journey</Divider>
      <div className="stack">
        {newestFirst.map((s) => {
          const set = (values: Partial<typeof s>) => edit((d) => void Object.assign(stage(d, s.id) ?? {}, values))
          return (
            <AccordionItem
              key={s.id}
              title={s.role.en || s.role.vi || 'New journey'}
              meta={[s.company, s.start].filter(Boolean).join(' · ')}
              open={openId === s.id}
              onToggle={() => toggle(s.id)}
              onRemove={() => edit((d) => void (d.journey.stages = d.journey.stages.filter((x) => x.id !== s.id)))}
            >
              <BilingualField label="Journey name" field={s.role} onChange={bind(edit, (d) => stage(d, s.id)?.role)} />
              <div className="field__pair">
                <TextField label="Start" placeholder="MM / YYYY" value={s.start} onChange={(start) => set({ start })} />
                <TextField label="Company" placeholder="TM Studio" value={s.company} onChange={(company) => set({ company })} />
              </div>
              <BilingualField multiline label="Description" field={s.desc} onChange={bind(edit, (d) => stage(d, s.id)?.desc)} />
              <Switch checked={s.current} onChange={(current) => set({ current })}>
                Current
              </Switch>
            </AccordionItem>
          )
        })}
      </div>
      <AddButton
        onClick={() => {
          const id = crypto.randomUUID()
          edit((d) => void d.journey.stages.push({ id, role: emptyField(), start: '', company: '', desc: emptyField(), current: false }))
          setOpenId(id)
        }}
      >
        Add Journey
      </AddButton>
    </>
  )
}

export function GuidelinesTab({ content, edit }: TabProps) {
  const { guidelines } = content
  const { openId, setOpenId, toggle } = useAccordion(guidelines.rules, (r) => [r.title, r.example])
  const rule = (draft: AboutContent, id: string) => draft.guidelines.rules.find((r) => r.id === id)
  return (
    <>
      <BilingualField label="Title" field={guidelines.title} onChange={bind(edit, (d) => d.guidelines.title)} />
      <BilingualField multiline label="Description" field={guidelines.desc} onChange={bind(edit, (d) => d.guidelines.desc)} />
      <Divider>Rules</Divider>
      <div className="stack">
        {guidelines.rules.map((r) => (
          <AccordionItem
            key={r.id}
            title={r.title.en || r.title.vi || 'New guideline'}
            open={openId === r.id}
            onToggle={() => toggle(r.id)}
            onRemove={() => edit((d) => void (d.guidelines.rules = d.guidelines.rules.filter((x) => x.id !== r.id)))}
          >
            <BilingualField label="Guideline" field={r.title} onChange={bind(edit, (d) => rule(d, r.id)?.title)} />
            <BilingualField multiline label="Example" field={r.example} onChange={bind(edit, (d) => rule(d, r.id)?.example)} />
          </AccordionItem>
        ))}
      </div>
      <AddButton
        onClick={() => {
          const id = crypto.randomUUID()
          edit((d) => void d.guidelines.rules.push({ id, title: emptyField(), example: emptyField() }))
          setOpenId(id)
        }}
      >
        Add Guideline
      </AddButton>
    </>
  )
}
