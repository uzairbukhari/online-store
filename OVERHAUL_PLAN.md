# Overhaul plan

Storefront, merchant admin and platform upgrade. Built on the existing stack (Next.js 16, Payload 3, Postgres) with
**no database schema changes**, so it can ship without a migration.

Legend: `[x]` done and checked

## 1. Existing feature inventory

Everything here worked before the overhaul and must still work after it.

### Roles and isolation
- [x] Super admin (all stores) and store admin (assigned stores only); first account becomes super admin
- [x] Every product, category, order, page, review and media item is scoped to one store (`tenant`)
- [x] Host to store routing: exact domain, `www.` variant, `<slug>.localhost`, `DEFAULT_TENANT_SLUG`; ambiguous hosts serve no store
- [x] Only super admins create or delete stores, change slugs, route domains or assign users to stores
- [x] Google sign-in, password sign-in locally, 30-day app token for the Android app

### Storefront
- [x] Home page from blocks: hero, product grid, category list, banner, text, promo, features, testimonials (cards, row, spotlight)
- [x] Hero text override from store settings, `{{token}}` text, default home page when none is saved
- [x] Shop: categories, search, sort, paging. Product page: gallery, colour photo switch, sizes, stock, sale price, attributes
- [x] Reviews on the home page and product pages, rating summary, structured data
- [x] Cart per store on the device, server-side repricing, free shipping threshold, cash on delivery fee
- [x] Checkout by cash on delivery and by card (Ziina), retry payment, return route, webhook, 30-minute stock hold
- [x] Order page with receipt, print, access token protection. Order emails to shopper and owner
- [x] Info pages, footer links, socials, WhatsApp button, announcement strip, favicon, sitemap, robots, share metadata
- [x] 4 style presets, palettes, 15 fonts, radius, surface, header, button, card and motion switches

### Merchant admin
- [x] Today dashboard: orders today, 7-day sales, waiting to confirm, running low, inline confirm and stock edit, per-store table
- [x] Orders: list, search, receipt view, next-step buttons, cancel and reopen with stock handling, call, WhatsApp, copy address, print slip
- [x] Products: tabs, photos, price with currency, was price check, stock, sizes, colours, attributes, preview card, listing quality
- [x] Generate product with AI, including extra photos
- [x] Reviews, categories, pages with drafts and autosave, media library
- [x] Live preview for stores, pages and products; Theme Studio with contrast checks
- [x] Ziina connection with encrypted keys; store settings; users; MCP server and API keys
- [x] REST API used by the Android app: unchanged

## 2. UX and friction diagnosis

| Where | Problem | Fix |
| --- | --- | --- |
| Home hero | White text on a cream pill: eyebrow and second button were unreadable over photos | Glass styles made for photos |
| Shop | Search, sort and "Go" was a full page form. No price, size, colour or stock filters | Instant filters in the URL, results dim while loading |
| Search | The icon just opened the shop page | Predictive search with photos and prices |
| Product cards | Every purchase needed a page visit | Quick add with a size and colour sheet |
| Product page | Disabled button until options were picked, buy button scrolled away on phones | Button explains what is missing; sticky buy bar |
| Cart | Separate page, quantity dropdown, stale prices and stock until the order failed | Slide-over cart, steppers, live price and stock check |
| Checkout | Placeholder-only fields, one error at the bottom, full site navigation | Labels, inline errors, quiet header, saved details |
| "Pill" corners | Turned photos and text areas into ovals | Pill applies to controls; cards are capped |
| Light accents | Accent-coloured text could fail contrast on some palettes | Readable accent computed per store |
| Trust text | "Cash on delivery" was promised even when a store turned it off | Follows store settings |
| Admin nav | No way home, no customers, no quick jump | New sidebar, `Cmd+K` palette |
| Admin dashboard | 7 days only, server time zone, unpaid card orders counted as "to confirm" | 7/30/90 days with comparison, store time zone, separate payment queue |
| Order list | Open each order to change its status; paid card orders said "Collect on delivery" | Tabs with counts, slide-over, bulk status, correct label |
| Product list | Open each product to change stock or publish | Inline stock and publish, bulk sale, tabs |
| New store | A long blank form | Guided set-up |
| Live preview | Theme edits did not restyle the preview: each one asked the server for store "undefined" and got a 404 | Edits are applied directly in the preview |
| Lint | `npm run lint` crashed before checking anything | Native flat ESLint config |

## 3. Design system and interaction spec

**Storefront theme engine.** `themeStyle()` turns store settings into `--store-*` variables on `<body>`; `styles.css` derives
everything else from them. No store value is ever global. Added: `--store-accent-ink` (accent adjusted until it reads at
4.5:1 on the background) and `--store-on-gradient`.

| Token | Storefront | Admin |
| --- | --- | --- |
| Colour | Store primary, accent, background, text; muted and line are mixes | Cool neutral scale, ink primary buttons, rose for attention only |
| Elevation | `surface` (hairline + soft shadow), `sheet` (drawers) | 1px hairline, 1 shadow step for cards, 2 for overlays |
| Type | Store fonts; headings `clamp()`ed and balanced | Instrument Sans, 13 to 14px UI, tight display sizes |
| Radius | `radius-control` follows the store; `radius-store` capped at 28px | 6 / 8 / 12 |
| Numbers | `tabular-nums` on prices, quantities and totals | Same |

**Motion.** 150ms for hover and press, 220ms for tabs and accordions, 320ms `cubic-bezier(.32,.72,0,1)` for drawers. All of it
stops for `prefers-reduced-motion` and for stores with motion set to None. Drawers are native `<dialog>` elements: focus trap,
Escape and inert background come from the browser.

## 4. Additive improvements

- [x] Storefront: predictive search, quick add, buy now, filters, photo zoom, related and recently viewed products, saved checkout details, order progress tracker
- [x] Storefront: route skeletons, error and not-found pages, page-change progress bar
- [x] Admin: `Cmd+K` palette, keyboard shortcuts, customers view built from orders, order slide-over, bulk actions, bulk sale pricing
- [x] Admin: sales chart with comparison, top products, order pipeline, store set-up progress, size presets
- [x] Platform: guided new store set-up with theme preview

Left out on purpose, because they need new database fields and a migration: discount codes, stock per size or colour, customer accounts.

## 5. Milestones

- [x] Audit and plan
- [x] Storefront foundation: tokens, sheets, header, search
- [x] Shop, cards, product page
- [x] Cart, checkout, order page
- [x] Admin foundation: theme, sidebar, palette
- [x] Dashboard, orders, products, customers
- [x] New store set-up
- [x] Feature cross-check, tests, type check, lint, production build

## 6. How it was checked

- `npm run typecheck`, `npm run lint` and `npm run test:int` pass. New integration tests cover the cart, checkout form, shop filters, store
  isolation in search, sales report, store time zones, customers, sale prices and new store set-up.
- `npm run test:e2e` passes: search, a full cash on delivery order, admin home, product list isolation, palette, and the
  super admin check on `/admin/new-store`. It refuses to run against a database that is not on this machine.
- `npm run cf:build` passes, and the built Worker served the storefront and admin pages locally against Postgres.
- Store admin requests for another store's product and for new store set-up are refused (403); lists return only their own store.
- Not checked here: a real Ziina payment, a real AI product generation and real emails. Those paths are covered by tests with
  stand-ins, and their server code is unchanged.

No database field, table or migration was added or changed.
