import { useEffect, useState } from 'react'
import { Button } from './components/Button'
import { Footer } from './components/Footer'
import { Navbar } from './components/Navbar'
import type { Lang } from './content/types'
import { useAboutContent } from './content/useAboutContent'
import { toView } from './content/view'
import { FixedLang, savedLang, saveLang, useLang } from './i18n'
import { Sections } from './sections/Sections'
import './styles/page.css'

export default function AboutPage() {
  const [lang, setLang] = useState<Lang>(savedLang)
  const { content, error } = useAboutContent()

  useEffect(() => {
    document.documentElement.lang = lang
    saveLang(lang)
  }, [lang])

  return (
    <FixedLang lang={lang}>
      <div className="page page--full">
        <Navbar onLangChange={setLang} />
        <main>
          {content && <Sections view={toView(content, lang, 'live')} />}
          {error && <LoadError />}
        </main>
        <Footer />
      </div>
    </FixedLang>
  )
}

function LoadError() {
  const { t } = useLang()
  return (
    <div className="page__note" role="alert">
      <p>{t('loadError')}</p>
      <Button onClick={() => location.reload()}>{t('retry')}</Button>
    </div>
  )
}
