// src/hooks/useVentasTarjetas.js
'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'

const BLOQUES_POR_PAGINA = 20

export function useVentasTarjetas({ supabase, caja, fecha }) {
    const [filas, setFilas] = useState([])
    const [bloquesVirtuales, setBloquesVirtuales] = useState(() =>
        Array.from({ length: BLOQUES_POR_PAGINA }, () => crypto.randomUUID())
    )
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
            .order('numero_bloque', { ascending: true, nullsFirst: false })
            .order('orden_en_ticket')
        if (err) { setError(err.message); setFilas([]) }
        else { setFilas(data || []) }
        setLoading(false)
    }, [supabase, caja?.id, caja?.turno, fecha])

    useEffect(() => { cargar() }, [cargar])

    useEffect(() => {
        setBloquesVirtuales(Array.from({ length: BLOQUES_POR_PAGINA }, () => crypto.randomUUID()))
    }, [caja?.id, caja?.turno, fecha])

    const generarMasBloques = useCallback((n = BLOQUES_POR_PAGINA) => {
        setBloquesVirtuales(prev => [
            ...prev,
            ...Array.from({ length: n }, () => crypto.randomUUID()),
        ])
    }, [])

    const { bloques, lineas } = useMemo(() => {
        const porTicket = new Map()
        for (const f of filas) {
            if (!porTicket.has(f.ticket_id)) porTicket.set(f.ticket_id, [])
            porTicket.get(f.ticket_id).push(f)
        }

        // Ordenar tickets por numero_bloque (nulls al final), luego por created_at
        const tickets = Array.from(porTicket.entries()).map(([ticket_id, arr]) => {
            const nb = arr.find(f => f.numero_bloque != null)?.numero_bloque ?? null
            const creado = Math.min(...arr.map(f => new Date(f.created_at).getTime()))
            return { ticket_id, arr, nb, creado }
        })
        tickets.sort((a, b) => {
            if (a.nb != null && b.nb != null) return a.nb - b.nb
            if (a.nb != null) return -1
            if (b.nb != null) return 1
            return a.creado - b.creado
        })

        const bloquesArr = []
        const lineasObj = {}
        let numero = 1
        let maxNb = 0

        for (const { ticket_id, arr, nb } of tickets) {
            const ordenadas = arr.sort((a, b) => a.orden_en_ticket - b.orden_en_ticket)
            const cabecera = ordenadas.find(f => f.orden_en_ticket === 0) || ordenadas[0]
            const numeroBloque = nb ?? numero
            if (numeroBloque > maxNb) maxNb = numeroBloque
            bloquesArr.push({
                id: cabecera.id,
                ticket_id,
                numero_bloque: numeroBloque,
                total: ordenadas.reduce((s, l) => s + Number(l.total || 0), 0),
                pagado: cabecera.pagado,
                cambio: cabecera.cambio,
                vendido_a: cabecera.vendido_a,
                _virtual: false,
            })
            // Rellenar por orden_en_ticket
            const lineasPorOrden = [null, null, null]
            for (const l of ordenadas) {
                if (l.orden_en_ticket >= 0 && l.orden_en_ticket < 3) {
                    lineasPorOrden[l.orden_en_ticket] = l
                }
            }
            lineasObj[numeroBloque] = lineasPorOrden
            numero++
        }

        // Virtuales: numerar desde maxNb+1
        let nbVirtual = maxNb + 1
        for (const ticket_id of bloquesVirtuales) {
            bloquesArr.push({
                id: null,
                ticket_id,
                numero_bloque: nbVirtual,
                total: 0,
                pagado: null,
                cambio: null,
                vendido_a: null,
                _virtual: true,
            })
            lineasObj[nbVirtual] = [null, null, null]
            nbVirtual++
        }

        return { bloques: bloquesArr, lineas: lineasObj }
    }, [filas, bloquesVirtuales])

    return { bloques, lineas, loading, error, recargar: cargar, generarMasBloques }
}