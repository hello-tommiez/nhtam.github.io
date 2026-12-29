import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react'
import { SmartLink } from './SmartLink'

interface Look {
  tone?: 'brand' | 'neutral'
  size?: 'sm' | 'md' | 'lg'
  /** Square button that holds only an icon. */
  iconOnly?: boolean
  /** Plain text button. */
  text?: boolean
}

function classes({ tone = 'brand', size = 'md', iconOnly, text }: Look, extra = '') {
  if (text) return `button-text ${extra}`
  return `button button--${tone} button--${size} ${iconOnly ? 'button--icon' : ''} ${extra}`
}

export function Button({ tone, size, iconOnly, text, className, ...rest }: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={classes({ tone, size, iconOnly, text }, className)} {...rest} />
}

/** A link that looks like a button. Without an address it is shown but does nothing. */
export function ButtonLink({ tone, size, iconOnly, text, className, href, ...rest }: Look & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <SmartLink href={href} aria-disabled={!href || undefined} className={classes({ tone, size, iconOnly, text }, className)} {...rest} />
}
