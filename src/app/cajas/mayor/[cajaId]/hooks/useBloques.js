'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

const BLOQUES_POR_DIA = 125
const TABLAS = {
    tarjeta: 'ventas_lineas_tarjetas',
    chip: 'ventas_lineas_chips',
    recarga: 'ventas_lineas_recargas',
}

export function useBloques(cajaId, turno, fecha) {
    const supabase = createClient()
    const [bloques, setBloques] = useState([])
    const [lineas, setLineas] = useState({})
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const cargar = useCallback(async () => {
        if (!cajaId || !fecha) return
        setLoading(true)
        setError(null)

        const virtuales = []
        for (let i = 1; i <= BLOQUES_POR_DIA; i++) {
            virtuales.push({
                id: `virtual-${i}`,
                caja_id: cajaId,
                turno,
                fecha,
                numero_bloque: i,
                total: 0,
                pagado: null,
                cambio: null,
                vendido_a: null,
                _virtual: true,
            })
        }

        const { data: reales, error: errBloq } = await supabase
            .from('ventas_bloques')
            .select('*')
            .eq('caja_id', cajaId)
            .eq('fecha', fecha)
            .order('numero_bloque')

        if (errBloq) {
            setError('No se pudieron cargar los bloques: ' + errBloq.message)
            setBloques(virtuales)
            setLineas({})
            setLoading(false)
            return
        }

        const realesPorNumero = {}
            ; (reales || []).forEach(b => { realesPorNumero[b.numero_bloque] = b })

        const finales = virtuales.map(bv => {
            const real = realesPorNumero[bv.numero_bloque]
            return real ? { ...real, _virtual: false } : bv
        })
        setBloques(finales)

        const ids = (reales || []).map(b => b.id)
        if (ids.length === 0) {
            setLineas({})
            setLoading(false)
            return
        }

        const [tRes, cRes, rRes] = await Promise.all([
            supabase.from(TABLAS.tarjeta).select('*').in('bloque_id', ids).order('orden'),
            supabase.from(TABLAS.chip).select('*').in('bloque_id', ids).order('orden'),
            supabase.from(TABLAS.recarga).select('*').in('bloque_id', ids).order('orden'),
        ])

        if (tRes.error || cRes.error || rRes.error) {
            setError('No se pudieron cargar las líneas: ' +
                (tRes.error?.message || cRes.error?.message || rRes.error?.message))
        }

        const lineasPorNumero = {}
        const agregar = (arr, tabla) => {
            ; (arr || []).forEach(l => {
                const bloque = reales.find(b => b.id === l.bloque_id)
                if (!bloque) return
                const num = bloque.numero_bloque
                if (!lineasPorNumero[num]) lineasPorNumero[num] = []
                lineasPorNumero[num].push({ ...l, _tabla: tabla })
            })
        }
        agregar(tRes.data, TABLAS.tarjeta)
        agregar(cRes.data, TABLAS.chip)
        agregar(rRes.data, TABLAS.recarga)

        Object.values(lineasPorNumero).forEach(arr => arr.sort((a, b) => a.orden - b.orden))

        setLineas(lineasPorNumero)
        setLoading(false)
    }, [cajaId, turno, fecha])

    useEffect(() => { cargar() }, [cargar])

    return { bloques, lineas, loading, error, recargar: cargar }
}