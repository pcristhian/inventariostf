'use client'

import { useMemo, useState, useRef, useEffect, useCallback } from 'react'
import Bloque from './Bloque'
import ModalGrupoTotales from './ModalGrupoTotales'

const BLOQUES_POR_PAGINA = 20

export default function Tabla({ bloques, lineas, catalogo, supabase, onVentaGuardada, caja, fecha, disabled }) {
    const [visibles, setVisibles] = useState(BLOQUES_POR_PAGINA)
    const [grupoActivo, setGrupoActivo] = useState(null)
    const [modalGrupo, setModalGrupo] = useState(null)
    const scrollRef = useRef(null)

    useEffect(() => {
        setVisibles(BLOQUES_POR_PAGINA)
        if (scrollRef.current) scrollRef.current.scrollTop = 0
    }, [bloques.length, fecha, caja?.id])

    const handleScroll = useCallback((e) => {
        const el = e.currentTarget
        const cercaDelFinal = el.scrollHeight - el.scrollTop - el.clientHeight < 200
        if (cercaDelFinal && visibles < bloques.length) {
            setVisibles(v => Math.min(v + BLOQUES_POR_PAGINA, bloques.length))
        }
    }, [visibles, bloques.length])

    const colorPorBloque = useMemo(() => {
        const map = {}
        if (grupoActivo) {
            grupoActivo.bloques.forEach(n => { map[n] = grupoActivo.color })
        }
        return map
    }, [grupoActivo])

    const handleDropTotal = useCallback((origen, destino) => {
        const inicio = Math.min(origen, destino)
        const fin = Math.max(origen, destino)
        const nums = []
        for (let n = inicio; n <= fin; n++) nums.push(n)

        const color = grupoActivo?.color === 'azul' ? 'rojo' : 'azul'
        const grupo = {
            id: `${Date.now()}`,
            color,
            bloques: nums,
            inicio,
            fin,
        }
        setGrupoActivo(grupo)
        setModalGrupo(grupo)
    }, [grupoActivo])

    const handleClickTotal = useCallback((numeroBloque) => {
        if (!grupoActivo) return
        if (grupoActivo.bloques.includes(numeroBloque)) {
            setModalGrupo(grupoActivo)
        }
    }, [grupoActivo])

    const handleCerrarModal = useCallback(() => {
        setModalGrupo(null)
        setGrupoActivo(null)
    }, [])

    const bloquesRender = useMemo(() => {
        return bloques.slice(0, visibles).map((bloque, idx) => (
            <Bloque
                key={bloque.numero_bloque}
                bloque={bloque}
                lineas={lineas[bloque.numero_bloque]}
                catalogo={catalogo}
                supabase={supabase}
                colorIdx={idx % 2}
                onVentaGuardada={onVentaGuardada}
                caja={caja}
                fecha={fecha}
                disabled={disabled}
                colorTotal={colorPorBloque[bloque.numero_bloque] || null}
                onDropTotal={handleDropTotal}
                onClickTotal={handleClickTotal}
            />
        ))
    }, [bloques, lineas, catalogo, supabase, onVentaGuardada, caja, fecha, disabled, visibles, colorPorBloque, handleDropTotal, handleClickTotal])

    return (
        <div className="bg-white border-2 border-slate-300 rounded-lg shadow-md overflow-hidden">
            <div
                ref={scrollRef}
                onScroll={handleScroll}
                className="overflow-auto max-h-[calc(100vh-140px)]"
            >
                <table className="w-full text-sm border-collapse min-w-[900px]">
                    <thead className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white sticky top-0 z-10">
                        <tr>
                            <th className="px-2 py-2 text-center w-12 font-bold">#</th>
                            <th className="px-2 py-2 text-center w-24 font-bold">COD</th>
                            <th className="px-2 py-2 text-center w-24 font-bold">UNID</th>
                            <th className="px-2 py-2 text-center w-24 font-bold">P. U.</th>
                            <th className="px-2 py-2 text-center w-28 font-bold">SUBTOTAL</th>
                            <th className="px-2 py-2 text-center w-32 font-bold">TARJETA</th>
                            <th className="px-2 py-2 text-center w-36 font-bold">TOTAL</th>
                            <th className="px-2 py-2 text-center w-36 font-bold">PAGADO</th>
                            <th className="px-2 py-2 text-center w-32 font-bold">CAMBIO</th>
                            <th className="px-2 py-2 text-center w-36 font-bold">VENDIDO A</th>
                        </tr>
                    </thead>
                    <tbody>
                        {bloquesRender}
                    </tbody>
                </table>
                {visibles < bloques.length && (
                    <div className="text-center py-3 text-xs text-slate-500 font-semibold">
                        Mostrando {visibles} de {bloques.length} bloques · seguí scrolleando para ver más
                    </div>
                )}
            </div>

            <ModalGrupoTotales
                open={!!modalGrupo}
                onClose={handleCerrarModal}
                bloques={bloques}
                lineas={lineas}
                grupo={modalGrupo}
                color={modalGrupo?.color}
            />
        </div>
    )
}