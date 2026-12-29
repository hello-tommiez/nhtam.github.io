import type { PageView } from '../content/view'
import { hasContent } from '../content/view'
import { useLang } from '../i18n'
import { About } from './About'
import { Guidelines } from './Guidelines'
import { Hero } from './Hero'
import { Journey } from './Journey'

/** The About page's sections. One stays out, drawings included, until the CMS has something for it. */
export function Sections({ view, only }: { view: PageView; only?: keyof PageView }) {
  const { lang } = useLang()
  const shows = (key: keyof PageView) => (!only || only === key) && hasContent(view, key)
  return (
    <>
      {shows('hero') && <Hero key={lang} {...view.hero} />}
      {shows('about') && <About {...view.about} />}
      {shows('journey') && <Journey {...view.journey} />}
      {shows('guidelines') && <Guidelines {...view.guidelines} />}
    </>
  )
}
