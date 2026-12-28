'use client'

import { useState, useEffect, useCallback, useMemo, use, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { useDebounce } from '../hooks/useGuardado'
import { useDistribucion } from '../hooks/useDistribucion'
import { hoyBolivia } from '@/lib/fecha'

const CODIGOS = [
    'V1', 'V2', 'V3', 'V5',
    'P1', 'P4',
    'H1', 'H2', 'H3', 'H5', 'HX',
    'T1', 'T2', 'T3', 'T5', 'TX',
]

const CHIPS = ['CHV', 'CHE#', 'CHER', 'CHT']

const DISTRIBUIDORES = {
    1: 'Dist 1',
    2: 'Dist 2',
    3: 'Dist 3',
    4: 'Dist 4',
    5: 'Dist 5',
}

function colorPorCodigo(cod) {
    if (cod.startsWith('V')) return { th: 'bg-emerald-700', td: 'bg-emerald-50 border-emerald-200', input: 'border-emerald-300 focus:border-emerald-600' }
    if (cod.startsWith('H')) return { th: 'bg-orange-700', td: 'bg-orange-50 border-orange-200', input: 'border-orange-300 focus:border-orange-600' }
    if (cod.startsWith('T')) return { th: 'bg-blue-700', td: 'bg-blue-50 border-blue-200', input: 'border-blue-300 focus:border-blue-600' }
    if (cod.startsWith('P')) return { th: 'bg-slate-700', td: 'bg-slate-50 border-slate-200', input: 'border-slate-300 focus:border-slate-600' }
    return { th: 'bg-slate-700', td: 'bg-slate-50 border-slate-200', input: 'border-slate-300 focus:border-slate-600' }
}

function diasDelMes(anio, mes) {
    const dias = []
    const total = new Date(anio, mes, 0).getDate()
    for (let d = 1; d <= total; d++) {
        const fecha = `${anio}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        dias.push(fecha)
    }
    return dias
}

export default function DistribucionPage({ params }) {
    const { distId: distIdParam } = use(params)
    const distId = Number(distIdParam || 1)
    const distNombre = DISTRIBUIDORES[distId] || `Dist ${distId}`

    const [mesSeleccionado, setMesSeleccionado] = useState(hoyBolivia().slice(0, 7))
    const { debounce } = useDebounce()
    const inputRefs = useRef({})

    const anio = Number(mesSeleccionado.slice(0, 4))
    const mes = Number(mesSeleccionado.slice(5, 7))

    const fechas = useMemo(() => diasDelMes(anio, mes), [anio, mes])

    const {
        salidas,
        loading,
        actualizarLocal,
        persistir,
    } = useDistribucion(distId, anio, mes)

    const guardarSalida = useCallback((fecha, codigo, valor) => {
        actualizarLocal(fecha, codigo, valor)
        debounce(`dist-${distId}-${fecha}-${codigo}`, () => {
            persistir(fecha, codigo, valor)
        })
    }, [distId, actualizarLocal, persistir, debounce])

    const mostrarValor = (valor) => {
        if (valor === 0 || valor === '0' || valor === undefined || valor === null) return ''
        return valor
    }

    return (
        <div className="min-h-screen bg-slate-50">
            <div className="sticky top-0 z-30 bg-white border-b-2 border-blue-200 shadow-sm px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                    <Link
                        href="/cajas"
                        className="group inline-flex items-center gap-2 h-[40px] px-3 rounded-lg bg-slate-100 text-slate-700 hover:bg-blue-600 hover:text-white font-semibold text-sm transition-all duration-150 shadow-sm"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                        Volver
                    </Link>
                    <div>
                        <h1 className="text-lg font-bold text-slate-900">{distNombre} — Salidas</h1>
                        <p className="text-xs text-slate-500">Salidas por distribuidor · {mesSeleccionado}</p>
                    </div>
                </div>
                <input
                    type="month"
                    value={mesSeleccionado}
                    onChange={e => setMesSeleccionado(e.target.value)}
                    className="h-[40px] border-2 border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
            </div>

            <main className="p-3">
                <AnimatePresence mode="wait">
                    {loading ? (
                        <motion.div
                            key="skeleton"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="bg-white border-2 border-slate-300 rounded-lg shadow-md p-8 text-center text-slate-400"
                        >
                            Cargando...
                        </motion.div>
                    ) : (
                        <motion.div
                            key="tabla"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="bg-white border-2 border-slate-300 rounded-lg shadow-md overflow-hidden"
                        >
                            <div className="overflow-auto max-h-[calc(100vh-140px)]">
                                <table className="w-full text-xs border-collapse">
                                    <thead className="sticky top-0 z-20">
                                        <tr className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white">
                                            <th className="px-2 py-2 text-center w-24 font-bold text-[11px] border-r border-blue-600 sticky left-0 top-0 bg-blue-800 z-30 h-[41px]">
                                                FECHA
                                            </th>
                                            {CODIGOS.map(cod => {
                                                const c = colorPorCodigo(cod)
                                                return (
                                                    <th key={cod} className={`px-1 py-1.5 text-center w-16 font-bold text-[12px] border-r border-blue-600 sticky top-0 z-20 h-[41px] ${c.th}`}>
                                                        {cod}
                                                    </th>
                                                )
                                            })}
                                            {CHIPS.map(ch => (
                                                <th key={ch} className="px-1 py-1.5 text-center w-14 font-bold text-[10px] border-r border-blue-600 sticky top-0 z-20 bg-blue-800 h-[41px]">
                                                    {ch}
                                                </th>
                                            ))}
                                        </tr>
                                        <tr className="bg-blue-800 text-white">
                                            <th className="px-2 py-1 text-center w-24 font-bold text-[11px] border-r border-blue-600 sticky left-0 top-[41px] bg-blue-800 z-30 h-[32px]">
                                                {/* vacío, para que FECHA no ocupe 2 filas */}
                                            </th>
                                            {CODIGOS.map(cod => {
                                                const c = colorPorCodigo(cod)
                                                return (
                                                    <th key={cod} className={`px-1 py-1 text-center w-16 font-bold text-[10px] border-r border-blue-600 sticky top-[41px] z-20 h-[32px] ${c.th}`}>
                                                        SALIDA
                                                    </th>
                                                )
                                            })}
                                            {CHIPS.map(ch => (
                                                <th key={ch} className="px-1 py-1 text-center w-14 font-bold text-[10px] border-r border-blue-600 sticky top-[41px] z-20 bg-blue-800 h-[32px]">
                                                    SALIDA
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {fechas.map((fecha, idx) => {
                                            const dia = Number(fecha.slice(8, 10))
                                            const salidasDia = salidas[fecha] || {}
                                            return (
                                                <tr key={fecha} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                                    <td className="px-2 py-1 text-center font-semibold text-slate-700 border-r border-slate-200 sticky left-0 bg-inherit z-10">
                                                        {dia} {new Date(anio, mes - 1, dia).toLocaleDateString('es-BO', { month: 'long' })}
                                                    </td>
                                                    {CODIGOS.map(cod => {
                                                        const c = colorPorCodigo(cod)
                                                        const key = `${fecha}-${cod}`
                                                        return (
                                                            <td key={cod} className={`px-0.5 py-0.5 border-r ${c.td}`}>
                                                                <input
                                                                    ref={el => { inputRefs.current[key] = el }}
                                                                    type="number"
                                                                    min="0"
                                                                    value={mostrarValor(salidasDia[cod])}
                                                                    onChange={e => guardarSalida(fecha, cod, e.target.value)}
                                                                    className={`w-full text-center border rounded px-0.5 py-0.5 text-xs font-semibold focus:outline-none ${c.input}`}
                                                                    placeholder=""
                                                                />
                                                            </td>
                                                        )
                                                    })}
                                                    {CHIPS.map(ch => {
                                                        const key = `${fecha}-${ch}`
                                                        return (
                                                            <td key={ch} className="px-0.5 py-0.5 border-r border-slate-200">
                                                                <input
                                                                    ref={el => { inputRefs.current[key] = el }}
                                                                    type="number"
                                                                    min="0"
                                                                    value={mostrarValor(salidasDia[ch])}
                                                                    onChange={e => guardarSalida(fecha, ch, e.target.value)}
                                                                    className="w-full text-center border border-slate-300 rounded px-0.5 py-0.5 text-xs font-semibold focus:border-blue-500 focus:outline-none"
                                                                    placeholder=""
                                                                />
                                                            </td>
                                                        )
                                                    })}
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </div>
    )
}