'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

export default function ModalStockInicial({ open, onClose, caja, catalogo, stockHook }) {
    const [valores, setValores] = useState({})
    const [error, setError] = useState(null)
    const [estado, setEstado] = useState('guardado')
    const timersRef = useRef({})
    const pendientesRef = useRef(new Set())
    const valoresRef = useRef(valores)
    valoresRef.current = valores

    useEffect(() => {
        if (!open) return
        const inicial = {}
        for (const c of catalogo || []) {
            const s = stockHook.stockInicial.find(x => x.codigo === c.codigo)
            inicial[c.codigo] = (s?.cantidad_inicial && s.cantidad_inicial !== 0)
                ? String(s.cantidad_inicial)
                : ''
        }
        setValores(inicial)
        setError(null)
        setEstado('guardado')
        pendientesRef.current = new Set()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open])

    // Flush de timers pendientes al desmontar
    useEffect(() => {
        return () => {
            for (const [codigo, timer] of Object.entries(timersRef.current)) {
                clearTimeout(timer)
                const valor = valoresRef.current[codigo]
                if (valor !== undefined && valor !== '') {
                    const cantidad = parseInt(valor) || 0
                    stockHook.guardarStockInicial(codigo, cantidad)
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
            for (const [codigo, timer] of Object.entries(timersRef.current)) {
                clearTimeout(timer)
                const valor = valoresRef.current[codigo]
                if (valor !== undefined && valor !== '') {
                    const cantidad = parseInt(valor) || 0
                    stockHook.guardarStockInicial(codigo, cantidad)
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

    const onChange = (codigo, valor) => {
        setValores(v => ({ ...v, [codigo]: valor }))
        if (timersRef.current[codigo]) clearTimeout(timersRef.current[codigo])
        pendientesRef.current.add(codigo)
        actualizarEstado()
        timersRef.current[codigo] = setTimeout(async () => {
            const cantidad = parseInt(valor) || 0
            const { error: err } = await stockHook.guardarStockInicial(codigo, cantidad)
            if (err) setError(err)
            delete timersRef.current[codigo]
            pendientesRef.current.delete(codigo)
            actualizarEstado()
        }, 400)
    }

    const handleKeyDown = (e, idx) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const nextIdx = e.key === 'ArrowDown' ? idx + 1 : idx - 1
            const next = catalogo?.[nextIdx]
            if (next) {
                document.getElementById(`stock-input-${next.codigo}`)?.focus()
            }
        }
        if (e.key === 'Enter') {
            e.preventDefault()
            const next = catalogo?.[idx + 1]
            if (next) {
                document.getElementById(`stock-input-${next.codigo}`)?.focus()
            }
        }
    }

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-2">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
                <div className="px-3 py-2 border-b-2 border-blue-500 bg-blue-50 flex items-center justify-between">
                    <h2 className="text-base font-bold text-blue-800">Stock inicial · {caja?.nombre}</h2>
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
                        <button onClick={onClose} className="text-xl font-bold leading-none hover:text-red-600">×</button>
                    </div>
                </div>

                <div className="p-2">
                    {error && <div className="bg-red-50 border border-red-300 text-red-700 px-2 py-1 rounded text-xs mb-1">{error}</div>}
                    <p className="text-[10px] text-slate-500 mb-1 px-1">Los cambios se guardan automáticamente. Usá ↑ ↓ o Enter para navegar. Esc para cerrar.</p>

                    <table className="w-full text-xs border-collapse">
                        <thead className="bg-slate-100 text-slate-700">
                            <tr>
                                <th className="px-1 py-1 text-left font-bold border-b-2 border-slate-300 w-16">Código</th>
                                <th className="px-1 py-1 text-left font-bold border-b-2 border-slate-300">Nombre</th>
                                <th className="px-1 py-1 text-center font-bold border-b-2 border-slate-300 w-24">Cantidad inicial</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(catalogo || []).map((c, idx) => (
                                <tr key={c.codigo} className="border-b border-slate-200 hover:bg-slate-50">
                                    <td className="px-1 py-0.5 font-mono font-bold text-slate-600">{c.codigo}</td>
                                    <td className="px-1 py-0.5 text-slate-700 truncate max-w-[200px]">{c.nombre}</td>
                                    <td className="px-1 py-0.5">
                                        <input
                                            id={`stock-input-${c.codigo}`}
                                            type="number" min="0"
                                            value={valores[c.codigo] ?? ''}
                                            onChange={(e) => onChange(c.codigo, e.target.value)}
                                            onFocus={(e) => e.target.select()}
                                            onKeyDown={(e) => handleKeyDown(e, idx)}
                                            className="w-full text-center border border-blue-300 rounded px-1 py-0.5 text-xs font-bold focus:border-blue-500 focus:outline-none bg-white"
                                            placeholder="—"
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="px-3 py-2 border-t border-slate-200 flex justify-end">
                    <button onClick={onClose} className="px-3 py-1 bg-slate-600 text-white text-xs font-bold rounded hover:bg-slate-700">Cerrar</button>
                </div>
            </div>
        </div>
    )
}