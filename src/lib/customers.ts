import type { Order } from '@/payload-types'
import { roundMoney } from './money'
import { countsAsSale } from './salesReport'

export type CustomerOrder = Pick<
  Order,
  'id' | 'orderNumber' | 'customerName' | 'phone' | 'email' | 'address' | 'city' | 'country' | 'total' | 'currency' | 'status' | 'paymentMethod' | 'paymentStatus' | 'createdAt'
> & { tenant?: Order['tenant'] }

export type Customer = {
  key: string
  name: string
  phone: string
  email: string | null
  address: string
  city: string
  country: string
  orders: CustomerOrder[]
  spent: number
  currency: string
  lastOrder: string
}

const tenantOf = (order: CustomerOrder) => (order.tenant && typeof order.tenant === 'object' ? order.tenant.id : (order.tenant ?? 0))

// The same person types their number as 050…, +971 50… or 0097150…, so the last nine digits identify them.
export const phoneKey = (phone: string) => phone.replace(/\D/g, '').slice(-9)

// Customers are not stored on their own: they are the people behind the orders, one per phone number and store.
export const customersFrom = (orders: CustomerOrder[]): Customer[] => {
  const people = new Map<string, Customer>()
  const newestFirst = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  for (const order of newestFirst) {
    const key = `${tenantOf(order)}-${phoneKey(order.phone)}`
    let person = people.get(key)
    if (!person) {
      person = {
        key,
        name: order.customerName,
        phone: order.phone,
        email: order.email ?? null,
        address: order.address,
        city: order.city,
        country: order.country,
        orders: [],
        spent: 0,
        currency: order.currency,
        lastOrder: order.createdAt,
      }
      people.set(key, person)
    }
    person.email ??= order.email ?? null
    person.orders.push(order)
    if (countsAsSale(order as never)) person.spent = roundMoney(person.spent + order.total)
  }
  return [...people.values()]
}

export const searchCustomers = (customers: Customer[], query: string) => {
  const text = query.trim().toLowerCase()
  if (!text) return customers
  const digits = text.replace(/\D/g, '')
  return customers.filter(
    (customer) =>
      [customer.name, customer.email ?? '', customer.city].some((value) => value.toLowerCase().includes(text)) ||
      (digits.length >= 3 && customer.phone.replace(/\D/g, '').includes(digits)),
  )
}
