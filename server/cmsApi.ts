import { createHash } from 'node:crypto'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import type { Plugin } from 'vite'
import { isAboutContent } from '../src/content/validate.ts'
import { translate } from './translate.ts'

const MAX_JSON = 1_000_000
const MAX_IMAGE = 500 * 1024
const IMAGE_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

async function readBody(req: IncomingMessage, limit: number): Promise<Buffer> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new HttpError(413, 'File is too large')
    chunks.push(chunk as Buffer)
  }
  return Buffer.concat(chunks)
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'Expected JSON')
  try {
    return JSON.parse((await readBody(req, MAX_JSON)).toString('utf8'))
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, 'Invalid JSON')
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(body))
}

/**
 * Local API behind the CMS. It only exists while `npm run dev` is running and
 * writes straight into `public/content`, which the website reads.
 */
export function cmsApi(): Plugin {
  return {
    name: 'cms-api',
    apply: 'serve',
    configureServer(server) {
      const dir = path.join(server.config.publicDir, 'content')

      server.middlewares.use('/api', async (req, res) => {
        try {
          const route = `${req.method} ${req.url?.split('?')[0]}`

          if (route === 'PUT /content/about') {
            const content = await readJson(req)
            if (!isAboutContent(content)) throw new HttpError(400, 'Content is not in the expected shape')
            await mkdir(dir, { recursive: true })
            const file = path.join(dir, 'about.json')
            await writeFile(`${file}.tmp`, JSON.stringify(content, null, 2) + '\n')
            await rename(`${file}.tmp`, file)
            return send(res, 200, { ok: true })
          }

          if (route === 'POST /avatar') {
            const ext = IMAGE_EXT[req.headers['content-type'] ?? '']
            if (!ext) throw new HttpError(415, 'Use a JPG, PNG or WebP image')
            const image = await readBody(req, MAX_IMAGE)
            const name = `portrait-${createHash('sha256').update(image).digest('hex').slice(0, 8)}.${ext}`
            await mkdir(dir, { recursive: true })
            await writeFile(path.join(dir, name), image)
            return send(res, 200, { path: `content/${name}` })
          }

          if (route === 'POST /translate') {
            const body = (await readJson(req)) as { text?: unknown }
            if (typeof body?.text !== 'string') throw new HttpError(400, 'Missing text')
            const text = await translate(body.text)
            if (text === null) throw new HttpError(501, 'Auto translate is not connected')
            return send(res, 200, { text })
          }

          throw new HttpError(404, 'Not found')
        } catch (error) {
          const status = error instanceof HttpError ? error.status : 500
          if (status === 500) server.config.logger.error(String(error))
          send(res, status, { error: error instanceof Error ? error.message : 'Unknown error' })
        }
      })
    },
  }
}
