'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { hoyBolivia } from '@/lib/fecha'

export function useStockInicial(cajaId, tipoCaja) {
    const supabase = createClient()
    const [catalogo, setCatalogo] = useState([])
    const [stock, setStock] = useState({})
    const [stockCompartido, setStockCompartido] = useState({})
    const [cargadoPorCaja, setCargadoPorCaja] = useState({})
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null)

    const cargar = useCallback(async () => {
        if (!cajaId || !tipoCaja) return
        setLoading(true)
        setError(null)

        const hoy = hoyBolivia()
        const anio = Number(hoy.slice(0, 4))
        const mes = Number(hoy.slice(5, 7))
        const esMayor = tipoCaja === 'mayor'

        const [catTarjetasRes, catRecargasRes, catChipsRes, stRes, scRes] = await Promise.all([
            supabase.from('catalogo_tarjetas').select('*').eq('activo', true).order('marca').order('precio_unitario'),
            supabase.from('catalogo_recargas').select('*').eq('activo', true).eq('mayor', esMayor).order('marca').order('nombre'),
            esMayor
                ? Promise.resolve({ data: [], error: null })
                : supabase.from('catalogo_chips').select('*').eq('activo', true).order('marca'),
            supabase.from('stock_tarjetas').select('codigo, cantidad_actual').eq('caja_id', cajaId),
            supabase.from('stock_compartido_mes').select('codigo, cantidad_inicial, cargado_por_caja').eq('anio', anio).eq('mes', mes),
        ])

        if (catTarjetasRes.error) { setError('Catálogo: ' + catTarjetasRes.error.message); setLoading(false); return }
        if (catRecargasRes.error) { setError('Recargas: ' + catRecargasRes.error.message); setLoading(false); return }
        if (catChipsRes.error) { setError('Chips: ' + catChipsRes.error.message); setLoading(false); return }

        const catTarjetas = (catTarjetasRes.data || []).map(t => ({ ...t, tipo: 'tarjeta' }))
        const catRecargas = (catRecargasRes.data || []).map(r => ({ ...r, tipo: 'recarga' }))
        const catChips = (catChipsRes.data || []).map(c => ({ ...c, tipo: 'chip' }))

        const stockMap = {}
            ; (stRes.data || []).forEach(s => { stockMap[s.codigo] = s.cantidad_actual })
        const scMap = {}
        const cpMap = {}
            ; (scRes.data || []).forEach(s => {
                scMap[s.codigo] = s.cantidad_inicial
                cpMap[s.codigo] = s.cargado_por_caja
            })

        setCatalogo([...catTarjetas, ...catRecargas, ...catChips])
        setStock(stockMap)
        setStockCompartido(scMap)
        setCargadoPorCaja(cpMap)
        setUltimaActualizacion(new Date())
        setLoading(false)
    }, [cajaId, tipoCaja])

    useEffect(() => { cargar() }, [cargar])

    return { catalogo, stock, stockCompartido, cargadoPorCaja, loading, error, ultimaActualizacion, recargar: cargar }
}