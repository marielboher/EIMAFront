import { useEffect, useState } from 'react'
import { InscripcionForm } from './InscripcionForm'
import { InscripcionDetailModal } from './InscripcionDetailModal'
import { ClasesQuickSelect } from './ClasesQuickSelect'
import {
  getInscripciones,
  getInscripcionById,
  darDeBajaInscripcion,
  reactivarInscripcion,
  updateInscripcion,
  mensajeErrorApi,
} from '../../../services/inscripciones'
import { getMaterias } from '../../../services/materias'
import { confirmDialog, toastSuccess, toastError } from '../../../lib/alerts'
import { getAccessToken, getSessionInfo } from '../../../lib/authStorage'
import { readJwtRol } from '../../../lib/jwt'
import {
  ESTADOS_INSCRIPCION,
  claseBadgeEstado,
  formatFecha,
  formatMonto,
  nombreAlumno,
  nombreMateria,
  puedeDarDeBaja,
  puedeReactivar,
  inscripcionYaInactiva,
  textoAdvertenciaBaja,
} from './inscripcionHelpers'
import '../personas/personas.css'
import './inscripciones.css'

export function InscripcionesDashboard() {
  const session = getSessionInfo()
  const rolSesion = String(session?.rol ?? '').toLowerCase()
  const rolJwt = readJwtRol(getAccessToken())
  const esAlumno = rolSesion === 'alumno' || rolJwt === 'alumno'
  const soloLectura = esAlumno

  const [inscripciones, setInscripciones] = useState([])
  const [materias, setMaterias] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterEstado, setFilterEstado] = useState(esAlumno ? 'todos' : 'Activa')
  const [filterMateria, setFilterMateria] = useState('todos')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [detalle, setDetalle] = useState(null)

  const [paginaActual, setPaginaActual] = useState(1)
  const [paginasTotales, setPaginasTotales] = useState(1)
  const [totalRegistros, setTotalRegistros] = useState(0)
  const [actualizandoClasesId, setActualizandoClasesId] = useState(null)

  useEffect(() => {
    if (soloLectura) {
      setMaterias([])
      return undefined
    }
    const ac = new AbortController()
    getMaterias({ signal: ac.signal, estado: 'activa' })
      .then((list) => {
        const raw = Array.isArray(list) ? list : (list?.datos || [])
        setMaterias(raw.filter((m) => (m.activa ?? m.Activa) !== false))
      })
      .catch(() => setMaterias([]))
    return () => ac.abort()
  }, [soloLectura])

  useEffect(() => {
    const t = setTimeout(() => {
      fetchData({ pagina: 1, buscar: search, estado: filterEstado, materiaId: filterMateria })
    }, 350)
    return () => clearTimeout(t)
  }, [search, filterEstado, filterMateria])

  const fetchData = async (options = {}) => {
    setLoading(true)
    const estado = options.estado !== undefined ? options.estado : filterEstado
    const buscar = options.buscar !== undefined ? options.buscar : search
    const materiaId = options.materiaId !== undefined ? options.materiaId : filterMateria
    const pagina = options.pagina !== undefined ? options.pagina : paginaActual
    try {
      const res = await getInscripciones({
        estado,
        buscar,
        materiaId,
        pagina,
        limite: 5,
      })
      setInscripciones(res.datos || [])
      setPaginaActual(res.paginaActual || 1)
      setPaginasTotales(res.paginasTotales || 1)
      setTotalRegistros(res.totalRegistros || 0)
    } catch (error) {
      console.error(error)
      setInscripciones([])
      toastError({ title: 'Error', text: mensajeErrorApi(error, 'No se pudieron cargar las inscripciones.') })
    } finally {
      setLoading(false)
    }
  }

  const abrirDetalle = async (row) => {
    try {
      const full = await getInscripcionById(row.id)
      setDetalle(full)
    } catch (error) {
      toastError({
        title: 'No se pudo abrir el detalle',
        text: mensajeErrorApi(error, 'La inscripción no existe o no está disponible.'),
      })
    }
  }

  const handleRowClick = (e, row) => {
    if (
      e.target.closest('.btn-icon')
      || e.target.closest('.actions-col')
      || e.target.closest('.clasesQuick')
    ) return
    abrirDetalle(row)
  }

  const handleCambioClasesTomadas = async (row, valor) => {
    const clasesTomadas = Number(valor)
    const clasesTotales = Number(row.clasesTotales)
    if (Number.isNaN(clasesTomadas) || clasesTomadas === Number(row.clasesTomadas)) return
    if (clasesTomadas < 0 || clasesTomadas > clasesTotales) {
      toastError({
        title: 'Validación',
        text: `Las clases tomadas deben estar entre 0 y ${clasesTotales}.`,
      })
      return
    }

    setActualizandoClasesId(row.id)
    try {
      const actualizada = await updateInscripcion(row.id, {
        clasesTotales,
        clasesTomadas,
        estado: row.estado,
      })
      setInscripciones((prev) =>
        prev.map((item) => (item.id === row.id
          ? {
              ...item,
              clasesTomadas: actualizada.clasesTomadas ?? clasesTomadas,
              clasesTotales: actualizada.clasesTotales ?? clasesTotales,
              estado: actualizada.estado ?? item.estado,
            }
          : item)))
      setDetalle((prev) => (prev && prev.id === row.id ? { ...prev, ...actualizada } : prev))
      toastSuccess({
        text: actualizada.estado === 'Finalizada' && clasesTomadas === clasesTotales
          ? `Clases actualizadas a ${clasesTomadas}/${clasesTotales}. Estado: Finalizada.`
          : `Clases actualizadas a ${clasesTomadas}/${clasesTotales}.`,
      })
    } catch (error) {
      toastError({
        title: 'No se pudo actualizar',
        text: mensajeErrorApi(error, 'No se pudieron actualizar las clases tomadas.'),
      })
    } finally {
      setActualizandoClasesId(null)
    }
  }

  const handleDarDeBaja = async (row) => {
    let actual = row
    try {
      actual = await getInscripcionById(row.id)
    } catch {
      actual = row
    }

    const estado = actual.estado
    if (inscripcionYaInactiva(estado)) {
      toastError({
        title: 'Inscripción inactiva',
        text: 'La inscripción ya se encuentra inactiva.',
      })
      return
    }

    if (!puedeDarDeBaja(estado)) {
      toastError({ title: 'No disponible', text: 'La baja solo está habilitada si el estado es Activa o Suspendida.' })
      return
    }

    const advertenciaPagos = textoAdvertenciaBaja(actual)
    const confirmado = await confirmDialog({
      title: 'Dar de baja',
      text: [
        'Esta operación no elimina el registro: lo inactiva (Estado = Cancelada).',
        'Se conservan las clases tomadas, el monto pagado y el historial de pagos.',
        advertenciaPagos,
      ].filter(Boolean).join(' '),
      confirmText: 'Sí, dar de baja',
      cancelText: 'Cancelar',
      danger: true,
    })
    if (!confirmado) return

    try {
      const res = await darDeBajaInscripcion(actual.id)
      const actualizada = res.inscripcion || res
      toastSuccess({ text: 'La inscripción quedó Cancelada (baja lógica).' })
      fetchData({ pagina: paginaActual })
      setDetalle((prev) => (prev && prev.id === actualizada.id ? actualizada : prev))
    } catch (error) {
      toastError({
        title: 'No se pudo dar de baja',
        text: mensajeErrorApi(error, 'La inscripción ya se encuentra inactiva.'),
      })
    }
  }

  const handleReactivar = async (row) => {
    const confirmado = await confirmDialog({
      title: 'Reactivar inscripción',
      text: 'La inscripción volverá a estado Activa. Los vínculos a grupos de aula dados de baja no se restauran: si hace falta, hay que vincular al alumno nuevamente desde Asignaciones de aula.',
      confirmText: 'Sí, reactivar',
      cancelText: 'Cancelar',
    })
    if (!confirmado) return

    try {
      const actualizada = await reactivarInscripcion(row.id)
      toastSuccess({ text: 'La inscripción fue reactivada.' })
      fetchData({ pagina: paginaActual })
      setDetalle((prev) => (prev && prev.id === actualizada.id ? actualizada : prev))
    } catch (error) {
      toastError({
        title: 'No se pudo reactivar',
        text: mensajeErrorApi(error, 'No se pudo reactivar la inscripción.'),
      })
    }
  }

  if (showForm && !soloLectura) {
    return (
      <InscripcionForm
        inscripcion={editing}
        onClose={(huboCambios) => {
          setShowForm(false)
          setEditing(null)
          if (huboCambios === true) fetchData({ pagina: paginaActual })
        }}
      />
    )
  }

  return (
    <div className="personasWrap inscripcionesWrap">
      <div className="personasPanel">
        <div className="panelHeader">
          <div>
            <div className="panelTitle">{soloLectura ? 'Mis inscripciones' : 'Inscripciones'}</div>
            <div className="panelSub">
              {soloLectura
                ? 'Consulta de tus cursadas.'
                : 'Consulta y gestión de cursadas de alumnos'}
            </div>
          </div>
          {!soloLectura ? (
            <button
              className="btn primary"
              onClick={() => {
                setEditing(null)
                setShowForm(true)
              }}
            >
              + Nueva inscripción
            </button>
          ) : null}
        </div>

        <div className="filtersRow">
          {!soloLectura ? (
            <input
              className="search input-field"
              placeholder="Buscar por alumno (nombre, apellido o DNI)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          ) : null}
          <select className="select-field" value={filterEstado} onChange={(e) => setFilterEstado(e.target.value)}>
            <option value="todos">Todos los estados</option>
            {ESTADOS_INSCRIPCION.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
          {!soloLectura ? (
            <select className="select-field" value={filterMateria} onChange={(e) => setFilterMateria(e.target.value)}>
              <option value="todos">Todas las materias</option>
              {materias.map((m) => (
                <option key={m.id || m.Id} value={String(m.id || m.Id)}>
                  {m.nombre || m.Nombre}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="tableContainer">
          {loading ? (
            <div className="emptyState">Cargando inscripciones...</div>
          ) : (
            <table className="personasTable">
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Materia</th>
                  <th>Fecha inscripción</th>
                  <th>Clases</th>
                  <th>Estado</th>
                  <th>Monto pagado</th>
                  <th className="actions-col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {inscripciones.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="emptyState">No se encontraron inscripciones con los filtros actuales.</td>
                  </tr>
                ) : (
                  inscripciones.map((row) => {
                    const estado = row.estado
                    const bajaHabilitada = puedeDarDeBaja(estado)
                    return (
                      <tr
                        key={row.id}
                        className={inscripcionYaInactiva(estado) ? 'row-inactive' : ''}
                        onClick={(e) => handleRowClick(e, row)}
                      >
                        <td className="fw-600">
                          {nombreAlumno(row)}
                          {row.alumnoDni ? <div className="pagoItemMeta">DNI {row.alumnoDni}</div> : null}
                        </td>
                        <td>{nombreMateria(row)}</td>
                        <td>{formatFecha(row.fechaInscripcion)}</td>
                        <td className="clasesCell">
                          {soloLectura ? (
                            <span>{row.clasesTomadas ?? 0} / {row.clasesTotales ?? 0}</span>
                          ) : (
                            <ClasesQuickSelect
                              tomadas={row.clasesTomadas}
                              totales={row.clasesTotales}
                              disabled={actualizandoClasesId === row.id}
                              label={`Clases tomadas de ${nombreAlumno(row)}`}
                              onChange={(valor) => handleCambioClasesTomadas(row, valor)}
                            />
                          )}
                        </td>
                        <td>
                          <span className={`badge ${claseBadgeEstado(estado)}`}>{estado}</span>
                        </td>
                        <td>{formatMonto(row.montoPagado)}</td>
                        <td className="actions-col">
                          <button className="btn-icon" title="Ver detalle" onClick={() => abrirDetalle(row)}>
                            👁
                          </button>
                          {!soloLectura ? (
                            <>
                              <button
                                className="btn-icon"
                                title="Editar"
                                onClick={() => {
                                  setEditing(row)
                                  setShowForm(true)
                                }}
                              >
                                ✎
                              </button>
                              {puedeReactivar(estado) ? (
                                <button
                                  className="btn-icon success"
                                  title="Reactivar inscripción"
                                  onClick={() => handleReactivar(row)}
                                >
                                  ✅
                                </button>
                              ) : (
                                <button
                                  className={`btn-icon ${bajaHabilitada ? 'danger' : ''}`}
                                  title={bajaHabilitada ? 'Dar de baja' : 'Dar de baja (no disponible)'}
                                  disabled={!bajaHabilitada}
                                  onClick={() => handleDarDeBaja(row)}
                                >
                                  🚫
                                </button>
                              )}
                            </>
                          ) : null}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="pagination">
          <span>
            Mostrando {inscripciones.length} de {totalRegistros} registros (Pág. {paginaActual} de {paginasTotales})
          </span>
          <div className="pagination-controls">
            <button
              className="btn outline small"
              disabled={paginaActual <= 1}
              onClick={() => fetchData({ pagina: paginaActual - 1 })}
            >
              Anterior
            </button>
            <button
              className="btn outline small"
              disabled={paginaActual >= paginasTotales}
              onClick={() => fetchData({ pagina: paginaActual + 1 })}
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {detalle && (
        <InscripcionDetailModal
          inscripcion={detalle}
          soloLectura={soloLectura}
          onClose={() => setDetalle(null)}
          onPagoRegistrado={soloLectura ? undefined : (actualizada) => {
            setDetalle(actualizada)
            fetchData({ pagina: paginaActual })
          }}
          onDarDeBaja={soloLectura ? undefined : () => handleDarDeBaja(detalle)}
          onReactivar={soloLectura ? undefined : () => handleReactivar(detalle)}
        />
      )}
    </div>
  )
}
