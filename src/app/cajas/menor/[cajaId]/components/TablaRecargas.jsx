'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useDebounce } from '../hooks/useGuardado'

export default function TablaRecargas({ filas, caja, fecha, supabase, onFilaGuardada, onTotalChange }) {
    const [aumentos1, setAumentos1] = useState({})
    const [aumentos2, setAumentos2] = useState({})
    const [finalLocales, setFinalLocales] = useState({})
    const { debounce } = useDebounce()

    useEffect(() => {
        const a1 = {}
        const a2 = {}
        const fin = {}
        filas.forEach(f => {
            a1[f.codigo] = f.aumento1 ?? 0
            a2[f.codigo] = f.aumento2 ?? 0
            fin[f.codigo] = f.stockFinal ?? 0
        })
        setAumentos1(a1)
        setAumentos2(a2)
        setFinalLocales(fin)
    }, [filas])

    const guardarAumento = useCallback((codigo, valor, slot) => {
        const setter = slot === 1 ? setAumentos1 : setAumentos2
        setter(prev => ({ ...prev, [codigo]: valor }))
        debounce(`aumento-${slot}-${codigo}`, async () => {
            const a1 = parseFloat(slot === 1 ? valor : (aumentos1[codigo] ?? 0)) || 0
            const a2 = parseFloat(slot === 2 ? valor : (aumentos2[codigo] ?? 0)) || 0
            if (a1 === 0 && a2 === 0) {
                await supabase.from('entradas_stock_dia').delete()
                    .eq('caja_id', caja.id).eq('codigo', codigo).eq('fecha', fecha)
            } else {
                await supabase.from('entradas_stock_dia').upsert(
                    { caja_id: caja.id, codigo, fecha, cantidad: a1, cantidad_2: a2 },
                    { onConflict: 'caja_id,codigo,fecha' }
                )
            }
            onFilaGuardada?.(codigo, 'aumento', a1 + a2)
        })
    }, [caja.id, fecha, supabase, debounce, aumentos1, aumentos2, onFilaGuardada])

    const guardarFinal = useCallback((codigo, valor) => {
        setFinalLocales(prev => ({ ...prev, [codigo]: valor }))
        debounce(`final-${codigo}`, async () => {
            const cantidad = parseInt(valor) || 0
            await supabase.from('conteo_stock_dia').upsert(
                { caja_id: caja.id, codigo, fecha, cantidad_final: cantidad },
                { onConflict: 'caja_id,codigo,fecha' }
            )
            onFilaGuardada?.(codigo, 'final', cantidad)
        })
    }, [caja.id, fecha, supabase, debounce, onFilaGuardada])

    const guardarVentaTigo = useCallback((valor) => {
        setFinalLocales(prev => ({ ...prev, T: valor }))
        debounce('venta-tigo', async () => {
            const cantidad = parseInt(valor) || 0
            await supabase.from('conteo_stock_dia').upsert(
                { caja_id: caja.id, codigo: 'T', fecha, cantidad_final: cantidad },
                { onConflict: 'caja_id,codigo,fecha' }
            )
            onFilaGuardada?.('T', 'venta', cantidad)
        })
    }, [caja.id, fecha, supabase, debounce, onFilaGuardada])

    const calcularVentas = useCallback((f) => {
        if (f.codigo === 'T') return parseInt(finalLocales['T']) || 0
        const inicial = f.inicial || 0
        const a1 = parseFloat(aumentos1[f.codigo]) || 0
        const a2 = parseFloat(aumentos2[f.codigo]) || 0
        const final = parseInt(finalLocales[f.codigo]) || 0
        return inicial + a1 + a2 - final
    }, [aumentos1, aumentos2, finalLocales])

    const totalRecargas = useMemo(() => {
        return filas.reduce((sum, f) => sum + (calcularVentas(f) || 0), 0)
    }, [filas, calcularVentas])

    useEffect(() => {
        onTotalChange?.(totalRecargas)
    }, [totalRecargas, onTotalChange])

    const mostrarValor = (valor) => {
        if (valor === 0 || valor === '0' || valor === undefined || valor === null) return ''
        return valor
    }

    const handleKeyDown = (e, filaIdx, colIdx) => {
        if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        const filaDelta = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
        const colDelta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0

        if (filaDelta !== 0) {
            const nextFila = filaIdx + filaDelta
            const target = document.querySelector(`input[data-fila="${nextFila}"][data-col="${colIdx}"]`)
            if (target) { target.focus(); target.select() }
        } else if (colDelta !== 0) {
            const nextCol = colIdx + colDelta
            if (nextCol < 0 || nextCol > 2) return
            const target = document.querySelector(`input[data-fila="${filaIdx}"][data-col="${nextCol}"]`)
            if (target) { target.focus(); target.select() }
        }
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-white border-2 border-slate-300 rounded-lg shadow-md overflow-hidden"
        >
            <div className="px-3 py-2 bg-gradient-to-r from-purple-700 to-fuchsia-800 text-white font-bold text-sm uppercase tracking-wide">
                Recargas
            </div>
            <div className="overflow-auto">
                <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10">
                        <tr>
                            <th className="px-1 sm:px-2 py-1.5 text-center w-10 sm:w-14 font-bold text-[10px] sm:text-xs">CÓD</th>
                            <th className="px-1 sm:px-2 py-1.5 text-center w-12 sm:w-16 font-bold text-[10px] sm:text-xs">AUM 1</th>
                            <th className="px-1 sm:px-2 py-1.5 text-center w-12 sm:w-16 font-bold text-[10px] sm:text-xs">AUM 2</th>
                            <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">INICIAL</th>
                            <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">FINAL</th>
                            <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">VENTAS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filas.map((f, filaIdx) => {
                            const esTigo = f.codigo === 'T'
                            return (
                                <motion.tr
                                    key={f.codigo}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: filaIdx * 0.02 }}
                                    className={filaIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}
                                >
                                    <td className="px-1 sm:px-2 py-1 sm:py-1.5 text-center font-mono font-bold text-slate-900 text-xs sm:text-sm">{f.codigo}</td>
                                    <td className="px-0.5 sm:px-1.5 py-0.5 sm:py-1">
                                        {esTigo ? (
                                            <div className="text-center text-slate-400 text-xs">—</div>
                                        ) : (
                                            <input
                                                type="number"
                                                step="0.01"
                                                data-fila={filaIdx}
                                                data-col={0}
                                                value={mostrarValor(aumentos1[f.codigo])}
                                                onChange={e => guardarAumento(f.codigo, e.target.value, 1)}
                                                onKeyDown={e => handleKeyDown(e, filaIdx, 0)}
                                                className="w-full text-center border border-slate-300 rounded px-0.5 sm:px-1 py-0.5 text-xs sm:text-sm font-semibold focus:outline-none focus:border-blue-500"
                                                placeholder=""
                                            />
                                        )}
                                    </td>
                                    <td className="px-0.5 sm:px-1.5 py-0.5 sm:py-1">
                                        {esTigo ? (
                                            <div className="text-center text-slate-400 text-xs">—</div>
                                        ) : (
                                            <input
                                                type="number"
                                                step="0.01"
                                                data-fila={filaIdx}
                                                data-col={1}
                                                value={mostrarValor(aumentos2[f.codigo])}
                                                onChange={e => guardarAumento(f.codigo, e.target.value, 2)}
                                                onKeyDown={e => handleKeyDown(e, filaIdx, 1)}
                                                className="w-full text-center border border-slate-300 rounded px-0.5 sm:px-1 py-0.5 text-xs sm:text-sm font-semibold focus:outline-none focus:border-red-500"
                                                placeholder=""
                                            />
                                        )}
                                    </td>
                                    <td className="px-1 sm:px-2 py-1 sm:py-1.5 text-center font-semibold text-slate-700 text-xs sm:text-sm">
                                        {esTigo ? '—' : f.inicial}
                                    </td>
                                    <td className="px-0.5 sm:px-1.5 py-0.5 sm:py-1">
                                        {esTigo ? (
                                            <div className="text-center text-slate-400 text-xs">—</div>
                                        ) : (
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                data-fila={filaIdx}
                                                data-col={2}
                                                value={mostrarValor(finalLocales[f.codigo])}
                                                onChange={e => guardarFinal(f.codigo, e.target.value)}
                                                onKeyDown={e => handleKeyDown(e, filaIdx, 2)}
                                                className="w-full text-center border-2 border-emerald-400 rounded px-0.5 sm:px-1 py-0.5 text-xs sm:text-sm font-semibold focus:border-emerald-600 focus:outline-none bg-emerald-50"
                                                placeholder=""
                                            />
                                        )}
                                    </td>
                                    <td className="px-0.5 sm:px-1.5 py-0.5 sm:py-1">
                                        {esTigo ? (
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                data-fila={filaIdx}
                                                data-col={2}
                                                value={mostrarValor(finalLocales['T'])}
                                                onChange={e => guardarVentaTigo(e.target.value)}
                                                onKeyDown={e => handleKeyDown(e, filaIdx, 2)}
                                                className="w-full text-center border-2 border-amber-400 rounded px-0.5 sm:px-1 py-0.5 text-xs sm:text-sm font-semibold focus:border-amber-600 focus:outline-none bg-amber-50"
                                                placeholder=""
                                            />
                                        ) : (
                                            <div className="text-center font-bold text-slate-900 text-xs sm:text-sm">
                                                {calcularVentas(f)}
                                            </div>
                                        )}
                                    </td>
                                </motion.tr>
                            )
                        })}
                    </tbody>
                    <tfoot className="bg-amber-100 border-t-2 border-amber-300">
                        <tr>
                            <td colSpan={5} className="px-1 sm:px-2 py-1.5 text-right font-bold text-amber-900 text-xs sm:text-sm">TOTAL Bs.:</td>
                            <td className="px-1 sm:px-2 py-1.5 text-center font-bold text-amber-900 text-sm sm:text-base">
                                Bs. {totalRecargas.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </motion.div>
    )
}