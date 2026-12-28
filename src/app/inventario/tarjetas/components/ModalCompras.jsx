'use client'

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDebounce } from '../hooks/useGuardado'
import { hoyBolivia } from '@/lib/fecha'

const ORDEN_TARJETAS = [
    'V10', 'V20', 'V30', 'V50',
    'P40', 'P100',
    'H10', 'H15', 'H30', 'H50', 'H100',
    'T10', 'T20', 'T30', 'T50', 'T100',
]

const MARCAS = [
    { key: 'V', label: 'Viva', color: 'emerald', prefijos: ['V', 'P'] },
    { key: 'H', label: 'Entel', color: 'orange', prefijos: ['H'] },
    { key: 'T', label: 'Tigo', color: 'blue', prefijos: ['T'] },
]

const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const fmtCorto = (fechaISO) => {
    const [, m, d] = fechaISO.split('-')
    return `${Number(d)} ${MESES_CORTOS[Number(m) - 1]}`
}

export default function ModalCompras({
    open, onClose, fecha, catalogo, compras, supabase, onSaved, onCompraGuardada, recargar, ultimaActualizacion
}) {
    const [marcaActiva, setMarcaActiva] = useState('V')
    const [columnasPorMarca, setColumnasPorMarca] = useState({ V: [], H: [], T: [] })
    const [valores, setValores] = useState({})
    const [fechasConDatosPorMarca, setFechasConDatosPorMarca] = useState({ V: new Set(), H: new Set(), T: new Set() })
    const [fechaFoco, setFechaFoco] = useState(null)
    const [cargando, setCargando] = useState(false)
    const [guardando, setGuardando] = useState(false)
    const { debounce } = useDebounce()
    const initializadoRef = useRef(false)

    const tarjetasPorMarca = (marcaKey) => {
        const marcaInfo = MARCAS.find(m => m.key === marcaKey) || MARCAS[0]
        return catalogo
            .filter(c => {
                if (c.tipo !== 'tarjeta') return false
                const codigo = c.codigo || ''
                const corte = c.corte || ''
                const marca = c.marca || ''
                return (
                    marca === marcaInfo.key ||
                    marcaInfo.prefijos.some(p => codigo.startsWith(p) || corte.startsWith(p))
                )
            })
            .sort((a, b) => {
                const ia = ORDEN_TARJETAS.indexOf(a.corte)
                const ib = ORDEN_TARJETAS.indexOf(b.corte)
                return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
            })
    }

    const marcaDeTarjeta = (c) => {
        const codigo = c.codigo || ''
        const corte = c.corte || ''
        const marca = c.marca || ''
        const m = MARCAS.find(m => m.key === marca || m.prefijos.some(p => codigo.startsWith(p) || corte.startsWith(p)))
        return m?.key || null
    }

    const precioTarjeta = (c) => {
        if (c.precio_compra !== undefined && c.precio_compra !== null && c.precio_compra !== '') {
            return Number(c.precio_compra)
        }
        return 0
    }

    useEffect(() => {
        if (!open) {
            initializadoRef.current = false
            setFechaFoco(null)
            return
        }
        if (initializadoRef.current) return

        async function cargarCompras() {
            setCargando(true)
            const { data: comp, error } = await supabase
                .from('compras_almacen')
                .select('codigo, fecha, cantidad')

            if (error) {
                console.error('Error cargando compras:', error.message)
                setCargando(false)
                return
            }

            const compMap = {}
                ; (comp || []).forEach(c => {
                    if (!compMap[c.codigo]) compMap[c.codigo] = {}
                    compMap[c.codigo][c.fecha] = (compMap[c.codigo][c.fecha] || 0) + c.cantidad
                })

            const colsPorMarca = { V: new Set(), H: new Set(), T: new Set() }
            const fechasConDatosMarca = { V: new Set(), H: new Set(), T: new Set() }

            catalogo.forEach(c => {
                if (c.tipo !== 'tarjeta') return
                const mKey = marcaDeTarjeta(c)
                if (!mKey) return
                Object.entries(compMap[c.codigo] || {}).forEach(([f, v]) => {
                    if (Number(v) > 0) {
                        colsPorMarca[mKey].add(f)
                        fechasConDatosMarca[mKey].add(f)
                    }
                })
            })

            const colsFinal = {}
            Object.keys(colsPorMarca).forEach(m => {
                colsFinal[m] = Array.from(colsPorMarca[m]).sort()
            })

            setColumnasPorMarca(colsFinal)
            setFechasConDatosPorMarca(fechasConDatosMarca)

            const inicial = {}
            catalogo.forEach(c => {
                inicial[c.codigo] = {}
                Object.values(colsFinal).flat().forEach(col => {
                    inicial[c.codigo][col] = compMap[c.codigo]?.[col] ?? 0
                })
            })
            setValores(inicial)
            initializadoRef.current = true
            setCargando(false)
        }

        cargarCompras()
    }, [open, catalogo, fecha, supabase])

    const diasConDatos = useMemo(() => {
        return Array.from(fechasConDatosPorMarca[marcaActiva] || []).sort()
    }, [fechasConDatosPorMarca, marcaActiva])

    useEffect(() => {
        if (!fechaFoco) return
        const cols = columnasPorMarca[marcaActiva] || []
        if (!cols.includes(fechaFoco)) setFechaFoco(null)
    }, [marcaActiva, columnasPorMarca, fechaFoco])

    const toggleFechaFoco = (d) => {
        setFechaFoco(prev => prev === d ? null : d)
    }

    const agregarNuevaCompra = () => {
        const hoy = hoyBolivia()
        const colsMarca = columnasPorMarca[marcaActiva] || []
        let nuevaFecha = hoy
        let intentos = 0
        while (colsMarca.includes(nuevaFecha) && intentos < 365) {
            const last = new Date(nuevaFecha + 'T00:00:00')
            last.setDate(last.getDate() + 1)
            nuevaFecha = last.toISOString().split('T')[0]
            intentos++
        }
        if (colsMarca.includes(nuevaFecha)) return

        setColumnasPorMarca(prev => ({
            ...prev,
            [marcaActiva]: [...new Set([...prev[marcaActiva], nuevaFecha])].sort(),
        }))
        setValores(prev => {
            const next = { ...prev }
            catalogo.forEach(c => {
                if (!next[c.codigo]) next[c.codigo] = {}
                next[c.codigo][nuevaFecha] = 0
            })
            return next
        })
        setFechaFoco(nuevaFecha)
    }

    const guardar = useCallback((codigo, fechaCol, valor) => {
        setValores(prev => ({
            ...prev,
            [codigo]: { ...(prev[codigo] || {}), [fechaCol]: valor },
        }))
        setGuardando(true)
        debounce(`compra-${codigo}-${fechaCol}`, async () => {
            const cantidad = parseInt(valor) || 0
            if (cantidad === 0) {
                await supabase
                    .from('compras_almacen')
                    .delete()
                    .eq('codigo', codigo)
                    .eq('fecha', fechaCol)
            } else {
                const { error } = await supabase
                    .from('compras_almacen')
                    .upsert(
                        { codigo, fecha: fechaCol, cantidad },
                        { onConflict: 'codigo,fecha' }
                    )
                if (error) console.error('Error compra:', error.message)
            }
            onCompraGuardada?.(codigo, fechaCol, cantidad)

            const tarjeta = catalogo.find(c => c.codigo === codigo)
            const mKey = tarjeta ? marcaDeTarjeta(tarjeta) : null
            if (mKey) {
                setFechasConDatosPorMarca(prev => {
                    const next = { ...prev, [mKey]: new Set(prev[mKey]) }
                    if (cantidad > 0) {
                        next[mKey].add(fechaCol)
                    } else {
                        const hayOtros = catalogo
                            .filter(c => c.tipo === 'tarjeta' && marcaDeTarjeta(c) === mKey)
                            .some(c => Number(valores[c.codigo]?.[fechaCol] ?? 0) > 0)
                        if (!hayOtros) next[mKey].delete(fechaCol)
                    }
                    return next
                })
            }
            setGuardando(false)
        })
    }, [supabase, debounce, onCompraGuardada, valores, catalogo])

    const handleKeyDown = (e, filaIdx) => {
        const esEnter = e.key === 'Enter'
        const esFlecha = e.key === 'ArrowDown' || e.key === 'ArrowUp'
        if (!esEnter && !esFlecha) return
        e.preventDefault()
        const delta = (e.key === 'ArrowDown' || esEnter) ? 1 : -1
        const target = document.querySelector(`input[data-fila="${filaIdx + delta}"]`)
        if (target) { target.focus(); target.select() }
    }

    const tarjetas = tarjetasPorMarca(marcaActiva)
    const marcaInfo = MARCAS.find(m => m.key === marcaActiva) || MARCAS[0]
    const cols = columnasPorMarca[marcaActiva] || []

    const totalMesPorTarjeta = (c) => {
        return cols.reduce((s, col) => s + Number(valores[c.codigo]?.[col] || 0), 0)
    }

    const valorDiaFoco = (c) => {
        if (!fechaFoco) return 0
        return Number(valores[c.codigo]?.[fechaFoco] || 0)
    }

    const totalUnidades = useMemo(() => {
        return tarjetas.reduce((s, c) => s + (fechaFoco ? valorDiaFoco(c) : totalMesPorTarjeta(c)), 0)
    }, [tarjetas, valores, fechaFoco, cols])

    const totalBs = useMemo(() => {
        return tarjetas.reduce((s, c) => {
            const cant = fechaFoco ? valorDiaFoco(c) : totalMesPorTarjeta(c)
            return s + cant * precioTarjeta(c)
        }, 0)
    }, [tarjetas, valores, fechaFoco, cols])

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 20 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-slate-200">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">Compras</h2>
                                <p className="text-xs text-slate-500">Elegí un día o cargá una compra nueva.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                {cargando ? (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 bg-blue-100 border border-blue-300 rounded-full px-2 py-0.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                                        Cargando...
                                    </span>
                                ) : guardando ? (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-100 border border-amber-300 rounded-full px-2 py-0.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                        Guardando...
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 border border-emerald-300 rounded-full px-2 py-0.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                        Guardado
                                    </span>
                                )}
                                <button onClick={onClose} className="text-slate-500 hover:text-slate-900 text-2xl leading-none px-1 transition-colors">×</button>
                            </div>
                        </div>

                        <div className="flex items-center gap-1 px-4 py-2 border-b border-slate-200 bg-slate-50">
                            {MARCAS.map(m => {
                                const activa = m.key === marcaActiva
                                const bg = m.color === 'emerald' ? 'bg-emerald-600' : m.color === 'orange' ? 'bg-orange-600' : 'bg-blue-600'
                                const bgHover = m.color === 'emerald' ? 'hover:bg-emerald-500' : m.color === 'orange' ? 'hover:bg-orange-500' : 'hover:bg-blue-500'
                                return (
                                    <button
                                        key={m.key}
                                        onClick={() => setMarcaActiva(m.key)}
                                        className={`px-4 py-1.5 rounded-lg font-semibold text-sm transition-colors ${activa
                                            ? `${bg} text-white shadow-sm`
                                            : `bg-white text-slate-700 border border-slate-300 ${bgHover} hover:text-white`
                                            }`}
                                    >
                                        {m.label}
                                    </button>
                                )
                            })}
                        </div>

                        {diasConDatos.length > 0 && (
                            <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wide">
                                    Días con compras ({marcaInfo.label}):
                                </span>
                                {diasConDatos.map(d => {
                                    const activo = fechaFoco === d
                                    return (
                                        <button
                                            key={d}
                                            type="button"
                                            onClick={() => toggleFechaFoco(d)}
                                            className={`inline-flex items-center gap-1 text-[10px] font-bold rounded-full px-2 py-0.5 border transition-all ${activo
                                                ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                                : 'text-emerald-800 bg-emerald-100 border-emerald-300 hover:bg-emerald-200'
                                                }`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${activo ? 'bg-white' : 'bg-emerald-500'}`} />
                                            {fmtCorto(d)}
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        <div className="overflow-auto flex-1 p-4">
                            <table className="w-full text-sm border-collapse">
                                <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10">
                                    <tr>
                                        <th className="px-2 py-2 text-center w-16 font-bold text-xs">CORTE</th>
                                        <th className="px-2 py-2 text-left font-bold text-xs">NOMBRE</th>
                                        <th className="px-2 py-2 text-center w-20 font-bold text-xs">PRECIO</th>
                                        <th className="px-2 py-2 text-center w-28 font-bold text-xs">
                                            {fechaFoco ? fmtCorto(fechaFoco) : 'COMPRA TOTAL'}
                                        </th>
                                        <th className="px-2 py-2 text-center w-28 font-bold text-xs">TOTAL Bs.</th>
                                        <th className="px-2 py-2 text-center w-10 font-bold text-xs">
                                            <button
                                                onClick={agregarNuevaCompra}
                                                className="w-8 h-8 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 font-bold text-lg leading-none flex items-center justify-center mx-auto"
                                                title="Nueva compra"
                                            >
                                                ＋
                                            </button>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {tarjetas.map((c, filaIdx) => {
                                        const cantidad = fechaFoco ? valorDiaFoco(c) : totalMesPorTarjeta(c)
                                        const precio = precioTarjeta(c)
                                        const subtotal = cantidad * precio
                                        return (
                                            <tr key={c.codigo} className={filaIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                                <td className="px-2 py-1.5 text-center font-mono font-bold text-slate-900">{c.corte || c.codigo}</td>
                                                <td className="px-2 py-1.5 text-slate-700 text-sm">{c.nombre}</td>
                                                <td className="px-2 py-1.5 text-center text-slate-600 font-semibold text-sm">
                                                    {precio > 0 ? precio.toFixed(2) : '—'}
                                                </td>
                                                <td className="px-2 py-1.5">
                                                    {fechaFoco ? (
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            data-fila={filaIdx}
                                                            value={cantidad > 0 ? cantidad : ''}
                                                            onChange={e => guardar(c.codigo, fechaFoco, e.target.value)}
                                                            onKeyDown={e => handleKeyDown(e, filaIdx)}
                                                            className="w-full text-center border border-slate-300 rounded px-1 py-1 text-sm font-semibold focus:border-emerald-500 focus:outline-none"
                                                            placeholder=""
                                                        />
                                                    ) : (
                                                        <div className="text-center font-bold text-slate-900 text-base">
                                                            {cantidad > 0 ? cantidad : '—'}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-2 py-1.5 text-center font-bold text-emerald-700 text-sm whitespace-nowrap">
                                                    {subtotal > 0 ? `Bs. ${subtotal.toLocaleString('es-BO', { minimumFractionDigits: 2 })}` : '—'}
                                                </td>
                                                <td></td>
                                            </tr>
                                        )
                                    })}
                                    {tarjetas.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="px-4 py-8 text-center text-slate-400 text-sm">
                                                No hay tarjetas de {marcaInfo.label} en el catálogo.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                                <tfoot className="bg-amber-100 border-t-2 border-amber-300">
                                    <tr>
                                        <td colSpan={3} className="px-2 py-2 text-right font-bold text-amber-900 text-sm">
                                            TOTAL {fechaFoco ? `(${fmtCorto(fechaFoco)})` : '(mes)'}:
                                        </td>
                                        <td className="px-2 py-2 text-center font-bold text-amber-900 text-base">
                                            {totalUnidades} u.
                                        </td>
                                        <td className="px-2 py-2 text-center font-bold text-amber-900 text-base whitespace-nowrap">
                                            Bs. {totalBs.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                                        </td>
                                        <td></td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        <div className="px-4 py-3 border-t-2 border-slate-200 flex justify-end">
                            <button
                                onClick={onClose}
                                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold text-sm shadow-sm hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 active:bg-blue-700 transition-colors duration-150"
                            >
                                Cerrar
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}