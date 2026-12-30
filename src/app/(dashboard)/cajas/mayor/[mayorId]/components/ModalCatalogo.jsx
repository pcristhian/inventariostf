'use client'

import { useEffect } from 'react'

export default function ModalCatalogo({ open, onClose, catalogo }) {
    useEffect(() => {
        if (!open) return
        const handler = (e) => {
            if (e.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', handler)
        return () => document.removeEventListener('keydown', handler)
    }, [open, onClose])

    if (!open) return null

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-2" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
                <div className="px-3 py-2 border-b-2 border-blue-500 bg-blue-50 flex items-center justify-between">
                    <h2 className="text-base font-bold text-blue-800">Catálogo de tarjetas</h2>
                    <div className="px-3 py-2 flex justify-end">
                        <button onClick={onClose} className="px-3 py-1 bg-slate-600 text-white text-sm font-bold rounded hover:bg-slate-700">Cerrar</button>
                    </div>
                </div>

                <div className="p-3">
                    <table className="w-full text-sm border-collapse">
                        <thead className="bg-slate-100 text-slate-700">
                            <tr>
                                <th className="px-2 py-1 text-center font-bold border-b-2 border-slate-300 w-20">Código</th>
                                <th className="px-2 py-1 text-center font-bold border-b-2 border-slate-300 w-20">Corte</th>
                                <th className="px-2 py-1 text-left font-bold border-b-2 border-slate-300">Nombre</th>
                                <th className="px-2 py-1 text-center font-bold border-b-2 border-slate-300 w-24">P. U.</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(catalogo || []).map(c => (
                                <tr key={c.codigo} className="border-b border-slate-200 hover:bg-slate-50">
                                    <td className="px-2 py-1 text-center font-mono font-bold text-slate-700">{c.codigo}</td>
                                    <td className="px-2 py-1 text-center font-bold text-orange-700">{c.corte || '—'}</td>
                                    <td className="px-2 py-1 text-slate-700">{c.nombre}</td>
                                    <td className="px-2 py-1 text-center font-mono font-bold text-emerald-700">
                                        Bs. {Number(c.precio_unitario || 0).toFixed(2)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}