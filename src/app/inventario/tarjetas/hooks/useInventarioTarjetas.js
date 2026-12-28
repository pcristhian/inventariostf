'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { primerDiaMes } from '@/lib/fecha'

const TABLAS_LINEAS = ['ventas_lineas_tarjetas', 'ventas_lineas_chips', 'ventas_lineas_recargas']

export function useInventarioTarjetas(fecha) {
    const supabase = createClient()
    const [catalogo, setCatalogo] = useState([])
    const [stockPorCaja, setStockPorCaja] = useState({})
    const [stockInicialAlmacen, setStockInicialAlmacen] = useState({})
    const [compras, setCompras] = useState({})
    const [ventasTotales, setVentasTotales] = useState({})
    const [salidasCajas, setSalidasCajas] = useState({})
    const [salidasDistribucion, setSalidasDistribucion] = useState({})
    const [transito, setTransito] = useState({})
    const [totalAlmacen, setTotalAlmacen] = useState({})
    const [columnasTransito, setColumnasTransito] = useState([])
    const [loading, setLoading] = useState(true)
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null)

    const cargar = useCallback(async () => {
        if (!fecha) return
        setLoading(true)

        const inicioMes = primerDiaMes(fecha)
        const anio = Number(fecha.slice(0, 4))
        const mes = Number(fecha.slice(5, 7))
        const finMes = sumarMes(inicioMes)

        const [
            catRes, stRes, entRes, bloquesRes,
            conteoMenoresRes, siaRes, compRes, distRes,
            trRes, trColsRes, taRes,
        ] = await Promise.all([
            supabase.from('catalogo_tarjetas')
                .select('codigo, nombre, marca, corte, precio_unitario, precio_compra, activo')
                .eq('activo', true)
                .order('marca')
                .order('precio_unitario'),
            supabase.from('stock_tarjetas').select('caja_id, codigo, cantidad_actual'),
            supabase.from('entradas_stock_dia').select('caja_id, codigo, cantidad, cantidad_2').gte('fecha', inicioMes).lt('fecha', finMes),
            supabase.from('ventas_bloques').select('id, caja_id').gte('fecha', inicioMes).lt('fecha', finMes),
            supabase.from('conteo_stock_dia').select('caja_id, codigo, cantidad_final, fecha, updated_at').in('caja_id', [2, 4]).gte('fecha', inicioMes).lte('fecha', fecha).order('updated_at', { ascending: false }),
            supabase.from('stock_inicial_almacen').select('codigo, cantidad_inicial').eq('anio', anio).eq('mes', mes),
            supabase.from('compras_almacen').select('codigo, fecha, cantidad').gte('fecha', inicioMes).lt('fecha', finMes),
            supabase.from('distribucion_salidas').select('codigo, cantidad').gte('fecha', inicioMes).lt('fecha', finMes),
            supabase.from('transito_distribucion').select('codigo, columna, cantidad').eq('fecha', fecha),
            supabase.from('transito_distribucion').select('columna, nombre_columna'),
            supabase.from('total_almacen').select('codigo, cantidad').eq('fecha', fecha),
        ])

        const catalogoTarjetas = (catRes.data || []).map(t => ({ ...t, tipo: 'tarjeta' }))

        const stockInicialMap = {}
            ; (stRes.data || []).forEach(s => {
                if (!stockInicialMap[s.codigo]) stockInicialMap[s.codigo] = {}
                stockInicialMap[s.codigo][s.caja_id] = s.cantidad_actual
            })

        const aumentosMap = {}
            ; (entRes.data || []).forEach(e => {
                if (!aumentosMap[e.codigo]) aumentosMap[e.codigo] = {}
                const total = (Number(e.cantidad) || 0) + (Number(e.cantidad_2) || 0)
                aumentosMap[e.codigo][e.caja_id] = (aumentosMap[e.codigo][e.caja_id] || 0) + total
            })

        const bloqueCajaMap = {}
            ; (bloquesRes.data || []).forEach(b => { bloqueCajaMap[b.id] = b.caja_id })
        const bloqueIds = Object.keys(bloqueCajaMap).map(Number)

        const lineasResults = bloqueIds.length > 0
            ? await Promise.all(TABLAS_LINEAS.map(t =>
                supabase.from(t).select('bloque_id, codigo, unidades').in('bloque_id', bloqueIds)
            ))
            : []

        const ventasMap = {}
        const ventasTotalesMap = {}
        if (lineasResults.length > 0) {
            const lineas = lineasResults.flatMap(r => r.data || [])
            lineas.forEach(l => {
                const cajaId = bloqueCajaMap[l.bloque_id]
                if (!cajaId) return
                if (!ventasMap[l.codigo]) ventasMap[l.codigo] = {}
                ventasMap[l.codigo][cajaId] = (ventasMap[l.codigo][cajaId] || 0) + l.unidades
                ventasTotalesMap[l.codigo] = (ventasTotalesMap[l.codigo] || 0) + l.unidades
            })
        }

        const conteoFinalMenoresMap = {}
        for (const cajaId of [2, 4]) conteoFinalMenoresMap[cajaId] = {}
            ; (conteoMenoresRes.data || []).forEach(c => {
                if (conteoFinalMenoresMap[c.caja_id] && conteoFinalMenoresMap[c.caja_id][c.codigo] === undefined) {
                    conteoFinalMenoresMap[c.caja_id][c.codigo] = Number(c.cantidad_final) || 0
                }
            })

        for (const cajaId of [2, 4]) {
            const conteoFinal = conteoFinalMenoresMap[cajaId]
            if (Object.keys(conteoFinal).length === 0) continue

            Object.entries(conteoFinal).forEach(([codigo, stockFinal]) => {
                const inicial = Number(stockInicialMap[codigo]?.[cajaId] || 0)
                const aumento = Number(aumentosMap[codigo]?.[cajaId] || 0)
                const ventas = inicial + aumento - stockFinal

                if (ventas > 0) {
                    if (!ventasMap[codigo]) ventasMap[codigo] = {}
                    ventasMap[codigo][cajaId] = (ventasMap[codigo][cajaId] || 0) + ventas
                    ventasTotalesMap[codigo] = (ventasTotalesMap[codigo] || 0) + ventas
                }
            })
        }

        const stockActualMap = {}
            ; (catalogoTarjetas || []).forEach(c => {
                const porCaja = {}
                for (const cajaId of [1, 2, 3, 4]) {
                    const inicial = Number(stockInicialMap[c.codigo]?.[cajaId] || 0)
                    const aumento = Number(aumentosMap[c.codigo]?.[cajaId] || 0)
                    const venta = Number(ventasMap[c.codigo]?.[cajaId] || 0)

                    if (cajaId === 1 || cajaId === 3) {
                        porCaja[cajaId] = inicial + aumento - venta
                    } else {
                        const conteoFinal = conteoFinalMenoresMap[cajaId]?.[c.codigo]
                        porCaja[cajaId] = conteoFinal !== undefined
                            ? conteoFinal
                            : inicial + aumento - venta
                    }
                }
                stockActualMap[c.codigo] = porCaja
            })

        const siaMap = {}
            ; (siaRes.data || []).forEach(s => { siaMap[s.codigo] = s.cantidad_inicial })

        const compMap = {}
            ; (compRes.data || []).forEach(c => {
                if (!compMap[c.codigo]) compMap[c.codigo] = {}
                compMap[c.codigo][c.fecha] = (compMap[c.codigo][c.fecha] || 0) + c.cantidad
            })

        const distMap = {}
            ; (distRes.data || []).forEach(d => {
                distMap[d.codigo] = (distMap[d.codigo] || 0) + Number(d.cantidad || 0)
            })

        const trMap = {}
            ; (trRes.data || []).forEach(t => {
                if (!trMap[t.codigo]) trMap[t.codigo] = {}
                trMap[t.codigo][t.columna] = t.cantidad
            })

        const columnasMap = {}
            ; (trColsRes.data || []).forEach(t => {
                if (!columnasMap[t.columna]) {
                    columnasMap[t.columna] = t.nombre_columna || t.columna
                }
            })
            ;['Tilata', 'Dist 1', 'Dist 2', 'sb'].forEach(c => {
                if (!columnasMap[c]) columnasMap[c] = c
            })
        const columnas = Object.entries(columnasMap).map(([key, label]) => ({ key, label }))

        const taMap = {}
            ; (taRes.data || []).forEach(t => { taMap[t.codigo] = t.cantidad })

        setCatalogo(catalogoTarjetas)
        setStockPorCaja(stockActualMap)
        setStockInicialAlmacen(siaMap)
        setCompras(compMap)
        setVentasTotales(ventasTotalesMap)
        setSalidasCajas(aumentosMap)
        setSalidasDistribucion(distMap)
        setTransito(trMap)
        setTotalAlmacen(taMap)
        setColumnasTransito(columnas)
        setUltimaActualizacion(new Date())
        setLoading(false)
    }, [fecha])

    useEffect(() => { cargar() }, [cargar])

    return {
        catalogo,
        stockPorCaja,
        stockInicialAlmacen,
        compras,
        ventasTotales,
        salidasCajas,
        salidasDistribucion,
        transito,
        totalAlmacen,
        columnasTransito,
        loading,
        ultimaActualizacion,
        recargar: cargar,
    }
}

function sumarMes(fechaISO) {
    const [y, m] = fechaISO.split('-').map(Number)
    if (m === 12) return `${y + 1}-01-01`
    return `${y}-${String(m + 1).padStart(2, '0')}-01`
}