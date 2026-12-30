// src/hooks/useStockTarjetasMayor.js
'use client'

import { useState, useEffect, useCallback } from 'react'

function fechaStr(anio, mes, dia) {
    return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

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
        // Actualizar estado local sin recargar todo
        setStockInicial(prev => {
            const existe = prev.find(s => s.codigo === codigo)
            if (existe) {
                return prev.map(s => s.codigo === codigo ? { ...s, cantidad_inicial: cantidad } : s)
            }
            return [...prev, { caja_id: caja.id, codigo, anio, mes, cantidad_inicial: cantidad }]
        })
        return { error: null }
    }, [supabase, caja?.id, anio, mes])
    // Guarda un aumento en un slot ('aumento_1' o 'aumento_2') para el día actual.
    // Si ya existe un movimiento con esa nota, lo actualiza; si no, lo inserta.
    // Si cantidad === 0, borra el movimiento existente.
    const guardarAumentoSlot = useCallback(async (codigo, slot, cantidad) => {
        if (!caja?.id || !fecha) return { error: 'Falta caja o fecha' }
        const nota = slot === 1 ? 'aumento_1' : 'aumento_2'

        const { data: existente } = await supabase
            .from('movimientos_stock_tarjetas')
            .select('id')
            .eq('caja_id', caja.id).eq('codigo', codigo).eq('fecha', fecha)
            .eq('motivo', 'aumento').eq('nota', nota).maybeSingle()

        if (cantidad === 0 || cantidad === null || isNaN(cantidad)) {
            if (existente?.id) {
                const { error: err } = await supabase
                    .from('movimientos_stock_tarjetas').delete().eq('id', existente.id)
                if (err) return { error: err.message }
            }
        } else if (existente?.id) {
            const { error: err } = await supabase
                .from('movimientos_stock_tarjetas')
                .update({ cantidad }).eq('id', existente.id)
            if (err) return { error: err.message }
        } else {
            const { error: err } = await supabase
                .from('movimientos_stock_tarjetas')
                .insert({ caja_id: caja.id, codigo, fecha, cantidad, motivo: 'aumento', nota })
            if (err) return { error: err.message }
        }
        await cargar()
        return { error: null }
    }, [supabase, caja?.id, fecha, cargar])

    const registrarConteo = useCallback(async (codigo, cantidadFinal) => {
        if (!caja?.id || !fecha) return { error: 'Falta caja o fecha' }
        const { data: existente } = await supabase
            .from('movimientos_stock_tarjetas')
            .select('id')
            .eq('caja_id', caja.id).eq('codigo', codigo).eq('fecha', fecha)
            .eq('motivo', 'conteo').maybeSingle()

        // El conteo se guarda como el valor absoluto del saldo final real.
        // El ajuste se calcula en el frontend al mostrar.
        if (cantidadFinal === null || isNaN(cantidadFinal)) {
            if (existente?.id) {
                const { error: err } = await supabase
                    .from('movimientos_stock_tarjetas').delete().eq('id', existente.id)
                if (err) return { error: err.message }
            }
        } else if (existente?.id) {
            const { error: err } = await supabase
                .from('movimientos_stock_tarjetas')
                .update({ cantidad: cantidadFinal }).eq('id', existente.id)
            if (err) return { error: err.message }
        } else {
            const { error: err } = await supabase
                .from('movimientos_stock_tarjetas')
                .insert({ caja_id: caja.id, codigo, fecha, cantidad: cantidadFinal, motivo: 'conteo', nota: 'conteo_final' })
            if (err) return { error: err.message }
        }
        await cargar()
        return { error: null }
    }, [supabase, caja?.id, fecha, cargar])

    // Calcula los saldos del día para todos los códigos, recorriendo desde el día 1.
    // Devuelve por código: inicial, aumento1, aumento2, ventas, importe, corte, finalCalculado, finalReal
    const calcularSaldosDelDia = useCallback((fechaObjetivo) => {
        if (!anio || !mes || !fechaObjetivo) return {}
        const [aObj, mObj] = fechaObjetivo.split('-').map(Number)
        if (aObj !== anio || mObj !== mes) return {}

        const diaObjetivo = Number(fechaObjetivo.slice(8, 10))
        const codigos = new Set([
            ...stockInicial.map(s => s.codigo),
            ...ventas.map(v => v.codigo),
            ...movimientos.map(m => m.codigo),
        ])

        const resultado = {}

        for (const codigo of codigos) {
            const inicialMes = stockInicial.find(s => s.codigo === codigo)?.cantidad_inicial || 0
            let saldoFinalAnterior = inicialMes
            let saldoInicialDia = inicialMes
            let aumento1 = 0, aumento2 = 0, ventasDia = 0, importeDia = 0, corte = null

            for (let d = 1; d <= diaObjetivo; d++) {
                const f = fechaStr(anio, mes, d)
                const ventasDiaArr = ventas.filter(v => v.codigo === codigo && v.fecha === f)
                const vDia = ventasDiaArr.reduce((s, v) => s + Number(v.unidades || 0), 0)
                const iDia = ventasDiaArr.reduce((s, v) => s + Number(v.total || 0), 0)
                const movsDia = movimientos.filter(m => m.codigo === codigo && m.fecha === f)
                const a1 = movsDia.find(m => m.motivo === 'aumento' && m.nota === 'aumento_1')
                const a2 = movsDia.find(m => m.motivo === 'aumento' && m.nota === 'aumento_2')
                const c = movsDia.find(m => m.motivo === 'conteo')

                const a1Val = a1 ? Number(a1.cantidad || 0) : 0
                const a2Val = a2 ? Number(a2.cantidad || 0) : 0
                const cVal = c ? Number(c.cantidad || 0) : null

                const inicialEsteDia = d === 1 ? inicialMes : saldoFinalAnterior
                const finalCalc = inicialEsteDia + a1Val + a2Val - vDia
                const finalReal = cVal !== null ? cVal : finalCalc

                if (d === diaObjetivo) {
                    saldoInicialDia = inicialEsteDia
                    aumento1 = a1Val
                    aumento2 = a2Val
                    ventasDia = vDia
                    importeDia = iDia
                    corte = cVal
                }

                saldoFinalAnterior = finalReal
            }

            const finalCalculado = saldoInicialDia + aumento1 + aumento2 - ventasDia
            resultado[codigo] = {
                inicial: saldoInicialDia,
                aumento1,
                aumento2,
                ventas: ventasDia,
                importe: importeDia,
                corte,
                finalCalculado,
                finalReal: corte !== null ? corte : finalCalculado,
            }
        }

        return resultado
    }, [anio, mes, stockInicial, ventas, movimientos])

    return {
        stockInicial, movimientos, ventas,
        loading, error,
        recargar: cargar,
        guardarStockInicial,
        guardarAumentoSlot,
        registrarConteo,
        calcularSaldosDelDia,
    }
}