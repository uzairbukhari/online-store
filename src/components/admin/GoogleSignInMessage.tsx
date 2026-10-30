'use client'

import { useSearchParams } from 'next/navigation'

const MESSAGES: Record<string, string> = {
  failed: 'Google sign-in did not complete. Please try again.',
  'no-account': 'That Google account has no admin access. Ask a super admin to add your email as a user.',
}

export function GoogleSignInMessage() {
  const message = MESSAGES[useSearchParams().get('google') ?? '']
  if (!message) return null
  return (
    <p role="alert" style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--theme-error-500)' }}>
      {message}
    </p>
  )
}
