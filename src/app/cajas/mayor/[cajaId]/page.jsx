'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useParams } from 'next/navigation'
import { AnimatePresence } from 'framer-motion'
import Header from './components/Header'
import Tabla from './components/Tabla'
import TablaSkeleton from './components/TablaSkeleton'
import ModalStockInicial from './components/ModalStockInicial'
import ModalCerrarCaja from './components/ModalCerrarCaja'
import { useCatalogo } from './hooks/useCatalogo'
import { useBloques } from './hooks/useBloques'
import { useStockInicial } from './hooks/useStockInicial'
import { useCerrarCaja } from './hooks/useCerrarCaja'
import { hoyBolivia } from '@/lib/fecha'

const TABLAS = ['ventas_lineas_tarjetas', 'ventas_lineas_chips', 'ventas_lineas_recargas']

export default function CajaMayorPage() {
    const supabase = createClient()
    const router = useRouter()
    const params = useParams()
    const cajaId = Number(params?.cajaId)

    const [caja, setCaja] = useState(null)
    const [user, setUser] = useState(null)
    const [fecha, setFecha] = useState(hoyBolivia())
    const [totalDia, setTotalDia] = useState(0)
    const [loadingCaja, setLoadingCaja] = useState(true)
    const [errorCaja, setErrorCaja] = useState(null)
    const [modalStock, setModalStock] = useState(false)
    const [modalCerrar, setModalCerrar] = useState(false)

    useEffect(() => {
        if (!cajaId || Number.isNaN(cajaId)) { router.push('/cajas'); return }
        async function init() {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) { router.push('/login'); return }
            setUser(user)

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
    }, [cajaId])

    const tipoCaja = caja?.tipo?.toLowerCase()

    const { catalogo, stock, loading: loadingCat, error: errorCatalogo } = useCatalogo(caja?.id, tipoCaja)
    const { bloques, lineas, loading, error, recargar: recargarBloques } = useBloques(
        caja?.id, caja?.turno, fecha
    )

    const esDia1 = fecha.endsWith('-01')

    const {
        catalogo: catStock,
        stock: stockInicial,
        stockCompartido,
        cargadoPorCaja,
        ultimaActualizacion: ultStock,
        recargar: recargarStock,
        loading: loadingStock,
    } = useStockInicial(caja?.id, tipoCaja)

    const {
        catalogo: catCerrar,
        stockInicial: stIni,
        aumentos1,
        aumentos2,
        ventas,
        importes,
        ultimaActualizacion: ultCerrar,
        recargar: recargarCerrar,
        loading: loadingCerrar,
    } = useCerrarCaja(caja?.id, fecha, tipoCaja)

    const recalcularTotal = useCallback(async () => {
        if (!caja?.id || !fecha) return

        const { data: bloquesData, error: errB } = await supabase
            .from('ventas_bloques').select('id').eq('caja_id', caja.id).eq('fecha', fecha)

        if (errB) { console.error('Total:', errB.message); return }
        const ids = (bloquesData || []).map(b => b.id)
        if (ids.length === 0) { setTotalDia(0); return }

        const results = await Promise.all(
            TABLAS.map(t => supabase.from(t).select('total').in('bloque_id', ids))
        )
        const total = results.reduce((s, r) =>
            s + (r.data || []).reduce((a, l) => a + Number(l.total || 0), 0), 0)
        setTotalDia(total)
    }, [caja?.id, fecha])

    useEffect(() => { recalcularTotal() }, [recalcularTotal, lineas])

    if (loadingCaja || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-gray-500">Cargando...</p>
            </div>
        )
    }

    if (errorCaja || !caja) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-red-600">{errorCaja || 'Caja no encontrada'}</p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <AnimatePresence mode="wait">
                <Header
                    key="header"
                    caja={caja}
                    user={user}
                    fecha={fecha}
                    setFecha={setFecha}
                    totalDia={totalDia}
                    esDia1={esDia1}
                    onAbrirStock={() => setModalStock(true)}
                    onAbrirCerrar={() => { recargarCerrar(); setModalCerrar(true) }}
                    loadingCerrar={loadingCerrar}
                />
            </AnimatePresence>
            <main className="p-2">
                {errorCatalogo && (
                    <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-2 rounded mb-2 text-sm">{errorCatalogo}</div>
                )}
                {error && (
                    <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-2 rounded mb-2 text-sm">{error}</div>
                )}
                {loading || loadingCat ? (
                    <TablaSkeleton />
                ) : (
                    <Tabla
                        bloques={bloques}
                        lineas={lineas}
                        catalogo={catalogo}
                        stock={stock}
                        supabase={supabase}
                        onVentaGuardada={recalcularTotal}
                        caja={caja}
                        fecha={fecha}
                        recargarBloques={recargarBloques}
                        disabled={loading || loadingStock || loadingCerrar || loadingCat}
                    />
                )}
            </main>

            <ModalStockInicial
                open={modalStock}
                onClose={() => { setModalStock(false); recargarStock() }}
                caja={caja}
                catalogo={catStock}
                stock={stockInicial}
                stockCompartido={stockCompartido}
                cargadoPorCaja={cargadoPorCaja}
                supabase={supabase}
                onSaved={recargarStock}
                recargar={recargarStock}
                ultimaActualizacion={ultStock}
                loading={loadingStock}
            />

            <ModalCerrarCaja
                open={modalCerrar}
                onClose={() => { setModalCerrar(false); recargarCerrar() }}
                caja={caja}
                fecha={fecha}
                catalogo={catCerrar}
                stockInicial={stIni}
                aumentos1={aumentos1}
                aumentos2={aumentos2}
                ventas={ventas}
                importes={importes}
                supabase={supabase}
                onSaved={recargarCerrar}
                recargar={recargarCerrar}
                ultimaActualizacion={ultCerrar}
                loading={loadingCerrar}
            />
        </div>
    )
}