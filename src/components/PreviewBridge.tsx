'use client'

import { RefreshRouteOnSave, useLivePreview } from '@payloadcms/live-preview-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { hasOwnLayout, presetOf, PREVIEW_PRESET_COOKIE, themeAttrs, themeFontHrefs, themeStyle, type ThemeInput } from '@/lib/theme'

// Rendered only in draft mode, inside the admin's Live Preview iframe.
// Theme edits restyle the page on every keystroke; other edits re-render the route after autosave/save.
export function PreviewBridge({ theme }: { theme: ThemeInput }) {
  const router = useRouter()
  const [serverURL, setServerURL] = useState('')
  useEffect(() => setServerURL(window.location.origin), [])

  return (
    <>
      {serverURL && (
        <>
          <LiveTheme theme={theme} serverURL={serverURL} />
          <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={serverURL} />
        </>
      )}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a route handler that clears cookies, so it needs a full page load */}
      <a
        href="/next/exit-preview"
        className="fixed bottom-3 left-3 z-[60] rounded-full bg-black/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur"
        title="Leave preview mode"
      >
        Preview
      </a>
    </>
  )
}

// The admin sends the whole document being edited. Theme fields are plain values with nothing to look up,
// so they are used as they arrive instead of asking the server to merge them first.
const themeAsSent: NonNullable<Parameters<typeof useLivePreview>[0]['requestHandler']> = async ({ data }) => Response.json(data.data)

function LiveTheme({ theme, serverURL }: { theme: ThemeInput; serverURL: string }) {
  const router = useRouter()
  const { data } = useLivePreview<ThemeInput>({ initialData: theme, serverURL, depth: 0, requestHandler: themeAsSent })

  useEffect(() => {
    // Page edits arrive here too; only store documents carry theme fields.
    if (!data || !('primaryColor' in data)) return
    const body = document.body
    for (const [key, value] of Object.entries(themeStyle(data))) {
      if (key.startsWith('--')) body.style.setProperty(key, String(value))
      else if (key === 'colorScheme') body.style.colorScheme = String(value)
    }
    for (const [key, value] of Object.entries(themeAttrs(data))) body.setAttribute(key, value)

    for (const [index, href] of themeFontHrefs(data).entries()) {
      const id = `preview-fonts-${index}`
      const link = (document.getElementById(id) as HTMLLinkElement | null) ?? document.createElement('link')
      link.id = id
      link.rel = 'stylesheet'
      if (link.href !== href) link.href = href
      if (!link.isConnected) document.head.appendChild(link)
    }
  }, [data])

  // Some looks have their own header, footer and sections, so moving to or from one needs the server to draw the page again.
  const wanted = data && 'primaryColor' in data ? presetOf(data) : null
  const drawn = presetOf(theme)
  useEffect(() => {
    if (!wanted || wanted === drawn || (!hasOwnLayout(wanted) && !hasOwnLayout(drawn))) return
    document.cookie = `${PREVIEW_PRESET_COOKIE}=${wanted}; path=/; samesite=lax`
    router.refresh()
  }, [wanted, drawn, router])

  return null
}
