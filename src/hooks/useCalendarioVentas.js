// src/hooks/useCalendarioVentas.js
'use client'

import { useState, useEffect, useCallback } from 'react'

export function useCalendarioVentas({ supabase, caja, anio, mes }) {
    const [diasConVentas, setDiasConVentas] = useState(new Set())
    const [diasConAumentos, setDiasConAumentos] = useState(new Set())
    const [loading, setLoading] = useState(false)

    const cargar = useCallback(async () => {
        if (!caja?.id || !anio || !mes) return
        setLoading(true)
        const inicio = `${anio}-${String(mes).padStart(2, '0')}-01`
        const fin = mes === 12 ? `${anio + 1}-01-01` : `${anio}-${String(mes + 1).padStart(2, '0')}-01`

        const [rVentas, rAumentos] = await Promise.all([
            supabase.from('ventas_tarjetas').select('fecha')
                .eq('caja_id', caja.id).gte('fecha', inicio).lt('fecha', fin),
            supabase.from('movimientos_stock_tarjetas').select('fecha')
                .eq('caja_id', caja.id).eq('motivo', 'aumento')
                .gte('fecha', inicio).lt('fecha', fin),
        ])

        setDiasConVentas(new Set((rVentas.data || []).map(d => d.fecha)))
        setDiasConAumentos(new Set((rAumentos.data || []).map(d => d.fecha)))
        setLoading(false)
    }, [supabase, caja?.id, anio, mes])

    useEffect(() => { cargar() }, [cargar])

    return { diasConVentas, diasConAumentos, loading, recargar: cargar }
}