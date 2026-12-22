// Browser calls to Payload's REST API. The signed-in user's own access rules apply to every one of them.

export const getJSON = async <T>(path: string, signal?: AbortSignal): Promise<T> => {
  const response = await fetch(path, { credentials: 'include', signal })
  if (!response.ok) throw new Error('Could not load')
  return response.json()
}

export const send = async <T = unknown>(method: 'PATCH' | 'POST', path: string, data: Record<string, unknown>): Promise<T> => {
  const response = await fetch(path, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const error = body?.errors?.[0]
    throw new Error(error?.data?.errors?.[0]?.message ?? error?.message ?? 'Could not save')
  }
  return body
}

export const patch = (collection: string, id: number | string, data: Record<string, unknown>) =>
  send('PATCH', `/api/${collection}/${id}?depth=0`, data)

// A few at a time, so a long selection neither floods the server nor stops at the first failure.
export const patchEach = async (collection: string, changes: { id: number | string; data: Record<string, unknown> }[]) => {
  const queue = [...changes]
  let saved = 0
  let error: string | null = null
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      try {
        await patch(collection, next.id, next.data)
        saved += 1
      } catch (reason) {
        error = (reason as Error).message
      }
    }
  }
  await Promise.all([worker(), worker(), worker()])
  return { saved, failed: changes.length - saved, error }
}
