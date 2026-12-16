import { createBrowserRouter, Navigate } from 'react-router-dom'
import App from '../App.jsx'
import { HomePage } from '../screens/home/HomePage.jsx'
import { RegisterPage } from '../screens/auth/RegisterPage.jsx'
import { LoginPage } from '../screens/auth/LoginPage.jsx'
import { DashboardRoot } from '../screens/dashboard/DashboardRoot.jsx'
import { DashboardIndex, DashboardCatchAll } from '../screens/dashboard/DashboardIndex.jsx'
import { MateriasDashboard } from '../screens/admin/materias/MateriasDashboard.jsx'
import { AulasDashboard } from '../screens/admin/aulas/AulasDashboard.jsx'
import { AsignacionesDashboard } from '../screens/admin/asignaciones/AsignacionesDashboard.jsx'
import { InformeAsignacionesPage } from '../screens/admin/indicadores/InformeAsignacionesPage.jsx'
import { DashboardPersonasByRol } from '../screens/dashboard/DashboardPersonasByRol.jsx'
import { RecoverPasswordPage } from '../screens/auth/RecoverPasswordPage.jsx'
import { ResetPasswordPage } from '../screens/auth/ResetPasswordPage.jsx'
import { RoleManagementPage } from '../screens/admin/RoleManagementPage.jsx'
import { PersonasDashboard } from '../screens/admin/personas/PersonasDashboard.jsx'
import { InscripcionesDashboard } from '../screens/admin/inscripciones/InscripcionesDashboard.jsx'
import { ForbiddenPage } from '../screens/errors/ForbiddenPage.jsx'
import { ProfilePage } from '../screens/profile/ProfilePage.jsx'
import { RequireAuth } from './RequireAuth.jsx'
import { RequireRole } from './RequireRole.jsx'

const ROLES_STAFF = ['super_admin', 'administrativo']
const ROLES_STAFF_Y_PROFESOR = ['super_admin', 'administrativo', 'profesor']
const ROLES_ASIGNACIONES = ['super_admin', 'administrativo', 'profesor', 'alumno']
const ROLES_INSCRIPCIONES = ['super_admin', 'administrativo', 'alumno']

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'registro',
        element: <RegisterPage />,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'perfil',
        element: (
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        ),
      },
      {
        path: 'recuperar-contrasena',
        element: <RecoverPasswordPage />,
      },
      {
        path: 'restablecer-contrasena',
        element: <ResetPasswordPage />,
      },
      {
        path: 'admin/roles',
        element: (
          <RequireRole role="super_admin">
            <Navigate to="/dashboard/roles" replace />
          </RequireRole>
        ),
      },
      {
        path: '403',
        element: <ForbiddenPage />,
      },
      {
        path: 'dashboard',
        element: (
          <RequireAuth>
            <DashboardRoot />
          </RequireAuth>
        ),
        children: [
          {
            index: true,
            element: <DashboardIndex />,
          },
          {
            path: 'roles',
            element: (
              <RequireRole role="super_admin" redirectTo="/dashboard">
                <RoleManagementPage embedded />
              </RequireRole>
            ),
          },
          {
            path: 'personas',
            element: (
              <RequireRole roles={ROLES_STAFF} redirectTo="/dashboard">
                <PersonasDashboard />
              </RequireRole>
            ),
          },
          {
            path: 'alumnos',
            element: (
              <RequireRole roles={ROLES_STAFF_Y_PROFESOR} redirectTo="/dashboard">
                <DashboardPersonasByRol key="alumno" title="Alumnos" rolNombre="alumno" />
              </RequireRole>
            ),
          },
          {
            path: 'profesores',
            element: (
              <RequireRole roles={ROLES_STAFF} redirectTo="/dashboard">
                <DashboardPersonasByRol key="profesor" title="Profesores" rolNombre="profesor" />
              </RequireRole>
            ),
          },
          {
            path: 'colaboradores',
            element: (
              <RequireRole roles={ROLES_STAFF} redirectTo="/dashboard">
                <DashboardPersonasByRol key="administrativo" title="Colaboradores" rolNombre="administrativo" />
              </RequireRole>
            ),
          },
          {
            path: 'materias',
            element: (
              <RequireRole roles={ROLES_STAFF_Y_PROFESOR} redirectTo="/dashboard">
                <MateriasDashboard />
              </RequireRole>
            ),
          },
          {
            path: 'aulas',
            element: (
              <RequireRole roles={ROLES_STAFF} redirectTo="/dashboard">
                <AulasDashboard />
              </RequireRole>
            ),
          },
          {
            path: 'asignaciones',
            element: (
              <RequireRole roles={ROLES_ASIGNACIONES} redirectTo="/dashboard">
                <AsignacionesDashboard />
              </RequireRole>
            ),
          },
          {
            path: 'indicadores',
            element: (
              <RequireRole roles={ROLES_STAFF} redirectTo="/dashboard">
                <InformeAsignacionesPage />
              </RequireRole>
            ),
          },
          {
            path: 'inscripciones',
            element: (
              <RequireRole roles={ROLES_INSCRIPCIONES} redirectTo="/dashboard">
                <InscripcionesDashboard />
              </RequireRole>
            ),
          },
          {
            path: '*',
            element: <DashboardCatchAll />,
          },
        ],
      },
    ],
  },
])
