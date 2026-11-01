'use client'

import { toast, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'
import { useState } from 'react'

// Shown on the Add Product page: upload a photo, describe the product, get a draft.
export const GenerateWithAI: UIFieldClientComponent = () => {
  const { id } = useDocumentInfo()
  const tenant = useFormFields(([fields]) => fields.tenant?.value)
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (id) return null

  const submit = async () => {
    if (!file) return setError('Add a product photo.')
    setBusy(true)
    setError(null)
    try {
      const body = new FormData()
      body.append('image', file)
      body.append('notes', notes)
      const tenantId = tenant && typeof tenant === 'object' && 'id' in tenant ? tenant.id : tenant
      if (tenantId) body.append('tenant', String(tenantId))
      const response = await fetch('/api/products/generate', { method: 'POST', credentials: 'include', body })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error ?? 'Could not generate the product')
      toast.success(result.priceMissing ? 'Draft created. Add the price before publishing.' : 'Draft created. Check it, then publish.')
      window.location.assign(`/admin/collections/products/${result.id}`)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div style={{ marginBottom: 24, padding: 16, border: '1px solid var(--theme-elevation-150)', borderRadius: 8 }}>
      {!open ? (
        <button type="button" className="btn btn--style-secondary btn--size-medium" onClick={() => setOpen(true)}>
          <span className="btn__content">Generate product with AI</span>
        </button>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          <strong>Generate product with AI</strong>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <textarea
            rows={5}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Price, sale price, stock, sizes, colors, material, anything else. e.g. Price 250, sale from 320, 10 in stock, colors cognac and black"
            style={{ width: '100%', padding: 8 }}
          />
          {error ? <div role="alert" style={{ color: 'var(--theme-error-500)' }}>{error}</div> : null}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn--style-primary btn--size-medium" disabled={busy} onClick={submit}>
              <span className="btn__content">{busy ? 'Generating…' : 'Generate'}</span>
            </button>
            <button type="button" className="btn btn--style-secondary btn--size-medium" disabled={busy} onClick={() => setOpen(false)}>
              <span className="btn__content">Cancel</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
