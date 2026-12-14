/** Ítems del menú lateral y roles que pueden verlos (mismos paths que el dashboard actual). */
export const DASH_NAV_ITEMS = [
  { to: '/dashboard/personas', label: 'Directorio (ABM)', roles: ['super_admin', 'administrativo'] },
  { to: '/dashboard/roles', label: 'Gestión de roles', roles: ['super_admin'] },
  { to: '/dashboard/alumnos', label: 'Alumnos', roles: ['super_admin', 'administrativo', 'profesor'] },
  { to: '/dashboard/profesores', label: 'Profesores', roles: ['super_admin', 'administrativo'] },
  { to: '/dashboard/colaboradores', label: 'Colaboradores', roles: ['super_admin', 'administrativo'] },
  { to: '/dashboard/inscripciones', label: 'Inscripciones', roles: ['super_admin', 'administrativo', 'alumno'] },
  { to: '/dashboard/materias', label: 'Materias', roles: ['super_admin', 'administrativo', 'profesor'] },
  { to: '/dashboard/aulas', label: 'Aulas', roles: ['super_admin', 'administrativo'] },
  { to: '/dashboard/asignaciones', label: 'Asignaciones de aula', roles: ['super_admin', 'administrativo', 'profesor', 'alumno'] },
  { to: '/dashboard/indicadores', label: 'Indicadores del mes', roles: ['super_admin', 'administrativo'] },
]

export function normalizeRol(rol) {
  return String(rol ?? '').trim().toLowerCase()
}

export function navItemsForRol(rol) {
  const r = normalizeRol(rol)
  return DASH_NAV_ITEMS.filter((item) => item.roles.includes(r))
}

export function rolTieneShellDashboard(rol) {
  return navItemsForRol(rol).length > 0
}

export function rolesPuedenAcceder(path, rol) {
  const r = normalizeRol(rol)
  const item = DASH_NAV_ITEMS.find((x) => x.to === path)
  if (!item) return false
  return item.roles.includes(r)
}
