import { Navigate } from 'react-router-dom'
import { getSessionInfo } from '../../lib/authStorage'
import { PersonasDashboard } from '../admin/personas/PersonasDashboard'
import { normalizeRol } from './dashboardAccess'
import './dashboardSimpleLayout.css'

function hintPorRol(rol) {
  const r = normalizeRol(rol)
  if (r === 'super_admin') {
    return 'Como super administrador, tenés acceso a la gestión de roles y a los listados desde el menú lateral.'
  }
  if (r === 'administrativo') {
    return 'Desde el menú lateral podés gestionar el directorio operativo, inscripciones, aulas y asignaciones.'
  }
  if (r === 'profesor') {
    return 'Desde el menú lateral podés consultar alumnos, materias y asignaciones de aula.'
  }
  if (r === 'alumno') {
    return 'Desde el menú lateral podés consultar tus inscripciones y los grupos de aula donde estás vinculado.'
  }
  return 'Usá el menú para ir al inicio, al contacto o a tu perfil.'
}

export function DashboardIndex() {
  const session = getSessionInfo()
  const rol = normalizeRol(session?.rol)
  const isSuperAdmin = rol === 'super_admin'
  const nombre = String(session?.nombre ?? session?.Nombre ?? '').trim()

  return (
    <div className="dashboardIndexContainer">
      <article
        className="dashWelcomeCard"
        aria-labelledby="dash-bienvenida-titulo"
        style={{ marginBottom: isSuperAdmin ? '20px' : '0' }}
      >
        <h1 id="dash-bienvenida-titulo" className="dashWelcomeTitle">
          {nombre ? `¡Bienvenido/a, ${nombre}!` : '¡Bienvenido/a!'}
        </h1>
        <p className="dashWelcomeText">
          Estás en tu panel de EIMA. Desde aquí podés acceder a las secciones del sistema.
        </p>
        <p className="dashWelcomeHint">{hintPorRol(rol)}</p>
      </article>

      {isSuperAdmin ? (
        <div className="dashboardEmbeddedSection">
          <PersonasDashboard />
        </div>
      ) : null}
    </div>
  )
}

export function DashboardCatchAll() {
  return <Navigate to="/dashboard" replace />
}
