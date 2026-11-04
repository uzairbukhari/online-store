import type { Media, Order, Tenant } from '@/payload-types'
import { mediaOf } from './media'
import { formatMoney } from './money'

const escape = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

const isHex = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

const absolute = (siteUrl: string | undefined, path: string | null | undefined) => {
  if (!path) return undefined
  if (/^https?:\/\//.test(path)) return path
  return siteUrl ? `${siteUrl.replace(/\/$/, '')}${path}` : undefined
}

export type OrderEmailInput = {
  tenant: Tenant
  order: Order
  // Public origin of the store, e.g. https://libaas.example.com. Images and links are skipped without it.
  siteUrl?: string
  // Product ID -> main photo, for item thumbnails.
  photos?: Map<number, Media>
}

const variantOf = (item: NonNullable<Order['items']>[number]) => [item.size, item.color].filter(Boolean).join(' / ')

export const orderEmailText = ({ tenant, order, siteUrl }: OrderEmailInput) => {
  const money = (amount: number) => formatMoney(amount, order.currency, tenant.locale ?? undefined)
  const link = siteUrl ? `${siteUrl.replace(/\/$/, '')}/order/${order.orderNumber}?t=${order.accessToken}` : null
  return [
    `Hi ${order.customerName},`,
    '',
    order.paymentMethod === 'ziina'
      ? `Thank you for shopping with ${tenant.name}. We have received your card payment and are getting your order ready for dispatch.`
      : `Thank you for shopping with ${tenant.name}. We have received your order and will call you on ${order.phone} to confirm it before dispatch.`,
    '',
    `Order number: ${order.orderNumber}`,
    '',
    ...(order.items ?? []).map((item) => {
      const variant = variantOf(item)
      return `- ${item.title}${variant ? ` (${variant})` : ''} x${item.quantity}: ${money(item.lineTotal)}`
    }),
    '',
    `Subtotal: ${money(order.subtotal)}`,
    `Shipping: ${order.shippingFee ? money(order.shippingFee) : 'Free'}`,
    ...(order.codFee ? [`Cash on delivery fee: ${money(order.codFee)}`] : []),
    order.paymentMethod === 'ziina' ? `Total paid by card: ${money(order.total)}` : `Total to pay on delivery: ${money(order.total)}`,
    '',
    'Delivery address:',
    order.customerName,
    order.address,
    `${order.city}, ${order.country}`,
    order.phone,
    ...(link ? ['', `View your order: ${link}`] : []),
    '',
    `Questions? Simply reply to this email.`,
    '',
    `Warm regards,`,
    tenant.name,
  ].join('\n')
}

// Table-based, inline-styled markup so it renders the same in Gmail, Outlook and Apple Mail.
export const orderEmailHtml = ({ tenant, order, siteUrl, photos }: OrderEmailInput) => {
  const money = (amount: number) => escape(formatMoney(amount, order.currency, tenant.locale ?? undefined))
  const primary = isHex(tenant.primaryColor) ? tenant.primaryColor : '#111111'
  const accent = isHex(tenant.accentColor) ? tenant.accentColor : '#c0306a'
  const heading = `'${tenant.headingFont || 'Playfair Display'}', Georgia, 'Times New Roman', serif`
  const body = `'${tenant.bodyFont || 'Inter'}', 'Helvetica Neue', Arial, sans-serif`
  const muted = '#6b6b6b'
  const line = '#ece8e4'

  const logo = mediaOf(tenant.logo)
  const logoUrl = absolute(siteUrl, logo?.url)
  const storeUrl = siteUrl?.replace(/\/$/, '')
  const orderUrl = storeUrl ? `${storeUrl}/order/${order.orderNumber}?t=${order.accessToken}` : undefined
  const placed = new Date(order.createdAt).toLocaleDateString(tenant.locale ?? 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const brand = logoUrl
    ? `<img src="${escape(logoUrl)}" alt="${escape(tenant.name)}" height="56" style="display:block;margin:0 auto;height:56px;width:auto;max-width:220px;border:0;">`
    : `<span style="font-family:${heading};font-size:28px;letter-spacing:1px;color:${primary};">${escape(tenant.name)}</span>`

  const items = (order.items ?? [])
    .map((item) => {
      const product = typeof item.product === 'object' ? item.product?.id : item.product
      const photo = product ? photos?.get(product) : undefined
      const photoUrl = absolute(siteUrl, photo?.sizes?.thumbnail?.url || photo?.url)
      const variant = variantOf(item)
      return `
        <tr>
          <td width="72" valign="top" style="padding:16px 0;border-bottom:1px solid ${line};">
            ${
              photoUrl
                ? `<img src="${escape(photoUrl)}" alt="" width="60" height="75" style="display:block;width:60px;height:75px;object-fit:cover;border-radius:6px;border:0;">`
                : `<div style="width:60px;height:75px;border-radius:6px;background:${line};"></div>`
            }
          </td>
          <td valign="top" style="padding:16px 12px;border-bottom:1px solid ${line};font-family:${body};font-size:14px;line-height:20px;color:#1a1a1a;">
            <strong style="font-weight:600;">${escape(item.title)}</strong>
            ${variant ? `<br><span style="color:${muted};font-size:13px;">${escape(variant)}</span>` : ''}
            <br><span style="color:${muted};font-size:13px;">Qty ${item.quantity} &times; ${money(item.unitPrice)}</span>
          </td>
          <td valign="top" align="right" style="padding:16px 0;border-bottom:1px solid ${line};font-family:${body};font-size:14px;color:#1a1a1a;white-space:nowrap;">
            ${money(item.lineTotal)}
          </td>
        </tr>`
    })
    .join('')

  const summaryRow = (label: string, value: string, strong = false) => `
    <tr>
      <td style="padding:4px 0;font-family:${body};font-size:${strong ? 16 : 14}px;color:${strong ? '#1a1a1a' : muted};${strong ? 'font-weight:700;' : ''}">${label}</td>
      <td align="right" style="padding:4px 0;font-family:${body};font-size:${strong ? 16 : 14}px;color:#1a1a1a;${strong ? 'font-weight:700;' : ''}">${value}</td>
    </tr>`

  return `<!doctype html>
<html lang="${escape((tenant.locale ?? 'en').split('-')[0])}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>Order ${escape(order.orderNumber)} confirmed</title>
</head>
<body style="margin:0;padding:0;background:#f6f3f0;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">
  Thank you, ${escape(order.customerName)}! Your order ${escape(order.orderNumber)} is confirmed. Pay ${money(order.total)} on delivery.
</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f6f3f0;">
  <tr>
    <td align="center" style="padding:32px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr>
          <td align="center" style="padding:32px 32px 24px;border-bottom:1px solid ${line};">
            ${storeUrl ? `<a href="${escape(storeUrl)}" style="text-decoration:none;">${brand}</a>` : brand}
          </td>
        </tr>
        <tr>
          <td style="padding:36px 32px 8px;">
            <p style="margin:0 0 8px;font-family:${body};font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${accent};font-weight:600;">Order confirmed</p>
            <h1 style="margin:0 0 16px;font-family:${heading};font-size:28px;line-height:36px;font-weight:600;color:${primary};">Thank you for your order, ${escape(order.customerName.split(' ')[0])}!</h1>
            <p style="margin:0;font-family:${body};font-size:15px;line-height:24px;color:#3a3a3a;">
              We have received your order and are getting it ready. Our team will call you on
              <strong>${escape(order.phone)}</strong> to confirm the details before dispatch.
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 32px 0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf8f6;border-radius:8px;">
              <tr>
                <td style="padding:16px 20px;font-family:${body};font-size:13px;color:${muted};">
                  Order number<br><strong style="font-size:15px;color:#1a1a1a;">${escape(order.orderNumber)}</strong>
                </td>
                <td align="right" style="padding:16px 20px;font-family:${body};font-size:13px;color:${muted};">
                  Order date<br><strong style="font-size:15px;color:#1a1a1a;">${escape(placed)}</strong>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 32px 0;">
            <h2 style="margin:0 0 4px;font-family:${heading};font-size:18px;font-weight:600;color:${primary};">Order summary</h2>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${items}</table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;">
              ${summaryRow('Subtotal', money(order.subtotal))}
              ${summaryRow('Shipping', order.shippingFee ? money(order.shippingFee) : 'Free')}
              ${order.codFee ? summaryRow('Cash on delivery fee', money(order.codFee)) : ''}
              <tr><td colspan="2" style="padding-top:8px;border-bottom:1px solid ${line};"></td></tr>
              ${summaryRow('Total', money(order.total), true)}
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px 0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${accent};border-radius:8px;">
              <tr>
                <td style="padding:14px 18px;font-family:${body};font-size:14px;line-height:22px;color:#1a1a1a;">
                  ${
                    order.paymentMethod === 'ziina'
                      ? `<strong>Paid by card</strong><br>
                  We received <strong>${money(order.total)}</strong>. Nothing more to pay when your parcel arrives.`
                      : `<strong>Cash on delivery</strong><br>
                  Please keep <strong>${money(order.total)}</strong> ready in cash when your parcel arrives.`
                  }
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px 0;">
            <h2 style="margin:0 0 8px;font-family:${heading};font-size:18px;font-weight:600;color:${primary};">Delivery address</h2>
            <p style="margin:0;font-family:${body};font-size:14px;line-height:22px;color:#3a3a3a;">
              ${escape(order.customerName)}<br>
              ${escape(order.address)}<br>
              ${escape(order.city)}, ${escape(order.country)}<br>
              ${escape(order.phone)}
            </p>
          </td>
        </tr>
        ${
          orderUrl
            ? `<tr>
          <td align="center" style="padding:32px 32px 0;">
            <a href="${escape(orderUrl)}" style="display:inline-block;padding:14px 32px;background:${primary};color:#ffffff;font-family:${body};font-size:14px;font-weight:600;letter-spacing:0.5px;text-decoration:none;border-radius:6px;">View your order</a>
          </td>
        </tr>`
            : ''
        }
        <tr>
          <td style="padding:32px 32px 36px;">
            <p style="margin:0;font-family:${body};font-size:14px;line-height:22px;color:#3a3a3a;">
              Questions about your order? Simply reply to this email and we will be happy to help.
            </p>
            <p style="margin:16px 0 0;font-family:${body};font-size:14px;line-height:22px;color:#3a3a3a;">
              Warm regards,<br><strong>${escape(tenant.name)}</strong>
            </p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:20px 32px;background:#faf8f6;border-top:1px solid ${line};font-family:${body};font-size:12px;line-height:18px;color:${muted};">
            ${tenant.tagline ? `${escape(tenant.tagline)}<br>` : ''}
            ${storeUrl ? `<a href="${escape(storeUrl)}" style="color:${muted};text-decoration:underline;">${escape(storeUrl.replace(/^https?:\/\//, ''))}</a><br>` : ''}
            &copy; ${new Date().getFullYear()} ${escape(tenant.name)}. All rights reserved.
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`
}
