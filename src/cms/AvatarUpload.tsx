import { useRef, useState } from 'react'
import uploadIcon from '../assets/icons/upload.svg'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { asset } from '../site'
import { uploadAvatar } from './api'

const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE = 500 * 1024

export function AvatarUpload({ value, onChange }: { value: string; onChange: (path: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pick = () => input.current?.click()

  async function upload(file: File) {
    if (!TYPES.includes(file.type)) return setError('Use a JPG, PNG or WebP image.')
    if (file.size > MAX_SIZE) return setError(`This image is ${Math.ceil(file.size / 1024)}KB. The limit is 500KB.`)
    setBusy(true)
    setError('')
    try {
      onChange((await uploadAvatar(file)).path)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="avatar">
      {value ? (
        <div className="avatar__frame avatar__frame--filled">
          <img src={asset(value)} alt="Avatar" />
          <span className="avatar__tick">
            <Icon name="tick" size={16} />
          </span>
          <div className="avatar__actions">
            <Button tone="neutral" size="sm" iconOnly aria-label="Replace avatar" disabled={busy} onClick={pick}>
              <Icon name="refresh" size={16} />
            </Button>
            <Button tone="neutral" size="sm" iconOnly aria-label="Remove avatar" disabled={busy} onClick={() => onChange('')}>
              <Icon name="trash" size={16} />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="avatar__frame avatar__frame--empty"
          disabled={busy}
          onClick={pick}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const file = e.dataTransfer.files[0]
            if (file) void upload(file)
          }}
        >
          <span className="avatar__coin">
            <img src={uploadIcon} alt="" />
          </span>
          <b>{busy ? 'Uploading…' : 'Avatar'}</b>
          <small>
            448 × 560
            <br />
            Max 500KB
          </small>
        </button>
      )}
      <input
        ref={input}
        type="file"
        hidden
        accept={TYPES.join(',')}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void upload(file)
        }}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
