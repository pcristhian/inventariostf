'use client'

import { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useInventarioTarjetas } from './hooks/useInventarioTarjetas'
import { useDebounce } from './hooks/useGuardado'
import ModalStockInicialAlmacen from './components/ModalStockInicialAlmacen'
import ModalCompras from './components/ModalCompras'
import TablaSkeleton from './components/TablaSkeleton'
import EncabezadoTransito from './components/EncabezadoTransito'
import { createClient } from '@/lib/supabase/client'
import { hoyBolivia, formatHoraBolivia } from '@/lib/fecha'

const ORDEN_TARJETAS = [
    'V10', 'V20', 'V30', 'V50',
    'P40', 'P100',
    'H10', 'H15', 'H30', 'H50', 'H100',
    'T10', 'T20', 'T30', 'T50', 'T100',
]

export default function InventarioTarjetasPage() {
    const supabase = createClient()
    const [fecha, setFecha] = useState(hoyBolivia())
    const [modalStock, setModalStock] = useState(false)
    const [modalCompras, setModalCompras] = useState(false)
    const [transitoLocales, setTransitoLocales] = useState({})
    const [almacenLocales, setAlmacenLocales] = useState({})
    const [comprasLocales, setComprasLocales] = useState({})
    const [stockInicialLocales, setStockInicialLocales] = useState({})
    const [columnasTransitoLocales, setColumnasTransitoLocales] = useState([])
    const { debounce } = useDebounce()

    const {
        catalogo,
        stockPorCaja,
        stockInicialAlmacen,
        compras,
        ventasTotales,
        salidasCajas,
        salidasDistribucion,
        transito,
        totalAlmacen,
        columnasTransito,
        loading,
        ultimaActualizacion,
        recargar,
    } = useInventarioTarjetas(fecha)

    useEffect(() => {
        setTransitoLocales({ ...transito })
    }, [transito])

    useEffect(() => {
        setAlmacenLocales({ ...totalAlmacen })
    }, [totalAlmacen])

    useEffect(() => {
        setComprasLocales({ ...compras })
    }, [compras])

    useEffect(() => {
        setStockInicialLocales({ ...stockInicialAlmacen })
    }, [stockInicialAlmacen])

    useEffect(() => {
        setColumnasTransitoLocales(columnasTransito)
    }, [columnasTransito])

    const onColumnaRenombrada = useCallback((colKey, nuevoNombre) => {
        setColumnasTransitoLocales(prev =>
            prev.map(c => (c.key === colKey ? { ...c, label: nuevoNombre } : c))
        )
    }, [])

    const filas = useMemo(() => {
        return catalogo
            .map(c => {
                const st = stockPorCaja[c.codigo] || {}
                const caja1 = Number(st[1] || 0)
                const caja2 = Number(st[2] || 0)
                const caja3 = Number(st[3] || 0)
                const caja4 = Number(st[4] || 0)

                const inicialAlm = Number(stockInicialLocales[c.codigo] || 0)

                const comprasPorFecha = comprasLocales[c.codigo] || {}
                const comprasC = Object.values(comprasPorFecha).reduce((s, v) => s + Number(v || 0), 0)

                const ventasC = Number(ventasTotales[c.codigo] || 0)
                const salidasDistC = Number(salidasDistribucion[c.codigo] || 0)

                const cantidadSistema = inicialAlm + comprasC - ventasC - salidasDistC

                const tr = transitoLocales[c.codigo] || {}
                const transitoValores = {}
                let totalTransito = 0
                columnasTransitoLocales.forEach(col => {
                    const v = Number(tr[col.key] || 0)
                    transitoValores[col.key] = v
                    totalTransito += v
                })

                const totalCuadernos = caja1 + caja2 + caja3 + caja4 + totalTransito
                const totalAlmacenC = Number(almacenLocales[c.codigo] || 0)
                const total = totalCuadernos + totalAlmacenC
                const obs = total - cantidadSistema

                return {
                    codigo: c.codigo,
                    corte: c.corte || c.codigo,
                    cantidadSistema,
                    caja1, caja2, caja3, caja4,
                    transitoValores,
                    totalCuadernos,
                    totalAlmacen: totalAlmacenC,
                    total,
                    obs,
                }
            })
            .sort((a, b) => {
                const ia = ORDEN_TARJETAS.indexOf(a.corte)
                const ib = ORDEN_TARJETAS.indexOf(b.corte)
                return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
            })
    }, [catalogo, stockPorCaja, stockInicialLocales, comprasLocales, ventasTotales, salidasDistribucion, transitoLocales, almacenLocales, columnasTransitoLocales])

    const horaActualizacion = useMemo(() => formatHoraBolivia(ultimaActualizacion), [ultimaActualizacion])

    const guardarTransito = useCallback((codigo, colKey, valor) => {
        setTransitoLocales(prev => ({
            ...prev,
            [codigo]: { ...(prev[codigo] || {}), [colKey]: valor },
        }))
        debounce(`transito-${codigo}-${colKey}`, async () => {
            const cantidad = parseInt(valor) || 0
            if (cantidad === 0) {
                await supabase
                    .from('transito_distribucion')
                    .delete()
                    .eq('codigo', codigo)
                    .eq('fecha', fecha)
                    .eq('columna', colKey)
            } else {
                await supabase
                    .from('transito_distribucion')
                    .upsert(
                        { codigo, fecha, columna: colKey, cantidad, nombre_columna: colKey },
                        { onConflict: 'codigo,fecha,columna' }
                    )
            }
        })
    }, [fecha, supabase, debounce])

    const guardarTotalAlmacen = useCallback((codigo, valor) => {
        setAlmacenLocales(prev => ({ ...prev, [codigo]: valor }))
        debounce(`almacen-${codigo}`, async () => {
            const cantidad = parseInt(valor) || 0
            await supabase
                .from('total_almacen')
                .upsert(
                    { codigo, fecha, cantidad },
                    { onConflict: 'codigo,fecha' }
                )
        })
    }, [fecha, supabase, debounce])

    const onCompraGuardada = useCallback((codigo, fechaCol, cantidad) => {
        setComprasLocales(prev => ({
            ...prev,
            [codigo]: { ...(prev[codigo] || {}), [fechaCol]: cantidad },
        }))
    }, [])

    const onStockInicialGuardado = useCallback((codigo, cantidad) => {
        setStockInicialLocales(prev => ({ ...prev, [codigo]: cantidad }))
    }, [])

    const abrirStock = useCallback(() => setModalStock(true), [])
    const cerrarStock = useCallback(() => setModalStock(false), [])
    const abrirCompras = useCallback(() => setModalCompras(true), [])
    const cerrarCompras = useCallback(() => setModalCompras(false), [])

    // ── Navegación con flechas en inputs de tránsito y almacén ──
    const numColumnasTransito = columnasTransitoLocales.length
    const totalColumnasInputs = numColumnasTransito + 1 // tránsito + almacén

    const handleKeyDownInput = useCallback((e, filaIdx, colIdx) => {
        const esEnter = e.key === 'Enter'
        const esFlecha = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        if (!esEnter && !esFlecha) return
        e.preventDefault()

        const filaDelta = (e.key === 'ArrowDown' || esEnter) ? 1 : e.key === 'ArrowUp' ? -1 : 0
        const colDelta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0

        if (filaDelta !== 0) {
            const nextFila = filaIdx + filaDelta
            const target = document.querySelector(`input[data-fila="${nextFila}"][data-col="${colIdx}"]`)
            if (target) { target.focus(); target.select() }
        } else if (colDelta !== 0) {
            const nextCol = colIdx + colDelta
            if (nextCol < 0 || nextCol >= totalColumnasInputs) return
            const target = document.querySelector(`input[data-fila="${filaIdx}"][data-col="${nextCol}"]`)
            if (target) { target.focus(); target.select() }
        }
    }, [totalColumnasInputs])

    return (
        <div className="min-h-screen bg-slate-50">
            <motion.div
                initial={{ y: -80, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="bg-white border-b-2 border-blue-200 shadow-sm"
            >
                <div className="px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/cajas"
                            className="group inline-flex items-center gap-2 h-[40px] px-3 rounded-lg bg-slate-100 text-slate-700 hover:bg-blue-600 hover:text-white font-semibold text-sm transition-all duration-150 shadow-sm"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                            </svg>
                            Volver
                        </Link>
                        <div>
                            <h1 className="text-lg font-bold text-slate-900">Inventario de Tarjetas</h1>
                            <p className="text-xs text-slate-500">Encargado: Cristhian Condori Poma · Fecha: {fecha}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <motion.span
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.2 }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-100 border border-emerald-300 rounded-full px-2 py-0.5"
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Actualizado a las {horaActualizacion}
                        </motion.span>
                        <motion.button
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.25 }}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={abrirStock}
                            className="inline-flex items-center justify-center gap-2 h-[40px] px-3 rounded-lg bg-blue-600 text-white font-semibold text-sm shadow-sm hover:bg-blue-500 transition-colors"
                        >
                            Stock Inicial
                        </motion.button>
                        <motion.button
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={abrirCompras}
                            className="inline-flex items-center justify-center gap-2 h-[40px] px-3 rounded-lg bg-emerald-600 text-white font-semibold text-sm shadow-sm hover:bg-emerald-500 transition-colors"
                        >
                            Compras
                        </motion.button>
                        <motion.input
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.35 }}
                            type="date"
                            value={fecha}
                            onChange={(e) => setFecha(e.target.value)}
                            className="h-[40px] border-2 border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                        />
                    </div>
                </div>
            </motion.div>

            <main className="p-3">
                {loading ? (
                    <TablaSkeleton />
                ) : (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="bg-white border-2 border-slate-300 rounded-lg shadow-md overflow-hidden"
                    >
                        <div className="overflow-auto max-h-[calc(100vh-140px)] relative">
                            <table className="w-full text-sm border-collapse">
                                <thead className="sticky top-0 z-30">
                                    <tr className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white h-[41px]">
                                        <th rowSpan={2} className="px-2 py-2 text-center w-20 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                            CORTE
                                        </th>
                                        <th rowSpan={2} className="px-2 py-2 text-center w-24 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                            CANT. SISTEMA
                                        </th>
                                        <th colSpan={4} className="px-2 py-1.5 text-center font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                            SALDO ACTUAL / FINAL
                                        </th>
                                        <th colSpan={columnasTransitoLocales.length} className="px-2 py-1.5 text-center font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                            TRÁNSITO / DISTRIBUCIÓN
                                        </th>
                                        <th rowSpan={2} className="px-2 py-2 text-center w-24 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                            TOTAL CUADERNOS
                                        </th>
                                        <th rowSpan={2} className="px-2 py-2 text-center w-24 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                            TOTAL ALMACÉN
                                        </th>
                                        <th rowSpan={2} className="px-2 py-2 text-center w-24 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                            TOTAL
                                        </th>
                                        <th rowSpan={2} className="px-2 py-2 text-center w-16 font-bold text-xs sticky top-0 z-30 bg-blue-800 h-[41px]">
                                            OBS
                                        </th>
                                    </tr>
                                    <tr className="bg-blue-800 text-white">
                                        <th className="px-2 py-1.5 text-center w-20 font-bold text-[11px] border-r border-blue-600 sticky top-[41px] z-30 bg-blue-800 h-[32px]">Caja 1</th>
                                        <th className="px-2 py-1.5 text-center w-20 font-bold text-[11px] border-r border-blue-600 sticky top-[41px] z-30 bg-blue-800 h-[32px]">Caja 2</th>
                                        <th className="px-2 py-1.5 text-center w-20 font-bold text-[11px] border-r border-blue-600 sticky top-[41px] z-30 bg-blue-800 h-[32px]">Caja 3</th>
                                        <th className="px-2 py-1.5 text-center w-20 font-bold text-[11px] border-r border-blue-600 sticky top-[41px] z-30 bg-blue-800 h-[32px]">Caja 4</th>
                                        <EncabezadoTransito
                                            columnasTransito={columnasTransitoLocales}
                                            supabase={supabase}
                                            onColumnasChange={onColumnaRenombrada}
                                        />
                                    </tr>
                                </thead>
                                <tbody>
                                    {filas.map((f, idx) => (
                                        <tr key={f.codigo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                            <td className="px-2 py-1.5 text-center font-mono font-bold text-slate-900 border-r border-slate-200">{f.corte}</td>
                                            <td className="px-2 py-1.5 text-center font-semibold text-slate-700 border-r border-slate-200">{f.cantidadSistema}</td>
                                            <td className="px-2 py-1.5 text-center font-bold text-blue-700 border-r border-slate-200">{f.caja1}</td>
                                            <td className="px-2 py-1.5 text-center font-bold text-amber-700 border-r border-slate-200">{f.caja2}</td>
                                            <td className="px-2 py-1.5 text-center font-bold text-indigo-700 border-r border-slate-200">{f.caja3}</td>
                                            <td className="px-2 py-1.5 text-center font-bold text-orange-700 border-r border-slate-200">{f.caja4}</td>
                                            {columnasTransitoLocales.map((col, colIdx) => (
                                                <td key={col.key} className="px-1.5 py-1 border-r border-slate-200">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        data-fila={idx}
                                                        data-col={colIdx}
                                                        value={f.transitoValores[col.key] || ''}
                                                        onChange={e => guardarTransito(f.codigo, col.key, e.target.value)}
                                                        onKeyDown={e => handleKeyDownInput(e, idx, colIdx)}
                                                        className="w-full text-center border border-slate-300 rounded px-1 py-0.5 text-sm font-semibold focus:border-blue-500 focus:outline-none"
                                                        placeholder="0"
                                                    />
                                                </td>
                                            ))}
                                            <td className="px-2 py-1.5 text-center font-bold text-blue-700 border-r border-slate-200">{f.totalCuadernos}</td>
                                            <td className="px-1.5 py-1 border-r border-slate-200">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    data-fila={idx}
                                                    data-col={columnasTransitoLocales.length}
                                                    value={almacenLocales[f.codigo] || ''}
                                                    onChange={e => guardarTotalAlmacen(f.codigo, e.target.value)}
                                                    onKeyDown={e => handleKeyDownInput(e, idx, columnasTransitoLocales.length)}
                                                    className="w-full text-center border border-slate-300 rounded px-1 py-0.5 text-sm font-semibold focus:border-blue-500 focus:outline-none"
                                                    placeholder="0"
                                                />
                                            </td>
                                            <td className="px-2 py-1.5 text-center font-bold text-emerald-700 border-r border-slate-200">{f.total}</td>
                                            <td className={`px-2 py-1.5 text-center font-bold ${f.obs !== 0 ? 'text-red-700' : 'text-slate-500'}`}>{f.obs}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                )}
            </main>

            <ModalStockInicialAlmacen
                open={modalStock}
                onClose={cerrarStock}
                catalogo={catalogo}
                stockInicialAlmacen={stockInicialLocales}
                supabase={supabase}
                onStockInicialGuardado={onStockInicialGuardado}
                ultimaActualizacion={ultimaActualizacion}
            />

            <ModalCompras
                open={modalCompras}
                onClose={cerrarCompras}
                fecha={fecha}
                catalogo={catalogo}
                compras={compras}
                supabase={supabase}
                onCompraGuardada={onCompraGuardada}
                ultimaActualizacion={ultimaActualizacion}
            />
        </div>
    )
}