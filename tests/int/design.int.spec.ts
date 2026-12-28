import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { titleLength } from '@/components/cinema/CinemaHero'
import { splitTitle } from '@/components/studio/StudioHero'
import { leadSentence } from '@/lib/leadSentence'
import { cropPosition } from '@/lib/media'
import { safeHref, safeUrl, socialLinks, whatsappDigits, whatsappLink } from '@/lib/social'
import { canEditStore, safePreviewPath } from '@/lib/tenant'
import { contrast, fontHrefs, FONTS, HEADER_STYLES, PRESETS, resolveTheme, themeAttrs, themeStyle } from '@/lib/theme'
import type { Tenant } from '@/payload-types'
import { getTestPayload, unique } from './helpers'

describe('theme', () => {
  it('fills missing and invalid values from the preset', () => {
    const theme = resolveTheme({ preset: 'aurora', primaryColor: 'red', headingFont: 'Comic Sans', motion: 'wild' })
    expect(theme.primaryColor).toBe(PRESETS.aurora.values.primaryColor)
    expect(theme.headingFont).toBe(PRESETS.aurora.values.headingFont)
    expect(theme.motion).toBe(PRESETS.aurora.values.motion)
  })

  it('treats stores without a preset as classic and keeps their colors', () => {
    const theme = resolveTheme({ primaryColor: '#123456' })
    expect(theme.preset).toBe('classic')
    expect(theme.primaryColor).toBe('#123456')
  })

  it('exposes style switches and a dark scheme for dark backgrounds', () => {
    const attrs = themeAttrs({ preset: 'noir', ...PRESETS.noir.values })
    expect(attrs).toMatchObject({ 'data-preset': 'noir', 'data-surface': 'glass', 'data-scheme': 'dark' })
    expect(themeStyle(PRESETS.noir.values)).toMatchObject({ colorScheme: 'dark', '--store-bg': '#0d0c0f' })
  })
})

describe('cinema look', () => {
  it('sizes a title by its longest line', () => {
    expect(titleLength('Hi')).toBe(6)
    expect(titleLength('Libaas by Emaan')).toBe(15)
    // Longer titles break into two lines, so about half the letters have to fit.
    expect(titleLength('Made for long summer evenings')).toBe(18)
    expect(titleLength('Extraordinarilylongword ab')).toBe(23)
  })

  it('opens a description with its first sentence', () => {
    expect(leadSentence('A deep wine maxi. Full sleeves.\n\nFor Eid.')).toEqual({ lead: 'A deep wine maxi.', rest: ['Full sleeves.', 'For Eid.'] })
    expect(leadSentence('Comes with 5.5 m of fabric')).toEqual({ lead: 'Comes with 5.5 m of fabric', rest: [] })
    expect(leadSentence(null)).toEqual({ lead: null, rest: [] })
  })

  it('leaves an opening that is too long to read large with the rest', () => {
    const long = `${'word '.repeat(60)}end.`
    expect(leadSentence(long)).toEqual({ lead: null, rest: [long] })
  })
})

describe('social links', () => {
  it('only renders http(s) links', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl('instagram.com/x')).toBeNull()
    expect(safeUrl('https://instagram.com/x')).toBe('https://instagram.com/x')
    expect(
      socialLinks([
        { platform: 'tiktok', url: 'https://tiktok.com/@store' },
        { platform: 'tiktok', url: 'data:text/html,hi' },
        { platform: 'myspace', url: 'https://myspace.com/x' },
      ]),
    ).toEqual([{ platform: 'tiktok', url: 'https://tiktok.com/@store', label: 'TikTok' }])
  })

  it('allows only same-site paths or http(s) for store links', () => {
    expect(safeHref('/products?category=x')).toBe('/products?category=x')
    expect(safeHref('https://example.com/sale')).toBe('https://example.com/sale')
    expect(safeHref('javascript:alert(1)')).toBeNull()
    expect(safeHref('//evil.com')).toBeNull()
    expect(safeHref('/\t/evil.com')).toBeNull()
    expect(safeHref('/.//evil.com')).toBeNull()
    expect(safeHref('/a/..//evil.com')).toBeNull()
  })

  it('builds wa.me links from formatted numbers', () => {
    expect(whatsappDigits('+92 300 123-4567')).toBe('923001234567')
    expect(whatsappDigits('0092 300 1234567')).toBe('923001234567')
    expect(whatsappDigits('123')).toBeNull()
    expect(whatsappLink('+92 300 1234567', 'Hi there')).toBe('https://wa.me/923001234567?text=Hi%20there')
    expect(whatsappLink('', 'Hi')).toBeNull()
  })
})

describe('preview', () => {
  let payload: Payload
  let store: Tenant

  beforeAll(async () => {
    payload = await getTestPayload()
    store = (await payload.create({
      collection: 'tenants',
      data: { name: 'Preview Store', slug: unique('preview'), currency: 'PKR' },
    })) as Tenant
  })

  it('keeps redirects on the same site', () => {
    expect(safePreviewPath('/products?x=1')).toBe('/products?x=1')
    expect(safePreviewPath('//evil.com')).toBe('/')
    expect(safePreviewPath('/\\evil.com')).toBe('/')
    expect(safePreviewPath('https://evil.com')).toBe('/')
    expect(safePreviewPath('/\t/evil.com')).toBe('/')
    expect(safePreviewPath('/\n/evil.com')).toBe('/')
    expect(safePreviewPath(null)).toBe('/')
  })

  it('lets only editors of a store preview it', () => {
    expect(canEditStore(null, store.id)).toBe(false)
    expect(canEditStore({ roles: ['super-admin'] }, store.id)).toBe(true)
    expect(canEditStore({ roles: [], tenants: [{ tenant: store.id }] }, store.id)).toBe(true)
    expect(canEditStore({ roles: [], tenants: [{ tenant: { id: store.id } }] }, store.id)).toBe(true)
    expect(canEditStore({ roles: [], tenants: [{ tenant: store.id + 1 }] }, store.id)).toBe(false)
  })

  it('hides unpublished pages from shoppers', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { title: 'Secret', slug: unique('secret'), tenant: store.id, _status: 'draft' },
      draft: true,
    })
    const publicRead = await payload.find({
      collection: 'pages',
      where: { id: { equals: page.id } },
      overrideAccess: false,
    })
    expect(publicRead.totalDocs).toBe(0)
  })
})

describe('studio look', () => {
  it('loads each font from the provider that has it', () => {
    expect(fontHrefs(['Switzer', 'Switzer'])).toEqual(['https://api.fontshare.com/v2/css?f[]=switzer@400,500,600,700&display=swap'])
    const both = fontHrefs(['Inter', 'Switzer'])
    expect(both).toHaveLength(2)
    expect(both[0]).toContain('fonts.googleapis.com')
    expect(both[0]).not.toContain('Switzer')
  })

  it('keeps every preset inside the choices the settings offer', () => {
    for (const { values, palettes } of Object.values(PRESETS)) {
      expect(FONTS).toContain(values.headingFont)
      expect(FONTS).toContain(values.bodyFont)
      expect(Object.keys(HEADER_STYLES)).toContain(values.headerStyle)
      for (const palette of palettes) expect(contrast(palette.textColor, palette.backgroundColor)).toBeGreaterThan(7)
    }
  })

  it('splits a title into a bright and a dim part', () => {
    expect(splitTitle('Libaas By Emaan')).toEqual(['Libaas', 'By Emaan'])
    expect(splitTitle('Libaas For Every Women')).toEqual(['Libaas For', 'Every Women'])
    expect(splitTitle('  Libaas ')).toEqual(['Libaas', ''])
  })

  it('holds tall photos near the face unless a focal point was picked', () => {
    expect(cropPosition({ width: 1200, height: 1500, focalX: 50, focalY: 50 })).toBe('50% 12%')
    expect(cropPosition({ width: 1200, height: 1500, focalX: 40, focalY: 34 })).toBe('40% 34%')
    expect(cropPosition({ width: 1920, height: 1080, focalX: null, focalY: null })).toBe('50% 50%')
  })
})
