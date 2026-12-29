import { useId, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { TextInput } from './TextInput'

export function TextField({ label, value, placeholder, onChange }: { label: string; value: string; placeholder: string; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <div className="field">
      <div className="field__head">
        <label htmlFor={id}>{label}</label>
      </div>
      <TextInput id={id} value={value} placeholder={placeholder} onChange={onChange} />
    </div>
  )
}

export function Switch({ checked, onChange, children, small }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode; small?: boolean }) {
  return (
    <label className={`switch ${small ? 'switch--small' : ''}`}>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  )
}

export function Divider({ children }: { children: ReactNode }) {
  return <h3 className="divider">{children}</h3>
}

export function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <div className="add">
      <Button tone="neutral" size="sm" onClick={onClick}>
        + {children}
      </Button>
    </div>
  )
}

interface AccordionProps {
  title: string
  meta?: string
  open: boolean
  onToggle: () => void
  onRemove: () => void
  children: ReactNode
}

export function AccordionItem({ title, meta, open, onToggle, onRemove, children }: AccordionProps) {
  const id = useId()
  return (
    <section className="accordion">
      <h4>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle}>
          <span>
            <b>{title}</b>
            {meta && <small>{meta}</small>}
          </span>
          <Icon name="chevronDown" size={20} />
        </button>
      </h4>
      {open && (
        <div id={id} className="accordion__body">
          {children}
          <Button text className="accordion__remove" onClick={onRemove}>
            Remove
          </Button>
        </div>
      )}
    </section>
  )
}
