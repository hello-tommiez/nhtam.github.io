import type { CertificateId, Pair } from './types'

export interface Certificate {
  id: CertificateId
  short: string
  medal: string
  name: Pair
  issuer: Pair
  /** Scan of the certificate, relative to the site root. */
  image?: string
}

/** Add certificates here; the CMS then lists them so their badges can be turned on. */
export const certificates: Certificate[] = []
