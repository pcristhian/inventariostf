'use client'

import { useState, useEffect, useCallback } from 'react'
import { useDebounce } from '../hooks/useGuardado'

export default function EncabezadoTransito({ columnasTransito, supabase, onColumnasChange }) {
    const [nombresLocales, setNombresLocales] = useState({})
    const { debounce } = useDebounce()

    // 🆕 Solo inicializar nombresLocales cuando columnasTransito cambia de longitud o claves
    // (no en cada cambio de label, para evitar parpadeo)
    useEffect(() => {
        setNombresLocales(prev => {
            const next = { ...prev }
            columnasTransito.forEach(col => {
                if (next[col.key] === undefined) {
                    next[col.key] = col.label
                }
            })
            return next
        })
    }, [columnasTransito.map(c => c.key).join(',')])

    const guardarNombre = useCallback((colKey, nuevoNombre) => {
        setNombresLocales(prev => ({ ...prev, [colKey]: nuevoNombre }))
        debounce(`columna-${colKey}`, async () => {
            const nombreLimpio = (nuevoNombre || '').trim()
            if (!nombreLimpio) return

            const { error } = await supabase
                .from('transito_distribucion')
                .update({ nombre_columna: nombreLimpio })
                .eq('columna', colKey)

            if (error) console.error('Error actualizando nombre_columna:', error.message)

            onColumnasChange?.(colKey, nombreLimpio)
        })
    }, [supabase, debounce, onColumnasChange])

    return (
        <>
            {columnasTransito.map(col => (
                <th
                    key={col.key}
                    className="px-1 py-1 text-center w-20 font-bold text-[11px] border-r border-blue-600 sticky top-[41px] z-30 bg-blue-800 h-[32px]"
                >
                    <input
                        type="text"
                        value={nombresLocales[col.key] ?? col.label}
                        onChange={e => guardarNombre(col.key, e.target.value)}
                        className="w-full text-center bg-transparent text-white font-bold text-[11px] border-b border-blue-400 focus:border-white focus:outline-none placeholder-blue-300"
                        placeholder="Distribuidor"
                    />
                </th>
            ))}
        </>
    )
}