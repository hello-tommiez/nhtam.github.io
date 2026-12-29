import { useEffect, useRef, useState } from 'react'
import { LANG_OPTIONS, Segmented } from '../components/Segmented'
import type { AboutContent, Lang } from '../content/types'
import { toView } from '../content/view'
import { FixedLang } from '../i18n'
import { About } from '../sections/About'
import { Guidelines } from '../sections/Guidelines'
import { Hero } from '../sections/Hero'
import { Journey } from '../sections/Journey'
import type { Tab } from './pending'
import '../styles/page.css'

const WIDTH = { desktop: 1440, mobile: 390 }
type Device = keyof typeof WIDTH

const DEVICES: { value: Device; label: string }[] = [
  { value: 'desktop', label: 'Desktop' },
  { value: 'mobile', label: 'Mobile' },
]

/** Shows the real website section with the unsaved draft, scaled to fit the card. */
export function Preview({ content, tab }: { content: AboutContent; tab: Tab }) {
  const [device, setDevice] = useState<Device>('desktop')
  const [lang, setLang] = useState<Lang>('en')
  const frame = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ frame: 426, height: 0 })
  const scale = size.frame / WIDTH[device]
  const view = toView(content, lang, 'draft')

  useEffect(() => {
    const observer = new ResizeObserver(() =>
      setSize({ frame: frame.current?.clientWidth ?? 0, height: page.current?.offsetHeight ?? 0 }),
    )
    if (frame.current) observer.observe(frame.current)
    if (page.current) observer.observe(page.current)
    return () => observer.disconnect()
  }, [])

  return (
    <section className="card preview">
      <h2>Preview</h2>
      <div className="preview__controls">
        <Segmented label="Device" value={device} options={DEVICES} onChange={setDevice} />
        <Segmented label="Language" value={lang} options={LANG_OPTIONS} onChange={setLang} />
      </div>
      <div ref={frame} className="preview__frame" style={{ height: size.height * scale + 2 }}>
        <div ref={page} inert className="page" style={{ width: WIDTH[device], transform: `scale(${scale})` }}>
          <FixedLang lang={lang}>
            {tab === 'hero' && <Hero key={lang} {...view.hero} />}
            {tab === 'about' && <About {...view.about} />}
            {tab === 'journey' && <Journey {...view.journey} />}
            {tab === 'guidelines' && <Guidelines {...view.guidelines} />}
          </FixedLang>
        </div>
      </div>
    </section>
  )
}
