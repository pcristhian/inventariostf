'use client'

import { useState, useRef, useEffect, useCallback } from 'react'

export default function ModalCerrarCaja({ open, onClose, caja, fecha, catalogo, stockHook }) {
    const [valores, setValores] = useState({})
    const [error, setError] = useState(null)
    const [estado, setEstado] = useState('guardado')
    const timersRef = useRef({})
    const pendientesRef = useRef(new Set())
    const valoresRef = useRef(valores)
    valoresRef.current = valores

    useEffect(() => {
        if (!open) return
        setValores({})
        setError(null)
        setEstado('guardado')
        pendientesRef.current = new Set()
    }, [open])

    // Flush al desmontar
    useEffect(() => {
        return () => {
            for (const [key, timer] of Object.entries(timersRef.current)) {
                clearTimeout(timer)
                const [slotStr, codigo] = key.split('-')
                const slot = Number(slotStr.replace('a', ''))
                const valor = valoresRef.current[codigo]?.[slotStr]
                if (valor !== undefined && valor !== '') {
                    const cant = parseInt(valor) || 0
                    stockHook.guardarAumentoSlot(codigo, slot, cant)
                }
            }
            timersRef.current = {}
            pendientesRef.current = new Set()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Flush al cerrar pestaña / F5
    useEffect(() => {
        if (typeof window === 'undefined') return
        const handler = () => {
            for (const [key, timer] of Object.entries(timersRef.current)) {
                clearTimeout(timer)
                const [slotStr, codigo] = key.split('-')
                const slot = Number(slotStr.replace('a', ''))
                const valor = valoresRef.current[codigo]?.[slotStr]
                if (valor !== undefined && valor !== '') {
                    const cant = parseInt(valor) || 0
                    stockHook.guardarAumentoSlot(codigo, slot, cant)
                }
            }
            timersRef.current = {}
            pendientesRef.current = new Set()
        }
        window.addEventListener('beforeunload', handler)
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') handler()
        })
        return () => {
            window.removeEventListener('beforeunload', handler)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Cerrar con Escape
    useEffect(() => {
        if (!open) return
        const handler = (e) => {
            if (e.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', handler)
        return () => document.removeEventListener('keydown', handler)
    }, [open, onClose])

    const actualizarEstado = useCallback(() => {
        setEstado(pendientesRef.current.size > 0 ? 'guardando' : 'guardado')
    }, [])

    if (!open) return null

    const saldosDia = stockHook.calcularSaldosDelDia(fecha)

    const onChangeAumento = (codigo, slot, valor) => {
        const slotKey = `a${slot}`
        setValores(v => ({ ...v, [codigo]: { ...v[codigo], [slotKey]: valor } }))
        const key = `${slotKey}-${codigo}`
        if (timersRef.current[key]) clearTimeout(timersRef.current[key])
        pendientesRef.current.add(key)
        actualizarEstado()
        timersRef.current[key] = setTimeout(async () => {
            const cant = parseInt(valor) || 0
            const { error: err } = await stockHook.guardarAumentoSlot(codigo, slot, cant)
            if (err) setError(err)
            delete timersRef.current[key]
            pendientesRef.current.delete(key)
            actualizarEstado()
        }, 400)
    }

    const handleKeyDown = (e, idx, slot) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const nextIdx = e.key === 'ArrowDown' ? idx + 1 : idx - 1
            const next = catalogo?.[nextIdx]
            if (next) {
                document.getElementById(`aumento-${slot}-${next.codigo}`)?.focus()
            }
        }
        if (e.key === 'Enter') {
            e.preventDefault()
            // Pasar al siguiente input (mismo slot, siguiente código)
            const next = catalogo?.[idx + 1]
            if (next) {
                document.getElementById(`aumento-${slot}-${next.codigo}`)?.focus()
            }
        }
    }
    const totalImporteDia = (catalogo || []).reduce((s, c) => {
        const sd = saldosDia[c.codigo]
        return s + Number(sd?.importe || 0)
    }, 0)
    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-1">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
                <div className="px-3 py-1 border-b-2 border-orange-500 bg-orange-50 flex items-center justify-between">
                    <h2 className="text-base font-bold text-orange-800">Cerrar caja · {caja?.nombre} · {fecha}</h2>
                    <div className="flex items-center gap-2">
                        {estado === 'guardando' && (
                            <span className="text-[10px] font-semibold text-amber-600 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                Guardando…
                            </span>
                        )}
                        {estado === 'guardado' && (
                            <span className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Guardado
                            </span>
                        )}
                        <div className="px-3 py-2 flex justify-end">
                            <button onClick={onClose} className="px-3 py-1 bg-slate-600 text-white text-xl font-bold rounded hover:bg-slate-700">Cerrar</button>
                        </div>
                    </div>
                </div>

                <div className="p-2">
                    {error && <div className="bg-red-50 border border-red-300 text-red-700 px-2 py-1 rounded text-xs mb-1">{error}</div>}

                    <table className="w-full text-sm border-collapse table-fixed">
                        <thead className="bg-slate-100 text-slate-700">
                            <tr>
                                <th className="px-0.5 py-0.5 text-center font-bold border-b-2 border-slate-300 w-16">Aumento</th>
                                <th className="px-0.5 py-0.5 text-center font-bold border-b-2 border-slate-300 w-16">Aumento</th>
                                <th className="px-0.5 py-0.5 text-center font-bold border-b-2 border-slate-300 w-16">Saldo inicial</th>
                                <th className="px-0.5 py-0.5 text-center font-bold border-b-2 border-slate-300 w-12">Corte</th>
                                <th className="px-0.5 py-0.5 text-center font-bold border-b-2 border-slate-300 w-16">Saldo final</th>
                                <th className="px-0.5 py-0.5 text-center font-bold border-b-2 border-slate-300 w-12">Ventas</th>
                                <th className="px-0.5 py-0.5 text-center font-bold border-b-2 border-slate-300 w-20">Importe</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(catalogo || []).map((c, idx) => {
                                const sd = saldosDia[c.codigo] || {
                                    inicial: 0, aumento1: 0, aumento2: 0,
                                    ventas: 0, importe: 0,
                                }
                                const a1Val = valores[c.codigo]?.a1 ?? (sd.aumento1 || '')
                                const a2Val = valores[c.codigo]?.a2 ?? (sd.aumento2 || '')
                                const finalCalc = sd.inicial + Number(sd.aumento1 || 0) + Number(sd.aumento2 || 0) - sd.ventas

                                return (
                                    <tr key={c.codigo} className="border-b border-slate-200 hover:bg-slate-50">
                                        <td className="px-0.5 py-0.5">
                                            <input
                                                id={`aumento-1-${c.codigo}`}
                                                type="number"
                                                value={a1Val}
                                                onChange={(e) => onChangeAumento(c.codigo, 1, e.target.value)}
                                                onFocus={(e) => e.target.select()}
                                                onKeyDown={(e) => handleKeyDown(e, idx, 1)}
                                                className="w-full text-center border border-blue-300 rounded px-0.5 py-0.5 text-sm font-bold focus:border-blue-500 focus:outline-none bg-white"
                                                placeholder="0"
                                            />
                                        </td>
                                        <td className="px-0.5 py-0.5">
                                            <input
                                                id={`aumento-2-${c.codigo}`}
                                                type="number"
                                                value={a2Val}
                                                onChange={(e) => onChangeAumento(c.codigo, 2, e.target.value)}
                                                onFocus={(e) => e.target.select()}
                                                onKeyDown={(e) => handleKeyDown(e, idx, 2)}
                                                className="w-full text-center border border-blue-300 rounded px-0.5 py-0.5 text-sm font-bold focus:border-blue-500 focus:outline-none bg-white"
                                                placeholder="0"
                                            />
                                        </td>
                                        <td className="px-0.5 py-0.5 text-center font-bold text-slate-700">{sd.inicial}</td>
                                        <td className="px-0.5 py-0.5 text-center font-bold text-orange-700">{c.corte || '—'}</td>
                                        <td className="px-0.5 py-0.5 text-center font-bold text-emerald-700">{finalCalc}</td>
                                        <td className="px-0.5 py-0.5 text-center font-bold text-slate-800">{sd.ventas}</td>
                                        <td className="px-0.5 py-0.5 text-center font-bold text-emerald-700 font-mono">
                                            Bs. {Number(sd.importe || 0).toFixed(2)}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                    {/* Total importe del día */}
                    <div className="mt-2 flex items-center justify-end gap-3 bg-emerald-50 border-2 border-emerald-300 rounded-lg px-3 py-2">
                        <span className="text-xs font-bold text-emerald-700 uppercase">Total importe del día</span>
                        <span className="text-  xl font-black text-emerald-900 font-mono">
                            Bs. {Number(totalImporteDia).toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                        </span>
                    </div>
                </div>


            </div>
        </div>
    )
}