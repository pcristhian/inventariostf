// src/hooks/useVentasTarjetas.js
'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'

const BLOQUES_POR_PAGINA = 20

export function useVentasTarjetas({ supabase, caja, fecha }) {
    const [filas, setFilas] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const cargar = useCallback(async () => {
        if (!caja?.id || !fecha) return
        setLoading(true)
        setError(null)
        const { data, error: err } = await supabase
            .from('ventas_tarjetas')
            .select('*')
            .eq('caja_id', caja.id)
            .eq('turno', caja.turno)
            .eq('fecha', fecha)
            .order('ticket_id')
            .order('orden_en_ticket')
        if (err) { setError(err.message); setFilas([]) }
        else { setFilas(data || []) }
        setLoading(false)
    }, [supabase, caja?.id, caja?.turno, fecha])

    useEffect(() => { cargar() }, [cargar])

    const { bloques, lineas } = useMemo(() => {
        const porTicket = new Map()
        for (const f of filas) {
            if (!porTicket.has(f.ticket_id)) porTicket.set(f.ticket_id, [])
            porTicket.get(f.ticket_id).push(f)
        }
        const bloquesArr = []
        const lineasObj = {}
        let numero = 1
        for (const [ticket_id, arr] of porTicket.entries()) {
            const ordenadas = arr.sort((a, b) => a.orden_en_ticket - b.orden_en_ticket)
            const cabecera = ordenadas.find(f => f.orden_en_ticket === 0) || ordenadas[0]
            bloquesArr.push({
                id: cabecera.id,
                ticket_id,
                numero_bloque: numero,
                total: ordenadas.reduce((s, l) => s + Number(l.total || 0), 0),
                pagado: cabecera.pagado,
                cambio: cabecera.cambio,
                vendido_a: cabecera.vendido_a,
                _virtual: false,
            })
            lineasObj[numero] = ordenadas
            numero++
        }
        while (bloquesArr.length < BLOQUES_POR_PAGINA) {
            const numeroVirtual = bloquesArr.length + 1
            bloquesArr.push({
                id: null,
                ticket_id: crypto.randomUUID(),
                numero_bloque: numeroVirtual,
                total: 0,
                pagado: null,
                cambio: null,
                vendido_a: null,
                _virtual: true,
            })
            lineasObj[numeroVirtual] = []
        }
        return { bloques: bloquesArr, lineas: lineasObj }
    }, [filas])

    return { bloques, lineas, loading, error, recargar: cargar }
}