import { Link } from 'react-router-dom'
import { contact } from '../content/contact'
import { useLang } from '../i18n'
import { Button, ButtonLink } from './Button'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { SmartLink } from './SmartLink'
import './footer.css'

const PROJECTS = ['Perfima', 'XPlore', 'Yarniez']

export function Footer() {
  const { t } = useLang()
  const soon = { 'aria-disabled': true, title: t('soon') }
  return (
    <footer className="footer">
      <div className="footer__main">
        <div className="footer__intro">
          <Logo color="brand" />
          <h2>{t('footerTitle')}</h2>
          <p>{t('footerDesc')}</p>
        </div>
        <div className="footer__columns">
          <section>
            <h3>{t('pages')}</h3>
            <Link to="/">{t('about')}</Link>
            <span {...soon}>{t('projects')}</span>
            <span {...soon}>{t('blog')}</span>
          </section>
          <section>
            <h3>{t('projects')}</h3>
            {PROJECTS.map((name) => (
              <span key={name} {...soon}>
                {name}
              </span>
            ))}
          </section>
          <section>
            <h3>{t('contact')}</h3>
            {contact.email ? <SmartLink href={`mailto:${contact.email}`}>{t('emailMe')}</SmartLink> : <span {...soon}>{t('emailMe')}</span>}
            <span {...soon}>{t('resume')}</span>
          </section>
          <section>
            <h3>{t('social')}</h3>
            <div className="footer__social">
              <ButtonLink tone="neutral" size="lg" iconOnly aria-label="LinkedIn" href={contact.linkedin}>
                <Icon name="linkedin" />
              </ButtonLink>
              <ButtonLink tone="neutral" size="lg" iconOnly aria-label="Instagram" href={contact.instagram}>
                <Icon name="instagram" />
              </ButtonLink>
            </div>
          </section>
        </div>
      </div>
      <div className="footer__bottom">
        <p>{t('copyright')}</p>
        <Button tone="neutral" size="lg" iconOnly aria-label={t('backToTop')} onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}>
          <Icon name="arrowUp" />
        </Button>
      </div>
    </footer>
  )
}
