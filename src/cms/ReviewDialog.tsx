import { useEffect, useRef } from 'react'
import { Icon } from '../components/Icon'
import { SECTION_TITLE, TABS, type Tab } from './pending'

interface Props {
  pending: Record<Tab, string[]>
  onClose: () => void
  onSave: () => void
  onReview: (tab: Tab) => void
}

export function ReviewDialog({ pending, onClose, onSave, onReview }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const tabs = TABS.filter((tab) => pending[tab].length > 0)
  const total = tabs.reduce((sum, tab) => sum + pending[tab].length, 0)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="review-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="dialog__box">
        <header>
          <span className="dialog__icon">
            <Icon name="alert" />
          </span>
          <div>
            <h2 id="review-title">
              {total} {total === 1 ? 'sentence' : 'sentences'} left to review
            </h2>
            <p>If saved, the website keeps the previous version.</p>
          </div>
          <button type="button" className="dialog__close" aria-label="Close" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </header>
        <ul>
          {tabs.map((tab) => (
            <li key={tab}>
              <button type="button" onClick={() => onReview(tab)}>
                <span>
                  {SECTION_TITLE[tab]}
                  <small>{pending[tab].join(', ')}</small>
                </span>
                <em>{pending[tab].length} sens</em>
                <Icon name="chevronDown" size={16} />
              </button>
            </li>
          ))}
        </ul>
        <footer>
          <button type="button" className="dialog__save" onClick={onSave}>
            Save changes
          </button>
          <button type="button" className="dialog__review" onClick={() => onReview(tabs[0])}>
            Review
          </button>
        </footer>
      </div>
    </dialog>
  )
}
