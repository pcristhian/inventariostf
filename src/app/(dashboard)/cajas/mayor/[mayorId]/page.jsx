'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useParams } from 'next/navigation'
import Header from './components/Header'
import Tabla from './components/Tabla'
import TablaSkeleton from './components/TablaSkeleton'
import ModalStockInicial from './components/ModalStockInicial'
import ModalCerrarCaja from './components/ModalCerrarCaja'
import ModalCatalogo from './components/ModalCatalogo'
import CalendarioConPuntos from './components/CalendarioConPuntos'
import { useCatalogo } from '@/hooks/useCatalogo'
import { useVentasTarjetas } from '@/hooks/useVentasTarjetas'
import { useStockTarjetasMayor } from '@/hooks/useStockTarjetasMayor'
import { useCalendarioVentas } from '@/hooks/useCalendarioVentas'
import { createVentaSync } from '@/lib/ventaSync'
import { hoyBolivia } from '@/lib/fecha'

export default function CajaMayorPage() {
    const supabase = createClient()
    const router = useRouter()
    const params = useParams()
    const cajaId = Number(params?.mayorId)

    const [caja, setCaja] = useState(null)
    const [fecha, setFecha] = useState(hoyBolivia())
    const [totalDia, setTotalDia] = useState(0)
    const [loadingCaja, setLoadingCaja] = useState(true)
    const [errorCaja, setErrorCaja] = useState(null)
    const [modalStock, setModalStock] = useState(false)
    const [modalCerrar, setModalCerrar] = useState(false)
    const [modalCalendario, setModalCalendario] = useState(false)
    const [modalCatalogo, setModalCatalogo] = useState(false)
    const [estadoGuardado, setEstadoGuardado] = useState('guardado')

    useEffect(() => {
        if (!cajaId || Number.isNaN(cajaId)) { router.push('/cajas'); return }
        async function init() {
            const { data: cajaData, error } = await supabase
                .from('cajas').select('*').eq('id', cajaId).single()
            if (error || !cajaData) {
                setErrorCaja('No se encontró la caja')
                setLoadingCaja(false)
                return
            }
            setCaja(cajaData)
            setLoadingCaja(false)
        }
        init()
    }, [cajaId, supabase, router])

    const anio = Number(fecha.slice(0, 4))
    const mes = Number(fecha.slice(5, 7))

    const { catalogo, loading: loadingCat, error: errorCatalogo } = useCatalogo()
    const { bloques, lineas, loading, error, generarMasBloques } = useVentasTarjetas({ supabase, caja, fecha })
    const stockHook = useStockTarjetasMayor({ supabase, caja, fecha })
    const { diasConVentas, diasConAumentos, recargar: recargarCalendario } =
        useCalendarioVentas({ supabase, caja, anio, mes })

    const sync = useMemo(() => {
        if (!caja || !fecha) return null
        return createVentaSync({
            supabase, caja, fecha,
            onError: (e) => console.error('Sync:', e),
            onEstado: (est) => setEstadoGuardado(est),
        })
    }, [supabase, caja?.id, caja?.turno, fecha])

    useEffect(() => {
        recargarCalendario()
    }, [bloques, recargarCalendario])

    const handleTotalChange = useCallback((total) => {
        setTotalDia(total)
    }, [])

    if (loadingCaja) {
        return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-500">Cargando...</p></div>
    }
    if (errorCaja || !caja) {
        return <div className="min-h-screen flex items-center justify-center"><p className="text-red-600">{errorCaja || 'Caja no encontrada'}</p></div>
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Header
                caja={caja}
                fecha={fecha}
                setFecha={setFecha}
                totalDia={totalDia}
                onAbrirStock={() => setModalStock(true)}
                onAbrirCerrar={() => setModalCerrar(true)}
                onAbrirCalendario={() => setModalCalendario(true)}
                onAbrirCatalogo={() => setModalCatalogo(true)}
                estadoGuardado={estadoGuardado}
            />
            <main className="p-2">
                {errorCatalogo && <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-2 rounded mb-2 text-sm">{errorCatalogo}</div>}
                {error && <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-2 rounded mb-2 text-sm">{error}</div>}
                {loading || loadingCat || !sync ? (
                    <TablaSkeleton />
                ) : (
                    <Tabla
                        bloques={bloques}
                        lineas={lineas}
                        catalogo={catalogo}
                        sync={sync}
                        caja={caja}
                        fecha={fecha}
                        disabled={loading || loadingCat}
                        onNecesitaMas={() => generarMasBloques(20)}
                        onTotalChange={handleTotalChange}
                    />
                )}
            </main>

            <ModalStockInicial
                open={modalStock}
                onClose={() => setModalStock(false)}
                caja={caja}
                catalogo={catalogo}
                stockHook={stockHook}
            />

            <ModalCerrarCaja
                open={modalCerrar}
                onClose={() => setModalCerrar(false)}
                caja={caja}
                fecha={fecha}
                catalogo={catalogo}
                stockHook={stockHook}
                totalDia={totalDia}
            />

            <ModalCatalogo
                open={modalCatalogo}
                onClose={() => setModalCatalogo(false)}
                catalogo={catalogo}
            />

            <CalendarioConPuntos
                open={modalCalendario}
                onClose={() => setModalCalendario(false)}
                fechaActual={fecha}
                diasConVentas={diasConVentas}
                diasConAumentos={diasConAumentos}
                onSeleccionar={setFecha}
            />
        </div>
    )
}