import type { AnchorHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'

/** Router link for site paths ("/projects"), plain anchor for everything else. */
export function SmartLink({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  if (/^\/(?!\/)/.test(href)) return <Link to={href} {...rest} />
  const external = /^https?:/.test(href)
  // Links come from the CMS; anything that is not a web, mail or phone link stays inert.
  const safe = external || /^(mailto:|tel:|#)/.test(href)
  return <a href={safe ? href : undefined} {...(external && { target: '_blank', rel: 'noreferrer' })} {...rest} />
}
