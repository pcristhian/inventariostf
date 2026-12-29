'use client'

export default function ModalGrupoTotales({ open, onClose, bloques, lineas, grupo, color }) {
    if (!open || !grupo) return null
    const bloquesDelGrupo = bloques.filter(b => grupo.bloques.includes(b.numero_bloque))
    const totalGrupo = bloquesDelGrupo.reduce((s, b) => s + Number(b.total || 0), 0)
    const todasLineas = bloquesDelGrupo.flatMap(b => lineas[b.numero_bloque] || [])
    const totalUnidades = todasLineas.reduce((s, l) => s + Number(l.unidades || 0), 0)

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[80vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
                <div className={`px-4 py-3 border-b-2 flex items-center justify-between ${color === 'azul' ? 'bg-blue-100 border-blue-500' : 'bg-red-100 border-red-500'}`}>
                    <h2 className="text-lg font-bold">
                        Grupo {color} · bloques {grupo.inicio}–{grupo.fin}
                    </h2>
                    <button onClick={onClose} className="text-2xl font-bold leading-none hover:text-red-600">×</button>
                </div>
                <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-emerald-50 border border-emerald-300 rounded p-3 text-center">
                            <div className="text-xs text-emerald-700 font-semibold uppercase">Total grupo</div>
                            <div className="text-2xl font-bold text-emerald-900 font-mono">
                                Bs. {totalGrupo.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                            </div>
                        </div>
                        <div className="bg-blue-50 border border-blue-300 rounded p-3 text-center">
                            <div className="text-xs text-blue-700 font-semibold uppercase">Unidades</div>
                            <div className="text-2xl font-bold text-blue-900 font-mono">{totalUnidades}</div>
                        </div>
                    </div>
                    <div className="space-y-1">
                        <div className="text-xs font-bold text-slate-500 uppercase">Detalle</div>
                        {bloquesDelGrupo.map(b => (
                            <div key={b.ticket_id} className="flex items-center justify-between text-sm border-b border-slate-200 py-1">
                                <span className="font-mono font-bold text-slate-700">Bloque {b.numero_bloque}</span>
                                <span className="font-mono font-semibold">Bs. {Number(b.total || 0).toFixed(2)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}