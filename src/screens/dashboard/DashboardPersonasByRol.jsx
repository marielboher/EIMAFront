import { useCallback, useEffect, useRef, useState } from 'react'
import { getPersonas } from '../../services/personas'
import '../admin/personas/personas.css'
import './dashboardPersonasByRol.css'

const PAGE_SIZE = 10

function textoNombre(p) {
  return `${p?.nombre ?? p?.Nombre ?? ''} ${p?.apellido ?? p?.Apellido ?? ''}`.trim() || '—'
}

function textoMaterias(p) {
  const pm = p?.profesoresMaterias ?? p?.ProfesoresMaterias ?? []
  const nombres = pm
    .map((x) => x?.materia?.nombre ?? x?.Materia?.Nombre ?? '')
    .filter(Boolean)
  return nombres.length ? nombres.join(', ') : '—'
}

function textoTipoColaborador(p) {
  return (p?.tipoColaborador?.tipo ?? p?.TipoColaborador?.Tipo ?? '') || '—'
}

export function DashboardPersonasByRol({ title, rolNombre }) {
  const rolKey = String(rolNombre ?? '').toLowerCase()
  const esProfesor = rolKey === 'profesor'
  const esColaborador = rolKey === 'administrativo'

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [people, setPeople] = useState([])

  const [searchTerm, setSearchTerm] = useState('')
  const [filterEstado, setFilterEstado] = useState('activo')
  const [paginaActual, setPaginaActual] = useState(1)
  const [paginasTotales, setPaginasTotales] = useState(1)
  const [totalRegistros, setTotalRegistros] = useState(0)

  const abortRef = useRef(null)

  const fetchData = useCallback(
    async (pagina, buscar, estado) => {
      abortRef.current?.abort()
      const ac = new AbortController()
      abortRef.current = ac

      setError(null)
      setLoading(true)
      try {
        const res = await getPersonas({
          rol: rolKey,
          estado,
          buscar: buscar?.trim() || undefined,
          pagina,
          limite: PAGE_SIZE,
          signal: ac.signal,
        })
        if (ac.signal.aborted) return
        setPeople(Array.isArray(res?.datos) ? res.datos : [])
        setPaginaActual(res?.paginaActual ?? pagina)
        setPaginasTotales(Math.max(1, res?.paginasTotales ?? 1))
        setTotalRegistros(res?.totalRegistros ?? 0)
      } catch (e) {
        if (!ac.signal.aborted) {
          setPeople([])
          setPaginasTotales(1)
          setTotalRegistros(0)
          setError(String(e?.message ?? e ?? 'No se pudo cargar el listado.'))
        }
      } finally {
        if (!ac.signal.aborted) setLoading(false)
      }
    },
    [rolKey],
  )

  // Búsqueda / filtro con debounce: siempre vuelve a la página 1.
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchData(1, searchTerm, filterEstado)
    }, 350)
    return () => clearTimeout(handler)
  }, [searchTerm, filterEstado, fetchData])

  useEffect(() => () => abortRef.current?.abort(), [])

  const columnas = 4 + (esProfesor || esColaborador ? 1 : 0)

  return (
    <div className="personasWrap dashPersonasWrap">
      <div className="personasPanel">
        <div className="panelHeader">
          <div>
            <div className="panelTitle">{title}</div>
            <div className="panelSub">Listado de {title.toLowerCase()} del instituto</div>
          </div>
        </div>

        <div className="filtersRow">
          <input
            type="text"
            className="search input-field"
            placeholder="Buscar por nombre, apellido o DNI..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label={`Buscar en ${title}`}
          />
          <select
            className="select-field"
            value={filterEstado}
            onChange={(e) => setFilterEstado(e.target.value)}
          >
            <option value="todos">Todos los estados</option>
            <option value="activo">Solo Activos</option>
            <option value="inactivo">Solo Inactivos</option>
          </select>
        </div>

        {error ? <div className="dashPersonasErr">{error}</div> : null}

        <div className="tableContainer">
          {loading ? (
            <div className="emptyState">Cargando {title.toLowerCase()}...</div>
          ) : (
            <table className="personasTable" aria-label={`Listado de ${title}`}>
              <thead>
                <tr>
                  <th>Nombre Completo</th>
                  <th>DNI</th>
                  <th>Correo</th>
                  {esProfesor ? <th>Materias</th> : null}
                  {esColaborador ? <th>Tipo</th> : null}
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {people.length === 0 ? (
                  <tr>
                    <td colSpan={columnas} className="emptyState">
                      No se encontraron resultados.
                    </td>
                  </tr>
                ) : (
                  people.map((p) => {
                    const activo = p?.activo ?? p?.Activo ?? true
                    const estado = activo ? 'activo' : 'inactivo'
                    const correo =
                      String(p?.cuentaUsuario?.correoElectronico ?? p?.CuentaUsuario?.CorreoElectronico ?? '').trim() ||
                      '—'
                    return (
                      <tr key={p?.id ?? p?.Id} className={activo ? '' : 'row-inactive'}>
                        <td className="fw-600">{textoNombre(p)}</td>
                        <td>{String(p?.dni ?? p?.Dni ?? '').trim() || '—'}</td>
                        <td>{correo}</td>
                        {esProfesor ? <td>{textoMaterias(p)}</td> : null}
                        {esColaborador ? <td>{textoTipoColaborador(p)}</td> : null}
                        <td>
                          <span className={`badge ${estado}`}>{estado}</span>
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
            Mostrando {people.length} de {totalRegistros} registros (Pág. {paginaActual} de {paginasTotales})
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn outline small"
              disabled={loading || paginaActual <= 1}
              onClick={() => fetchData(paginaActual - 1, searchTerm, filterEstado)}
            >
              Anterior
            </button>
            <button
              type="button"
              className="btn outline small"
              disabled={loading || paginaActual >= paginasTotales}
              onClick={() => fetchData(paginaActual + 1, searchTerm, filterEstado)}
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
