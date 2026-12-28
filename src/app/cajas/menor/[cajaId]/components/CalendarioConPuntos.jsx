'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { motion, AnimatePresence } from 'framer-motion'

const DIAS_SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const MESES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
]

function pad(n) { return String(n).padStart(2, '0') }

export default function CalendarioConPuntos({ cajaId, fecha, onChange }) {
    const supabase = createClient()
    const [open, setOpen] = useState(false)
    const [mesActual, setMesActual] = useState(() => {
        const [a, m] = fecha.split('-').map(Number)
        return { anio: a, mes: m - 1 }
    })
    const [diasConDatos, setDiasConDatos] = useState(new Set())
    const [loadingDias, setLoadingDias] = useState(false)
    const contRef = useRef(null)

    useEffect(() => {
        const [a, m] = fecha.split('-').map(Number)
        setMesActual({ anio: a, mes: m - 1 })
    }, [fecha])

    useEffect(() => {
        if (!open) return
        const handler = (e) => {
            if (contRef.current && !contRef.current.contains(e.target)) setOpen(false)
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [open])

    useEffect(() => {
        if (!open || !cajaId) return
        let cancelado = false
        async function cargar() {
            setLoadingDias(true)
            const inicio = `${mesActual.anio}-${pad(mesActual.mes + 1)}-01`
            const finMes = new Date(mesActual.anio, mesActual.mes + 1, 0).getDate()
            const fin = `${mesActual.anio}-${pad(mesActual.mes + 1)}-${pad(finMes)}`

            // Días con conteo o aumentos registrados para esta caja
            const [conteoRes, entradasRes] = await Promise.all([
                supabase.from('conteo_stock_dia')
                    .select('fecha')
                    .eq('caja_id', cajaId)
                    .gte('fecha', inicio)
                    .lte('fecha', fin),
                supabase.from('entradas_stock_dia')
                    .select('fecha')
                    .eq('caja_id', cajaId)
                    .gte('fecha', inicio)
                    .lte('fecha', fin),
            ])

            if (cancelado) return
            const fechas = new Set()
                ; (conteoRes.data || []).forEach(d => fechas.add(d.fecha))
                ; (entradasRes.data || []).forEach(d => fechas.add(d.fecha))
            setDiasConDatos(fechas)
            setLoadingDias(false)
        }
        cargar()
        return () => { cancelado = true }
    }, [open, cajaId, mesActual.anio, mesActual.mes])

    const hoy = new Date()
    const hoyStr = `${hoy.getFullYear()}-${pad(hoy.getMonth() + 1)}-${pad(hoy.getDate())}`

    const primerDia = new Date(mesActual.anio, mesActual.mes, 1)
    const diaSemanaInicio = (primerDia.getDay() + 6) % 7
    const diasEnMes = new Date(mesActual.anio, mesActual.mes + 1, 0).getDate()

    const celdas = []
    for (let i = 0; i < diaSemanaInicio; i++) celdas.push(null)
    for (let d = 1; d <= diasEnMes; d++) celdas.push(d)

    const irMes = (delta) => {
        setMesActual(prev => {
            let m = prev.mes + delta
            let a = prev.anio
            if (m < 0) { m = 11; a-- }
            if (m > 11) { m = 0; a++ }
            return { anio: a, mes: m }
        })
    }

    const seleccionarDia = (d) => {
        const nueva = `${mesActual.anio}-${pad(mesActual.mes + 1)}-${pad(d)}`
        onChange(nueva)
        setOpen(false)
    }

    const [fechaAnio, fechaMes, fechaDia] = fecha.split('-')

    return (
        <div ref={contRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen(o => !o)}
                className="h-[46px] border-2 border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition-shadow bg-white hover:border-blue-400 flex items-center gap-2"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{fechaDia}/{fechaMes}/{fechaAnio}</span>
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 mt-1 z-30 bg-white border-2 border-slate-200 rounded-lg shadow-xl p-3 w-72"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <button
                                onClick={() => irMes(-1)}
                                className="w-7 h-7 rounded hover:bg-slate-100 text-slate-600 font-bold"
                            >‹</button>
                            <span className="text-sm font-bold text-slate-900">
                                {MESES[mesActual.mes]} {mesActual.anio}
                            </span>
                            <button
                                onClick={() => irMes(1)}
                                className="w-7 h-7 rounded hover:bg-slate-100 text-slate-600 font-bold"
                            >›</button>
                        </div>

                        <div className="grid grid-cols-7 gap-0.5 mb-1">
                            {DIAS_SEMANA.map((d, i) => (
                                <div key={i} className="text-center text-[10px] font-bold text-slate-500 py-1">{d}</div>
                            ))}
                        </div>

                        <div className="grid grid-cols-7 gap-0.5">
                            {celdas.map((d, i) => {
                                if (d === null) return <div key={`empty-${i}`} />
                                const fechaStr = `${mesActual.anio}-${pad(mesActual.mes + 1)}-${pad(d)}`
                                const esHoy = fechaStr === hoyStr
                                const esSeleccionado = fechaStr === fecha
                                const tieneDatos = diasConDatos.has(fechaStr)
                                return (
                                    <button
                                        key={d}
                                        onClick={() => seleccionarDia(d)}
                                        className={`relative h-8 rounded text-xs font-semibold transition-colors ${esSeleccionado
                                            ? 'bg-blue-600 text-white'
                                            : esHoy
                                                ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                                : 'text-slate-700 hover:bg-slate-100'
                                            }`}
                                    >
                                        {d}
                                        {tieneDatos && (
                                            <span className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${esSeleccionado ? 'bg-white' : 'bg-emerald-500'}`} />
                                        )}
                                    </button>
                                )
                            })}
                        </div>

                        {loadingDias && (
                            <p className="text-[10px] text-slate-400 text-center mt-2">Cargando...</p>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}