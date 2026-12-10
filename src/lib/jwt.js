function base64UrlToJson(payloadB64Url) {
  const b64 = payloadB64Url.replace(/-/g, '+').replace(/_/g, '/')
  const padded = b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '=')
  const json = atob(padded)
  return JSON.parse(json)
}

export function readJwtPayload(token) {
  try {
    const parts = String(token).split('.')
    if (parts.length < 2) return null
    return base64UrlToJson(parts[1])
  } catch {
    return null
  }
}

export function readJwtExpUtc(token) {
  try {
    const payload = readJwtPayload(token)
    const expSec = payload?.exp
    if (typeof expSec !== 'number') return null
    return new Date(expSec * 1000)
  } catch {
    return null
  }
}

/** Rol desde claims típicos del JWT de EIMA. */
export function readJwtRol(token) {
  const payload = readJwtPayload(token)
  if (!payload || typeof payload !== 'object') return ''
  const rol =
    payload.role ??
    payload.rol ??
    payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
  if (Array.isArray(rol)) return String(rol[0] ?? '').toLowerCase()
  return String(rol ?? '').toLowerCase()
}
