'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type ComponentProps, type FormEvent } from 'react'

import { EmptyCart, CartNotices } from '@/components/cart/CartLines'
import { cartKey, useCart } from '@/components/cart/CartProvider'
import { FreeShippingMeter, OrderTotals, useFees } from '@/components/cart/OrderTotals'
import { useStore } from '@/components/StoreContext'
import { Icon } from '@/components/ui/Sheet'
import { checkField, checkForm, type CheckoutField, type CheckoutValues } from '@/lib/checkoutForm'
import { placeOrder } from './actions'
import { CheckoutSkeleton } from './CheckoutSkeleton'

type Method = 'cod' | 'ziina'

const SAVED_FIELDS = ['customerName', 'phone', 'email', 'address', 'city', 'country'] as const

export function CheckoutForm({ defaultCountry, methods }: { defaultCountry: string; methods: Record<Method, boolean> }) {
  const { items, ready, count, subtotal, hasUnavailable, clear, refresh } = useCart()
  const { money, slug } = useStore()
  const router = useRouter()
  const [values, setValues] = useState<CheckoutValues>({ customerName: '', phone: '', email: '', address: '', city: '', country: defaultCountry, notes: '' })
  const [errors, setErrors] = useState<Partial<Record<CheckoutField, string>>>({})
  const [error, setError] = useState<string | null>(null)
  const [remember, setRemember] = useState(false)
  // Card first when offered: it confirms the order without a phone call.
  const [method, setMethod] = useState<Method>(methods.ziina ? 'ziina' : 'cod')
  const [pending, startTransition] = useTransition()
  // Stays true while the next page opens, so the emptied cart never flashes "your cart is empty".
  const [leaving, setLeaving] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const alert = useRef<HTMLDivElement>(null)
  const { total } = useFees(subtotal, method === 'cod')
  const savedKey = `checkout:${slug}`
  const busy = pending || leaving

  // Details from a previous order, only if the shopper asked this device to keep them.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(savedKey) ?? 'null')
      if (!saved || typeof saved !== 'object') return
      setRemember(true)
      setValues((current) => ({
        ...current,
        ...Object.fromEntries(SAVED_FIELDS.flatMap((field) => (typeof saved[field] === 'string' && saved[field] ? [[field, saved[field]]] : []))),
      }))
    } catch {
      // Nothing saved, or storage is blocked.
    }
  }, [savedKey])

  useEffect(() => {
    if (error) alert.current?.focus()
  }, [error])

  // Coming back with the browser's back button from the card page restores this page as it was left.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => event.persisted && setLeaving(false)
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  if (!ready || (leaving && !items.length)) return <CheckoutSkeleton />
  if (!items.length) return <EmptyCart />

  const field = (name: CheckoutField) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => {
      const { value } = event.target
      setValues((current) => ({ ...current, [name]: value }))
      // Clear an error as soon as it is fixed; new ones wait until the shopper leaves the field.
      if (errors[name] && !checkField(name, value)) setErrors((current) => ({ ...current, [name]: undefined }))
    },
    onBlur: () => {
      if (values[name]) setErrors((current) => ({ ...current, [name]: checkField(name, values[name]) ?? undefined }))
    },
  })

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setError(null)
    const found = checkForm(values)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    try {
      if (remember) localStorage.setItem(savedKey, JSON.stringify(Object.fromEntries(SAVED_FIELDS.map((name) => [name, values[name]]))))
      else localStorage.removeItem(savedKey)
    } catch {
      // Not being able to save details must never stop an order.
    }
    startTransition(async () => {
      const result = await placeOrder(
        items.map(({ productId, quantity, size, color }) => ({ productId, quantity, size, color })),
        values,
        method,
      ).catch(() => ({ ok: false as const, error: 'We could not reach the store. Check your connection and try again.' }))
      if (!result.ok) {
        setError(result.error)
        // Most refusals are about stock or price, so bring the cart up to date.
        await refresh()
        return
      }
      setLeaving(true)
      if (result.redirectUrl) {
        // Off to Ziina's payment page. The cart is kept until payment is confirmed on the order page.
        window.location.assign(result.redirectUrl)
        return
      }
      clear()
      router.push(`/order/${result.orderNumber}?t=${result.accessToken}`)
    })
  }

  const action = method === 'ziina' ? 'Continue to payment' : 'Place order'
  const bothMethods = methods.cod && methods.ziina

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_400px]">
      {/* Phones: the order folds away above the form. */}
      <details className="accordion border-t border-line lg:hidden">
        <summary>
          <span className="flex-1">
            Your order <span className="num font-normal text-muted">({count})</span>
          </span>
          <span className="num">{money(total)}</span>
        </summary>
        <div className="pb-6">
          <SummaryItems />
          <div className="mt-5 border-t border-line pt-5">
            <OrderTotals subtotal={subtotal} withCodFee={method === 'cod'} />
          </div>
        </div>
      </details>

      <div className="space-y-10">
        <CartNotices />
        {error && (
          <div ref={alert} tabIndex={-1} role="alert" className="rounded-store border border-danger/40 bg-danger/10 px-4 py-3 text-sm outline-none">
            {error}
          </div>
        )}

        <fieldset className="space-y-4" disabled={busy}>
          <legend className="mb-5 font-heading text-2xl [font-weight:var(--heading-weight)] tracking-(--heading-tracking)">Contact</legend>
          <Field label="Full name" autoComplete="name" required {...field('customerName')} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone number" type="tel" inputMode="tel" autoComplete="tel" required hint={method === 'cod' ? 'We call this number to confirm.' : undefined} {...field('phone')} />
            <Field label="Email" type="email" inputMode="email" autoComplete="email" optional hint="For your receipt." {...field('email')} />
          </div>
        </fieldset>

        <fieldset className="space-y-4" disabled={busy}>
          <legend className="mb-5 font-heading text-2xl [font-weight:var(--heading-weight)] tracking-(--heading-tracking)">Delivery</legend>
          <Field label="Street address" multiline autoComplete="street-address" required {...field('address')} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="City" autoComplete="address-level2" required {...field('city')} />
            <Field label="Country" autoComplete="country-name" required {...field('country')} />
          </div>
          <Field label="Delivery notes" multiline optional {...field('notes')} />
          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="size-5 accent-(--store-fg)" />
            Save these details on this device
          </label>
        </fieldset>

        <fieldset disabled={busy}>
          <legend className="mb-5 font-heading text-2xl [font-weight:var(--heading-weight)] tracking-(--heading-tracking)">Payment</legend>
          <div className={bothMethods ? 'divide-y divide-line overflow-hidden rounded-store border border-fg/20' : 'overflow-hidden rounded-store border border-fg/20'}>
            {methods.ziina && (
              <PaymentChoice
                value="ziina"
                selected={method}
                onSelect={setMethod}
                title="Pay by card"
                text="Card, Apple Pay or Google Pay on Ziina's secure page. Your order is confirmed straight away."
              />
            )}
            {methods.cod && (
              <PaymentChoice
                value="cod"
                selected={method}
                onSelect={setMethod}
                title="Cash on delivery"
                text="Pay in cash when your order arrives. We will call to confirm."
              />
            )}
          </div>
        </fieldset>

        <div className="lg:hidden">
          <SubmitButton action={action} total={money(total)} busy={busy} disabled={hasUnavailable} card={method === 'ziina'} />
        </div>
      </div>

      <aside className="surface hidden h-fit space-y-6 rounded-store p-6 lg:sticky lg:top-28 lg:block">
        <h2 className="text-xl">Your order</h2>
        <SummaryItems />
        <FreeShippingMeter subtotal={subtotal} />
        <div className="border-t border-line pt-5">
          <OrderTotals subtotal={subtotal} withCodFee={method === 'cod'} />
        </div>
        <SubmitButton action={action} total={money(total)} busy={busy} disabled={hasUnavailable} card={method === 'ziina'} />
      </aside>
    </form>
  )
}

function SubmitButton({ action, total, busy, disabled, card }: { action: string; total: string; busy: boolean; disabled: boolean; card: boolean }) {
  return (
    <div className="space-y-3">
      {disabled && <p className="text-sm text-danger">Some items are no longer available. Go back to your cart to remove them.</p>}
      <button className="btn num min-h-13 w-full text-base" type="submit" disabled={disabled} aria-busy={busy} aria-disabled={busy}>
        {action} · {total}
      </button>
      {card && (
        <p className="flex items-center justify-center gap-2 text-sm text-muted">
          <Icon name="lock" size={15} />
          You pay on Ziina&apos;s secure page
        </p>
      )}
    </div>
  )
}

function SummaryItems() {
  const { items } = useCart()
  const { money } = useStore()
  return (
    <ul className="space-y-4 text-sm">
      {items.map((item) => (
        <li key={cartKey(item)} className="flex items-center gap-4">
          <span className="relative h-18 w-14 shrink-0">
            <span className="absolute inset-0 overflow-hidden rounded-[min(var(--store-radius),10px)] bg-soft">
              {item.image && <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />}
            </span>
            <span className="num absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-fg px-1 text-[11px] font-semibold text-bg">
              <span className="sr-only">Quantity </span>
              {item.quantity}
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-medium">{item.title}</span>
            {(item.size || item.color) && <span className="block text-muted">{[item.size, item.color].filter(Boolean).join(' / ')}</span>}
            {item.unavailable && <span className="block text-danger">No longer available</span>}
          </span>
          <span className="num shrink-0">{money(item.price * item.quantity)}</span>
        </li>
      ))}
    </ul>
  )
}

type FieldProps = {
  label: string
  name: string
  error?: string
  hint?: string
  optional?: boolean
  multiline?: boolean
} & Pick<ComponentProps<'input'>, 'type' | 'inputMode' | 'autoComplete' | 'required' | 'value'> & {
    onChange: (event: { target: { value: string } }) => void
    onBlur: () => void
  }

function Field({ label, name, error, hint, optional, multiline, ...input }: FieldProps) {
  const id = `checkout-${name}`
  const note = error ?? hint
  const shared = {
    id,
    name,
    className: 'input',
    'aria-invalid': error ? true : undefined,
    'aria-describedby': note ? `${id}-note` : undefined,
    ...input,
  }
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {multiline ? <textarea rows={2} {...(shared as ComponentProps<'textarea'>)} /> : <input {...shared} />}
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-muted'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

function PaymentChoice({
  value,
  selected,
  onSelect,
  title,
  text,
}: {
  value: Method
  selected: Method
  onSelect: (method: Method) => void
  title: string
  text: string
}) {
  const on = selected === value
  return (
    <label className={`flex cursor-pointer items-start gap-4 p-4 transition has-focus-visible:bg-fg/5 sm:p-5 ${on ? 'bg-fg/[0.04]' : 'hover:bg-fg/[0.02]'}`}>
      <input type="radio" name="paymentMethod" value={value} checked={on} onChange={() => onSelect(value)} className="mt-0.5 size-5 shrink-0 accent-(--store-fg)" />
      <span>
        <span className="block font-medium">{title}</span>
        <span className="mt-0.5 block text-sm text-muted">{text}</span>
      </span>
    </label>
  )
}
