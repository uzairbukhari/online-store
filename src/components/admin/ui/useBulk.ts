'use client'

import { toast, useSelection } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { patchEach } from '../lib/api'

type Change = { id: number | string; data: Record<string, unknown> }

// The ticked rows of a list, and saving one change to each of them.
export const useBulk = (collection: string) => {
  const { selectedIDs, setSelection } = useSelection()
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  const clear = () => selectedIDs.forEach((id) => setSelection(id))

  const run = async (changes: Change[], done: (count: number) => string) => {
    if (!changes.length) return
    setBusy(true)
    const { saved, failed, error } = await patchEach(collection, changes)
    setBusy(false)
    if (saved) toast.success(done(saved))
    if (failed) toast.error(`${failed} could not be saved. ${error ?? ''}`)
    if (!failed) clear()
    router.refresh()
  }

  return { ids: selectedIDs, busy, run, clear }
}
