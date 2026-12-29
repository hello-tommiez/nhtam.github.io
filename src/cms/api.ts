import type { AboutContent } from '../content/types'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

async function call<T>(method: string, path: string, body: BodyInit, type: string): Promise<T> {
  const res = await fetch(`/api${path}`, { method, body, headers: { 'content-type': type } })
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`)
  return data
}

export const saveContent = (content: AboutContent) =>
  call<{ ok: true }>('PUT', '/content/about', JSON.stringify(content), 'application/json')

export const uploadAvatar = (file: File) => call<{ path: string }>('POST', '/avatar', file, file.type)

export const translate = (text: string) => call<{ text: string }>('POST', '/translate', JSON.stringify({ text }), 'application/json')
