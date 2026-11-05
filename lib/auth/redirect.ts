export const DEFAULT_AFTER_LOGIN = '/panel'

// Only paths inside this site: "//evil.com" and "/\evil.com" would leave it.
export function safeNextPath(next: unknown) {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return DEFAULT_AFTER_LOGIN
  return next
}
