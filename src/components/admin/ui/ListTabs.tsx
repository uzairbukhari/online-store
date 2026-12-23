'use client'

import { useListQuery } from '@payloadcms/ui'
import { useSearchParams } from 'next/navigation'
import type { Where } from 'payload'
import { useEffect, useRef } from 'react'

import { whereQuery } from '../lib/orderQueries'
import { rememberList } from './rememberedList'

// `where: null` is the unfiltered list.
export type ListTab = { key: string; label: string; count: number; where: Where | null; alert?: boolean }

const asQuery = (where: Where | null | undefined) => (where ? whereQuery(where) : '')

// Ready-made views above a list, each with a live count. They set the list's own filter, so search,
// sorting and paging keep working on top, also inside a picker drawer.
export function ListTabs({ collection, tabs }: { collection: string; tabs: ListTab[] }) {
  const { query, refineListData } = useListQuery()
  const current = asQuery(query.where)
  const search = useSearchParams().toString()
  const selected = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    rememberList(collection, search)
  }, [collection, search])

  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [current])

  return (
    <div className="counter-tabs" role="group" aria-label={`Views of ${collection}`}>
      {tabs.map((tab) => {
        const active = current === asQuery(tab.where)
        return (
          <button
            key={tab.key}
            ref={active ? selected : undefined}
            type="button"
            className="counter-tabs__tab"
            aria-pressed={active}
            onClick={() => refineListData({ where: tab.where ?? {}, page: 1 })}
          >
            {tab.label}
            <span className={`counter-tabs__count${tab.alert && tab.count ? ' counter-tabs__count--alert' : ''}`}>{tab.count}</span>
          </button>
        )
      })}
    </div>
  )
}
