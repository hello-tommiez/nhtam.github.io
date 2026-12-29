import alert from '../assets/icons/alert.svg'
import chevronDown from '../assets/icons/chevron-down.svg'
import close from '../assets/icons/close.svg'
import trash from '../assets/icons/delete.svg'
import refresh from '../assets/icons/refresh.svg'
import tick from '../assets/icons/tick.svg'

/** Glyph file and its size inside the 24px icon box. */
const icons = {
  alert: [alert, 21.5, 20.5],
  chevronDown: [chevronDown, 13.5, 7.5],
  close: [close, 15.5, 15.5],
  refresh: [refresh, 21.5, 21.5],
  tick: [tick, 15.5, 12.5],
  trash: [trash, 19.5, 21.5],
} as const

export type IconName = keyof typeof icons

/** Decorative icon painted in the current text color. */
export function Icon({ name, size = 24, className = '' }: { name: IconName; size?: number; className?: string }) {
  const [src, width, height] = icons[name]
  const k = size / 24
  const mask = `url("${src}") center / ${width * k}px ${height * k}px no-repeat`
  return <span aria-hidden className={`icon ${className}`} style={{ width: size, height: size, mask, WebkitMask: mask }} />
}
