'use client'

import { toast } from '@payloadcms/ui'
import { useId, useState, type FormEvent, type ReactNode } from 'react'

import { slugify } from '@/hooks/slugify'
import { COUNTRIES, parseNewStore, type CountryCode, type NewStoreErrors } from '@/lib/newStore'
import { DEFAULT_PRESET, PRESETS, type Preset, type PresetName, type ThemeValues } from '@/lib/theme'
import { Thumbnail, useStoreFonts } from '../ThemeStudio'
import { Icon } from '../ui/Icon'

const IDEAS = ['Dresses', 'Bags', 'Shoes', 'Jewelry', 'Beauty', 'Home', 'Accessories', 'Kids']

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (props: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className="counter-field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? `${id}-note` : undefined })}
      {note ? (
        <p id={`${id}-note`} className={error ? 'is-error' : undefined}>
          {note}
        </p>
      ) : null}
    </div>
  )
}

export function NewStoreForm() {
  useStoreFonts()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState<string | null>(null)
  const [tagline, setTagline] = useState('')
  const [country, setCountry] = useState<CountryCode>('AE')
  const [preset, setPreset] = useState<PresetName>(DEFAULT_PRESET)
  const [palette, setPalette] = useState<number | null>(null)
  const [categories, setCategories] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [shippingFee, setShippingFee] = useState('')
  const [freeFrom, setFreeFrom] = useState('')
  const [errors, setErrors] = useState<NewStoreErrors>({})
  const [busy, setBusy] = useState(false)

  const address = slug ?? slugify(name)
  const look: Preset = PRESETS[preset]
  const colors = palette === null ? {} : look.palettes[palette]
  const theme: ThemeValues = { ...look.values, ...colors }
  const { currency } = COUNTRIES[country]

  const toggle = (title: string) =>
    setCategories((list) => (list.includes(title) ? list.filter((item) => item !== title) : [...list, title]))
  const addDraft = () => {
    const title = draft.trim()
    if (title && !categories.some((item) => slugify(item) === slugify(title))) setCategories([...categories, title])
    setDraft('')
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = { name, slug: address, tagline, country, preset, palette, categories: draft.trim() ? [...categories, draft] : categories, shippingFee, freeShippingThreshold: freeFrom }
    const showErrors = (found: NewStoreErrors) => {
      setErrors(found)
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid]')?.focus())
    }
    const checked = parseNewStore(values)
    if (Object.keys(checked.errors).length) return showErrors(checked.errors)

    setErrors({})
    setBusy(true)
    try {
      const response = await fetch('/api/tenants/set-up', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) {
        if (result?.fields) showErrors(result.fields)
        throw new Error(result?.errors?.[0]?.message ?? 'The store could not be created')
      }
      toast.success(`${result.name} is ready`)
      // The store switcher reads this cookie and loads its list of stores once per page load,
      // so a full load is what puts the new store in it.
      document.cookie = `payload-tenant=${result.id}; path=/; SameSite=Lax`
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign('/admin')
    } catch (error) {
      toast.error((error as Error).message)
      setBusy(false)
    }
  }

  return (
    <form className="counter-new-store" onSubmit={submit} onInput={() => setErrors({})} noValidate>
      <div className="counter-new-store__form">
        <section className="counter-card">
          <h2 className="counter-card__title">Name</h2>
          <Field label="Store name" error={errors.name}>
            {(props) => <input {...props} value={name} maxLength={80} autoFocus onChange={(event) => setName(event.target.value)} placeholder="Shoes by Emaan" />}
          </Field>
          <Field label="Short address" hint="Used in preview links. Your own domain is added later in the store settings." error={errors.slug}>
            {(props) => <input {...props} value={address} maxLength={60} onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} onBlur={() => slug !== null && setSlug(slugify(slug) || null)} placeholder="shoes-by-emaan" />}
          </Field>
          <Field label="Tagline (optional)" hint="Becomes the headline on the home page.">
            {(props) => <input {...props} value={tagline} maxLength={140} onChange={(event) => setTagline(event.target.value)} placeholder="Made to be walked in" />}
          </Field>
        </section>

        <section className="counter-card">
          <h2 className="counter-card__title">Look</h2>
          <div className="counter-looks" role="radiogroup" aria-label="Style">
            {(Object.entries(PRESETS) as [PresetName, Preset][]).map(([value, option]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="preset"
                  value={value}
                  checked={preset === value}
                  onChange={() => {
                    setPreset(value)
                    setPalette(null)
                  }}
                />
                <Thumbnail values={option.values} name={name || 'Your store'} />
                <strong>{option.label}</strong>
                <small>{option.description}</small>
              </label>
            ))}
          </div>
          <div className="counter-swatches" role="radiogroup" aria-label="Colors">
            {[{ name: `${look.label} colors`, ...look.values }, ...look.palettes].map((option, index) => (
              <label key={`${preset}-${option.name}`}>
                <input type="radio" name="palette" checked={palette === (index ? index - 1 : null)} onChange={() => setPalette(index ? index - 1 : null)} />
                <span aria-hidden>
                  {[option.backgroundColor, option.primaryColor, option.accentColor].map((color, position) => (
                    <i key={position} style={{ background: color }} />
                  ))}
                </span>
                {option.name}
              </label>
            ))}
          </div>
        </section>

        <section className="counter-card">
          <h2 className="counter-card__title">Categories</h2>
          <p className="counter-hint">These become the store menu. Pick a few, or type your own.</p>
          <div className="counter-chips">
            {[...IDEAS, ...categories.filter((title) => !IDEAS.includes(title))].map((title) => (
              <button key={title} type="button" aria-pressed={categories.includes(title)} onClick={() => toggle(title)}>
                {categories.includes(title) ? <Icon name="check" size={12} /> : <Icon name="plus" size={12} />}
                {title}
              </button>
            ))}
          </div>
          <div className="counter-inline">
            <input
              aria-label="Add a category"
              value={draft}
              maxLength={60}
              placeholder="Add another"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                event.preventDefault()
                addDraft()
              }}
            />
            <button type="button" className="counter-btn" onClick={addDraft} disabled={!draft.trim()}>
              Add
            </button>
          </div>
        </section>

        <section className="counter-card">
          <h2 className="counter-card__title">Selling</h2>
          <Field label="Where the store sells" hint={`Prices show in ${currency}. Cash on delivery is on from the start.`}>
            {(props) => (
              <select {...props} value={country} onChange={(event) => setCountry(event.target.value as CountryCode)}>
                {Object.entries(COUNTRIES).map(([code, option]) => (
                  <option key={code} value={code}>
                    {option.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <div className="counter-field-row">
            <Field label={`Delivery fee (${currency})`} error={errors.shippingFee}>
              {(props) => <input {...props} type="number" min={0} inputMode="decimal" value={shippingFee} placeholder="0" onChange={(event) => setShippingFee(event.target.value)} />}
            </Field>
            <Field label={`Free delivery from (${currency})`} error={errors.freeShippingThreshold}>
              {(props) => <input {...props} type="number" min={0} inputMode="decimal" value={freeFrom} placeholder="Never" onChange={(event) => setFreeFrom(event.target.value)} />}
            </Field>
          </div>
        </section>
      </div>

      <aside className="counter-new-store__side">
        <div className="counter-card">
          <div className="counter-new-store__preview">
            <Thumbnail values={theme} name={name || 'Your store'} headline={tagline || undefined} />
          </div>
          <p className="counter-order__name">{name || 'Your store'}</p>
          <p className="counter-order__line">
            {look.label} style · {currency} · {categories.length ? `${categories.length} ${categories.length === 1 ? 'category' : 'categories'}` : 'no categories yet'}
          </p>
          <button type="submit" className="counter-btn counter-btn--primary" disabled={busy} aria-busy={busy}>
            Create store
          </button>
        </div>
      </aside>
    </form>
  )
}
