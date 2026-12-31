// Đọc và ghi nội dung thẳng vào repo của website qua GitHub API.
// CMS lưu vào file riêng, không có trong bộ code, nên upload code mới không ghi đè nội dung đã sửa.
const CONTENT_PATH = 'content/saved.js'
// Bản gốc đi kèm code, chỉ dùng khi CMS chưa lưu lần nào.
const FIRST_CONTENT_PATH = 'content/about.js'

class GitHubError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text)
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
}

function fromBase64(base64) {
  return new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, '')), (char) => char.charCodeAt(0)))
}

/** File nội dung là "window.ABOUT = {…}" để website mở được ngay, nên phải tách phần JSON ra. */
function parseContent(text) {
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
}

function printContent(content) {
  return `// Nội dung trang About, con trỏ và tooltip. Sửa trong CMS (/admin), không cần sửa tay file này.\nwindow.ABOUT = ${JSON.stringify(content, null, 2)}\n`
}

class Repo {
  constructor(name, token) {
    this.name = name
    this.token = token
  }

  async call(url, { method = 'GET', body } = {}) {
    let response
    try {
      response = await fetch(`https://api.github.com/${url}`, {
        method,
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${this.token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: body && JSON.stringify(body),
      })
    } catch {
      throw new GitHubError(0, 'Không kết nối được GitHub. Kiểm tra mạng rồi thử lại.')
    }
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new GitHubError(response.status, data.message ?? '')
    return data
  }

  repo(path, options) {
    return this.call(`repos/${this.name}${path}`, options)
  }

  async signIn() {
    const [user, repo] = await Promise.all([this.call('user'), this.repo('')])
    this.branch = repo.default_branch
    return user
  }

  async head() {
    const ref = await this.repo(`/git/ref/heads/${this.branch}`)
    return ref.object.sha
  }

  /** Trả về null khi repo chưa có file nội dung. */
  async contentFile(commit, path = CONTENT_PATH) {
    try {
      return await this.repo(`/contents/${path}?ref=${commit}`)
    } catch (error) {
      if (error.status === 404) return null
      throw error
    }
  }

  async load() {
    const head = await this.head()
    const saved = await this.contentFile(head)
    this.contentSha = saved?.sha ?? null
    const file = saved ?? (await this.contentFile(head, FIRST_CONTENT_PATH))
    if (file) return parseContent(fromBase64(file.content))
    const response = await fetch(`../${FIRST_CONTENT_PATH}`, { cache: 'no-store' })
    if (!response.ok) throw new GitHubError(404, `Repo chưa có file ${FIRST_CONTENT_PATH}. Hãy upload file này trước.`)
    return parseContent(await response.text())
  }

  /** `files`: file nhị phân (ảnh) ghi cùng một commit với nội dung. */
  async save(content, files = []) {
    const head = await this.head()
    const current = await this.contentFile(head)
    // Có người (hoặc tab khác) đã lưu sau khi mình mở trang: dừng lại, không ghi đè.
    if ((current?.sha ?? null) !== this.contentSha) throw new GitHubError(409, '')
    const upload = (content) => this.repo('/git/blobs', { method: 'POST', body: { content, encoding: 'base64' } })
    const [base, blob, ...extra] = await Promise.all([
      this.repo(`/git/commits/${head}`),
      upload(toBase64(printContent(content))),
      ...files.map((file) => upload(file.base64)),
    ])
    const entry = (path, sha) => ({ path, mode: '100644', type: 'blob', sha })
    const tree = await this.repo('/git/trees', {
      method: 'POST',
      body: {
        base_tree: base.tree.sha,
        tree: [entry(CONTENT_PATH, blob.sha), ...files.map((file, i) => entry(file.path, extra[i].sha))],
      },
    })
    const commit = await this.repo('/git/commits', {
      method: 'POST',
      body: { message: 'CMS: update website content', tree: tree.sha, parents: [head] },
    })
    try {
      await this.repo(`/git/refs/heads/${this.branch}`, { method: 'PATCH', body: { sha: commit.sha, force: false } })
    } catch (error) {
      if (error.status === 422) throw new GitHubError(409, '')
      throw error
    }
    this.contentSha = blob.sha
  }
}
