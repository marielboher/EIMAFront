import { env } from '../../../config/env'

export const ESTADOS_INSCRIPCION = ['Activa', 'Finalizada', 'Suspendida', 'Cancelada']
export const ESTADOS_PAGO = ['Pendiente', 'Confirmado']

export function formatFecha(fechaStr) {
  if (!fechaStr) return '—'
  try {
    const date = new Date(fechaStr)
    if (Number.isNaN(date.getTime())) return '—'
    return date.toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch {
    return '—'
  }
}

export function formatMonto(valor) {
  const n = Number(valor)
  if (Number.isNaN(n)) return '$0,00'
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' })
}

export function nombreAlumno(row) {
  if (row.alumno) return row.alumno
  const p = row.persona || row.Persona
  if (!p) return '—'
  const apellido = p.apellido || p.Apellido || ''
  const nombre = p.nombre || p.Nombre || ''
  return `${apellido}${apellido && nombre ? ', ' : ''}${nombre}`.trim() || '—'
}

export function nombreMateria(row) {
  if (typeof row.materia === 'string' && row.materia) return row.materia
  return row.materiaInfo?.nombre
    || row.materiaInfo?.Nombre
    || row.materia?.nombre
    || row.Materia?.Nombre
    || '—'
}

export function claseBadgeEstado(estado) {
  const e = String(estado || '').toLowerCase()
  if (e === 'activa') return 'activa'
  if (e === 'finalizada') return 'finalizada'
  if (e === 'suspendida') return 'suspendida'
  if (e === 'cancelada') return 'cancelada'
  return 'default'
}

export function puedeDarDeBaja(estado) {
  const e = String(estado || '').toLowerCase()
  return e === 'activa' || e === 'suspendida'
}

export function puedeReactivar(estado) {
  return String(estado || '').toLowerCase() === 'cancelada'
}

export function inscripcionYaInactiva(estado) {
  const e = String(estado || '').toLowerCase()
  return e === 'finalizada' || e === 'cancelada'
}

export function urlComprobante(path) {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path
  const base = String(env.apiBaseUrl || '').replace(/\/$/, '')
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export function textoAdvertenciaBaja(inscripcion) {
  const pagos = inscripcion?.pagos || []
  const monto = pagos
    .filter((p) => String(p.estado || '').toLowerCase() === 'confirmado')
    .reduce((acc, p) => acc + Number(p.monto || 0), 0)
  const desdeDto = Number(inscripcion?.montoConfirmadoAdvertencia || 0)
  const total = monto > 0 ? monto : desdeDto
  if (total <= 0) return ''
  return `Atención: hay pagos confirmados por ${formatMonto(total)}. La baja no los elimina.`
}
