'use client'

import { useState, useMemo, useEffect } from 'react'

const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export default function CalendarioConPuntos({
    open, onClose, fechaActual, diasConVentas, diasConAumentos, onSeleccionar,
}) {
    const [mesVista, setMesVista] = useState(() => {
        const [a, m] = fechaActual.split('-').map(Number)
        return { anio: a, mes: m }
    })

    useEffect(() => {
        const [a, m] = fechaActual.split('-').map(Number)
        setMesVista({ anio: a, mes: m })
    }, [fechaActual, open])

    const celdas = useMemo(() => {
        const { anio, mes } = mesVista
        const primerDia = new Date(anio, mes - 1, 1)
        const ultimoDia = new Date(anio, mes, 0).getDate()
        const offset = primerDia.getDay()
        const arr = []
        for (let i = 0; i < offset; i++) arr.push(null)
        for (let d = 1; d <= ultimoDia; d++) {
            const fechaStr = `${anio}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`
            arr.push({
                dia: d,
                fecha: fechaStr,
                tieneVentas: diasConVentas.has(fechaStr),
                tieneAumentos: diasConAumentos.has(fechaStr),
            })
        }
        return arr
    }, [mesVista, diasConVentas, diasConAumentos])

    if (!open) return null

    const cambiarMes = (delta) => {
        setMesVista(prev => {
            let { anio, mes } = prev
            mes += delta
            if (mes < 1) { mes = 12; anio-- }
            if (mes > 12) { mes = 1; anio++ }
            return { anio, mes }
        })
    }

    const esHoy = (fechaStr) => {
        const hoy = new Date()
        const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
        return fechaStr === hoyStr
    }

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
                <div className="px-4 py-3 border-b-2 border-blue-500 bg-blue-50 flex items-center justify-between">
                    <button onClick={() => cambiarMes(-1)} className="px-2 py-1 text-xl font-bold text-blue-700 hover:bg-blue-100 rounded">‹</button>
                    <h2 className="text-lg font-bold text-blue-800">
                        {MESES[mesVista.mes - 1]} {mesVista.anio}
                    </h2>
                    <button onClick={() => cambiarMes(1)} className="px-2 py-1 text-xl font-bold text-blue-700 hover:bg-blue-100 rounded">›</button>
                </div>
                <div className="p-4">
                    <div className="grid grid-cols-7 gap-1 mb-1">
                        {DIAS_SEMANA.map(d => (
                            <div key={d} className="text-center text-xs font-bold text-slate-500 py-1">{d}</div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                        {celdas.map((c, i) => {
                            if (!c) return <div key={i} />
                            const esSeleccionado = c.fecha === fechaActual
                            const esDia1 = c.dia === 1
                            return (
                                <button
                                    key={i}
                                    onClick={() => { onSeleccionar(c.fecha); onClose() }}
                                    className={`relative aspect-square flex flex-col items-center justify-center rounded text-sm font-semibold transition-colors
                    ${esSeleccionado ? 'bg-blue-600 text-white' : esHoy(c.fecha) ? 'bg-emerald-100 text-emerald-800' : 'hover:bg-slate-100 text-slate-700'}`}
                                >
                                    <span>{c.dia}</span>
                                    {esDia1 && <span className="text-[8px] font-bold text-orange-600">INICIO</span>}
                                    <div className="absolute bottom-1 flex gap-0.5">
                                        {c.tieneVentas && (
                                            <span className={`w-1.5 h-1.5 rounded-full ${esSeleccionado ? 'bg-white' : 'bg-emerald-500'}`} />
                                        )}
                                        {c.tieneAumentos && (
                                            <span className={`w-1.5 h-1.5 rounded-full ${esSeleccionado ? 'bg-white' : 'bg-orange-500'}`} />
                                        )}
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                    <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Ventas
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-orange-500" /> Aumentos
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="text-orange-600 font-bold">INICIO</span> Día 1
                        </span>
                    </div>
                </div>
            </div>
        </div>
    )
}