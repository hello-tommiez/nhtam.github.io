import type { TextareaHTMLAttributes } from 'react'

interface Props extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  multiline?: boolean
  onChange: (value: string) => void
}

/**
 * Text box for one or several lines. The one-line version is a textarea too:
 * Chrome cuts stacked Vietnamese accents ("ế" → "ê") off inside an <input> with this font.
 */
export function TextInput({ multiline, onChange, ...rest }: Props) {
  return (
    <textarea
      className={`input ${multiline ? '' : 'input--line'}`}
      rows={multiline ? undefined : 1}
      onKeyDown={(e) => {
        if (!multiline && e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault()
      }}
      onChange={(e) => onChange(multiline ? e.target.value : e.target.value.replace(/\s*\n\s*/g, ' '))}
      {...rest}
    />
  )
}
