'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { motion, AnimatePresence } from 'framer-motion'

export default function ModalCatalogo({ open, onClose, tipoCaja }) {
    const supabase = createClient()
    const [tarjetas, setTarjetas] = useState([])
    const [chips, setChips] = useState([])
    const [recargas, setRecargas] = useState([])
    const [loading, setLoading] = useState(true)

    const cargar = useCallback(async () => {
        if (!tipoCaja) return
        setLoading(true)
        const esMayor = tipoCaja === 'mayor'

        const [tarRes, recRes, chipRes] = await Promise.all([
            supabase.from('catalogo_tarjetas').select('*').eq('activo', true).order('marca').order('precio_unitario'),
            supabase.from('catalogo_recargas').select('*').eq('activo', true).eq('mayor', esMayor).order('marca').order('nombre'),
            esMayor
                ? Promise.resolve({ data: [] })
                : supabase.from('catalogo_chips').select('*').eq('activo', true).order('marca'),
        ])

        setTarjetas(tarRes.data || [])
        setRecargas(recRes.data || [])
        setChips(chipRes.data || [])
        setLoading(false)
    }, [tipoCaja])

    useEffect(() => {
        if (open) cargar()
    }, [open, cargar])

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 20 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        className="bg-white rounded-lg shadow-2xl w-auto max-w-[95vw] max-h-[95vh] flex flex-col"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-3 py-2 border-b-2 border-slate-200 gap-4">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">Catálogo de Códigos</h2>
                                <p className="text-[11px] text-slate-500">
                                    Caja {tipoCaja === 'mayor' ? 'Mayor' : 'Menor'} · Códigos disponibles
                                </p>
                            </div>
                            <button onClick={onClose} className="text-slate-500 hover:text-slate-900 text-2xl leading-none px-1 transition-colors">×</button>
                        </div>

                        <div className="overflow-auto flex-1 p-2">
                            {loading ? (
                                <div className="flex items-center justify-center py-8 px-12">
                                    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                                </div>
                            ) : (
                                <div className="flex flex-wrap gap-2 items-start">

                                    <div className="bg-white border-2 border-blue-200 rounded-lg shadow-sm overflow-hidden w-fit">
                                        <div className="px-2 py-1 bg-gradient-to-r from-blue-700 to-indigo-800 text-white font-bold text-xs uppercase tracking-wide">
                                            Tarjetas
                                        </div>
                                        <table className="text-sm border-collapse">
                                            <thead className="bg-slate-100 text-slate-700">
                                                <tr>
                                                    <th className="px-2 py-1 text-center font-bold text-xs">CORTE</th>
                                                    <th className="px-2 py-1 text-center font-bold text-xs">CÓD</th>
                                                    <th className="px-2 py-1 text-left font-bold text-xs">NOMBRE</th>
                                                    <th className="px-2 py-1 text-center font-bold text-xs">Bs.</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {tarjetas.map((c, idx) => (
                                                    <tr key={c.codigo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                                        <td className="px-2 py-0.5 text-center font-mono font-bold text-blue-700 text-xs">{c.corte || '—'}</td>
                                                        <td className="px-2 py-0.5 text-center font-mono font-bold text-slate-900 text-xs">{c.codigo}</td>
                                                        <td className="px-2 py-0.5 text-slate-700 text-xs whitespace-nowrap">{c.nombre}</td>
                                                        <td className="px-2 py-0.5 text-center font-semibold text-emerald-700 text-xs whitespace-nowrap">
                                                            {Number(c.precio_unitario).toFixed(2)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {chips.length > 0 && (
                                        <div className="bg-white border-2 border-emerald-200 rounded-lg shadow-sm overflow-hidden w-fit">
                                            <div className="px-2 py-1 bg-gradient-to-r from-emerald-700 to-teal-800 text-white font-bold text-xs uppercase tracking-wide">
                                                Chips / SIMS
                                            </div>
                                            <table className="text-sm border-collapse">
                                                <thead className="bg-slate-100 text-slate-700">
                                                    <tr>
                                                        <th className="px-2 py-1 text-center font-bold text-xs">CÓD</th>
                                                        <th className="px-2 py-1 text-left font-bold text-xs">NOMBRE</th>
                                                        <th className="px-2 py-1 text-center font-bold text-xs">Bs.</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {chips.map((c, idx) => (
                                                        <tr key={c.codigo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                                            <td className="px-2 py-0.5 text-center font-mono font-bold text-slate-900 text-xs">{c.codigo}</td>
                                                            <td className="px-2 py-0.5 text-slate-700 text-xs whitespace-nowrap">{c.nombre}</td>
                                                            <td className="px-2 py-0.5 text-center font-semibold text-emerald-700 text-xs whitespace-nowrap">
                                                                {Number(c.precio_unitario).toFixed(2)}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}

                                    <div className="bg-white border-2 border-purple-200 rounded-lg shadow-sm overflow-hidden w-fit">
                                        <div className="px-2 py-1 bg-gradient-to-r from-purple-700 to-fuchsia-800 text-white font-bold text-xs uppercase tracking-wide">
                                            Recargas
                                        </div>
                                        <table className="text-sm border-collapse">
                                            <thead className="bg-slate-100 text-slate-700">
                                                <tr>
                                                    <th className="px-2 py-1 text-center font-bold text-xs">CÓD</th>
                                                    <th className="px-2 py-1 text-left font-bold text-xs">NOMBRE</th>
                                                    <th className="px-2 py-1 text-center font-bold text-xs">MARCA</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {recargas.map((c, idx) => (
                                                    <tr key={c.codigo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                                        <td className="px-2 py-0.5 text-center font-mono font-bold text-slate-900 text-xs">{c.codigo}</td>
                                                        <td className="px-2 py-0.5 text-slate-700 text-xs whitespace-nowrap">{c.nombre}</td>
                                                        <td className="px-2 py-0.5 text-center text-xs font-semibold text-purple-700 whitespace-nowrap">{c.marca}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                </div>
                            )}
                        </div>

                        <div className="px-3 py-1.5 border-t-2 border-slate-200 flex justify-end">
                            <button
                                onClick={onClose}
                                className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold text-sm shadow-sm hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 active:bg-blue-700 transition-colors duration-150"
                            >
                                Cerrar
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}