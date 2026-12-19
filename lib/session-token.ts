import { createHmac, timingSafeEqual } from 'crypto'

/**
 * Signed session cookie: "<userId>.<expiresAtMs>.<signature>". Before this the cookie was the
 * bare user id, so anyone who knew an id (the users table is readable with the public key)
 * could set the cookie by hand and be that person. A cookie without a valid signature, or past
 * its expiry, is treated as signed out.
 *
 * Secret: SESSION_SECRET when set (recommended: 32+ random bytes), otherwise the service role
 * key, which is already server-only. Changing the secret signs everyone out.
 */
function secret(): string {
  const s = process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!s) throw new Error('Missing SESSION_SECRET (or SUPABASE_SERVICE_ROLE_KEY) for session signing')
  return s
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(`gl-session:${payload}`).digest('base64url')
}

export function createSessionToken(userId: string, expiresAt: Date): string {
  const payload = `${userId}.${expiresAt.getTime()}`
  return `${payload}.${sign(payload)}`
}

/** The user id, or null when the token is missing, forged, malformed or expired. */
export function readSessionToken(token: string | undefined | null): string | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [userId, expires, signature] = parts
  if (!/^[0-9a-f-]{36}$/i.test(userId) || !/^\d+$/.test(expires)) return null
  if (Number(expires) < Date.now()) return null

  const expected = Buffer.from(sign(`${userId}.${expires}`))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  return userId
}
