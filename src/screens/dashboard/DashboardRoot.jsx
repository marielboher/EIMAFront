import { Outlet } from 'react-router-dom'
import { getSessionInfo } from '../../lib/authStorage'
import { rolTieneShellDashboard } from './dashboardAccess'
import { DashboardSuperShell } from './DashboardLayout.jsx'
import { DashboardSimpleLayout } from './DashboardSimpleLayout.jsx'

export function DashboardRoot() {
  const session = getSessionInfo()
  if (rolTieneShellDashboard(session?.rol)) {
    return (
      <DashboardSuperShell>
        <Outlet />
      </DashboardSuperShell>
    )
  }
  return <DashboardSimpleLayout />
}
