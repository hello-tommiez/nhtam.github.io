import type { Lang } from '../content/types'

interface Props<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  dark?: boolean
}

export function Segmented<T extends string>({ label, value, options, onChange, dark }: Props<T>) {
  return (
    <div role="group" aria-label={label} className={`segmented ${dark ? 'segmented--dark' : ''}`}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const LANG_OPTIONS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'EN' },
  { value: 'vi', label: 'VN' },
]
