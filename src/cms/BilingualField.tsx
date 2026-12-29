import { useId, useRef, useState } from 'react'
import { Button } from '../components/Button'
import { applyTranslation, approve, canApprove, editEn, editVi, isEmpty, isPending } from '../content/field'
import type { Field } from '../content/types'
import { ApiError, translate } from './api'
import { StatusPill } from './StatusPill'
import { TextInput } from './TextInput'

export type FieldUpdate = (update: (field: Field) => Field) => void

interface Props {
  label: string
  field: Field
  onChange: FieldUpdate
  multiline?: boolean
}

export function BilingualField({ label, field, onChange, multiline }: Props) {
  const id = useId()
  const [translating, setTranslating] = useState(false)
  const [error, setError] = useState('')
  const asked = useRef(field.vi)
  const pending = isPending(field)

  async function runTranslate() {
    const source = field.vi
    if (!source.trim()) return
    asked.current = source
    setTranslating(true)
    setError('')
    try {
      const { text } = await translate(source)
      onChange((f) => applyTranslation(f, source, text))
    } catch (e) {
      const notConnected = e instanceof ApiError && e.status === 501
      setError(notConnected ? 'Auto translate isn’t connected yet. Write the English, then accept.' : 'Couldn’t translate. Try again.')
    } finally {
      setTranslating(false)
    }
  }

  return (
    <div className="field" data-pending={pending || undefined}>
      <div className="field__head">
        <label htmlFor={`${id}-vi`}>{label}</label>
        {translating ? (
          <StatusPill tone="info">Translating</StatusPill>
        ) : pending ? (
          <StatusPill tone="warning">Pending approval</StatusPill>
        ) : (
          !isEmpty(field) && <StatusPill tone="success">Approved</StatusPill>
        )}
      </div>
      <div className="field__pair">
        <TextInput
          id={`${id}-vi`}
          multiline={multiline}
          lang="vi"
          placeholder="Enter Vietnamese"
          value={field.vi}
          onChange={(value) => onChange((f) => editVi(f, value))}
          onBlur={() => pending && field.vi !== asked.current && runTranslate()}
        />
        <TextInput
          multiline={multiline}
          lang="en"
          aria-label={`${label}, English`}
          placeholder={translating ? 'Translating…' : 'Auto translate'}
          readOnly={translating}
          data-translating={translating || undefined}
          value={translating ? '' : field.en}
          onChange={(value) => onChange((f) => editEn(f, value))}
        />
      </div>
      {pending && !translating && (
        <div className="field__review">
          {error && <p role="status">{error}</p>}
          <Button size="sm" disabled={!canApprove(field)} onClick={() => onChange(approve)}>
            Accept
          </Button>
          <Button text disabled={!field.vi.trim()} onClick={runTranslate}>
            Retranslate
          </Button>
        </div>
      )}
    </div>
  )
}
