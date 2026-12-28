'use client'

import Link from 'next/link'
import { motion, useSpring, useMotionValueEvent } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import CalendarioConPuntos from './CalendarioConPuntos'
import ModalCatalogo from './ModalCatalogo'

function TotalDia({ total }) {
    const springValue = useSpring(total, { stiffness: 170, damping: 26 })
    const [displayValue, setDisplayValue] = useState(total)
    const [flash, setFlash] = useState(false)
    const prevTotal = useRef(total)

    useMotionValueEvent(springValue, "change", (latest) => {
        setDisplayValue(latest)
    })

    useEffect(() => {
        if (total !== prevTotal.current) {
            springValue.set(total)
            setFlash(true)
            prevTotal.current = total
            const timer = setTimeout(() => setFlash(false), 600)
            return () => clearTimeout(timer)
        }
    }, [total, springValue])

    return (
        <motion.p
            animate={flash ? { scale: [1, 1.15, 1] } : {}}
            transition={{ duration: 0.5 }}
            className="text-xl font-bold text-white leading-tight tabular-nums"
        >
            Bs. {displayValue.toFixed(2)}
        </motion.p>
    )
}

export default function Header({ caja, user, fecha, setFecha, totalDia, onAbrirStock, onAbrirCerrar, esDia1, loadingCerrar }) {
    const [modalCatalogo, setModalCatalogo] = useState(false)
    const tipoCaja = caja?.tipo?.toLowerCase()

    return (
        <>
            <motion.header
                initial={{ y: -80, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -80, opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="sticky top-0 z-20 bg-white border-b-2 border-blue-200 shadow-md"
            >
                <div className="px-4 py-3 flex items-center justify-between gap-4 flex-wrap">

                    <div className="flex items-center gap-4 min-w-0">
                        <Link
                            href="/cajas"
                            className="group inline-flex items-center gap-2 h-[46px] px-4 rounded-lg bg-slate-100 text-slate-700 hover:bg-blue-600 hover:text-white font-semibold text-sm transition-all duration-150 shadow-sm hover:shadow-md whitespace-nowrap"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2.5}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                            </svg>
                            Cajas
                        </Link>
                        <div className="h-10 w-px bg-slate-300 flex-shrink-0" />
                        <div className="min-w-0">
                            <h1 className="text-lg font-bold text-slate-900 leading-tight truncate">
                                CAJA MAYOR — <span className="text-blue-700">{caja.nombre}</span>
                            </h1>
                            <p className="text-xs text-slate-600 font-medium capitalize leading-tight truncate">
                                {caja.turno} · {user.email}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">

                        <button
                            type="button"
                            onClick={() => setModalCatalogo(true)}
                            title="Ver catálogo de códigos"
                            className="text-right bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg px-4 py-2 shadow-md min-w-[160px] hover:from-emerald-600 hover:to-emerald-700 transition-all duration-150 active:scale-[0.98] cursor-pointer"
                        >
                            <p className="text-[10px] uppercase tracking-wide text-emerald-100 font-bold leading-none mb-1">
                                Total del día
                            </p>
                            <TotalDia total={totalDia} />
                        </button>

                        <CalendarioConPuntos cajaId={caja.id} fecha={fecha} onChange={setFecha} />

                        <div className="flex items-center gap-2">
                            {esDia1 && (
                                <button
                                    onClick={onAbrirStock}
                                    className="inline-flex items-center justify-center gap-2 h-[46px] px-4 rounded-lg bg-blue-600 text-white font-semibold text-sm shadow-sm hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 active:bg-blue-700 transition-colors duration-150 whitespace-nowrap"
                                >
                                    Stock Inicial
                                </button>
                            )}
                            <button
                                onClick={onAbrirCerrar}
                                disabled={loadingCerrar}
                                className="inline-flex items-center justify-center gap-2 h-[46px] px-4 rounded-lg bg-emerald-600 text-white font-semibold text-sm shadow-sm hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 active:bg-emerald-700 transition-colors duration-150 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cerrar Caja
                            </button>
                        </div>
                    </div>
                </div>
            </motion.header>

            <ModalCatalogo
                open={modalCatalogo}
                onClose={() => setModalCatalogo(false)}
                tipoCaja={tipoCaja}
            />
        </>
    )
}