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

        const { data: stTarjetas } = await supabase
            .from('stock_tarjetas')
            .select('codigo, cantidad_actual')
            .eq('caja_id', cajaId)

        const stockTarjetasMap = {}
            ; (stTarjetas || []).forEach(s => { stockTarjetasMap[s.codigo] = s.cantidad_actual })

        const { data: stCompartido } = await supabase
            .from('stock_compartido_mes')
            .select('codigo, cantidad_inicial')
            .eq('anio', anio)
            .eq('mes', mes)

        const stockCompartidoMap = {}
            ; (stCompartido || []).forEach(s => { stockCompartidoMap[s.codigo] = s.cantidad_inicial })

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

        const { data: conteoHoy } = await supabase
            .from('conteo_stock_dia')
            .select('codigo, cantidad_final')
            .eq('caja_id', cajaId)
            .eq('fecha', fecha)

        const conteoHoyMap = {}
            ; (conteoHoy || []).forEach(c => { conteoHoyMap[c.codigo] = c.cantidad_final })

        const cajaActualYaContoHoy = Object.keys(conteoHoyMap).length > 0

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

        let stockFinalPrevMap = {}
        if (fecha > inicioMes) {
            const { data: conteoPrev } = await supabase
                .from('conteo_stock_dia')
                .select('codigo, cantidad_final, fecha, caja_id, updated_at')
                .in('caja_id', [2, 4])
                .gte('fecha', inicioMes)
                .lte('fecha', ayer)
                .order('updated_at', { ascending: false })
                ; (conteoPrev || []).forEach(c => {
                    if (!stockFinalPrevMap[c.codigo]) stockFinalPrevMap[c.codigo] = c.cantidad_final
                })
        }

        const tarjetasArr = []
        const recargasArr = []

            ; (cat || []).forEach(c => {
                if (c.tipo === 'tarjeta') {
                    const stockFinalPrev = stockFinalPrevMap[c.codigo]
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
                    const stockFinal = Number(conteoHoyMap[c.codigo] || 0)
                    const ventas = inicial + aumento1 + aumento2 - stockFinal
                    const importe = ventas * Number(c.precio_unitario || 0)

                    tarjetasArr.push({
                        ...c,
                        inicial,
                        aumento1,
                        aumento2,
                        stockFinal,
                        ventas,
                        importe,
                    })
                } else if (c.tipo === 'recarga') {
                    const esTigo = c.codigo === 'T'

                    let inicial
                    if (esTigo) {
                        inicial = 0
                    } else {
                        const stockFinalPrev = stockFinalPrevMap[c.codigo]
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
                    const stockFinal = Number(conteoHoyMap[c.codigo] || 0)

                    recargasArr.push({
                        ...c,
                        inicial,
                        aumento1,
                        aumento2,
                        stockFinal,
                        importe,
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

    return {
        tarjetas,
        recargas,
        totalTarjetas,
        totalRecargas,
        totalGeneral,
        loading,
        recargar: cargar,
    }
}