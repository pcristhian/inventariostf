'use client'

import { useState, useEffect, useRef, memo } from 'react'

const LINEAS_POR_BLOQUE = 3

function mapearLinea(existente, idx, catalogo) {
    const cat = existente?.codigo ? catalogo?.find(c => c.codigo === existente.codigo) : null
    return {
        id: existente?.id || null,
        codigo: existente?.codigo || '',
        unidades: existente?.unidades ?? '',
        precio_unitario: existente?.precio_unitario ?? '',
        total: existente?.total || 0,
        orden: idx,
    }
}

function Bloque({
    bloque, lineas, catalogo, sync, colorIdx, disabled,
    colorTotal, onDragStartTotal, onDropTotal, onClickTotal,
    onTotalChange,
}) {
    const [pagado, setPagado] = useState(bloque.pagado ?? '')
    const [vendidoA, setVendidoA] = useState(bloque.vendido_a ?? '')
    const [dragOver, setDragOver] = useState(false)
    const [localLineas, setLocalLineas] = useState(() => {
        const inicial = []
        const arr = lineas || []
        for (let i = 0; i < LINEAS_POR_BLOQUE; i++) inicial.push(mapearLinea(arr[i], i, catalogo))
        return inicial
    })
    const lineasLenRef = useRef((lineas || []).length)
    const ticketIdRef = useRef(bloque.ticket_id)
    ticketIdRef.current = bloque.ticket_id

    // ⬇️ totalBloque ANTES de los useEffect que lo usan
    const totalBloque = localLineas.reduce((s, l) => s + Number(l.total || 0), 0)

    useEffect(() => {
        const len = (lineas || []).length
        if (lineasLenRef.current !== len) {
            lineasLenRef.current = len
            const inicial = []
            for (let i = 0; i < LINEAS_POR_BLOQUE; i++) inicial.push(mapearLinea(lineas?.[i], i, catalogo))
            setLocalLineas(inicial)
        }
    }, [lineas, catalogo])

    useEffect(() => {
        onTotalChange?.(bloque.numero_bloque, totalBloque)
    }, [totalBloque, bloque.numero_bloque, onTotalChange])

    useEffect(() => {
        setPagado(bloque.pagado ?? '')
        setVendidoA(bloque.vendido_a ?? '')
    }, [bloque.id, bloque.pagado, bloque.vendido_a])

    const actualizarLinea = (idx, campo, valor) => {
        const nuevas = [...localLineas]
        nuevas[idx] = { ...nuevas[idx], [campo]: valor }

        if (campo === 'codigo') {
            const codigoUpper = valor.toUpperCase().trim()
            nuevas[idx].codigo = codigoUpper
            const cat = catalogo?.find(c => c.codigo === codigoUpper)
            nuevas[idx].precio_unitario = cat ? cat.precio_unitario : ''
        }

        const catActual = catalogo?.find(c => c.codigo === nuevas[idx].codigo)
        const unidades = parseInt(nuevas[idx].unidades) || 0
        const precio = parseFloat(nuevas[idx].precio_unitario) || 0
        nuevas[idx].total = unidades * precio

        setLocalLineas(nuevas)

        const lineaVacia = !catActual || unidades === 0
        if (lineaVacia) {
            const hayOtrasLineas = localLineas.some((l, i) => i !== idx && l.codigo && (parseInt(l.unidades) || 0) > 0)
            sync.borrar(ticketIdRef.current, idx, bloque.numero_bloque, {
                esCabecera: idx === 0,
                hayOtrasLineas,
            })
        } else {
            sync.encolar(ticketIdRef.current, idx, {
                codigo: nuevas[idx].codigo,
                unidades,
                precio_unitario: precio,
                total: unidades * precio,
            }, bloque.numero_bloque)
        }
    }

    const guardarPagado = (valor) => {
        setPagado(valor)
        const pagadoNum = valor === '' ? null : parseFloat(valor)
        const cambio = pagadoNum !== null ? pagadoNum - totalBloque : null
        sync.encolar(ticketIdRef.current, 0, { pagado: pagadoNum, cambio }, bloque.numero_bloque)
    }

    const guardarVendidoA = (valor) => {
        setVendidoA(valor)
        sync.encolar(ticketIdRef.current, 0, { vendido_a: valor || null }, bloque.numero_bloque)
    }

    const cambio = pagado !== '' ? Number(pagado) - totalBloque : null
    const bgColor = colorIdx === 0 ? 'bg-white' : 'bg-violet-200'
    const borderLeft = colorIdx === 0 ? 'border-l-4 border-l-blue-600' : 'border-l-4 border-l-orange-500'
    const badgeTextColor = colorIdx === 0 ? 'text-blue-700' : 'text-orange-700'
    const bloqueado = disabled

    const handleKeyDown = (e, idx) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            const nextIdx = idx + 1
            if (nextIdx < LINEAS_POR_BLOQUE) {
                document.getElementById(`cod-${bloque.numero_bloque}-${nextIdx}`)?.focus()
            } else {
                document.getElementById(`pagado-${bloque.numero_bloque}`)?.focus()
            }
        }
    }

    const handleArrowKey = (e, campo, idx) => {
        const arrows = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']
        if (!arrows.includes(e.key)) return
        e.preventDefault()
        const colActual = campo === 'cod' ? 0 : 1
        let nextCol = colActual, nextIdx = idx, nextBloque = bloque.numero_bloque
        if (e.key === 'ArrowDown') { nextIdx = idx + 1; if (nextIdx >= LINEAS_POR_BLOQUE) { nextBloque++; nextIdx = 0 } }
        else if (e.key === 'ArrowUp') { nextIdx = idx - 1; if (nextIdx < 0) { nextBloque--; nextIdx = LINEAS_POR_BLOQUE - 1 } }
        else if (e.key === 'ArrowRight') nextCol = colActual + 1
        else if (e.key === 'ArrowLeft') nextCol = colActual - 1
        if (nextCol < 0 || nextCol > 1) return
        const target = document.getElementById(`${nextCol === 0 ? 'cod' : 'unid'}-${nextBloque}-${nextIdx}`)
        if (target) { target.focus(); target.select() }
    }

    const colorClassTotal =
        colorTotal === 'azul' ? 'bg-blue-200 border-blue-600 ring-2 ring-blue-500'
            : colorTotal === 'rojo' ? 'bg-red-200 border-red-600 ring-2 ring-red-500'
                : 'bg-amber-100 border-slate-300'

    const colorTextoTotal =
        colorTotal === 'azul' ? 'text-blue-900'
            : colorTotal === 'rojo' ? 'text-red-900'
                : 'text-amber-900'

    const onDragStart = (e) => {
        if (disabled) { e.preventDefault(); return }
        e.dataTransfer.setData('text/plain', JSON.stringify({ numero_bloque: bloque.numero_bloque, total: totalBloque }))
        e.dataTransfer.effectAllowed = 'move'
        onDragStartTotal?.(bloque.numero_bloque)
    }
    const onDragOver = (e) => { if (disabled) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDragOver(true) }
    const onDragLeave = () => setDragOver(false)
    const onDrop = (e) => {
        e.preventDefault(); setDragOver(false)
        if (disabled) return
        try {
            const raw = e.dataTransfer.getData('text/plain')
            if (!raw) return
            const origen = JSON.parse(raw)
            if (origen.numero_bloque === bloque.numero_bloque) return
            onDropTotal?.(origen.numero_bloque, bloque.numero_bloque)
        } catch (err) { console.error('Drop total:', err) }
    }

    return (
        <>
            {localLineas.map((linea, idx) => {
                const tarjeta = catalogo?.find(c => c.codigo === linea.codigo)
                const codigoValido = linea.codigo && tarjeta
                return (
                    <tr key={idx} className={`${bgColor} ${borderLeft} border-b border-slate-300 transition-colors`}>
                        {idx === 0 && (
                            <td rowSpan={LINEAS_POR_BLOQUE} className={`px-2 py-1 text-center align-middle ${bgColor}`}>
                                <span className={`text-2xl font-bold font-mono ${badgeTextColor}`}>{bloque.numero_bloque}</span>
                            </td>
                        )}
                        <td className="px-2 py-0.5">
                            <input
                                id={`cod-${bloque.numero_bloque}-${idx}`}
                                type="text"
                                value={linea.codigo}
                                disabled={bloqueado}
                                onChange={(e) => actualizarLinea(idx, 'codigo', e.target.value)}
                                onKeyDown={(e) => { handleKeyDown(e, idx); handleArrowKey(e, 'cod', idx) }}
                                title={linea.codigo && !codigoValido ? 'Código no válido' : ''}
                                className={`w-full border-2 rounded px-1 py-0.5 text-sm font-mono uppercase text-center font-semibold transition-colors disabled:opacity-50 ${linea.codigo && !codigoValido
                                    ? 'border-red-500 bg-red-50 text-red-700'
                                    : 'border-slate-300 focus:border-blue-500 focus:outline-none bg-white'}`}
                            />
                        </td>
                        <td className="px-2 py-0.5">
                            <input
                                id={`unid-${bloque.numero_bloque}-${idx}`}
                                type="number" min="0" step="1"
                                value={linea.unidades}
                                disabled={bloqueado}
                                onChange={(e) => actualizarLinea(idx, 'unidades', e.target.value)}
                                onKeyDown={(e) => { handleKeyDown(e, idx); handleArrowKey(e, 'unid', idx) }}
                                className="w-full text-center border-2 border-slate-300 rounded px-1 py-0.5 text-sm font-semibold focus:border-blue-500 focus:outline-none bg-white disabled:opacity-50"
                            />
                        </td>
                        <td className="px-2 py-0.5 text-center text-slate-700 text-sm font-semibold font-mono">
                            {linea.precio_unitario ? Number(linea.precio_unitario).toFixed(2) : ''}
                        </td>
                        <td className="px-2 py-0.5 text-center font-bold text-slate-900 text-base">
                            {linea.total > 0 ? Number(linea.total).toFixed(2) : ''}
                        </td>
                        <td className="px-2 py-0.5 text-center text-sm text-slate-800 font-semibold">
                            {tarjeta?.nombre || ''}
                        </td>
                        {idx === 0 && (
                            <>
                                <td
                                    rowSpan={LINEAS_POR_BLOQUE}
                                    draggable={!disabled}
                                    onDragStart={onDragStart}
                                    onDragOver={onDragOver}
                                    onDragLeave={onDragLeave}
                                    onDrop={onDrop}
                                    onClick={() => colorTotal && onClickTotal?.(bloque.numero_bloque)}
                                    className={`px-2 py-1 text-center align-middle border-l-2 transition-all ${colorClassTotal} ${dragOver ? 'ring-4 ring-yellow-400 scale-[1.02]' : ''} ${colorTotal ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
                                    title={colorTotal ? 'Clic para abrir detalle del grupo' : 'Arrastrá esta celda sobre otra para agrupar'}
                                >
                                    <span className={`text-2xl font-bold block ${colorTextoTotal}`}>
                                        {totalBloque > 0 ? `Bs. ${totalBloque.toLocaleString('es-BO', { minimumFractionDigits: 2 })}` : '—'}
                                    </span>
                                    {colorTotal && (
                                        <span className={`text-[10px] font-bold uppercase tracking-wide ${colorTextoTotal}`}>{colorTotal}</span>
                                    )}
                                </td>
                                <td rowSpan={LINEAS_POR_BLOQUE} className="p-1 align-middle border-l-2 border-slate-300 bg-emerald-50">
                                    <div className="relative">
                                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-emerald-700 font-bold text-sm pointer-events-none">Bs.</span>
                                        <input
                                            id={`pagado-${bloque.numero_bloque}`}
                                            type="number" step="0.01"
                                            value={pagado}
                                            disabled={bloqueado}
                                            onChange={(e) => guardarPagado(e.target.value)}
                                            onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') e.preventDefault() }}
                                            className="w-full h-full min-h-[4.5rem] text-center border-2 border-emerald-400 rounded-md text-2xl font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-600 bg-white px-2 pl-10 shadow-sm hover:border-emerald-500 transition-colors disabled:opacity-50"
                                            placeholder="0.00"
                                        />
                                    </div>
                                </td>
                                <td rowSpan={LINEAS_POR_BLOQUE} className="px-2 py-1 text-center align-middle">
                                    {cambio !== null && totalBloque > 0 && (
                                        <span className={`text-2xl font-bold ${cambio < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                                            {cambio < 0 ? '-' : ''}Bs. {Math.abs(cambio).toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                                        </span>
                                    )}
                                </td>
                                <td rowSpan={LINEAS_POR_BLOQUE} className="p-0 align-middle border-l-2 border-slate-300">
                                    <input
                                        type="text"
                                        value={vendidoA}
                                        disabled={bloqueado}
                                        onChange={(e) => guardarVendidoA(e.target.value)}
                                        className="w-full h-full min-h-[5rem] border-0 text-sm font-semibold text-center focus:outline-none focus:ring-2 focus:ring-blue-500 bg-transparent px-2 disabled:opacity-50"
                                        placeholder="Cliente"
                                    />
                                </td>
                            </>
                        )}
                    </tr>
                )
            })}
        </>
    )
}

export default memo(Bloque, (prev, next) => (
    prev.bloque.numero_bloque === next.bloque.numero_bloque &&
    prev.bloque.total === next.bloque.total &&
    prev.bloque.pagado === next.bloque.pagado &&
    prev.bloque.vendido_a === next.bloque.vendido_a &&
    prev.bloque.ticket_id === next.bloque.ticket_id &&
    (prev.lineas || []).length === (next.lineas || []).length &&
    prev.catalogo?.length === next.catalogo?.length &&
    prev.colorIdx === next.colorIdx &&
    prev.disabled === next.disabled &&
    prev.colorTotal === next.colorTotal
))