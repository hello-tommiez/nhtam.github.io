import { useState } from 'react'
import { Link } from 'react-router-dom'
import { contact } from '../content/contact'
import type { Lang } from '../content/types'
import { useLang, type StringKey } from '../i18n'
import { Button, ButtonLink } from './Button'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { LANG_OPTIONS, Segmented } from './Segmented'
import './navbar.css'

const REST: StringKey[] = ['projects', 'blog', 'contact']

export function Navbar({ onLangChange }: { onLangChange: (lang: Lang) => void }) {
  const { lang, t } = useLang()
  const [open, setOpen] = useState(false)
  return (
    <header className="navbar" data-open={open || undefined} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <Link to="/" className="navbar__logo">
        <Logo color="mono" />
      </Link>
      <div className="navbar__menu" id="site-menu">
        <nav aria-label={t('menu')}>
          <Link to="/" aria-current="page" onClick={() => setOpen(false)}>
            {t('about')}
          </Link>
          {REST.map((key) => (
            <span key={key} aria-disabled title={t('soon')}>
              {t(key)}
            </span>
          ))}
        </nav>
        <ButtonLink href={contact.email && `mailto:${contact.email}`}>{t('emailMe')}</ButtonLink>
      </div>
      <Segmented label={t('language')} value={lang} options={LANG_OPTIONS} onChange={onLangChange} />
      <Button
        tone="neutral"
        size="sm"
        iconOnly
        className="navbar__toggle"
        aria-label={t(open ? 'closeMenu' : 'openMenu')}
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen(!open)}
      >
        <Icon name={open ? 'close' : 'menu'} size={16} />
      </Button>
    </header>
  )
}
