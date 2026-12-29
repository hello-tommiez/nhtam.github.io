import { useEffect, useState } from 'react'
import scene from '../assets/illustration/desk-scene.svg'
import backdrop from '../assets/illustration/room-backdrop.svg'
import { RevealText } from '../components/RevealText'
import { SmartLink } from '../components/SmartLink'
import type { HotspotKey } from '../content/types'
import type { HeroView } from '../content/view'
import './hero.css'

const TITLE_INTERVAL = 4000
const HOTSPOTS: HotspotKey[] = ['laptop', 'paper', 'cup']

function useRotation(count: number) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (count < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setIndex((i) => i + 1), TITLE_INTERVAL)
    return () => clearInterval(timer)
  }, [count])
  return count ? index % count : 0
}

export function Hero({ titles, desc, actions }: HeroView) {
  const current = useRotation(titles.length)
  return (
    <section className="hero">
      <h1>
        {/* Every title takes the same grid cell, so the tallest one sets the height. */}
        {titles.map((title, i) => (
          <span key={i} aria-hidden className="hero__sizer">
            {title}
          </span>
        ))}
        {titles[current] && (
          <span key={current}>
            <RevealText text={titles[current]} />
          </span>
        )}
      </h1>
      <p>{desc}</p>
      <div className="hero__scene">
        <img className="hero__backdrop" src={backdrop} alt="" />
        <img className="hero__desk" src={scene} alt="" />
        {HOTSPOTS.map(
          (key) =>
            actions[key].label && (
              <SmartLink key={key} href={actions[key].link} className={`hotspot hotspot--${key}`}>
                <span>{actions[key].label}</span>
              </SmartLink>
            ),
        )}
      </div>
    </section>
  )
}
