'use client'

import { useMemo, useState, useEffect } from 'react'

export default function ModalGrupoTotales({ open, onClose, bloques, lineas, grupo, color, catalogo }) {
    const [pagado, setPagado] = useState('')

    useEffect(() => {
        if (open) setPagado('')
    }, [open, grupo?.id])

    useEffect(() => {
        if (!open) return
        const handler = (e) => {
            if (e.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', handler)
        return () => document.removeEventListener('keydown', handler)
    }, [open, onClose])

    if (!open || !grupo) return null

    const bloquesDelGrupo = useMemo(
        () => bloques.filter(b => grupo.bloques.includes(b.numero_bloque)),
        [bloques, grupo.bloques]
    )

    const totalGrupo = useMemo(
        () => bloquesDelGrupo.reduce((s, b) => s + Number(b.total || 0), 0),
        [bloquesDelGrupo]
    )

    const totalUnidades = useMemo(() => {
        return bloquesDelGrupo.reduce((s, b) => {
            const arr = lineas[b.numero_bloque] || []
            return s + arr.reduce((a, l) => a + Number(l?.unidades || 0), 0)
        }, 0)
    }, [bloquesDelGrupo, lineas])

    const detalle = useMemo(() => {
        return bloquesDelGrupo.flatMap(b => {
            const arr = lineas[b.numero_bloque] || []
            return arr
                .filter(l => l && l.codigo)
                .map(l => ({
                    ticket_id: b.ticket_id,
                    numero_bloque: b.numero_bloque,
                    codigo: l.codigo,
                    unidades: Number(l.unidades || 0),
                    precio_unitario: Number(l.precio_unitario || 0),
                    total: Number(l.total || 0),
                }))
        })
    }, [bloquesDelGrupo, lineas])

    const pagadoNum = pagado === '' ? null : parseFloat(pagado)
    const cambio = pagadoNum !== null ? pagadoNum - totalGrupo : null

    const colorHeader = color === 'azul'
        ? 'bg-blue-100 border-blue-500'
        : 'bg-red-100 border-red-500'

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-2" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
                <div className={`px-4 py-2 border-b-2 flex items-center justify-between ${colorHeader}`}>
                    <h2 className="text-base font-bold">
                        Grupo {color} · bloques {grupo.inicio}–{grupo.fin}
                    </h2>
                    <button onClick={onClose} className="text-xl font-bold leading-none hover:text-red-600">×</button>
                </div>

                <div className="p-3 space-y-3">
                    {/* Totales */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-emerald-50 border border-emerald-300 rounded p-2 text-center">
                            <div className="text-[10px] text-emerald-700 font-semibold uppercase">Total grupo</div>
                            <div className="text-2xl font-bold text-emerald-900 font-mono">
                                Bs. {totalGrupo.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                            </div>
                        </div>
                        <div className="bg-blue-50 border border-blue-300 rounded p-2 text-center">
                            <div className="text-[10px] text-blue-700 font-semibold uppercase">Unidades</div>
                            <div className="text-2xl font-bold text-blue-900 font-mono">{totalUnidades}</div>
                        </div>
                    </div>

                    {/* Detalle */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse">
                            <thead className="bg-slate-100 text-slate-700 text-sm">
                                <tr>
                                    <th className="px-1 py-1 text-center font-bold border-b-2 border-slate-300 w-16">Bloque</th>
                                    <th className="px-1 py-1 text-center font-bold border-b-2 border-slate-300 w-16">Código</th>
                                    <th className="px-1 py-1 text-left font-bold border-b-2 border-slate-300">Tarjeta</th>
                                    <th className="px-1 py-1 text-center font-bold border-b-2 border-slate-300 w-14">Unid.</th>
                                    <th className="px-1 py-1 text-center font-bold border-b-2 border-slate-300 w-20">P. U.</th>
                                    <th className="px-1 py-1 text-center font-bold border-b-2 border-slate-300 w-24">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody>
                                {detalle.map((l, i) => {
                                    const cat = catalogo?.find(c => c.codigo === l.codigo)
                                    return (
                                        <tr key={`${l.ticket_id}-${l.codigo}-${i}`} className="border-b border-slate-200 hover:bg-slate-50">
                                            <td className="px-1 py-0.5 text-sm text-center font-mono font-bold text-blue-900">{l.numero_bloque}</td>
                                            <td className="px-1 py-0.5 text-sm text-center font-mono font-bold text-slate-700">{l.codigo}</td>
                                            <td className="px-1 py-0.5 text-sm  text-slate-700 truncate max-w-[180px]">{cat?.nombre || ''}</td>
                                            <td className="px-1 py-0.5 text-sm text-center font-bold text-orange-600">{l.unidades}</td>
                                            <td className="px-1 py-0.5 text-sm text-center font-mono text-green-700">{l.precio_unitario.toFixed(2)}</td>
                                            <td className="px-1 py-0.5 text-sm text-center font-bold text-slate-900 font-mono">{l.total.toFixed(2)}</td>
                                        </tr>
                                    )
                                })}
                                {detalle.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="text-center text-xs text-slate-400 py-3">
                                            Sin líneas en este grupo
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {/* Pagado + Cambio */}
                    <div className="grid grid-cols-1 gap-3">
                        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-lg p-3">
                            <div className="text-xs text-emerald-700 font-bold uppercase mb-2 text-center">Pagado</div>
                            <div className="relative">
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-700 font-black text-2xl pointer-events-none">Bs.</span>
                                <input
                                    type="number" step="0.01"
                                    value={pagado}
                                    onChange={(e) => setPagado(e.target.value)}
                                    onFocus={(e) => e.target.select()}
                                    className="w-full text-center border-2 border-emerald-400 rounded-lg text-3xl font-black text-emerald-900 focus:outline-none focus:ring-4 focus:ring-emerald-400 focus:border-emerald-600 bg-white px-4 py-3 pl-16"
                                    placeholder="0.00"
                                />
                            </div>
                        </div>
                        <div className={`rounded-lg p-3 text-center border-2 ${cambio === null ? 'bg-slate-50 border-slate-300' : cambio < 0 ? 'bg-red-50 border-red-400' : 'bg-emerald-50 border-emerald-400'}`}>
                            <div className={`text-xs font-bold uppercase mb-1 ${cambio === null ? 'text-slate-500' : cambio < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                                Cambio
                            </div>
                            <div className={`text-3xl font-black font-mono ${cambio === null ? 'text-slate-400' : cambio < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                                {cambio === null
                                    ? '—'
                                    : `${cambio < 0 ? '-' : ''}Bs. ${Math.abs(cambio).toLocaleString('es-BO', { minimumFractionDigits: 2 })}`}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}