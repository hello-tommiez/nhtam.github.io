import type { JourneyView } from '../content/view'
import './journey.css'

export function Journey({ title, desc, stages }: JourneyView) {
  return (
    <section className="journey">
      <h2>{title}</h2>
      <p className="journey__desc">{desc}</p>
      <ol>
        {stages.map((stage, i) => (
          <li key={stage.id} className={`stage ${stage.current ? 'stage--current' : ''} ${i === stages.length - 1 ? 'stage--last' : ''}`}>
            <time>{stage.start}</time>
            <div className="stage__track" />
            <h3>{stage.role}</h3>
            <p className="stage__company">{stage.company}</p>
            <p className="stage__desc">{stage.desc}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
