// src/hooks/useCatalogo.js
'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

// Orden manual: primero por marca (VIVA, ENTEL, TIGO),
// y dentro de cada marca por denominación (10, 20, 30, 50, 100).
// VIVA: V1, V2, V3, V5, P4, P1
// ENTEL: H1, H2, H3, H5, HX
// TIGO: T1, T2, T3, T5, TX
const ORDEN_CODIGOS = [
    'V1', 'V2', 'V3', 'V5', 'P4', 'P1',
    'H1', 'H2', 'H3', 'H5', 'HX',
    'T1', 'T2', 'T3', 'T5', 'TX',
]

export function useCatalogo() {
    const supabase = createClient()
    const [catalogo, setCatalogo] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const cargar = useCallback(async () => {
        setLoading(true)
        setError(null)
        const { data, error: err } = await supabase
            .from('catalogo_tarjetas')
            .select('*')
            .eq('activo', true)

        if (err) {
            setError(err.message)
            setCatalogo([])
        } else {
            const ordenados = (data || []).slice().sort((a, b) => {
                const ia = ORDEN_CODIGOS.indexOf(a.codigo)
                const ib = ORDEN_CODIGOS.indexOf(b.codigo)
                // Los que no están en la lista van al final, ordenados por nombre
                if (ia === -1 && ib === -1) return (a.nombre || '').localeCompare(b.nombre || '')
                if (ia === -1) return 1
                if (ib === -1) return -1
                return ia - ib
            })
            setCatalogo(ordenados)
        }
        setLoading(false)
    }, [supabase])

    useEffect(() => { cargar() }, [cargar])

    return { catalogo, loading, error, recargar: cargar }
}