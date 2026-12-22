// Checks run in the browser so mistakes show beside the field. The server validates again
// (validateCustomer in orders.ts) and has the final word.
export type CheckoutField = 'customerName' | 'phone' | 'email' | 'address' | 'city' | 'country' | 'notes'
export type CheckoutValues = Record<CheckoutField, string>

const required = (message: string) => (value: string) => (value.trim() ? null : message)

const RULES: Partial<Record<CheckoutField, (value: string) => string | null>> = {
  customerName: required('Enter your full name'),
  phone: (value) => (!value.trim() ? 'Enter a phone number' : /^[+\d][\d\s-]{6,19}$/.test(value.trim()) ? null : 'Check the phone number, e.g. +971 50 123 4567'),
  email: (value) => (!value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : 'Check the email address, e.g. name@example.com'),
  address: required('Enter your street address'),
  city: required('Enter your city'),
  country: required('Enter your country'),
}

export const checkField = (field: CheckoutField, value: string) => RULES[field]?.(value) ?? null

export const checkForm = (values: CheckoutValues): Partial<Record<CheckoutField, string>> =>
  Object.fromEntries(
    (Object.keys(values) as CheckoutField[]).flatMap((field) => {
      const error = checkField(field, values[field])
      return error ? [[field, error]] : []
    }),
  )
