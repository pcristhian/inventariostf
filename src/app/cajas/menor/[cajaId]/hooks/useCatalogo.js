'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

const EXCLUIR_CORTES = ['P40', 'P100']

export function useCatalogo(cajaId) {
    const supabase = createClient()
    const [catalogo, setCatalogo] = useState([])
    const [stock, setStock] = useState({})
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const cargar = useCallback(async () => {
        if (!cajaId) return
        setLoading(true)
        setError(null)

        try {
            const [tarRes, recRes, chipRes] = await Promise.all([
                supabase.from('catalogo_tarjetas').select('*').eq('activo', true).order('marca').order('precio_unitario'),
                supabase.from('catalogo_recargas').select('*').eq('activo', true).eq('mayor', false).order('marca').order('nombre'),
                supabase.from('catalogo_chips').select('*').eq('activo', true).order('marca'),
            ])

            if (tarRes.error) { setError('Tarjetas: ' + tarRes.error.message); return }
            if (recRes.error) { setError('Recargas: ' + recRes.error.message); return }
            if (chipRes.error) { setError('Chips: ' + chipRes.error.message); return }

            const catTarjetas = (tarRes.data || [])
                .filter(t => !EXCLUIR_CORTES.includes(t.corte))
                .map(t => {
                    const corte = t.corte || t.codigo
                    const numeroCorte = parseInt(corte.replace(/[^0-9]/g, '')) || 0
                    return { ...t, precio_unitario: numeroCorte, tipo: 'tarjeta' }
                })

            const catRecargas = (recRes.data || []).map(r => ({ ...r, tipo: 'recarga' }))
            const catChips = (chipRes.data || []).map(c => ({ ...c, tipo: 'chip' }))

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
            setError('Error: ' + e.message)
        } finally {
            setLoading(false)
        }
    }, [cajaId])

    useEffect(() => { cargar() }, [cargar])

    return { catalogo, stock, loading, error, recargar: cargar }
}