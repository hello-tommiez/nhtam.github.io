import badgeCode from '../assets/decor/badge-code.svg'
import badgePen from '../assets/decor/badge-pen.svg'
import corner from '../assets/decor/corner.svg'
import dots from '../assets/decor/dot-grid.svg'
import { RevealText } from '../components/RevealText'
import { certificates } from '../content/certificates'
import type { AboutView } from '../content/view'
import { useLang } from '../i18n'
import { asset } from '../site'
import './about.css'

export function About({ avatar, title, intro, experience, now, certTitle, certificates: shown }: AboutView) {
  const { lang, t } = useLang()
  const badges = certificates.filter((c) => shown.includes(c.id))
  return (
    <section className="about">
      <img className="about__corner" src={corner} alt="" />
      <div className="about__content">
        <h2>
          <RevealText key={lang} text={title} />
        </h2>
        <div className="about__text">
          <p>{intro}</p>
          <p>{experience}</p>
          <p>{now}</p>
        </div>
        {badges.length > 0 && (
          <>
            <h3>{certTitle}</h3>
            <ul className="about__badges">
              {badges.map((c) => (
                <li key={c.id}>
                  <img src={c.medal} alt={`${c.name[lang]}, ${c.issuer[lang]}`} title={c.name[lang]} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div className="portrait">
        <img className="portrait__dots" src={dots} alt="" />
        <div className="portrait__frame">{avatar && <img src={asset(avatar)} alt={t('portraitAlt')} />}</div>
        <img className="portrait__pen" src={badgePen} alt="" />
        <img className="portrait__code" src={badgeCode} alt="" />
      </div>
    </section>
  )
}
