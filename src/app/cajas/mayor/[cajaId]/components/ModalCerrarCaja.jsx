'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDebounce } from '../hooks/useGuardado'

const ORDEN_TARJETAS = [
    'V10', 'V20', 'V30', 'V50',
    'P40', 'P100',
    'H10', 'H15', 'H30', 'H50', 'H100',
    'T10', 'T20', 'T30', 'T50', 'T100',
]

const ORDEN_CHIPS = ['CHV', 'CHT', 'CHE', 'CHRE', 'CHRT']

const RECARGAS_NO_COMPARTIDAS = ['REM', 'RVM']

function TablaStock({ filas, aumentos1, aumentos2, guardarAumento1, guardarAumento2, totalBs, titulo, colorHeader, mostrarCorte, ordenBase, disabled, handleKeyDown, compacta }) {
    return (
        <div className="bg-surface border-2 border-border rounded-lg shadow-sm overflow-hidden w-fit">
            <div className={`px-2 py-1 ${colorHeader} text-white font-bold text-xs uppercase tracking-wide`}>
                {titulo}
            </div>
            <div className="overflow-auto">
                <table className="text-sm border-collapse table-auto w-auto">
                    <thead className="bg-background sticky top-0 z-10">
                        <tr>
                            <th className={`px-1 py-1 text-center ${compacta ? 'w-14 min-w-14' : 'w-16 min-w-16'} font-bold text-xs bg-blue-100 text-blue-900 border-b-2 border-blue-400`}>AUM 1</th>
                            <th className={`px-1 py-1 text-center ${compacta ? 'w-14 min-w-14' : 'w-16 min-w-16'} font-bold text-xs bg-rose-100 text-rose-900 border-b-2 border-rose-400`}>AUM 2</th>
                            <th className="px-1 py-1 text-center w-14 min-w-14 font-bold text-xs bg-slate-200 text-slate-800 border-b-2 border-slate-400">INICIAL</th>
                            <th className={`px-1 py-1 text-center ${compacta ? 'w-12 min-w-12' : 'w-16 min-w-16'} font-bold text-xs bg-indigo-100 text-indigo-900 border-b-2 border-indigo-400`}>
                                {mostrarCorte ? 'CORTE' : 'CÓD'}
                            </th>
                            <th className="px-1 py-1 text-center w-14 min-w-14 font-bold text-xs bg-emerald-100 text-emerald-900 border-b-2 border-emerald-400">FINAL</th>
                            <th className="px-1 py-1 text-center w-14 min-w-14 font-bold text-xs bg-amber-100 text-amber-900 border-b-2 border-amber-400">VENTAS</th>
                            <th className="px-1 py-1 text-center w-24 min-w-24 font-bold text-xs bg-teal-100 text-teal-900 border-b-2 border-teal-400">IMPORTE</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filas.map((f, idx) => {
                            const orden1 = ordenBase + idx
                            const orden2 = 10000 + ordenBase + idx
                            return (
                                <tr key={f.codigo} className={idx % 2 === 0 ? 'bg-surface' : 'bg-background'}>
                                    <td className="px-1 py-0.5 bg-blue-50/40">
                                        <input
                                            type="number" step="0.01"
                                            data-orden={orden1}
                                            disabled={disabled}
                                            value={aumentos1[f.codigo] || ''}
                                            onChange={e => guardarAumento1(f.codigo, e.target.value)}
                                            onKeyDown={e => handleKeyDown(e, orden1)}
                                            className="w-14 text-center font-mono tabular-nums border-2 border-blue-300 rounded px-0.5 py-0 text-sm text-blue-900 placeholder-blue-400 focus:border-blue-600 focus:outline-none disabled:opacity-50"
                                            placeholder="0"
                                        />
                                    </td>
                                    <td className="px-1 py-0.5 bg-rose-50/40">
                                        <input
                                            type="number" step="0.01"
                                            data-orden={orden2}
                                            disabled={disabled}
                                            value={aumentos2[f.codigo] || ''}
                                            onChange={e => guardarAumento2(f.codigo, e.target.value)}
                                            onKeyDown={e => handleKeyDown(e, orden2)}
                                            className="w-14 text-center font-mono tabular-nums border-2 border-rose-300 rounded px-0.5 py-0 text-sm text-rose-900 placeholder-rose-400 focus:border-rose-600 focus:outline-none disabled:opacity-50"
                                            placeholder="0"
                                        />
                                    </td>
                                    <td className="px-1 py-0.5 text-center font-mono tabular-nums text-slate-800 whitespace-nowrap bg-slate-100/60">{f.inicial}</td>
                                    <td className="px-1 py-0.5 text-center font-mono font-bold text-indigo-900 whitespace-nowrap bg-indigo-50/40">
                                        {mostrarCorte ? (f.corte || f.codigo) : f.codigo}
                                    </td>
                                    <td className={`px-1 py-0.5 text-center font-mono tabular-nums whitespace-nowrap bg-emerald-50/40 ${f.saldoFinal < 0 ? 'text-red-700 font-bold' : 'text-emerald-900'}`}>{f.saldoFinal}</td>
                                    <td className="px-1 py-0.5 text-center font-mono tabular-nums text-amber-900 whitespace-nowrap bg-amber-50/40">{f.vendidos}</td>
                                    <td className="px-1 py-0.5 text-center font-mono tabular-nums text-teal-900 font-semibold whitespace-nowrap bg-teal-50/40">
                                        {f.importe > 0 ? `Bs. ${f.importe.toLocaleString('es-BO', { minimumFractionDigits: 2 })}` : '—'}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                    <tfoot className="bg-amber-100 border-t-2 border-amber-500">
                        <tr>
                            <td colSpan={6} className="px-1 py-1 text-right font-bold text-amber-900 text-sm">TOTAL Bs.:</td>
                            <td className="px-1 py-1 text-center font-mono tabular-nums text-amber-900 font-bold text-sm whitespace-nowrap">
                                Bs. {totalBs.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    )
}

export default function ModalCerrarCaja({
    open, onClose, caja, fecha, catalogo, stockInicial,
    aumentos1: aum1Prop, aumentos2: aum2Prop,
    ventas, importes, supabase, onSaved, recargar, ultimaActualizacion, loading
}) {
    const [aumentos1, setAumentos1] = useState({})
    const [aumentos2, setAumentos2] = useState({})
    const { debounce } = useDebounce()
    const fechaRef = useRef(fecha)
    const prevOpenRef = useRef(false)

    useEffect(() => {
        if (open && !prevOpenRef.current) {
            setAumentos1({ ...aum1Prop })
            setAumentos2({ ...aum2Prop })
            fechaRef.current = fecha
        }
        prevOpenRef.current = open
    }, [open])

    useEffect(() => {
        if (open && !loading) {
            setAumentos1({ ...aum1Prop })
            setAumentos2({ ...aum2Prop })
        }
    }, [loading, open])

    const guardarAumento = (codigo, valor, slot) => {
        const setter = slot === 1 ? setAumentos1 : setAumentos2
        setter(prev => ({ ...prev, [codigo]: valor }))
        debounce(`aumento-${slot}-${codigo}`, async () => {
            const a1 = parseFloat(slot === 1 ? valor : (aumentos1[codigo] ?? 0)) || 0
            const a2 = parseFloat(slot === 2 ? valor : (aumentos2[codigo] ?? 0)) || 0
            if (a1 === 0 && a2 === 0) {
                const { error } = await supabase
                    .from('entradas_stock_dia')
                    .delete()
                    .eq('caja_id', caja.id).eq('codigo', codigo).eq('fecha', fecha)
                if (error) console.error('Error borrando aumento:', error.message)
            } else {
                const { error } = await supabase
                    .from('entradas_stock_dia')
                    .upsert(
                        { caja_id: caja.id, codigo, fecha, cantidad: a1, cantidad_2: a2 },
                        { onConflict: 'caja_id,codigo,fecha' }
                    )
                if (error) console.error('Error aumento:', error.message)
            }
        })
    }

    const { tarjetas, chips, recargas, recargasNoCompartidas } = useMemo(() => {
        const tarjetas = [], chips = [], recargas = [], recargasNoCompartidas = []
        catalogo.forEach(c => {
            const inicial = Number(stockInicial[c.codigo] || 0)
            const a1 = Number(aumentos1[c.codigo] || 0)
            const a2 = Number(aumentos2[c.codigo] || 0)
            const aumento = a1 + a2
            const vendidos = Number(ventas[c.codigo] || 0)
            const importe = Number(importes?.[c.codigo] || 0)
            const saldoFinal = c.tipo === 'recarga'
                ? inicial + aumento - importe
                : inicial + aumento - vendidos
            const fila = { ...c, inicial, aumento, vendidos, saldoFinal, importe }
            if (c.tipo === 'chip') chips.push(fila)
            else if (c.tipo === 'recarga') {
                if (RECARGAS_NO_COMPARTIDAS.includes(c.codigo)) recargasNoCompartidas.push(fila)
                else recargas.push(fila)
            }
            else tarjetas.push(fila)
        })
        tarjetas.sort((a, b) => {
            const ia = ORDEN_TARJETAS.indexOf(a.corte)
            const ib = ORDEN_TARJETAS.indexOf(b.corte)
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
        })
        chips.sort((a, b) => {
            const ia = ORDEN_CHIPS.indexOf(a.codigo)
            const ib = ORDEN_CHIPS.indexOf(b.codigo)
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
        })
        return { tarjetas, chips, recargas, recargasNoCompartidas }
    }, [catalogo, stockInicial, aumentos1, aumentos2, ventas, importes])

    const totalTarjetas = tarjetas.reduce((s, f) => s + f.importe, 0)
    const totalChips = chips.reduce((s, f) => s + f.importe, 0)
    const totalRecargas = recargas.reduce((s, f) => s + f.importe, 0)
    const totalGeneral = totalTarjetas + totalChips + totalRecargas + recargasNoCompartidas.reduce((s, f) => s + f.importe, 0)

    const ordenTarjetas = 0
    const ordenChips = tarjetas.length
    const ordenRecargas = tarjetas.length + chips.length

    const handleKeyDown = (e, orden) => {
        if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        const delta = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
        let nextOrden = orden

        if (delta !== 0) {
            nextOrden = orden + delta
        } else {
            const esSegundo = orden >= 10000
            const base = esSegundo ? orden - 10000 : orden
            nextOrden = e.key === 'ArrowRight'
                ? (esSegundo ? orden : 10000 + base)
                : (esSegundo ? base : orden)
        }

        const nextInput = document.querySelector(`input[data-orden="${nextOrden}"]`)
        if (nextInput) { nextInput.focus(); nextInput.select() }
    }

    const bloqueado = loading

    const totalesRecargas = [
        { label: 'REM', valor: recargasNoCompartidas.find(f => f.codigo === 'REM')?.importe || 0 },
        { label: 'RVM', valor: recargasNoCompartidas.find(f => f.codigo === 'RVM')?.importe || 0 },
        { label: 'SINTESIS', valor: recargas.find(f => f.codigo === 'SIN')?.importe || 0 },
        { label: 'VIVA ATLAS', valor: recargas.find(f => f.codigo === 'VA')?.importe || 0 },
        { label: 'TIGO MONEY', valor: recargas.find(f => f.codigo === 'TM')?.importe || 0 },
    ]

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
                        className="bg-surface rounded-lg shadow-2xl w-auto max-w-[95vw] max-h-[95vh] flex flex-col relative"
                        onClick={e => e.stopPropagation()}
                    >
                        {loading && (
                            <div className="absolute inset-0 bg-surface/80 z-20 flex items-center justify-center rounded-lg">
                                <div className="flex flex-col items-center gap-2">
                                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                                    <span className="text-sm font-semibold text-ink">Cargando datos...</span>
                                </div>
                            </div>
                        )}

                        <div className="flex items-center justify-between px-3 py-2 border-b-2 border-border">
                            <div>
                                <h2 className="text-lg font-bold text-ink">Cerrar Caja — {caja.nombre}</h2>
                                <p className="text-xs text-slate-700">Fecha: {fecha} · Los aumentos se guardan automáticamente.</p>
                            </div>
                            <button onClick={onClose} className="text-slate-700 hover:text-ink text-2xl leading-none px-1 transition-colors">×</button>
                        </div>

                        <div className="overflow-auto flex-1 p-1.5">
                            <div className="flex flex-col lg:flex-row gap-1.5 items-start">

                                {/* IZQUIERDA: Tarjetas */}
                                <div>
                                    <TablaStock
                                        filas={tarjetas}
                                        aumentos1={aumentos1}
                                        aumentos2={aumentos2}
                                        guardarAumento1={(codigo, valor) => guardarAumento(codigo, valor, 1)}
                                        guardarAumento2={(codigo, valor) => guardarAumento(codigo, valor, 2)}
                                        totalBs={totalTarjetas}
                                        titulo="Cierre de Tarjetas"
                                        colorHeader="bg-primary"
                                        mostrarCorte={true}
                                        ordenBase={ordenTarjetas}
                                        disabled={bloqueado}
                                        handleKeyDown={handleKeyDown}
                                    />
                                </div>

                                {/* DERECHA: Chips, Recargas, Totales */}
                                <div className="flex flex-col gap-1.5">
                                    <TablaStock
                                        filas={chips}
                                        aumentos1={aumentos1}
                                        aumentos2={aumentos2}
                                        guardarAumento1={(codigo, valor) => guardarAumento(codigo, valor, 1)}
                                        guardarAumento2={(codigo, valor) => guardarAumento(codigo, valor, 2)}
                                        totalBs={totalChips}
                                        titulo="Chips / SIMS"
                                        colorHeader="bg-success"
                                        mostrarCorte={false}
                                        ordenBase={ordenChips}
                                        disabled={bloqueado}
                                        handleKeyDown={handleKeyDown}
                                        compacta={true}
                                    />

                                    <div className="bg-surface border-2 border-border rounded-lg shadow-sm overflow-hidden w-fit">
                                        <div className="px-2 py-1 bg-accent text-white font-bold text-xs uppercase tracking-wide">
                                            Saldos de Recargas (Compartidas)
                                        </div>
                                        <div className="p-1.5">
                                            <table className="text-sm border-collapse table-auto w-auto">
                                                <thead className="bg-background">
                                                    <tr>
                                                        <th className="px-1 py-1 text-center w-14 min-w-14 font-bold text-xs bg-blue-100 text-blue-900 border-b-2 border-blue-400">AUM 1</th>
                                                        <th className="px-1 py-1 text-center w-14 min-w-14 font-bold text-xs bg-rose-100 text-rose-900 border-b-2 border-rose-400">AUM 2</th>
                                                        <th className="px-1 py-1 text-center w-14 min-w-14 font-bold text-xs bg-slate-200 text-slate-800 border-b-2 border-slate-400">INICIAL</th>
                                                        <th className="px-1 py-1 text-center w-12 min-w-12 font-bold text-xs bg-indigo-100 text-indigo-900 border-b-2 border-indigo-400">CÓD</th>
                                                        <th className="px-1 py-1 text-center w-14 min-w-14 font-bold text-xs bg-emerald-100 text-emerald-900 border-b-2 border-emerald-400">FINAL</th>
                                                        <th className="px-1 py-1 text-center w-14 min-w-14 font-bold text-xs bg-amber-100 text-amber-900 border-b-2 border-amber-400">VENTAS</th>
                                                        <th className="px-1 py-1 text-center w-24 min-w-24 font-bold text-xs bg-teal-100 text-teal-900 border-b-2 border-teal-400">IMPORTE</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {recargas.map((f, idx) => {
                                                        const orden1 = ordenRecargas + idx
                                                        const orden2 = 10000 + ordenRecargas + idx
                                                        return (
                                                            <tr key={f.codigo} className={idx % 2 === 0 ? 'bg-surface' : 'bg-background'}>
                                                                <td className="px-1 py-0.5 bg-blue-50/40">
                                                                    <input
                                                                        type="number" step="0.01"
                                                                        data-orden={orden1}
                                                                        disabled={bloqueado}
                                                                        value={aumentos1[f.codigo] || ''}
                                                                        onChange={e => guardarAumento(f.codigo, e.target.value, 1)}
                                                                        onKeyDown={e => handleKeyDown(e, orden1)}
                                                                        className="w-14 text-center font-mono tabular-nums border-2 border-blue-300 rounded px-0.5 py-0 text-sm text-blue-900 placeholder-blue-400 focus:border-blue-600 focus:outline-none disabled:opacity-50"
                                                                        placeholder="0"
                                                                    />
                                                                </td>
                                                                <td className="px-1 py-0.5 bg-rose-50/40">
                                                                    <input
                                                                        type="number" step="0.01"
                                                                        data-orden={orden2}
                                                                        disabled={bloqueado}
                                                                        value={aumentos2[f.codigo] || ''}
                                                                        onChange={e => guardarAumento(f.codigo, e.target.value, 2)}
                                                                        onKeyDown={e => handleKeyDown(e, orden2)}
                                                                        className="w-14 text-center font-mono tabular-nums border-2 border-rose-300 rounded px-0.5 py-0 text-sm text-rose-900 placeholder-rose-400 focus:border-rose-600 focus:outline-none disabled:opacity-50"
                                                                        placeholder="0"
                                                                    />
                                                                </td>
                                                                <td className="px-1 py-0.5 text-center font-mono tabular-nums text-slate-800 whitespace-nowrap bg-slate-100/60">{f.inicial}</td>
                                                                <td className="px-1 py-0.5 text-center font-mono font-bold text-indigo-900 whitespace-nowrap bg-indigo-50/40">{f.codigo}</td>
                                                                <td className={`px-1 py-0.5 text-center font-mono tabular-nums whitespace-nowrap bg-emerald-50/40 ${f.saldoFinal < 0 ? 'text-red-700 font-bold' : 'text-emerald-900'}`}>{f.saldoFinal}</td>
                                                                <td className="px-1 py-0.5 text-center font-mono tabular-nums text-amber-900 whitespace-nowrap bg-amber-50/40">{f.vendidos}</td>
                                                                <td className="px-1 py-0.5 text-center font-mono tabular-nums text-teal-900 font-semibold whitespace-nowrap bg-teal-50/40">
                                                                    {f.importe > 0 ? `Bs. ${f.importe.toLocaleString('es-BO', { minimumFractionDigits: 2 })}` : '—'}
                                                                </td>
                                                            </tr>
                                                        )
                                                    })}
                                                </tbody>
                                                <tfoot className="bg-amber-100 border-t-2 border-amber-500">
                                                    <tr>
                                                        <td colSpan={6} className="px-1 py-1 text-right font-bold text-amber-900 text-sm">TOTAL Bs.:</td>
                                                        <td className="px-1 py-1 text-center font-mono tabular-nums text-amber-900 font-bold text-sm whitespace-nowrap">
                                                            Bs. {totalRecargas.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                                                        </td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>
                                    </div>

                                    <div className="bg-surface border-2 border-border rounded-lg shadow-sm overflow-hidden w-fit">
                                        <div className="px-2 py-1 bg-warning text-white font-bold text-xs uppercase tracking-wide">
                                            Totales
                                        </div>
                                        <div className="px-2 py-1 space-y-1">
                                            <div className="flex justify-between items-center gap-4 text-sm">
                                                <span className="text-indigo-900 font-semibold">TARJETAS</span>
                                                <span className="font-mono tabular-nums text-indigo-700 whitespace-nowrap">Bs. {totalTarjetas.toLocaleString('es-BO', { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            <div className="flex justify-between items-center gap-4 text-sm">
                                                <span className="text-emerald-900 font-semibold">CHIPS</span>
                                                <span className="font-mono tabular-nums text-emerald-700 whitespace-nowrap">Bs. {totalChips.toLocaleString('es-BO', { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            {totalesRecargas.map(r => (
                                                <div key={r.label} className="flex justify-between items-center gap-4 text-sm">
                                                    <span className="text-amber-900 font-semibold">{r.label}</span>
                                                    <span className="font-mono tabular-nums text-amber-700 whitespace-nowrap">Bs. {r.valor.toLocaleString('es-BO', { minimumFractionDigits: 2 })}</span>
                                                </div>
                                            ))}
                                            <div className="border-t border-border pt-1 flex justify-between items-center gap-4">
                                                <span className="text-ink font-bold text-sm">TOTAL</span>
                                                <span className="font-mono tabular-nums text-warning-dark text-base whitespace-nowrap">Bs. {totalGeneral.toLocaleString('es-BO', { minimumFractionDigits: 2 })}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>

                        <div className="px-3 py-1.5 border-t-2 border-border flex justify-end">
                            <button
                                onClick={onClose}
                                className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-primary text-white font-semibold text-sm shadow-sm hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 active:bg-primary-dark transition-colors duration-150"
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