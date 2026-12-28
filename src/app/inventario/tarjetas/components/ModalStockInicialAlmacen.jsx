'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDebounce } from '../hooks/useGuardado'
import { formatHoraBolivia, hoyBolivia } from '@/lib/fecha'

const ORDEN_TARJETAS = [
    'V10', 'V20', 'V30', 'V50',
    'P40', 'P100',
    'H10', 'H15', 'H30', 'H50', 'H100',
    'T10', 'T20', 'T30', 'T50', 'T100',
]

export default function ModalStockInicialAlmacen({
    open, onClose, catalogo, stockInicialAlmacen, supabase, onStockInicialGuardado, ultimaActualizacion
}) {
    const [valores, setValores] = useState({})
    const { debounce } = useDebounce()
    const inputRefs = useRef({})

    useEffect(() => {
        if (!open) return
        const inicial = {}
        catalogo.forEach(c => {
            inicial[c.codigo] = stockInicialAlmacen?.[c.codigo] ?? 0
        })
        setValores(inicial)
    }, [open, catalogo, stockInicialAlmacen])

    const guardar = useCallback((codigo, valor) => {
        setValores(prev => ({ ...prev, [codigo]: valor }))
        debounce(`stock-alm-${codigo}`, async () => {
            const cantidad = parseInt(valor) || 0
            const hoy = hoyBolivia()
            const anio = Number(hoy.slice(0, 4))
            const mes = Number(hoy.slice(5, 7))
            const { error } = await supabase
                .from('stock_inicial_almacen')
                .upsert(
                    { codigo, anio, mes, cantidad_inicial: cantidad },
                    { onConflict: 'codigo,anio,mes' }
                )
            if (error) console.error('Error stock inicial almacén:', error.message)
            else onStockInicialGuardado?.(codigo, cantidad)
        })
    }, [supabase, debounce, onStockInicialGuardado])

    const tarjetas = catalogo
        .filter(c => c.tipo === 'tarjeta')
        .sort((a, b) => {
            const ia = ORDEN_TARJETAS.indexOf(a.corte)
            const ib = ORDEN_TARJETAS.indexOf(b.corte)
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
        })

    const horaActualizacion = formatHoraBolivia(ultimaActualizacion)

    const mostrarValor = (valor) => {
        if (valor === 0 || valor === '0' || valor === undefined || valor === null) return ''
        return valor
    }

    const handleKeyDown = (e, idx) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        const delta = e.key === 'ArrowDown' ? 1 : -1
        const nextIdx = idx + delta
        const nextCodigo = tarjetas[nextIdx]?.codigo
        if (nextCodigo) {
            const target = inputRefs.current[nextCodigo]
            if (target) {
                target.focus()
                target.select()
            }
        }
    }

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
                        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-3 py-2 border-b-2 border-slate-200">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">Stock Inicial Almacén</h2>
                                <p className="text-xs text-slate-500">Cargá el stock inicial del mes. Se guarda automáticamente.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-100 border border-emerald-300 rounded-full px-2 py-0.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    {horaActualizacion}
                                </span>
                                <button onClick={onClose} className="text-slate-500 hover:text-slate-900 text-2xl leading-none px-1 transition-colors">×</button>
                            </div>
                        </div>

                        <div className="overflow-auto flex-1 p-2">
                            <table className="w-full text-sm border-collapse">
                                <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10">
                                    <tr>
                                        <th className="px-2 py-1 text-center w-16 font-bold text-xs">CORTE</th>
                                        <th className="px-2 py-1 text-left font-bold text-xs">NOMBRE</th>
                                        <th className="px-2 py-1 text-center w-24 font-bold text-xs">STOCK INICIAL</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {tarjetas.map((c, idx) => (
                                        <tr key={c.codigo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                            <td className="px-2 py-0.5 text-center font-mono font-bold text-slate-900">{c.corte || c.codigo}</td>
                                            <td className="px-2 py-0.5 text-slate-700 text-xs">{c.nombre}</td>
                                            <td className="px-2 py-0.5">
                                                <input
                                                    ref={el => { inputRefs.current[c.codigo] = el }}
                                                    type="number"
                                                    min="0"
                                                    value={mostrarValor(valores[c.codigo])}
                                                    onChange={e => guardar(c.codigo, e.target.value)}
                                                    onKeyDown={e => handleKeyDown(e, idx)}
                                                    className="w-full text-center border border-slate-300 rounded px-1 py-0.5 text-sm font-semibold focus:border-blue-500 focus:outline-none"
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="px-3 py-1.5 border-t-2 border-slate-200 flex justify-end">
                            <button
                                onClick={onClose}
                                className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold text-sm shadow-sm hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 active:bg-blue-700 transition-colors duration-150"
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