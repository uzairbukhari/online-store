'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react'

import { countFilters, SORTS, type SortKey } from '@/lib/shopQuery'
import type { ProductFilters, ShopFacets } from '@/lib/store'
import { useStore } from '../StoreContext'
import { Icon, Sheet, SheetHeader } from '../ui/Sheet'

type Props = {
  categories: { title: string; slug?: string | null }[]
  category?: string
  search?: string
  sort: SortKey
  filters: ProductFilters
  facets: ShopFacets
  total: number
  children: ReactNode
}

const FILTER_KEYS = ['stock', 'sale', 'size', 'color', 'min', 'max']

// Toolbar, filter drawer and results. Changes update the address in a transition: the current
// results stay on screen, dimmed, until the new ones are ready.
export function ShopShell({ categories, category, search, sort, filters, facets, total, children }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const { money } = useStore()
  const [pending, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  const active = countFilters(filters)

  const update = (change: (next: URLSearchParams) => void, scroll = false) => {
    const next = new URLSearchParams(params)
    change(next)
    next.delete('page')
    const query = next.toString()
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname, { scroll }))
  }
  const toggle = (key: string, value: string) =>
    update((next) => {
      const values = next.getAll(key)
      next.delete(key)
      for (const item of values.includes(value) ? values.filter((v) => v !== value) : [...values, value]) next.append(key, item)
    })
  const setOne = (key: string, value: string | null) => update((next) => (value ? next.set(key, value) : next.delete(key)))
  const setPrice = (min: string, max: string) =>
    update((next) => {
      for (const [key, value] of [['min', min], ['max', max]]) if (value) next.set(key, value)
      else next.delete(key)
    })
  const clearFilters = () => update((next) => FILTER_KEYS.forEach((key) => next.delete(key)))

  const priceLabel = [filters.minPrice !== undefined && `from ${money(filters.minPrice)}`, filters.maxPrice !== undefined && `up to ${money(filters.maxPrice)}`]
    .filter(Boolean)
    .join(' ')
  const pills = [
    ...(search ? [{ label: `“${search}”`, onRemove: () => setOne('q', null) }] : []),
    ...(filters.inStock ? [{ label: 'In stock', onRemove: () => setOne('stock', null) }] : []),
    ...(filters.onSale ? [{ label: 'On sale', onRemove: () => setOne('sale', null) }] : []),
    ...(filters.sizes ?? []).map((size) => ({ label: size, onRemove: () => toggle('size', size) })),
    ...(filters.colors ?? []).map((color) => ({ label: color, onRemove: () => toggle('color', color) })),
    ...(priceLabel ? [{ label: priceLabel[0].toUpperCase() + priceLabel.slice(1), onRemove: () => setPrice('', '') }] : []),
  ]

  const tabs = [{ title: 'All', slug: undefined }, ...categories]
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const current = strip.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (current && strip.current) strip.current.scrollLeft = current.offsetLeft - strip.current.clientWidth / 2 + current.clientWidth / 2
  }, [category])

  return (
    <>
      <div className="shop-toolbar mt-6 flex flex-col gap-4 sm:mt-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div ref={strip} className="shop-tabs no-scrollbar relative -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0" role="group" aria-label="Category">
          {tabs.map((tab) => (
            <button
              key={tab.slug ?? 'all'}
              type="button"
              className="chip shrink-0"
              aria-pressed={category === tab.slug}
              onClick={() =>
                // A category starts fresh: sizes and prices rarely carry over.
                update((next) => {
                  FILTER_KEYS.forEach((key) => next.delete(key))
                  if (tab.slug) next.set('category', tab.slug)
                  else next.delete('category')
                })
              }
            >
              {tab.title}
            </button>
          ))}
        </div>
        <div className="shop-tools flex shrink-0 items-center justify-between gap-2">
          <button type="button" className="chip" onClick={() => setOpen(true)} aria-haspopup="dialog">
            <Icon name="filter" size={18} />
            Filters
            {active > 0 && <span className="num rounded-full bg-fg px-1.5 text-xs leading-5 text-bg">{active}</span>}
          </button>
          <label className="chip relative pr-9">
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(event) => setOne('sort', event.target.value === 'new' ? null : event.target.value)}
              className="cursor-pointer appearance-none bg-transparent outline-none [&>option]:bg-bg [&>option]:text-fg"
            >
              {Object.entries(SORTS).map(([key, { label }]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <Icon name="chevronDown" size={16} className="pointer-events-none absolute right-3" />
          </label>
        </div>
      </div>

      <div className="shop-count mt-5 flex min-h-10 flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
        <p className="num mr-2 text-muted" aria-live="polite">
          {total} {total === 1 ? 'piece' : 'pieces'}
        </p>
        {pills.map((pill) => (
          <button key={pill.label} type="button" onClick={pill.onRemove} className="num inline-flex min-h-9 items-center gap-1.5 rounded-full bg-fg/[0.06] pl-3 pr-2 transition hover:bg-fg/10" aria-label={`Remove filter ${pill.label}`}>
            {pill.label}
            <Icon name="close" size={14} />
          </button>
        ))}
        {active > 1 && (
          <button type="button" className="link min-h-9 px-1" onClick={clearFilters}>
            Clear all
          </button>
        )}
      </div>

      <div className={`mt-6 transition-opacity duration-200 ${pending ? 'pointer-events-none opacity-40' : ''}`} aria-busy={pending}>
        {children}
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} label="Filters">
        <SheetHeader title="Filters" onClose={() => setOpen(false)}>
          {active > 0 && (
            <button type="button" className="link px-2 py-2 text-sm" onClick={clearFilters}>
              Clear all
            </button>
          )}
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-8 overflow-y-auto overscroll-contain px-5 py-6">
          <div className="space-y-1">
            <Switch label="In stock only" on={Boolean(filters.inStock)} onChange={(on) => setOne('stock', on ? 'in' : null)} />
            {(facets.hasSale || filters.onSale) && <Switch label="On sale" on={Boolean(filters.onSale)} onChange={(on) => setOne('sale', on ? '1' : null)} />}
          </div>
          {facets.sizes.length > 0 && (
            <fieldset>
              <legend className="mb-3 text-sm font-medium">Size</legend>
              <div className="flex flex-wrap gap-2">
                {facets.sizes.map(({ name: size }) => (
                  <button key={size} type="button" className="chip min-h-11 min-w-12 justify-center" aria-pressed={Boolean(filters.sizes?.includes(size))} onClick={() => toggle('size', size)}>
                    {size}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {facets.colors.length > 0 && (
            <fieldset>
              <legend className="mb-3 text-sm font-medium">Color</legend>
              <div className="flex flex-wrap gap-2">
                {facets.colors.map(({ name, hex }) => (
                  <button key={name} type="button" className="chip min-h-11" aria-pressed={Boolean(filters.colors?.includes(name))} onClick={() => toggle('color', name)}>
                    {hex && <span aria-hidden className="size-4 rounded-full border border-fg/20" style={{ background: hex }} />}
                    {name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {facets.maxPrice > facets.minPrice && (
            <PriceRange key={`${filters.minPrice}-${filters.maxPrice}`} filters={filters} facets={facets} onApply={setPrice} />
          )}
        </div>
        <div className="border-t border-line px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          <button type="button" className="btn num w-full" onClick={() => setOpen(false)} aria-busy={pending}>
            Show {total} {total === 1 ? 'piece' : 'pieces'}
          </button>
        </div>
      </Sheet>
    </>
  )
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-12 w-full items-center justify-between text-left text-sm font-medium">
      {label}
      <span aria-hidden className={`flex h-6 w-10 items-center rounded-full p-0.5 transition ${on ? 'bg-fg' : 'bg-fg/20'}`}>
        <span className={`size-5 rounded-full bg-bg shadow transition ${on ? 'translate-x-4' : ''}`} />
      </span>
    </button>
  )
}

function PriceRange({ filters, facets, onApply }: { filters: ProductFilters; facets: ShopFacets; onApply: (min: string, max: string) => void }) {
  const { currency } = useStore()
  const [min, setMin] = useState(String(filters.minPrice ?? ''))
  const [max, setMax] = useState(String(filters.maxPrice ?? ''))
  const apply = () => {
    if (min === String(filters.minPrice ?? '') && max === String(filters.maxPrice ?? '')) return
    // Typed the wrong way round: read it the way it was meant.
    if (min && max && Number(min) > Number(max)) onApply(max, min)
    else onApply(min, max)
  }
  const field = (label: string, value: string, set: (value: string) => void, placeholder: number) => (
    <label className="flex-1 text-sm">
      <span className="mb-1.5 block text-muted">{label}</span>
      <input
        className="input num"
        inputMode="numeric"
        value={value}
        placeholder={String(placeholder)}
        onChange={(event) => set(event.target.value.replace(/[^\d.]/g, ''))}
        onBlur={apply}
        onKeyDown={(event) => event.key === 'Enter' && apply()}
      />
    </label>
  )
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium">Price ({currency})</legend>
      <div className="flex gap-3">
        {field('From', min, setMin, facets.minPrice)}
        {field('To', max, setMax, facets.maxPrice)}
      </div>
    </fieldset>
  )
}
