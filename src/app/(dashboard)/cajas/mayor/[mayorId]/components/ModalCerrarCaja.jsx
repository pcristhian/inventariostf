'use client'

import { useState, useRef, useEffect } from 'react'

export default function ModalCerrarCaja({ open, onClose, caja, fecha, catalogo, stockHook, totalDia }) {
    const [valores, setValores] = useState({})
    const [error, setError] = useState(null)
    const timersRef = useRef({})

    useEffect(() => {
        if (!open) return
        setValores({})
        setError(null)
    }, [open])

    useEffect(() => {
        return () => {
            Object.values(timersRef.current).forEach(clearTimeout)
        }
    }, [])

    if (!open) return null

    const saldos = stockHook.saldosPorCodigo()

    const onChangeAumento = (codigo, valor) => {
        setValores(v => ({ ...v, [codigo]: { ...v[codigo], aumento: valor } }))
        if (timersRef.current[`a-${codigo}`]) clearTimeout(timersRef.current[`a-${codigo}`])
        timersRef.current[`a-${codigo}`] = setTimeout(async () => {
            const cant = parseInt(valor) || 0
            if (cant === 0) return
            const { error: err } = await stockHook.registrarAumento(codigo, cant)
            if (err) setError(err)
            setValores(v => ({ ...v, [codigo]: { ...v[codigo], aumento: '' } }))
        }, 500)
    }

    const onChangeConteo = (codigo, valor) => {
        setValores(v => ({ ...v, [codigo]: { ...v[codigo], conteo: valor } }))
        if (timersRef.current[`c-${codigo}`]) clearTimeout(timersRef.current[`c-${codigo}`])
        timersRef.current[`c-${codigo}`] = setTimeout(async () => {
            const cant = parseInt(valor)
            if (isNaN(cant)) return
            const { error: err } = await stockHook.registrarConteo(codigo, cant)
            if (err) setError(err)
        }, 600)
    }

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[85vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
                <div className="px-4 py-3 border-b-2 border-orange-500 bg-orange-50 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-orange-800">Cerrar caja · {caja?.nombre} · {fecha}</h2>
                    <button onClick={onClose} className="text-2xl font-bold leading-none hover:text-red-600">×</button>
                </div>
                <div className="p-4 space-y-3">
                    {error && <div className="bg-red-50 border border-red-300 text-red-700 px-3 py-2 rounded text-sm">{error}</div>}
                    <div className="bg-emerald-50 border border-emerald-300 rounded p-3 text-center">
                        <div className="text-xs text-emerald-700 font-semibold uppercase">Total vendido hoy</div>
                        <div className="text-2xl font-bold text-emerald-900 font-mono">Bs. {Number(totalDia || 0).toFixed(2)}</div>
                    </div>
                    <p className="text-xs text-slate-500">Los cambios se guardan automáticamente.</p>
                    <div className="space-y-2">
                        {(catalogo || []).map(c => {
                            const saldo = saldos[c.codigo] || 0
                            return (
                                <div key={c.codigo} className="border border-slate-200 rounded p-2">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="font-mono text-xs font-bold text-slate-600 w-20">{c.codigo}</span>
                                        <span className="text-sm text-slate-700 flex-1 truncate">{c.nombre}</span>
                                        <span className="text-sm font-bold text-blue-700">Saldo: {saldo}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            placeholder="Aumento (+/-)"
                                            value={valores[c.codigo]?.aumento ?? ''}
                                            onChange={(e) => onChangeAumento(c.codigo, e.target.value)}
                                            className="flex-1 text-center border-2 border-slate-300 rounded px-2 py-1 text-sm font-semibold focus:border-blue-500 focus:outline-none"
                                        />
                                        <input
                                            type="number"
                                            placeholder="Conteo final"
                                            value={valores[c.codigo]?.conteo ?? ''}
                                            onChange={(e) => onChangeConteo(c.codigo, e.target.value)}
                                            className="flex-1 text-center border-2 border-slate-300 rounded px-2 py-1 text-sm font-semibold focus:border-orange-500 focus:outline-none"
                                        />
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
                <div className="px-4 py-3 border-t border-slate-200 flex justify-end">
                    <button onClick={onClose} className="px-4 py-2 bg-slate-600 text-white text-sm font-bold rounded hover:bg-slate-700">Cerrar</button>
                </div>
            </div>
        </div>
    )
}