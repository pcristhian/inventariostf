'use client'

import { useState, useEffect, useRef } from 'react'

export default function ModalStockInicial({ open, onClose, caja, catalogo, stockHook }) {
    const [valores, setValores] = useState({})
    const [error, setError] = useState(null)
    const timersRef = useRef({})

    useEffect(() => {
        if (!open) return
        const inicial = {}
        for (const c of catalogo || []) {
            const s = stockHook.stockInicial.find(x => x.codigo === c.codigo)
            inicial[c.codigo] = s?.cantidad_inicial ?? ''
        }
        setValores(inicial)
        setError(null)
    }, [open, catalogo, stockHook.stockInicial])

    useEffect(() => {
        return () => {
            Object.values(timersRef.current).forEach(clearTimeout)
        }
    }, [])

    if (!open) return null

    const onChange = (codigo, valor) => {
        setValores(v => ({ ...v, [codigo]: valor }))
        if (timersRef.current[codigo]) clearTimeout(timersRef.current[codigo])
        timersRef.current[codigo] = setTimeout(async () => {
            const cantidad = parseInt(valor) || 0
            const { error: err } = await stockHook.guardarStockInicial(codigo, cantidad)
            if (err) setError(err)
        }, 400)
    }

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
                <div className="px-4 py-3 border-b-2 border-blue-500 bg-blue-50 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-blue-800">Stock inicial · {caja?.nombre}</h2>
                    <button onClick={onClose} className="text-2xl font-bold leading-none hover:text-red-600">×</button>
                </div>
                <div className="p-4 space-y-2">
                    {error && <div className="bg-red-50 border border-red-300 text-red-700 px-3 py-2 rounded text-sm">{error}</div>}
                    <p className="text-xs text-slate-500 mb-2">Los cambios se guardan automáticamente.</p>
                    {(catalogo || []).map(c => (
                        <div key={c.codigo} className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-600 w-20">{c.codigo}</span>
                            <span className="text-sm text-slate-700 flex-1 truncate">{c.nombre}</span>
                            <input
                                type="number" min="0"
                                value={valores[c.codigo] ?? ''}
                                onChange={(e) => onChange(c.codigo, e.target.value)}
                                className="w-24 text-center border-2 border-slate-300 rounded px-2 py-1 text-sm font-semibold focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                    ))}
                </div>
                <div className="px-4 py-3 border-t border-slate-200 flex justify-end">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded">Cerrar</button>
                </div>
            </div>
        </div>
    )
}