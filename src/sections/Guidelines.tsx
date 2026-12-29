import type { GuidelinesView } from '../content/view'
import './guidelines.css'

export function Guidelines({ title, desc, rules }: GuidelinesView) {
  return (
    <section className="guidelines">
      <div className="guidelines__intro">
        <h2>{title}</h2>
        <p>{desc}</p>
      </div>
      <ul>
        {rules.map((rule) => (
          <li key={rule.id}>
            <h3>{rule.title}</h3>
            <p>{rule.example}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
