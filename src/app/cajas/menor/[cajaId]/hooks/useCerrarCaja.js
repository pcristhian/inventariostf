'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { diaAnterior, primerDiaMes } from '@/lib/fecha'

const EXCLUIR_CORTES = ['P40', 'P100']

export function useCerrarCaja(cajaId, fecha) {
    const supabase = createClient()
    const [tarjetas, setTarjetas] = useState([])
    const [recargas, setRecargas] = useState([])
    const [loading, setLoading] = useState(true)

    const cargar = useCallback(async () => {
        if (!cajaId || !fecha) return
        setLoading(true)

        const inicioMes = primerDiaMes(fecha)
        const ayer = diaAnterior(fecha)
        const anio = Number(fecha.slice(0, 4))
        const mes = Number(fecha.slice(5, 7))
        const otraCajaId = cajaId === 2 ? 4 : 2

        const [tarRes, recRes, chipRes] = await Promise.all([
            supabase.from('catalogo_tarjetas').select('*').eq('activo', true).order('marca').order('precio_unitario'),
            supabase.from('catalogo_recargas').select('*').eq('activo', true).eq('mayor', false).order('marca').order('nombre'),
            supabase.from('catalogo_chips').select('*').eq('activo', true).order('marca'),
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
        const cat = [...catTarjetas, ...catRecargas, ...catChips]

        // Stock base de tarjetas: SOLO de esta caja
        const { data: stTarjetas } = await supabase
            .from('stock_tarjetas')
            .select('codigo, cantidad_actual')
            .eq('caja_id', cajaId)

        const stockTarjetasMap = {}
            ; (stTarjetas || []).forEach(s => { stockTarjetasMap[s.codigo] = s.cantidad_actual })

        // Stock compartido del mes (recargas)
        const { data: stCompartido } = await supabase
            .from('stock_compartido_mes')
            .select('codigo, cantidad_inicial')
            .eq('anio', anio)
            .eq('mes', mes)

        const stockCompartidoMap = {}
            ; (stCompartido || []).forEach(s => { stockCompartidoMap[s.codigo] = s.cantidad_inicial })

        // Entradas de HOY de esta caja
        const { data: entHoy } = await supabase
            .from('entradas_stock_dia')
            .select('codigo, cantidad, cantidad_2')
            .eq('caja_id', cajaId)
            .eq('fecha', fecha)

        const entHoy1Map = {}
        const entHoy2Map = {}
            ; (entHoy || []).forEach(e => {
                entHoy1Map[e.codigo] = Number(e.cantidad) || 0
                entHoy2Map[e.codigo] = Number(e.cantidad_2) || 0
            })

        // Entradas previas del mes de ESTA caja
        let entPrevCajaMap = {}
        if (fecha > inicioMes) {
            const { data: entPrev } = await supabase
                .from('entradas_stock_dia')
                .select('codigo, cantidad, cantidad_2')
                .eq('caja_id', cajaId)
                .gte('fecha', inicioMes)
                .lte('fecha', ayer)
                ; (entPrev || []).forEach(e => {
                    entPrevCajaMap[e.codigo] = (entPrevCajaMap[e.codigo] || 0) + (Number(e.cantidad) || 0) + (Number(e.cantidad_2) || 0)
                })
        }

        // Entradas previas del mes de la OTRA caja (solo para recargas compartidas)
        let entPrevOtraMap = {}
        if (fecha > inicioMes) {
            const { data: entPrevOtra } = await supabase
                .from('entradas_stock_dia')
                .select('codigo, cantidad, cantidad_2')
                .eq('caja_id', otraCajaId)
                .gte('fecha', inicioMes)
                .lte('fecha', ayer)
                ; (entPrevOtra || []).forEach(e => {
                    entPrevOtraMap[e.codigo] = (entPrevOtraMap[e.codigo] || 0) + (Number(e.cantidad) || 0) + (Number(e.cantidad_2) || 0)
                })
        }

        // Importes de ventas de HOY de esta caja
        const { data: bloquesHoy } = await supabase
            .from('ventas_bloques')
            .select('id')
            .eq('caja_id', cajaId)
            .eq('fecha', fecha)

        const bloquesHoyIds = (bloquesHoy || []).map(b => b.id)
        const importesHoyMap = {}
        if (bloquesHoyIds.length > 0) {
            const results = await Promise.all([
                supabase.from('ventas_lineas_tarjetas').select('codigo, total').in('bloque_id', bloquesHoyIds),
                supabase.from('ventas_lineas_chips').select('codigo, total').in('bloque_id', bloquesHoyIds),
                supabase.from('ventas_lineas_recargas').select('codigo, total').in('bloque_id', bloquesHoyIds),
            ])
            const lineasHoy = results.flatMap(r => r.data || [])
            lineasHoy.forEach(l => {
                importesHoyMap[l.codigo] = (importesHoyMap[l.codigo] || 0) + Number(l.total || 0)
            })
        }

        // Conteo de HOY de esta caja
        const { data: conteoHoy } = await supabase
            .from('conteo_stock_dia')
            .select('codigo, cantidad_final')
            .eq('caja_id', cajaId)
            .eq('fecha', fecha)

        const conteoHoyMap = {}
            ; (conteoHoy || []).forEach(c => { conteoHoyMap[c.codigo] = c.cantidad_final })

        const cajaActualYaContoHoy = Object.keys(conteoHoyMap).length > 0

        // Conteo de HOY de la OTRA caja (solo recargas compartidas)
        const { data: conteoHoyOtra } = await supabase
            .from('conteo_stock_dia')
            .select('codigo, cantidad_final, updated_at')
            .eq('caja_id', otraCajaId)
            .eq('fecha', fecha)
            .order('updated_at', { ascending: false })

        const stockFinalHoyOtraMap = {}
            ; (conteoHoyOtra || []).forEach(c => {
                if (!stockFinalHoyOtraMap[c.codigo]) stockFinalHoyOtraMap[c.codigo] = c.cantidad_final
            })

        // Conteo previo del mes: SOLO de esta caja para tarjetas
        // 🔒 Guardamos también la FECHA del último conteo para saber si es "de hoy" o arrastrado
        let stockFinalPrevCajaMap = {}
        let fechaUltimoConteoMap = {}
        if (fecha > inicioMes) {
            const { data: conteoPrev } = await supabase
                .from('conteo_stock_dia')
                .select('codigo, cantidad_final, fecha, updated_at')
                .eq('caja_id', cajaId)
                .gte('fecha', inicioMes)
                .lte('fecha', ayer)
                .order('fecha', { ascending: false })
                .order('updated_at', { ascending: false })
                ; (conteoPrev || []).forEach(c => {
                    if (stockFinalPrevCajaMap[c.codigo] === undefined) {
                        stockFinalPrevCajaMap[c.codigo] = c.cantidad_final
                        fechaUltimoConteoMap[c.codigo] = c.fecha
                    }
                })
        }

        // Conteo previo del mes: de AMBAS cajas para recargas compartidas
        let stockFinalPrevCompartidoMap = {}
        if (fecha > inicioMes) {
            const { data: conteoPrevComp } = await supabase
                .from('conteo_stock_dia')
                .select('codigo, cantidad_final, fecha, caja_id, updated_at')
                .in('caja_id', [2, 4])
                .gte('fecha', inicioMes)
                .lte('fecha', ayer)
                .order('fecha', { ascending: false })
                .order('updated_at', { ascending: false })
                ; (conteoPrevComp || []).forEach(c => {
                    if (stockFinalPrevCompartidoMap[c.codigo] === undefined) {
                        stockFinalPrevCompartidoMap[c.codigo] = c.cantidad_final
                    }
                })
        }

        const tarjetasArr = []
        const recargasArr = []

            ; (cat || []).forEach(c => {
                if (c.tipo === 'tarjeta') {
                    // Tarjetas: SOLO esta caja
                    const stockFinalPrev = stockFinalPrevCajaMap[c.codigo]
                    let inicial
                    if (stockFinalPrev !== undefined) {
                        inicial = Number(stockFinalPrev)
                    } else {
                        const base = Number(stockTarjetasMap[c.codigo] || 0)
                        const entPrev = Number(entPrevCajaMap[c.codigo] || 0)
                        inicial = base + entPrev
                    }

                    const aumento1 = Number(entHoy1Map[c.codigo] || 0)
                    const aumento2 = Number(entHoy2Map[c.codigo] || 0)

                    // 🔒 Si no hay conteo hoy, arrastramos el último final conocido
                    //    (o el disponible = inicial + aumentos si nunca se contó en el mes)
                    const tieneConteo = conteoHoyMap[c.codigo] !== undefined
                    const stockFinal = tieneConteo
                        ? Number(conteoHoyMap[c.codigo])
                        : inicial + aumento1 + aumento2
                    const ventas = inicial + aumento1 + aumento2 - stockFinal // = 0 si no contó
                    const importe = ventas * Number(c.precio_unitario || 0)

                    tarjetasArr.push({
                        ...c,
                        inicial,
                        aumento1,
                        aumento2,
                        stockFinal,
                        ventas,
                        importe,
                        tieneConteo,
                        fechaUltimoConteo: fechaUltimoConteoMap[c.codigo] || null,
                    })
                } else if (c.tipo === 'recarga') {
                    // Recargas compartidas: usan otra caja y stock compartido
                    const esTigo = c.codigo === 'T'

                    let inicial
                    if (esTigo) {
                        inicial = 0
                    } else {
                        const stockFinalPrev = stockFinalPrevCompartidoMap[c.codigo]
                        const stockFinalHoyOtra = stockFinalHoyOtraMap[c.codigo]

                        if (cajaActualYaContoHoy) {
                            if (stockFinalPrev !== undefined) {
                                inicial = Number(stockFinalPrev)
                            } else {
                                const base = Number(stockCompartidoMap[c.codigo] || 0)
                                const entPrev = Number(entPrevCajaMap[c.codigo] || 0) + Number(entPrevOtraMap[c.codigo] || 0)
                                inicial = base + entPrev
                            }
                        } else {
                            if (stockFinalHoyOtra !== undefined) {
                                inicial = Number(stockFinalHoyOtra)
                            } else if (stockFinalPrev !== undefined) {
                                inicial = Number(stockFinalPrev)
                            } else {
                                const base = Number(stockCompartidoMap[c.codigo] || 0)
                                const entPrev = Number(entPrevCajaMap[c.codigo] || 0) + Number(entPrevOtraMap[c.codigo] || 0)
                                inicial = base + entPrev
                            }
                        }
                    }

                    const aumento1 = Number(entHoy1Map[c.codigo] || 0)
                    const aumento2 = Number(entHoy2Map[c.codigo] || 0)
                    const importe = Number(importesHoyMap[c.codigo] || 0)

                    // 🔒 Si no hay conteo hoy, arrastramos el último final conocido
                    const tieneConteo = conteoHoyMap[c.codigo] !== undefined
                    const stockFinal = tieneConteo
                        ? Number(conteoHoyMap[c.codigo])
                        : inicial + aumento1 + aumento2

                    recargasArr.push({
                        ...c,
                        inicial,
                        aumento1,
                        aumento2,
                        stockFinal,
                        importe,
                        tieneConteo,
                        esTigo,
                    })
                }
            })

        const ORDEN_TARJETAS = [
            'V10', 'V20', 'V30', 'V50',
            'H10', 'H15', 'H30', 'H50', 'H100',
            'T10', 'T20', 'T30', 'T50', 'T100',
        ]
        tarjetasArr.sort((a, b) => {
            const ia = ORDEN_TARJETAS.indexOf(a.corte)
            const ib = ORDEN_TARJETAS.indexOf(b.corte)
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
        })

        const ORDEN_RECARGAS = ['RE', 'T', 'V', 'VM']
        recargasArr.sort((a, b) => {
            const ia = ORDEN_RECARGAS.indexOf(a.codigo)
            const ib = ORDEN_RECARGAS.indexOf(b.codigo)
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
        })

        setTarjetas(tarjetasArr)
        setRecargas(recargasArr)
        setLoading(false)
    }, [cajaId, fecha])

    useEffect(() => { cargar() }, [cargar])

    const totalTarjetas = tarjetas.reduce((s, f) => s + f.importe, 0)
    const totalRecargas = recargas.reduce((s, f) => s + f.importe, 0)
    const totalGeneral = totalTarjetas + totalRecargas

    const hayConteoPendiente =
        tarjetas.some(f => !f.tieneConteo) || recargas.some(f => !f.tieneConteo)

    return {
        tarjetas,
        recargas,
        totalTarjetas,
        totalRecargas,
        totalGeneral,
        hayConteoPendiente,
        loading,
        recargar: cargar,
    }
}