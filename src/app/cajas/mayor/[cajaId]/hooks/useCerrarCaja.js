'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { diaAnterior, primerDiaMes } from '@/lib/fecha'

const TABLAS = ['ventas_lineas_tarjetas', 'ventas_lineas_chips', 'ventas_lineas_recargas']

async function fetchLineasPorBloques(supabase, bloqueIds, select = 'codigo, unidades, total') {
    if (bloqueIds.length === 0) return []
    const resultados = await Promise.all(
        TABLAS.map(t => supabase.from(t).select(select).in('bloque_id', bloqueIds))
    )
    return resultados.flatMap(r => r.data || [])
}

export function useCerrarCaja(cajaId, fecha, tipoCaja) {
    const supabase = createClient()
    const [catalogo, setCatalogo] = useState([])
    const [stockInicial, setStockInicial] = useState({})
    const [aumentos1, setAumentos1] = useState({})
    const [aumentos2, setAumentos2] = useState({})
    const [ventas, setVentas] = useState({})
    const [importes, setImportes] = useState({})
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null)
    const cargandoRef = useRef(0)

    const cargar = useCallback(async () => {
        if (!cajaId || !fecha || !tipoCaja) return
        const idCarga = ++cargandoRef.current
        setLoading(true)
        setError(null)

        try {
            const inicioMes = primerDiaMes(fecha)
            const ayer = diaAnterior(fecha)
            const anio = Number(fecha.slice(0, 4))
            const mes = Number(fecha.slice(5, 7))
            const otraCajaId = cajaId === 1 ? 3 : 1
            const hayPrevios = fecha > inicioMes
            const esMayor = tipoCaja === 'mayor'

            const [catTarjetasRes, catRecargasRes, catChipsRes, stTarjetasRes, stCompartidoRes, entHoyRes] = await Promise.all([
                supabase.from('catalogo_tarjetas').select('*').eq('activo', true).order('marca').order('precio_unitario'),
                supabase.from('catalogo_recargas').select('*').eq('activo', true).eq('mayor', esMayor).order('marca').order('nombre'),
                esMayor
                    ? Promise.resolve({ data: [], error: null })
                    : supabase.from('catalogo_chips').select('*').eq('activo', true).order('marca'),
                supabase.from('stock_tarjetas').select('codigo, cantidad_actual').eq('caja_id', cajaId),
                supabase.from('stock_compartido_mes').select('codigo, cantidad_inicial').eq('anio', anio).eq('mes', mes),
                supabase.from('entradas_stock_dia').select('codigo, cantidad, cantidad_2').eq('caja_id', cajaId).eq('fecha', fecha),
            ])

            if (catTarjetasRes.error) {
                if (cargandoRef.current !== idCarga) return
                setError('Catálogo: ' + catTarjetasRes.error.message)
                return
            }

            const catTarjetas = (catTarjetasRes.data || []).map(t => ({ ...t, tipo: 'tarjeta' }))
            const catRecargas = (catRecargasRes.data || []).map(r => ({ ...r, tipo: 'recarga' }))
            const catChips = (catChipsRes.data || []).map(c => ({ ...c, tipo: 'chip' }))
            const cat = [...catTarjetas, ...catRecargas, ...catChips]

            const stockTarjetasMap = {}
                ; (stTarjetasRes.data || []).forEach(s => { stockTarjetasMap[s.codigo] = s.cantidad_actual })
            const stockCompartidoMap = {}
                ; (stCompartidoRes.data || []).forEach(s => { stockCompartidoMap[s.codigo] = s.cantidad_inicial })

            const entHoy1Map = {}
            const entHoy2Map = {}
                ; (entHoyRes.data || []).forEach(e => {
                    entHoy1Map[e.codigo] = Number(e.cantidad) || 0
                    entHoy2Map[e.codigo] = Number(e.cantidad_2) || 0
                })

            const [
                entPrevCajaRes, entPrevOtraRes,
                bloquesHoyRes, bloquesPrevCajaRes, bloquesPrevOtraRes,
            ] = await Promise.all([
                hayPrevios
                    ? supabase.from('entradas_stock_dia').select('codigo, cantidad, cantidad_2').eq('caja_id', cajaId).gte('fecha', inicioMes).lte('fecha', ayer)
                    : Promise.resolve({ data: [] }),
                hayPrevios
                    ? supabase.from('entradas_stock_dia').select('codigo, cantidad, cantidad_2').eq('caja_id', otraCajaId).gte('fecha', inicioMes).lte('fecha', ayer)
                    : Promise.resolve({ data: [] }),
                supabase.from('ventas_bloques').select('id').eq('caja_id', cajaId).eq('fecha', fecha),
                hayPrevios
                    ? supabase.from('ventas_bloques').select('id').eq('caja_id', cajaId).gte('fecha', inicioMes).lte('fecha', ayer)
                    : Promise.resolve({ data: [] }),
                hayPrevios
                    ? supabase.from('ventas_bloques').select('id').eq('caja_id', otraCajaId).gte('fecha', inicioMes).lte('fecha', ayer)
                    : Promise.resolve({ data: [] }),
            ])

            const sumarPorCodigo = (arr) => {
                const m = {}
                    ; (arr || []).forEach(e => {
                        m[e.codigo] = (m[e.codigo] || 0) + (Number(e.cantidad) || 0) + (Number(e.cantidad_2) || 0)
                    })
                return m
            }

            const entPrevCajaMap = sumarPorCodigo(entPrevCajaRes.data)
            const entPrevOtraMap = sumarPorCodigo(entPrevOtraRes.data)

            const bloquesHoyIds = (bloquesHoyRes.data || []).map(b => b.id)
            const bloquesPrevCajaIds = (bloquesPrevCajaRes.data || []).map(b => b.id)
            const bloquesPrevOtraIds = (bloquesPrevOtraRes.data || []).map(b => b.id)

            const [lineasHoy, lineasPrevCaja, lineasPrevOtra] = await Promise.all([
                fetchLineasPorBloques(supabase, bloquesHoyIds),
                fetchLineasPorBloques(supabase, bloquesPrevCajaIds, 'codigo, unidades, total'),
                fetchLineasPorBloques(supabase, bloquesPrevOtraIds, 'codigo, unidades, total'),
            ])

            const ventasHoyMap = {}
            const importesHoyMap = {}
                ; lineasHoy.forEach(l => {
                    ventasHoyMap[l.codigo] = (ventasHoyMap[l.codigo] || 0) + l.unidades
                    importesHoyMap[l.codigo] = (importesHoyMap[l.codigo] || 0) + Number(l.total || 0)
                })

            const tipoPorCodigo = {}
            cat.forEach(c => { tipoPorCodigo[c.codigo] = c.tipo })

            const acum = (arr) => {
                const m = {}
                arr.forEach(l => {
                    const esRecarga = tipoPorCodigo[l.codigo] === 'recarga'
                    const valor = esRecarga ? Number(l.total || 0) : l.unidades
                    m[l.codigo] = (m[l.codigo] || 0) + valor
                })
                return m
            }
            const ventasPrevCajaMap = acum(lineasPrevCaja)
            const ventasPrevOtraMap = acum(lineasPrevOtra)

            const stockInicialDia = {}
                ; cat.forEach(c => {
                    if (c.tipo === 'tarjeta') {
                        const base = Number(stockTarjetasMap[c.codigo] || 0)
                        const entPrev = Number(entPrevCajaMap[c.codigo] || 0)
                        const ventPrev = Number(ventasPrevCajaMap[c.codigo] || 0)
                        stockInicialDia[c.codigo] = base + entPrev - ventPrev
                    } else {
                        const base = Number(stockCompartidoMap[c.codigo] || 0)
                        const entPrev = Number(entPrevCajaMap[c.codigo] || 0) + Number(entPrevOtraMap[c.codigo] || 0)
                        const ventPrev = Number(ventasPrevCajaMap[c.codigo] || 0) + Number(ventasPrevOtraMap[c.codigo] || 0)
                        stockInicialDia[c.codigo] = base + entPrev - ventPrev
                    }
                })

            if (cargandoRef.current !== idCarga) return

            setCatalogo(cat)
            setStockInicial(stockInicialDia)
            setAumentos1(entHoy1Map)
            setAumentos2(entHoy2Map)
            setVentas(ventasHoyMap)
            setImportes(importesHoyMap)
            setUltimaActualizacion(new Date())
        } catch (e) {
            console.error('useCerrarCaja error:', e)
            if (cargandoRef.current === idCarga) setError('Error: ' + e.message)
        } finally {
            if (cargandoRef.current === idCarga) setLoading(false)
        }
    }, [cajaId, fecha, tipoCaja])

    useEffect(() => { cargar() }, [cargar])

    return {
        catalogo, stockInicial, aumentos1, aumentos2, ventas, importes,
        loading, error, ultimaActualizacion, recargar: cargar
    }
}