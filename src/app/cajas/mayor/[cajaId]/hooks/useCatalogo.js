'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

export function useCatalogo(cajaId, tipoCaja) {
    const supabase = createClient()
    const [catalogo, setCatalogo] = useState([])
    const [stock, setStock] = useState({})
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const cargar = useCallback(async () => {
        if (!cajaId || !tipoCaja) return
        setLoading(true)
        setError(null)

        try {
            const esMayor = tipoCaja === 'mayor'

            const [tarjetasRes, recargasRes, chipsRes] = await Promise.all([
                supabase.from('catalogo_tarjetas').select('*').eq('activo', true).order('marca').order('precio_unitario'),
                supabase.from('catalogo_recargas').select('*').eq('activo', true).eq('mayor', esMayor).order('marca').order('nombre'),
                esMayor
                    ? Promise.resolve({ data: [], error: null })
                    : supabase.from('catalogo_chips').select('*').eq('activo', true).order('marca'),
            ])

            if (tarjetasRes.error) { setError('Tarjetas: ' + tarjetasRes.error.message); return }
            if (recargasRes.error) { setError('Recargas: ' + recargasRes.error.message); return }
            if (chipsRes.error) { setError('Chips: ' + chipsRes.error.message); return }

            const catTarjetas = (tarjetasRes.data || []).map(t => ({ ...t, tipo: 'tarjeta' }))
            const catRecargas = (recargasRes.data || []).map(r => ({ ...r, tipo: 'recarga' }))
            const catChips = (chipsRes.data || []).map(c => ({ ...c, tipo: 'chip' }))

            setCatalogo([...catTarjetas, ...catRecargas, ...catChips])

            const { data: st } = await supabase
                .from('stock_tarjetas')
                .select('codigo, cantidad_actual')
                .eq('caja_id', cajaId)

            const stockMap = {}
                ; (st || []).forEach(s => { stockMap[s.codigo] = s.cantidad_actual })
            setStock(stockMap)
        } catch (e) {
            console.error('useCatalogo error:', e)
            setError('Error inesperado: ' + e.message)
        } finally {
            setLoading(false)
        }
    }, [cajaId, tipoCaja])

    useEffect(() => { cargar() }, [cargar])

    return { catalogo, stock, loading, error, recargar: cargar }
}