'use client'

export default function Header({
    caja, fecha, setFecha, totalDia,
    onAbrirStock, onAbrirCerrar, onAbrirCalendario,
    estadoGuardado,
}) {
    const esDia1 = fecha.endsWith('-01')

    const fechaBonita = (() => {
        const [a, m, d] = fecha.split('-')
        return `${d}/${m}/${a}`
    })()

    return (
        <header className="bg-white border-b-2 border-slate-300 px-4 py-2 flex items-center gap-4 flex-wrap">
            <div>
                <div className="text-xs text-slate-500 uppercase font-bold">{caja.tipo} · {caja.turno}</div>
                <h1 className="text-xl font-bold text-blue-800">{caja.nombre}</h1>
            </div>

            <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-semibold">Fecha</span>
                <span className="text-sm font-bold text-slate-800 font-mono">{fechaBonita}</span>
                <button
                    onClick={onAbrirCalendario}
                    className="px-3 py-1 bg-slate-100 border-2 border-slate-300 rounded text-sm font-bold hover:bg-slate-200 transition-colors"
                    title="Abrir calendario"
                >
                    📅
                </button>
                {estadoGuardado === 'guardando' && (
                    <span className="text-xs font-semibold text-amber-600 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                        Guardando…
                    </span>
                )}
                {estadoGuardado === 'guardado' && (
                    <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Guardado
                    </span>
                )}
            </div>

            <div className="ml-auto flex items-center gap-3">
                <div className="text-right">
                    <div className="text-xs text-slate-500 font-semibold">Total del día</div>
                    <div className="text-2xl font-bold text-emerald-700 font-mono">
                        Bs. {Number(totalDia || 0).toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                    </div>
                </div>
                <button
                    onClick={onAbrirStock}
                    disabled={!esDia1}
                    className={`px-3 py-2 text-sm font-bold rounded-md transition-colors ${esDia1
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                    title={esDia1 ? 'Cargar stock inicial del mes' : 'Solo disponible el día 1 de cada mes'}
                >
                    Stock inicial
                </button>
                <button
                    onClick={onAbrirCerrar}
                    className="px-3 py-2 bg-orange-600 text-white text-sm font-bold rounded-md hover:bg-orange-700 transition-colors"
                >
                    Cerrar caja
                </button>
            </div>
        </header>
    )
}