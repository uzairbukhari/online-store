'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import { useStore } from '../StoreContext'
import { Price } from '../ui/Price'
import { Icon, Sheet } from '../ui/Sheet'

type Result = {
  total: number
  products: { id: number; slug: string; title: string; price: number; was: number | null; soldOut: boolean; image: string | null }[]
  categories: { title: string; slug: string }[]
}

const MAX_RECENT = 5

// `label` swaps the icon for a word, for headers that are all text.
export function SearchPanel({ categories, label }: { categories: { title: string; slug?: string | null }[]; label?: ReactNode }) {
  const { slug, currency, locale } = useStore()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [recent, setRecent] = useState<string[]>([])
  const [cursor, setCursor] = useState(-1)
  const list = useRef<HTMLDivElement>(null)
  const recentKey = `searches:${slug}`
  const term = query.trim()

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.key !== '/' || event.metaKey || event.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || document.querySelector('dialog[open]')) return
      event.preventDefault()
      setOpen(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!open) return
    try {
      const saved = JSON.parse(localStorage.getItem(recentKey) ?? '[]')
      if (Array.isArray(saved)) setRecent(saved.filter((item) => typeof item === 'string').slice(0, MAX_RECENT))
    } catch {
      // No recent searches to show.
    }
  }, [open, recentKey])

  useEffect(() => {
    setCursor(-1)
    setFailed(false)
    if (term.length < 2) {
      setResult(null)
      setLoading(false)
      return
    }
    setLoading(true)
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/next/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Search failed')
        setResult(await response.json())
        setLoading(false)
      } catch {
        if (controller.signal.aborted) return
        setFailed(true)
        setLoading(false)
      }
    }, 180)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [term])

  const remember = () => {
    if (term.length < 2) return
    const next = [term, ...recent.filter((item) => item.toLowerCase() !== term.toLowerCase())].slice(0, MAX_RECENT)
    try {
      localStorage.setItem(recentKey, JSON.stringify(next))
    } catch {
      // Recent searches are a convenience only.
    }
  }
  const close = () => setOpen(false)
  const leave = () => {
    remember()
    close()
  }
  const allHref = `/products?q=${encodeURIComponent(term)}`

  const onKeyDown = (event: KeyboardEvent) => {
    const links = [...(list.current?.querySelectorAll<HTMLAnchorElement>('a[data-option]') ?? [])]
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && links.length) {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const next = cursor === -1 && step === -1 ? links.length - 1 : (cursor + step + links.length) % links.length
      setCursor(next)
      links[next].scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Escape') {
      // A search box would only clear itself on the first press.
      event.preventDefault()
      close()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (cursor >= 0 && links[cursor]) links[cursor].click()
      else if (term) {
        leave()
        router.push(allHref)
      }
    }
  }

  // Arrow keys run through categories, then products, then the "see all" link.
  const optionProps = (index: number) => ({ 'data-option': true, 'data-active': index === cursor || undefined, onClick: leave })

  return (
    <>
      <button type="button" className={label ? 'nav-word' : 'icon-btn'} aria-label={label ? undefined : 'Search products'} onClick={() => setOpen(true)}>
        {label ?? <Icon name="search" size={21} />}
      </button>

      <Sheet open={open} onClose={close} label="Search" side="top">
        <div className="container-store flex max-h-dvh min-h-0 flex-col py-4 sm:py-6">
          <div className="flex items-center gap-3 border-b border-fg/30 focus-within:border-fg">
            <Icon name="search" className="shrink-0 text-muted" />
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder="What are you looking for?"
              aria-label="Search products"
              enterKeyHint="search"
              autoComplete="off"
              className="h-14 min-w-0 flex-1 bg-transparent font-heading text-xl outline-none placeholder:text-muted sm:text-2xl [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button type="button" className="px-2 py-3 text-sm text-muted transition hover:text-fg" onClick={() => setQuery('')}>
                Clear
              </button>
            )}
            <button type="button" className="icon-btn" onClick={close} aria-label="Close search">
              <Icon name="close" />
            </button>
          </div>

          <div ref={list} className="min-h-0 overflow-y-auto overscroll-contain pb-4 pt-6" aria-live="polite" aria-busy={loading}>
            {term.length < 2 ? (
              <div className="grid gap-8 sm:grid-cols-2">
                {recent.length > 0 && (
                  <div>
                    <p className="mb-3 text-sm text-muted">Recent searches</p>
                    <ul>
                      {recent.map((item) => (
                        <li key={item}>
                          <button type="button" className="flex min-h-11 w-full items-center gap-3 text-left" onClick={() => setQuery(item)}>
                            <Icon name="clock" size={16} className="text-muted" />
                            {item}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {categories.length > 0 && (
                  <div>
                    <p className="mb-3 text-sm text-muted">Browse</p>
                    <div className="flex flex-wrap gap-2">
                      {categories.slice(0, 8).map((category) => (
                        <Link key={category.slug} href={`/products?category=${category.slug}`} className="chip" onClick={close}>
                          {category.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : failed ? (
              <p className="py-6 text-muted">Search is not responding. Press Enter to see results on the shop page.</p>
            ) : !result ? (
              <ResultSkeleton />
            ) : result.products.length === 0 && result.categories.length === 0 ? (
              <div className="py-6">
                <p className="font-heading text-2xl">Nothing matches “{term}”</p>
                <p className="mt-2 text-muted">Check the spelling, or try a shorter word.</p>
              </div>
            ) : (
              <div className={loading ? 'opacity-50 transition-opacity' : 'transition-opacity'}>
                {result.categories.length > 0 && (
                  <div className="mb-6 flex flex-wrap gap-2">
                    {result.categories.map((category, index) => (
                      <Link key={category.slug} href={`/products?category=${category.slug}`} {...optionProps(index)} className="chip data-active:border-fg data-active:bg-fg/5">
                        {category.title}
                      </Link>
                    ))}
                  </div>
                )}
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {result.products.map((product, index) => (
                    <li key={product.id}>
                      <Link
                        href={`/products/${product.slug}`}
                        {...optionProps(result.categories.length + index)}
                        className="flex items-center gap-4 rounded-store p-2 transition hover:bg-fg/5 data-active:bg-fg/5"
                      >
                        <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-[min(var(--store-radius),10px)] bg-soft">
                          {product.image && <Image src={product.image} alt="" fill sizes="64px" className="object-cover" />}
                        </span>
                        <span className="min-w-0">
                          <span className="line-clamp-2 font-medium">{product.title}</span>
                          {product.soldOut ? (
                            <span className="text-sm text-muted">Sold out</span>
                          ) : (
                            <Price price={product.price} was={product.was} currency={currency} locale={locale} className="text-sm" />
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {result.total > 0 && (
                  <Link href={allHref} {...optionProps(result.categories.length + result.products.length)} className="btn-outline mt-6 data-active:border-fg data-active:bg-fg/5">
                    See {result.total === 1 ? 'the result' : `all ${result.total} results`}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </Sheet>
    </>
  )
}

function ResultSkeleton() {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex items-center gap-4 p-2">
          <div className="skeleton h-20 w-16" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-4 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
