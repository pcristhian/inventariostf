'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const LINEAS_POR_BLOQUE = 3

export default function ModalGrupoTotales({ open, onClose, bloques, lineas, grupo, color }) {
    const [pagado, setPagado] = useState('')

    useEffect(() => {
        if (open) setPagado('')
    }, [open, grupo?.id])

    // Cerrar con tecla Escape
    useEffect(() => {
        if (!open) return
        const handler = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                onClose?.()
            }
        }
        document.addEventListener('keydown', handler)
        return () => document.removeEventListener('keydown', handler)
    }, [open, onClose])

    const getLineasBloque = (numeroBloque) => {
        const arr = lineas?.[numeroBloque] || []
        const out = []
        for (let i = 0; i < LINEAS_POR_BLOQUE; i++) {
            const l = arr[i]
            if (l && l.codigo) {
                out.push({
                    codigo: l.codigo,
                    unidades: l.unidades,
                    precio_unitario: l.precio_unitario,
                    total: Number(l.total || 0),
                })
            }
        }
        return out
    }

    // Bloques del grupo con sus líneas y total calculado desde las líneas
    const bloquesGrupo = useMemo(() => {
        if (!grupo?.bloques) return []
        return grupo.bloques
            .slice()
            .sort((a, b) => a - b)
            .map(numeroBloque => {
                const lineasBloque = getLineasBloque(numeroBloque)
                const totalBloque = lineasBloque.reduce((s, l) => s + Number(l.total || 0), 0)
                return { numero_bloque: numeroBloque, lineas: lineasBloque, total: totalBloque }
            })
    }, [grupo, lineas])

    const totalGrupo = bloquesGrupo.reduce((s, b) => s + b.total, 0)
    const pagadoNum = pagado === '' ? null : parseFloat(pagado)
    const cambio = pagadoNum !== null ? pagadoNum - totalGrupo : null

    const colorHeader = color === 'azul'
        ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
        : 'bg-gradient-to-r from-red-600 to-rose-600'
    const colorTfoot = color === 'azul'
        ? 'bg-blue-100 border-blue-500 text-blue-900'
        : 'bg-red-100 border-red-500 text-red-900'
    const colorBadge = color === 'azul'
        ? 'text-blue-800 bg-blue-200 border-blue-500'
        : 'text-red-800 bg-red-200 border-red-500'

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 20 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="bg-white rounded-lg shadow-2xl w-full max-w-3xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className={`px-4 py-3 ${colorHeader} text-white flex items-center justify-between rounded-t-lg`}>
                            <div>
                                <h2 className="text-xl font-bold">Grupo {color === 'azul' ? 'Azul' : 'Rojo'}</h2>
                                <p className="text-sm opacity-90 font-semibold">
                                    Bloques: {grupo?.bloques?.join(', ')}
                                </p>
                            </div>
                        </div>

                        <div className="p-4 space-y-3">
                            <div className="max-h-[50vh] overflow-auto border-2 border-slate-300 rounded">
                                <table className="w-full text-sm border-collapse">
                                    <thead className="sticky top-0 z-10">
                                        <tr>
                                            <th className="px-2 py-1.5 text-center w-14 font-bold border-b-2 border-indigo-400 bg-indigo-100 text-indigo-900">#</th>
                                            <th className="px-2 py-1.5 text-left w-24 font-bold border-b-2 border-blue-400 bg-blue-100 text-blue-900">COD</th>
                                            <th className="px-2 py-1.5 text-center w-20 font-bold border-b-2 border-amber-400 bg-amber-100 text-amber-900">CANT</th>
                                            <th className="px-2 py-1.5 text-right w-28 font-bold border-b-2 border-teal-400 bg-teal-100 text-teal-900">SUBTOTAL</th>
                                            <th className="px-2 py-1.5 text-right w-36 font-bold border-b-2 border-emerald-400 bg-emerald-100 text-emerald-900">TOTAL BLOQUE</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {bloquesGrupo.map((b, bIdx) => {
                                            const lineasBloque = b.lineas
                                            const totalBloque = b.total
                                            const fondoBloque = bIdx % 2 === 0 ? 'bg-white' : 'bg-indigo-50'
                                            if (lineasBloque.length === 0) {
                                                return (
                                                    <tr key={b.numero_bloque} className={`border-t border-slate-300 ${fondoBloque}`}>
                                                        <td className="px-2 py-1 text-center align-middle">
                                                            <span className={`inline-block px-2 py-0.5 rounded border-2 font-mono font-bold text-sm ${colorBadge}`}>
                                                                {b.numero_bloque}
                                                            </span>
                                                        </td>
                                                        <td className="px-2 py-1 text-indigo-700 italic font-semibold" colSpan={2}>
                                                            (sin líneas)
                                                        </td>
                                                        <td className="px-2 py-1 text-right font-mono text-slate-700">—</td>
                                                        <td className="px-2 py-1 text-right font-mono font-bold text-emerald-900 bg-emerald-50">
                                                            Bs. {totalBloque.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                                                        </td>
                                                    </tr>
                                                )
                                            }
                                            return lineasBloque.map((l, i) => (
                                                <tr key={`${b.numero_bloque}-${i}`} className={`border-t border-slate-300 ${fondoBloque}`}>
                                                    {i === 0 && (
                                                        <td
                                                            rowSpan={lineasBloque.length}
                                                            className="px-2 py-1 text-center align-middle"
                                                        >
                                                            <span className={`inline-block px-2 py-0.5 rounded border-2 font-mono font-bold text-sm ${colorBadge}`}>
                                                                {b.numero_bloque}
                                                            </span>
                                                        </td>
                                                    )}
                                                    <td className="px-2 py-1 font-mono font-bold text-blue-900 uppercase">
                                                        {l.codigo}
                                                    </td>
                                                    <td className="px-2 py-1 text-center font-mono font-semibold text-amber-900">
                                                        {l.unidades !== '' && l.unidades !== null && l.unidades !== undefined
                                                            ? Number(l.unidades).toLocaleString('es-BO')
                                                            : '—'}
                                                    </td>
                                                    <td className="px-2 py-1 text-right font-mono font-bold text-teal-900">
                                                        Bs. {l.total.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                                                    </td>
                                                    {i === 0 && (
                                                        <td
                                                            rowSpan={lineasBloque.length}
                                                            className="px-2 py-1 text-right align-middle font-mono font-bold text-emerald-900 bg-emerald-50 border-l-2 border-emerald-300 text-base"
                                                        >
                                                            Bs. {totalBloque.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                                                        </td>
                                                    )}
                                                </tr>
                                            ))
                                        })}
                                    </tbody>
                                    <tfoot className={`border-t-2 ${colorTfoot} sticky bottom-0`}>
                                        <tr>
                                            <td colSpan={4} className="px-2 py-2 text-right font-bold text-base">
                                                TOTAL
                                            </td>
                                            <td className="px-2 py-2 text-right font-mono font-extrabold text-xl">
                                                Bs. {totalGrupo.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-slate-800 mb-1">PAGADO (virtual)</label>
                                <div className="relative">
                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-emerald-700 font-bold text-base">Bs.</span>
                                    <input
                                        type="number" step="0.01"
                                        value={pagado}
                                        onChange={e => setPagado(e.target.value)}
                                        className="w-full text-center border-2 border-emerald-400 rounded-md text-2xl font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white px-2 pl-12 py-2"
                                        placeholder="0.00"
                                    />
                                </div>
                            </div>

                            {cambio !== null && (
                                <div className={`text-center text-2xl font-extrabold ${cambio < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                                    CAMBIO: {cambio < 0 ? '-' : ''}Bs. {Math.abs(cambio).toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                                </div>
                            )}

                            <p className="text-xs text-indigo-700 font-semibold text-center">
                                Este pago es solo de referencia visual. No modifica los bloques.
                            </p>
                        </div>

                        <div className="px-4 py-3 border-t-2 border-slate-300 flex justify-end">
                            <button
                                onClick={onClose}
                                className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-semibold text-sm hover:bg-slate-900"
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