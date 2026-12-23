'use client'

import { useTenantSelection } from '@payloadcms/plugin-multi-tenant/client'
import { useTheme } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { formatMoney } from '@/lib/money'
import { ORDER_LABEL, type OrderStatus } from '@/lib/orderStatus'
import type { Order, Page, Product } from '@/payload-types'
import { getJSON } from '../lib/api'
import { Icon, type IconName } from '../ui/Icon'
import { PALETTE_EVENT } from './paletteEvent'

type Store = { id: number; slug: string; name: string }
type Command = { id: string; group: string; label: string; hint?: string; icon: IconName; run: () => void }
type Found = { orders: Order[]; products: Product[]; pages: Page[] }

const NOTHING: Found = { orders: [], products: [], pages: [] }

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

const orFields = (fields: string[], text: string) =>
  fields.map((field, index) => `where[and][1][or][${index}][${field}][like]=${encodeURIComponent(text)}`).join('&')

// Cmd/Ctrl+K: find an order, product, page or customer, or run a common action, from anywhere in the admin.
export function CommandPalette({ admin, store, superAdmin }: { admin: string; store: Store | null; superAdmin: boolean }) {
  const router = useRouter()
  const { options, setTenant } = useTenantSelection()
  const { setTheme, theme } = useTheme()
  const listId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const [mounted, setMounted] = useState(false)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Found>(NOTHING)
  const [searching, setSearching] = useState(false)
  const [active, setActive] = useState(0)
  const text = query.trim()

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const show = () => {
      setQuery('')
      setFound(NOTHING)
      setActive(0)
      setOpen(true)
    }
    // "G" then a letter jumps to a section, the way Linear and GitHub do it.
    let waitingForG = 0
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (dialog.current?.open) setOpen(false)
        else show()
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target) || document.querySelector('dialog[open]')) return
      const key = event.key.toLowerCase()
      if (key === 'g') {
        waitingForG = Date.now()
        return
      }
      if (Date.now() - waitingForG > 1200) return
      waitingForG = 0
      const path = { h: '', o: '/collections/orders', p: '/collections/products', c: '/customers', d: store ? `/collections/tenants/${store.id}` : '/collections/tenants' }[key]
      if (path === undefined) return
      event.preventDefault()
      router.push(`${admin}${path}`)
    }
    window.addEventListener(PALETTE_EVENT, show)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(PALETTE_EVENT, show)
      window.removeEventListener('keydown', onKey)
    }
  }, [admin, router, store])

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  useEffect(() => {
    if (!open || text.length < 2) {
      setFound(NOTHING)
      setSearching(false)
      return
    }
    const controller = new AbortController()
    setSearching(true)
    const timer = setTimeout(async () => {
      const scope = store ? `&where[and][0][tenant][equals]=${store.id}` : '&where[and][0][id][exists]=true'
      const find = <T,>(path: string) =>
        getJSON<{ docs: T[] }>(`/api/${path}${scope}&depth=0&limit=5`, controller.signal).then((result) => result.docs).catch(() => [] as T[])
      const [orders, products, pages] = await Promise.all([
        find<Order>(`orders?sort=-createdAt&${orFields(['orderNumber', 'customerName', 'phone', 'email'], text)}`),
        find<Product>(`products?${orFields(['title', 'sku'], text)}`),
        find<Page>(`pages?${orFields(['title', 'slug'], text)}`),
      ])
      if (controller.signal.aborted) return
      setFound({ orders, products, pages })
      setActive(0)
      setSearching(false)
    }, 180)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [open, store, text])

  const commands = useMemo<Command[]>(() => {
    const go = (path: string) => () => router.push(`${admin}${path}`)
    const nav: Command[] = [
      { id: 'home', group: 'Go to', label: 'Home', hint: 'G then H', icon: 'home', run: go('') },
      { id: 'orders', group: 'Go to', label: 'Orders', hint: 'G then O', icon: 'orders', run: go('/collections/orders') },
      { id: 'products', group: 'Go to', label: 'Products', hint: 'G then P', icon: 'products', run: go('/collections/products') },
      { id: 'customers', group: 'Go to', label: 'Customers', hint: 'G then C', icon: 'customers', run: go('/customers') },
      { id: 'categories', group: 'Go to', label: 'Categories', icon: 'categories', run: go('/collections/categories') },
      { id: 'reviews', group: 'Go to', label: 'Reviews', icon: 'reviews', run: go('/collections/reviews') },
      { id: 'pages', group: 'Go to', label: 'Pages', icon: 'pages', run: go('/collections/pages') },
      { id: 'media', group: 'Go to', label: 'Media', icon: 'media', run: go('/collections/media') },
      { id: 'users', group: 'Go to', label: 'Users', icon: 'users', run: go('/collections/users') },
    ]
    if (store) nav.push({ id: 'design', group: 'Go to', label: 'Store design and settings', hint: 'G then D', icon: 'store', run: go(`/collections/tenants/${store.id}`) })
    if (superAdmin) nav.push({ id: 'stores', group: 'Go to', label: 'All stores', icon: 'store', run: go('/collections/tenants') })

    const actions: Command[] = [
      { id: 'add-product', group: 'Actions', label: 'Add a product', icon: 'plus', run: go('/collections/products/create') },
    ]
    if (store)
      actions.push({
        id: 'view-store',
        group: 'Actions',
        label: `View ${store.name}`,
        icon: 'external',
        run: () => void window.open(`/next/preview?store=${encodeURIComponent(store.slug)}&path=/`, '_blank', 'noopener'),
      })
    if (superAdmin) actions.push({ id: 'new-store', group: 'Actions', label: 'Create a new store', icon: 'plus', run: go('/new-store') })
    actions.push(
      {
        id: 'theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Use the light theme' : 'Use the dark theme',
        icon: 'theme',
        run: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
      },
      { id: 'logout', group: 'Actions', label: 'Log out', icon: 'logout', run: go('/logout') },
    )

    const stores: Command[] =
      options.length > 1
        ? [
            ...options
              .filter((option) => String(option.value) !== String(store?.id))
              .map((option) => ({
                id: `store-${option.value}`,
                group: 'Switch store',
                label: String(option.label),
                icon: 'store' as const,
                run: () => {
                  setTenant({ id: option.value, refresh: false })
                  // A document belongs to one store, so switching always lands on the new store's home.
                  router.push(admin)
                  router.refresh()
                },
              })),
            ...(store
              ? [{ id: 'store-all', group: 'Switch store', label: 'All stores together', icon: 'store' as const, run: () => { setTenant({ id: undefined, refresh: false }); router.push(admin); router.refresh() } }]
              : []),
          ]
        : []

    const words = text.toLowerCase().split(/\s+/).filter(Boolean)
    const matches = (command: Command) => words.every((word) => `${command.group} ${command.label}`.toLowerCase().includes(word))
    const results: Command[] = [
      ...found.orders.map((order) => ({
        id: `order-${order.id}`,
        group: 'Orders',
        label: `${order.orderNumber} · ${order.customerName}`,
        hint: `${ORDER_LABEL[order.status as OrderStatus]} · ${formatMoney(order.total, order.currency)}`,
        icon: 'orders' as const,
        run: go(`/collections/orders/${order.id}`),
      })),
      ...found.products.map((product) => ({
        id: `product-${product.id}`,
        group: 'Products',
        label: product.title,
        hint: product.status === 'published' ? 'Live' : 'Draft',
        icon: 'products' as const,
        run: go(`/collections/products/${product.id}`),
      })),
      ...found.pages.map((page) => ({
        id: `page-${page.id}`,
        group: 'Pages',
        label: page.title,
        hint: `/${page.slug === 'home' ? '' : (page.slug ?? '')}`,
        icon: 'pages' as const,
        run: go(`/collections/pages/${page.id}`),
      })),
      ...(text.length >= 2
        ? [{ id: 'find-customer', group: 'Customers', label: `Find customers matching “${text}”`, icon: 'customers' as const, run: go(`/customers?q=${encodeURIComponent(text)}`) }]
        : []),
    ]
    return text ? [...results, ...[...actions, ...nav, ...stores].filter(matches)] : [...actions, ...nav, ...stores]
  }, [admin, found, options, router, setTenant, setTheme, store, superAdmin, text, theme])

  const selected = commands[Math.min(active, commands.length - 1)]

  useEffect(() => {
    if (open && selected) document.getElementById(`${listId}-${selected.id}`)?.scrollIntoView({ block: 'nearest' })
  }, [listId, open, selected])

  const run = (command: Command | undefined) => {
    if (!command) return
    setOpen(false)
    command.run()
  }

  if (!mounted) return null
  return createPortal(
    <dialog
      ref={dialog}
      className="counter-palette"
      aria-label="Search or jump to"
      onClose={() => setOpen(false)}
      onClick={(event) => event.target === event.currentTarget && setOpen(false)}
    >
      <div className="counter-palette__input">
        <Icon name="search" size={18} />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') setActive((index) => (index + 1) % Math.max(commands.length, 1))
            else if (event.key === 'ArrowUp') setActive((index) => (index - 1 + commands.length) % Math.max(commands.length, 1))
            else if (event.key === 'Enter') run(selected)
            else return
            event.preventDefault()
          }}
          placeholder="Search orders, products, pages or actions"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={selected ? `${listId}-${selected.id}` : undefined}
          autoComplete="off"
          spellCheck={false}
        />
        {searching ? <span className="counter-spinner" role="status" aria-label="Searching" /> : null}
      </div>
      <div className="counter-palette__list" id={listId} role="listbox" aria-label="Results">
        {commands.map((command, index) => (
          <div key={command.id} role="presentation">
            {command.group !== commands[index - 1]?.group ? <p className="counter-palette__group">{command.group}</p> : null}
            <div
              id={`${listId}-${command.id}`}
              role="option"
              aria-selected={command === selected}
              className="counter-palette__item"
              onPointerMove={() => index !== active && setActive(index)}
              onClick={() => run(command)}
            >
              <Icon name={command.icon} />
              <span className="counter-palette__label">{command.label}</span>
              {command.hint ? <small>{command.hint}</small> : null}
            </div>
          </div>
        ))}
        {!commands.length && !searching ? <p className="counter-empty">Nothing matches “{text}”.</p> : null}
      </div>
      <footer className="counter-palette__foot">
        <span>
          <kbd className="counter-kbd">↑</kbd>
          <kbd className="counter-kbd">↓</kbd> move
        </span>
        <span>
          <kbd className="counter-kbd">↵</kbd> open
        </span>
        <span>
          <kbd className="counter-kbd">esc</kbd> close
        </span>
      </footer>
    </dialog>,
    document.body,
  )
}
