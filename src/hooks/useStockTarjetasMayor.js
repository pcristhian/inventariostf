// src/hooks/useStockTarjetasMayor.js
'use client'

import { useState, useEffect, useCallback } from 'react'

export function useStockTarjetasMayor({ supabase, caja, fecha }) {
    const [stockInicial, setStockInicial] = useState([])
    const [movimientos, setMovimientos] = useState([])
    const [ventas, setVentas] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    const anio = fecha ? Number(fecha.slice(0, 4)) : null
    const mes = fecha ? Number(fecha.slice(5, 7)) : null

    const cargar = useCallback(async () => {
        if (!caja?.id || !fecha) return
        setLoading(true)
        setError(null)
        const inicioMes = `${anio}-${String(mes).padStart(2, '0')}-01`
        const finMes = mes === 12 ? `${anio + 1}-01-01` : `${anio}-${String(mes + 1).padStart(2, '0')}-01`

        const [r1, r2, r3] = await Promise.all([
            supabase.from('stock_inicial_tarjetas').select('*')
                .eq('caja_id', caja.id).eq('anio', anio).eq('mes', mes),
            supabase.from('movimientos_stock_tarjetas').select('*')
                .eq('caja_id', caja.id).gte('fecha', inicioMes).lt('fecha', finMes),
            supabase.from('ventas_tarjetas').select('codigo, unidades, total, fecha')
                .eq('caja_id', caja.id).gte('fecha', inicioMes).lt('fecha', finMes),
        ])

        const err = r1.error || r2.error || r3.error
        if (err) { setError(err.message); setLoading(false); return }

        setStockInicial(r1.data || [])
        setMovimientos(r2.data || [])
        setVentas(r3.data || [])
        setLoading(false)
    }, [supabase, caja?.id, anio, mes])

    useEffect(() => { cargar() }, [cargar])

    const guardarStockInicial = useCallback(async (codigo, cantidad) => {
        if (!caja?.id || !anio || !mes) return { error: 'Falta caja o fecha' }
        const { error: err } = await supabase
            .from('stock_inicial_tarjetas')
            .upsert(
                { caja_id: caja.id, codigo, anio, mes, cantidad_inicial: cantidad },
                { onConflict: 'caja_id,codigo,anio,mes' }
            )
        if (err) return { error: err.message }
        await cargar()
        return { error: null }
    }, [supabase, caja?.id, anio, mes, cargar])

    const registrarAumento = useCallback(async (codigo, cantidad, nota = null) => {
        if (!caja?.id || !fecha) return { error: 'Falta caja o fecha' }
        const { error: err } = await supabase
            .from('movimientos_stock_tarjetas')
            .insert({ caja_id: caja.id, codigo, fecha, cantidad, motivo: 'aumento', nota })
        if (err) return { error: err.message }
        await cargar()
        return { error: null }
    }, [supabase, caja?.id, fecha, cargar])

    const registrarConteo = useCallback(async (codigo, cantidadFinal, nota = null) => {
        if (!caja?.id || !fecha) return { error: 'Falta caja o fecha' }
        const saldoActual = calcularSaldo(codigo)
        const ajuste = cantidadFinal - saldoActual
        const { error: err } = await supabase
            .from('movimientos_stock_tarjetas')
            .insert({ caja_id: caja.id, codigo, fecha, cantidad: ajuste, motivo: 'conteo', nota })
        if (err) return { error: err.message }
        await cargar()
        return { error: null }
    }, [supabase, caja?.id, fecha, cargar])

    const calcularSaldo = useCallback((codigo) => {
        const inicial = stockInicial.find(s => s.codigo === codigo)?.cantidad_inicial || 0
        const totalVentas = ventas.filter(v => v.codigo === codigo).reduce((s, v) => s + Number(v.unidades || 0), 0)
        const totalMovs = movimientos.filter(m => m.codigo === codigo).reduce((s, m) => s + Number(m.cantidad || 0), 0)
        return inicial - totalVentas + totalMovs
    }, [stockInicial, ventas, movimientos])

    const saldosPorCodigo = useCallback(() => {
        const map = {}
        for (const s of stockInicial) map[s.codigo] = s.cantidad_inicial
        for (const v of ventas) map[v.codigo] = (map[v.codigo] || 0) - Number(v.unidades || 0)
        for (const m of movimientos) map[m.codigo] = (map[m.codigo] || 0) + Number(m.cantidad || 0)
        return map
    }, [stockInicial, ventas, movimientos])

    return {
        stockInicial, movimientos, ventas,
        loading, error,
        recargar: cargar,
        guardarStockInicial,
        registrarAumento,
        registrarConteo,
        calcularSaldo,
        saldosPorCodigo,
    }
}