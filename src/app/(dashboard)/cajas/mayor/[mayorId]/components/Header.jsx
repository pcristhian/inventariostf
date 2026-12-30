'use client'

import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import TotalAnimado from './TotalAnimado'

export default function Header({
    caja, fecha, setFecha, totalDia,
    onAbrirStock, onAbrirCerrar, onAbrirCalendario, onAbrirCatalogo,
    estadoGuardado,
}) {
    const esDia1 = fecha.endsWith('-01')

    const fechaBonita = (() => {
        const [a, m, d] = fecha.split('-')
        return `${d}/${m}/${a}`
    })()

    const titulo = `CAJA ${caja.id} ${caja.tipo?.toUpperCase()} - ${caja.turno?.toUpperCase()}`

    return (
        <header className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 text-white border-b-4 border-blue-500 px-4 py-2 flex items-center gap-3 flex-wrap shadow-lg">
            <Link
                href="/menu"
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-md text-xs font-bold transition-colors flex items-center gap-1"
            >
                ← VOLVER
            </Link>

            <div className="h-8 w-px bg-white/20" />

            <button
                onClick={onAbrirCalendario}
                className="group px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-md transition-colors flex items-center gap-2"
                title="Abrir calendario"
            >
                <span className="text-lg leading-none">📅</span>
                <div className="text-left">
                    <div className="text-[10px] uppercase font-bold text-blue-200 leading-none">Calendario</div>
                    <div className="text-sm font-bold font-mono leading-tight group-hover:text-blue-200 transition-colors">
                        {fechaBonita}
                    </div>
                </div>
            </button>

            <div className="h-8 w-px bg-white/20" />

            <motion.h1
                key={titulo}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="text-2xl md:text-3xl font-black tracking-tight text-white drop-shadow-md"
            >
                {titulo}
            </motion.h1>

            <AnimatePresence mode="wait">
                {estadoGuardado === 'guardando' && (
                    <motion.span
                        key="guardando"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.15 }}
                        className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5 px-2 py-1 bg-amber-500/10 rounded-full border border-amber-400/30"
                    >
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                        Guardando…
                    </motion.span>
                )}
                {estadoGuardado === 'guardado' && (
                    <motion.span
                        key="guardado"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.15 }}
                        className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5 px-2 py-1 bg-emerald-500/10 rounded-full border border-emerald-400/30"
                    >
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        Guardado
                    </motion.span>
                )}
            </AnimatePresence>

            <div className="ml-auto flex items-center gap-3">
                {/* Total del día clickeable → abre catálogo */}
                <button
                    onClick={onAbrirCatalogo}
                    className="text-right group hover:bg-white/10 rounded-md px-2 py-1 transition-colors"
                    title="Ver catálogo de tarjetas"
                >
                    <div className="text-[10px] uppercase font-bold text-blue-200 leading-none group-hover:text-blue-100">Total del día</div>
                    <TotalAnimado valor={totalDia} />
                </button>

                <AnimatePresence mode="wait">
                    {esDia1 && (
                        <motion.button
                            key="stock-btn"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.2 }}
                            onClick={onAbrirStock}
                            className="px-4 py-2 bg-blue-500 hover:bg-blue-400 text-white text-sm font-bold rounded-md shadow-lg shadow-blue-500/30 transition-colors"
                            title="Cargar stock inicial del mes"
                        >
                            Stock inicial
                        </motion.button>
                    )}
                </AnimatePresence>

                <button
                    onClick={onAbrirCerrar}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-400 text-white text-sm font-bold rounded-md shadow-lg shadow-orange-500/30 transition-colors"
                >
                    Cerrar caja
                </button>
            </div>
        </header>
    )
}