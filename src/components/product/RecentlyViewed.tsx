'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { useStore } from '../StoreContext'
import { Price } from '../ui/Price'

type Viewed = { id: number; slug: string; title: string; price: number; was?: number | null; image: string | null }

const MAX = 9

// Products this shopper opened before, kept on their device per store.
export function RecentlyViewed({ current }: { current: Viewed }) {
  const { slug: store, currency, locale } = useStore()
  const [items, setItems] = useState<Viewed[]>([])
  const { id, slug, title, price, was, image } = current

  useEffect(() => {
    const key = `viewed:${store}`
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      const others = (Array.isArray(saved) ? (saved as Viewed[]) : []).filter((item) => item && item.slug && item.id !== id)
      setItems(others.slice(0, 6))
      localStorage.setItem(key, JSON.stringify([{ id, slug, title, price, was, image }, ...others].slice(0, MAX)))
    } catch {
      // Storage blocked: the section stays hidden.
    }
  }, [store, id, slug, title, price, was, image])

  if (!items.length) return null
  return (
    <section className="mt-20">
      <h2 className="mb-6 text-2xl">Recently viewed</h2>
      <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:gap-5 sm:px-0">
        {items.map((item) => (
          <li key={item.id} className="w-36 shrink-0 snap-start sm:w-44">
            <Link href={`/products/${item.slug}`} className="group block">
              <span className="relative block aspect-[4/5] overflow-hidden rounded-store bg-soft">
                {item.image && <Image src={item.image} alt="" fill sizes="176px" className="object-cover transition duration-500 group-hover:scale-105" />}
              </span>
              <span className="mt-2.5 line-clamp-1 text-sm font-medium">{item.title}</span>
              <Price price={item.price} was={item.was} currency={currency} locale={locale} className="text-sm" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
