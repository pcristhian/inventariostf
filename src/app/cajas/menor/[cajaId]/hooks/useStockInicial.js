'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { hoyBolivia } from '@/lib/fecha'

const EXCLUIR_CORTES = ['P40', 'P100']

export function useStockInicial(cajaId) {
    const supabase = createClient()
    const [catalogo, setCatalogo] = useState([])
    const [stock, setStock] = useState({})
    const [stockCompartido, setStockCompartido] = useState({})
    const [cargadoPorCaja, setCargadoPorCaja] = useState({})
    const [loading, setLoading] = useState(true)
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null)

    const cargar = useCallback(async () => {
        if (!cajaId) return
        setLoading(true)

        const [tarRes, recRes, chipRes, stRes] = await Promise.all([
            supabase.from('catalogo_tarjetas').select('*').eq('activo', true).order('marca').order('precio_unitario'),
            supabase.from('catalogo_recargas').select('*').eq('activo', true).eq('mayor', false).order('marca').order('nombre'),
            supabase.from('catalogo_chips').select('*').eq('activo', true).order('marca'),
            supabase.from('stock_tarjetas').select('codigo, cantidad_actual').eq('caja_id', cajaId),
        ])

        const catTarjetas = (tarRes.data || [])
            .filter(t => !EXCLUIR_CORTES.includes(t.corte))
            .map(t => {
                const corte = t.corte || t.codigo
                const numeroCorte = parseInt(corte.replace(/[^0-9]/g, '')) || 0
                return { ...t, precio_unitario: numeroCorte, tipo: 'tarjeta' }
            })

        const catRecargas = (recRes.data || []).map(r => ({ ...r, tipo: 'recarga' }))
        const catChips = (chipRes.data || []).map(c => ({ ...c, tipo: 'chip' }))

        const stockMap = {}
            ; (stRes.data || []).forEach(s => { stockMap[s.codigo] = s.cantidad_actual })

        const hoy = hoyBolivia()
        const anio = Number(hoy.slice(0, 4))
        const mes = Number(hoy.slice(5, 7))

        const { data: sc } = await supabase
            .from('stock_compartido_mes')
            .select('codigo, cantidad_inicial, cargado_por_caja')
            .eq('anio', anio)
            .eq('mes', mes)

        const scMap = {}
        const cpMap = {}
            ; (sc || []).forEach(s => {
                scMap[s.codigo] = s.cantidad_inicial
                cpMap[s.codigo] = s.cargado_por_caja
            })

        setCatalogo([...catTarjetas, ...catRecargas, ...catChips])
        setStock(stockMap)
        setStockCompartido(scMap)
        setCargadoPorCaja(cpMap)
        setUltimaActualizacion(new Date())
        setLoading(false)
    }, [cajaId])

    useEffect(() => { cargar() }, [cargar])

    return { catalogo, stock, stockCompartido, cargadoPorCaja, loading, ultimaActualizacion, recargar: cargar }
}