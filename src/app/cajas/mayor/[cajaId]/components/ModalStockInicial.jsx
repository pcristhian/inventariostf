'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDebounce } from '../hooks/useGuardado'
import { formatHoraBolivia, hoyBolivia } from '@/lib/fecha'

const ORDEN_TARJETAS = [
    'V10', 'V20', 'V30', 'V50',
    'P40', 'P100',
    'H10', 'H15', 'H30', 'H50', 'H100',
    'T10', 'T20', 'T30', 'T50', 'T100',
]

const ORDEN_CHIPS = ['CHV', 'CHT', 'CHE', 'CHRE', 'CHRT']

const RECARGAS_NO_COMPARTIDAS = ['REM', 'RVM']

export default function ModalStockInicial({
    open, onClose, caja, catalogo, stock, stockCompartido, cargadoPorCaja,
    supabase, onSaved, recargar, ultimaActualizacion, loading
}) {
    const [valoresTarjetas, setValoresTarjetas] = useState({})
    const [valoresCompartidos, setValoresCompartidos] = useState({})
    const { debounce } = useDebounce()

    useEffect(() => {
        if (open) recargar?.()
    }, [open, recargar])

    useEffect(() => {
        if (!open) return
        const tarjetas = {}
        const compartidos = {}
        catalogo.forEach(c => {
            if (c.tipo === 'tarjeta') tarjetas[c.codigo] = stock[c.codigo] ?? 0
            else if (c.tipo === 'recarga' && RECARGAS_NO_COMPARTIDAS.includes(c.codigo)) {
                // no se cargan en stock compartido
            } else {
                compartidos[c.codigo] = stockCompartido[c.codigo] ?? 0
            }
        })
        setValoresTarjetas(tarjetas)
        setValoresCompartidos(compartidos)
    }, [open, catalogo, stock, stockCompartido])

    const guardarTarjeta = (codigo, valor) => {
        setValoresTarjetas(prev => ({ ...prev, [codigo]: valor }))
        debounce(`stock-t-${codigo}`, async () => {
            const cantidad = parseInt(valor) || 0
            const { error } = await supabase
                .from('stock_tarjetas')
                .upsert(
                    { caja_id: caja.id, codigo, cantidad_actual: cantidad },
                    { onConflict: 'caja_id,codigo' }
                )
            if (error) console.error('Error stock tarjeta:', error.message)
        })
    }

    const guardarCompartido = (codigo, valor) => {
        setValoresCompartidos(prev => ({ ...prev, [codigo]: valor }))
        debounce(`stock-c-${codigo}`, async () => {
            const cantidad = parseInt(valor) || 0
            const hoy = hoyBolivia()
            const anio = Number(hoy.slice(0, 4))
            const mes = Number(hoy.slice(5, 7))
            const { error } = await supabase
                .from('stock_compartido_mes')
                .upsert(
                    { codigo, anio, mes, cantidad_inicial: cantidad, cargado_por_caja: caja.id },
                    { onConflict: 'codigo,anio,mes' }
                )
            if (error) console.error('Error stock compartido:', error.message)
        })
    }

    const tarjetas = catalogo
        .filter(c => c.tipo === 'tarjeta')
        .sort((a, b) => {
            const ia = ORDEN_TARJETAS.indexOf(a.corte)
            const ib = ORDEN_TARJETAS.indexOf(b.corte)
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
        })

    const chips = catalogo
        .filter(c => c.tipo === 'chip')
        .sort((a, b) => {
            const ia = ORDEN_CHIPS.indexOf(a.codigo)
            const ib = ORDEN_CHIPS.indexOf(b.codigo)
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
        })

    const recargas = catalogo
        .filter(c => c.tipo === 'recarga' && !RECARGAS_NO_COMPARTIDAS.includes(c.codigo))
        .sort((a, b) => a.codigo.localeCompare(b.codigo))

    const recargasNoCompartidas = catalogo
        .filter(c => c.tipo === 'recarga' && RECARGAS_NO_COMPARTIDAS.includes(c.codigo))
        .sort((a, b) => a.codigo.localeCompare(b.codigo))

    const horaActualizacion = formatHoraBolivia(ultimaActualizacion)

    const { hayConflicto, cajaQueCargo } = (() => {
        for (const c of [...chips, ...recargas]) {
            const cp = cargadoPorCaja?.[c.codigo]
            if (cp && cp !== caja.id) return { hayConflicto: true, cajaQueCargo: cp }
        }
        return { hayConflicto: false, cajaQueCargo: null }
    })()

    const bloqueado = loading

    const handleKeyDown = (e, orden) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const delta = e.key === 'ArrowDown' ? 1 : -1
            const nextInput = document.querySelector(`input[data-orden="${orden + delta}"]`)
            if (nextInput) { nextInput.focus(); nextInput.select() }
        }
    }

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
                        className="bg-white rounded-lg shadow-2xl w-full max-w-[95vw] max-h-[95vh] flex flex-col"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between px-3 py-2 border-b-2 border-slate-200">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">Stock Inicial — {caja.nombre}</h2>
                                <p className="text-xs text-slate-500">Cargá el stock inicial del mes. Se guarda automáticamente.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-100 border border-emerald-300 rounded-full px-2 py-0.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    Datos actualizados a las {horaActualizacion}
                                </span>
                                <button onClick={onClose} className="text-slate-500 hover:text-slate-900 text-2xl leading-none px-1 transition-colors">×</button>
                            </div>
                        </div>

                        {hayConflicto && (
                            <div className="px-3 py-2 bg-amber-50 border-b border-amber-300 flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                <span className="text-xs font-semibold text-amber-800">
                                    Chips y recargas ya fueron cargados por <strong>Caja {cajaQueCargo}</strong>. Podés editarlos si es necesario.
                                </span>
                            </div>
                        )}

                        <div className="overflow-auto flex-1 p-2">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">

                                <div className="bg-white border-2 border-slate-200 rounded-lg shadow-sm overflow-hidden">
                                    <div className="px-2 py-1 bg-gradient-to-r from-blue-700 to-indigo-800 text-white font-bold text-xs uppercase tracking-wide">
                                        Tarjetas (Stock Inicial)
                                    </div>
                                    <div className="overflow-auto max-h-[60vh]">
                                        <table className="w-full text-sm border-collapse">
                                            <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10">
                                                <tr>
                                                    <th className="px-2 py-1 text-center w-16 font-bold text-xs">CORTE</th>
                                                    <th className="px-2 py-1 text-left font-bold text-xs">NOMBRE</th>
                                                    <th className="px-2 py-1 text-center w-24 font-bold text-xs">STOCK</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {tarjetas.map((c, idx) => (
                                                    <tr key={c.codigo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                                        <td className="px-2 py-0.5 text-center font-mono font-bold text-slate-900">{c.corte || c.codigo}</td>
                                                        <td className="px-2 py-0.5 text-slate-700 text-xs">{c.nombre}</td>
                                                        <td className="px-2 py-0.5">
                                                            <input
                                                                type="number" min="0"
                                                                data-orden={idx}
                                                                disabled={bloqueado}
                                                                value={valoresTarjetas[c.codigo] ?? ''}
                                                                onChange={e => guardarTarjeta(c.codigo, e.target.value)}
                                                                onKeyDown={e => handleKeyDown(e, idx)}
                                                                className="w-full text-center border border-slate-300 rounded px-1 py-0.5 text-sm font-semibold focus:border-blue-500 focus:outline-none disabled:opacity-50"
                                                            />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <div className="bg-white border-2 border-slate-200 rounded-lg shadow-sm overflow-hidden">
                                        <div className="px-2 py-1 bg-gradient-to-r from-emerald-700 to-teal-800 text-white font-bold text-xs uppercase tracking-wide">
                                            Chips / SIMS (Compartido)
                                        </div>
                                        <table className="w-full text-sm border-collapse">
                                            <thead className="bg-slate-100 text-slate-700">
                                                <tr>
                                                    <th className="px-2 py-1 text-center w-16 font-bold text-xs">CÓD</th>
                                                    <th className="px-2 py-1 text-left font-bold text-xs">NOMBRE</th>
                                                    <th className="px-2 py-1 text-center w-24 font-bold text-xs">STOCK</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {chips.map((c, idx) => {
                                                    const orden = tarjetas.length + idx
                                                    return (
                                                        <tr key={c.codigo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                                            <td className="px-2 py-0.5 text-center font-mono font-bold text-slate-900">{c.codigo}</td>
                                                            <td className="px-2 py-0.5 text-slate-700 text-xs">{c.nombre}</td>
                                                            <td className="px-2 py-0.5">
                                                                <input
                                                                    type="number" min="0"
                                                                    data-orden={orden}
                                                                    disabled={bloqueado}
                                                                    value={valoresCompartidos[c.codigo] ?? ''}
                                                                    onChange={e => guardarCompartido(c.codigo, e.target.value)}
                                                                    onKeyDown={e => handleKeyDown(e, orden)}
                                                                    className="w-full text-center border border-slate-300 rounded px-1 py-0.5 text-sm font-semibold focus:border-emerald-500 focus:outline-none disabled:opacity-50"
                                                                />
                                                            </td>
                                                        </tr>
                                                    )
                                                })}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="bg-white border-2 border-slate-200 rounded-lg shadow-sm overflow-hidden">
                                        <div className="px-2 py-1 bg-gradient-to-r from-purple-700 to-fuchsia-800 text-white font-bold text-xs uppercase tracking-wide">
                                            Recargas (Compartido)
                                        </div>
                                        <table className="w-full text-sm border-collapse">
                                            <thead className="bg-slate-100 text-slate-700">
                                                <tr>
                                                    <th className="px-2 py-1 text-center w-16 font-bold text-xs">CÓD</th>
                                                    <th className="px-2 py-1 text-left font-bold text-xs">NOMBRE</th>
                                                    <th className="px-2 py-1 text-center w-24 font-bold text-xs">STOCK</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {recargas.map((c, idx) => {
                                                    const orden = tarjetas.length + chips.length + idx
                                                    return (
                                                        <tr key={c.codigo} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                                            <td className="px-2 py-0.5 text-center font-mono font-bold text-slate-900">{c.codigo}</td>
                                                            <td className="px-2 py-0.5 text-slate-700 text-xs">{c.nombre}</td>
                                                            <td className="px-2 py-0.5">
                                                                <input
                                                                    type="number" min="0"
                                                                    data-orden={orden}
                                                                    disabled={bloqueado}
                                                                    value={valoresCompartidos[c.codigo] ?? ''}
                                                                    onChange={e => guardarCompartido(c.codigo, e.target.value)}
                                                                    onKeyDown={e => handleKeyDown(e, orden)}
                                                                    className="w-full text-center border border-slate-300 rounded px-1 py-0.5 text-sm font-semibold focus:border-purple-500 focus:outline-none disabled:opacity-50"
                                                                />
                                                            </td>
                                                        </tr>
                                                    )
                                                })}
                                            </tbody>
                                        </table>
                                    </div>

                                    {recargasNoCompartidas.length > 0 && (
                                        <div className="bg-white border-2 border-amber-400 rounded-lg shadow-sm overflow-hidden">
                                            <div className="px-2 py-1 bg-gradient-to-r from-amber-600 to-orange-700 text-white font-bold text-xs uppercase tracking-wide">
                                                Recargas No Compartidas
                                            </div>
                                            <div className="px-2 py-1.5 text-xs text-slate-600">
                                                <p className="font-semibold text-amber-800 mb-1">
                                                    Estas recargas no tienen stock inicial. Su saldo se acumula por ventas.
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {recargasNoCompartidas.map(c => (
                                                        <span
                                                            key={c.codigo}
                                                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 border border-amber-300 rounded font-semibold text-amber-900"
                                                        >
                                                            <span className="font-mono">{c.codigo}</span>
                                                            <span className="text-amber-700 font-normal">{c.nombre}</span>
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                            </div>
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