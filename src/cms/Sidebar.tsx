import { NavLink } from 'react-router-dom'
import logo from '../assets/brand/logo-cms.svg'

interface Item {
  title: string
  desc: string
  to?: string
}

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Page',
    items: [
      { title: 'About', desc: 'Giới thiệu', to: '/cms/about' },
      { title: 'Projects', desc: 'Dự án' },
      { title: 'Blogs', desc: 'Bài viết' },
      { title: 'Contact', desc: 'Liên hệ' },
    ],
  },
  {
    title: 'System',
    items: [
      { title: 'Show Case', desc: 'Case studies' },
      { title: 'Certificates', desc: 'Chứng chỉ' },
      { title: 'Site settings', desc: 'Cài đặt hệ thống' },
    ],
  },
]

export function Sidebar() {
  return (
    <aside className="sidebar">
      <img className="sidebar__logo" src={logo} alt="TM CMS" />
      <nav>
        {GROUPS.map((group) => (
          <section key={group.title}>
            <h2 className="divider">{group.title}</h2>
            {group.items.map((item) => {
              const text = (
                <>
                  {item.title}
                  <small>{item.desc}</small>
                </>
              )
              return item.to ? (
                <NavLink key={item.title} to={item.to} className="sidebar__item">
                  {text}
                </NavLink>
              ) : (
                <span key={item.title} className="sidebar__item" aria-disabled title="Not built yet">
                  {text}
                </span>
              )
            })}
          </section>
        ))}
      </nav>
    </aside>
  )
}
