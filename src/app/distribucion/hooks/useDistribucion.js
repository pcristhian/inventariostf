'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'

export function useDistribucion(distId, anio, mes) {
    const supabase = useMemo(() => createClient(), [])
    const [salidas, setSalidas] = useState({})
    const [loading, setLoading] = useState(true)

    const cargar = useCallback(async () => {
        if (!distId || !anio || !mes) return
        setLoading(true)

        const inicio = `${anio}-${String(mes).padStart(2, '0')}-01`
        const fin = `${anio}-${String(mes).padStart(2, '0')}-${String(new Date(anio, mes, 0).getDate()).padStart(2, '0')}`

        const { data, error } = await supabase
            .from('distribucion_salidas')
            .select('fecha, codigo, cantidad')
            .eq('dist_id', distId)
            .gte('fecha', inicio)
            .lte('fecha', fin)

        if (error) {
            console.error('Error cargando distribución:', error.message, '| code:', error.code, '| details:', error.details, '| hint:', error.hint)
            setLoading(false)
            return
        }

        const map = {}
            ; (data || []).forEach(row => {
                if (!map[row.fecha]) map[row.fecha] = {}
                map[row.fecha][row.codigo] = row.cantidad
            })
        setSalidas(map)
        setLoading(false)
    }, [distId, anio, mes, supabase])

    useEffect(() => { cargar() }, [cargar])

    const actualizarLocal = useCallback((fecha, codigo, valor) => {
        setSalidas(prev => ({
            ...prev,
            [fecha]: { ...(prev[fecha] || {}), [codigo]: valor },
        }))
    }, [])

    const persistir = useCallback(async (fecha, codigo, valor) => {
        const cantidad = parseInt(valor) || 0

        if (cantidad === 0) {
            const { error } = await supabase
                .from('distribucion_salidas')
                .delete()
                .eq('dist_id', distId)
                .eq('fecha', fecha)
                .eq('codigo', codigo)
            if (error) {
                console.error('Error borrando salida:', error.message, '| code:', error.code, '| details:', error.details, '| hint:', error.hint)
            }
        } else {
            const { error } = await supabase
                .from('distribucion_salidas')
                .upsert(
                    { dist_id: distId, fecha, codigo, cantidad },
                    { onConflict: 'dist_id,fecha,codigo' }
                )
            if (error) {
                console.error('Error guardando salida:', error.message, '| code:', error.code, '| details:', error.details, '| hint:', error.hint)
            }
        }
    }, [distId, supabase])

    return {
        salidas,
        loading,
        actualizarLocal,
        persistir,
        recargar: cargar,
    }
}