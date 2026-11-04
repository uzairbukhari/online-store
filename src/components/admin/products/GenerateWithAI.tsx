'use client'

import { toast, useConfig, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import type { UIFieldClientComponent } from 'payload'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const MAX_BYTES = 5 * 1024 * 1024
// FLUX needs a reference under 512x512; the Worker cannot resize, so the browser does.
const shrink = async (file: File): Promise<Blob | null> => {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  } catch {
    return null
  }
}

const EXAMPLE = 'Price 250, sale price 199, 10 in stock, sizes one size, colors cognac and black, soft leather'

const styles = {
  card: { marginBottom: 24, padding: 20, border: '1px solid var(--theme-elevation-150)', borderRadius: 12, background: 'var(--theme-elevation-50)' },
  title: { margin: 0, fontSize: 16, fontWeight: 600 },
  hint: { margin: '4px 0 0', color: 'var(--theme-elevation-600)', fontSize: 13 },
  grid: { display: 'grid', gridTemplateColumns: 'minmax(160px, 220px) 1fr', gap: 16, marginTop: 16 },
  drop: {
    display: 'flex', flexDirection: 'column' as const, alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 200,
    border: '2px dashed var(--theme-elevation-250)', borderRadius: 10, background: 'var(--theme-bg)', cursor: 'pointer',
    textAlign: 'center' as const, padding: 12, overflow: 'hidden', color: 'var(--theme-elevation-600)', fontSize: 13,
  },
  textarea: {
    width: '100%', minHeight: 200, padding: 12, borderRadius: 10, border: '1px solid var(--theme-elevation-150)',
    background: 'var(--theme-bg)', color: 'var(--theme-text)', font: 'inherit', fontSize: 14, resize: 'vertical' as const,
  },
}

// Full-screen loader that blocks every click and key while the draft is being made (it can take up to a minute).
function BusyOverlay({ extra }: { extra: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const stop = (e: KeyboardEvent) => {
      // Keep focus out of the form underneath; Escape and Tab do nothing until it finishes.
      e.preventDefault()
      e.stopPropagation()
    }
    const guard = (e: BeforeUnloadEvent) => e.preventDefault()
    document.addEventListener('keydown', stop, true)
    window.addEventListener('beforeunload', guard)
    return () => {
      document.removeEventListener('keydown', stop, true)
      window.removeEventListener('beforeunload', guard)
      previous?.focus?.()
    }
  }, [])

  return createPortal(
    <div
      ref={ref}
      tabIndex={-1}
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-busy="true"
      aria-label="Generating your product"
      style={{
        position: 'fixed', inset: 0, zIndex: 2147483000, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(20, 14, 12, 0.55)', backdropFilter: 'blur(2px)', cursor: 'progress', outline: 'none',
      }}
    >
      <style>{'@keyframes gen-ai-spin{to{transform:rotate(360deg)}}'}</style>
      <div style={{ background: 'var(--theme-bg)', color: 'var(--theme-text)', borderRadius: 16, padding: '28px 36px', maxWidth: 420, textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,.35)' }}>
        <div
          aria-hidden="true"
          style={{ width: 44, height: 44, margin: '0 auto 16px', borderRadius: '50%', border: '4px solid var(--theme-elevation-150)', borderTopColor: 'var(--counter-accent, #b82b5e)', animation: 'gen-ai-spin 0.9s linear infinite' }}
        />
        <p style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Creating your product…</p>
        <p style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--theme-elevation-600)' }}>
          Reading the photo and writing the details{extra ? ', then making extra photos' : ''}. This can take up to a minute. Please keep this page open.
        </p>
      </div>
    </div>,
    document.body,
  )
}

// Add Product page: upload a photo, describe the product, get a draft opened for review.
export const GenerateWithAI: UIFieldClientComponent = () => {
  const { id } = useDocumentInfo()
  const router = useRouter()
  const { config } = useConfig()
  const tenant = useFormFields(([fields]) => fields.tenant?.value)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [extra, setExtra] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!file) return setPreview(null)
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  if (id) return null

  const pick = (picked: File | null | undefined) => {
    if (!picked) return
    if (!/^image\/(jpeg|png|webp|gif)$/.test(picked.type)) return setError('Use a JPEG, PNG, WebP or GIF photo.')
    if (picked.size > MAX_BYTES) return setError('The photo must be 5 MB or smaller.')
    setError(null)
    setFile(picked)
  }

  const submit = async () => {
    if (!file) return setError('Add a product photo.')
    if (!notes.trim()) return setError('Add a few details, at least the price.')
    setBusy(true)
    setError(null)
    try {
      const body = new FormData()
      body.append('image', file)
      body.append('notes', notes)
      if (extra) {
        const reference = await shrink(file)
        if (reference) {
          body.append('reference', reference, 'reference.png')
          body.append('extraPhotos', '1')
        }
      }
      const tenantId = tenant && typeof tenant === 'object' && 'id' in tenant ? tenant.id : tenant
      if (tenantId) body.append('tenant', String(tenantId))
      const response = await fetch('/api/products/generate', { method: 'POST', credentials: 'include', body })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error ?? 'Could not generate the product')
      if (extra && !result.extraPhotos) toast.info('The extra photos could not be made this time. Add them from the Photos tab.')
      toast.success(result.priceMissing ? 'Draft created. Add the price before publishing.' : 'Draft created. Check it, then publish.')
      // Client-side navigation: a full page load would trigger the browser's "leave site?" prompt.
      router.push(`${config.routes.admin}/collections/products/${result.id}`)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const overlay = busy ? <BusyOverlay extra={extra} /> : null

  if (!open) {
    return (
      <div style={{ ...styles.card, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <p style={styles.title}>Short on time?</p>
          <p style={styles.hint}>Upload a photo and a few details and AI will write the product for you.</p>
        </div>
        <button type="button" className="btn btn--style-primary btn--size-medium" style={{ margin: 0 }} onClick={() => setOpen(true)}>
          <span className="btn__content">✨ Generate product with AI</span>
        </button>
      </div>
    )
  }

  return (
    <div style={styles.card} aria-disabled={busy}>
      {overlay}
      <p style={styles.title}>✨ Generate product with AI</p>
      <p style={styles.hint}>
        You get a draft with title, description, details, colors and category. Nothing is published until you say so.
      </p>
      <div style={styles.grid}>
        <div
          role="button"
          tabIndex={0}
          style={styles.drop}
          onClick={() => !busy && inputRef.current?.click()}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            pick(e.dataTransfer.files[0])
          }}
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Product photo preview" style={{ maxWidth: '100%', maxHeight: 190, objectFit: 'contain', borderRadius: 6 }} />
          ) : (
            <>
              <strong style={{ color: 'var(--theme-text)' }}>Add a photo</strong>
              <span>Click or drop it here. JPEG, PNG or WebP, up to 5 MB.</span>
            </>
          )}
          {file ? <span>{file.name} · click to change</span> : null}
          <input ref={inputRef} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        <div>
          <textarea
            style={styles.textarea}
            value={notes}
            disabled={busy}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={`Describe the product. e.g. ${EXAMPLE}`}
            aria-label="Product details"
          />
          <button type="button" className="btn btn--style-pill btn--size-small" style={{ margin: '8px 0 0' }} disabled={busy} onClick={() => setNotes(EXAMPLE)}>
            <span className="btn__content">Use an example</span>
          </button>
        </div>
      </div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, fontSize: 14 }}>
        <input type="checkbox" checked={extra} disabled={busy} onChange={(e) => setExtra(e.target.checked)} />
        Also generate extra photos (side, back and top-down views). Uses part of the daily free AI allowance.
      </label>
      {error ? (
        <div role="alert" style={{ marginTop: 12, padding: '8px 12px', borderRadius: 8, color: 'var(--theme-error-750)', background: 'var(--theme-error-100)' }}>
          {error}
        </div>
      ) : null}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16 }}>
        <button type="button" className="btn btn--style-primary btn--size-medium" style={{ margin: 0 }} disabled={busy} onClick={submit}>
          <span className="btn__content">{busy ? 'Generating… this can take up to a minute' : 'Generate draft'}</span>
        </button>
        <button type="button" className="btn btn--style-secondary btn--size-medium" style={{ margin: 0 }} disabled={busy} onClick={() => setOpen(false)}>
          <span className="btn__content">Cancel</span>
        </button>
      </div>
    </div>
  )
}
