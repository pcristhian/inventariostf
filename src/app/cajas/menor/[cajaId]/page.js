'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useParams } from 'next/navigation'
import { AnimatePresence } from 'framer-motion'
import Header from './components/Header'
import TablaMenor from './components/TablaMenor'
import TablaRecargas from './components/TablaRecargas'
import TablaResumen from './components/TablaResumen'
import TablaSkeleton from './components/TablaSkeleton'
import ModalStockInicial from './components/ModalStockInicial'
import { useCatalogo } from './hooks/useCatalogo'
import { useStockInicial } from './hooks/useStockInicial'
import { useCerrarCaja } from './hooks/useCerrarCaja'
import { hoyBolivia } from '@/lib/fecha'

export default function CajaMenorPage() {
    const supabase = createClient()
    const router = useRouter()
    const params = useParams()
    const cajaId = Number(params?.cajaId)

    const [caja, setCaja] = useState(null)
    const [user, setUser] = useState(null)
    const [fecha, setFecha] = useState(hoyBolivia())
    const [loadingCaja, setLoadingCaja] = useState(true)
    const [errorCaja, setErrorCaja] = useState(null)
    const [modalStock, setModalStock] = useState(false)
    const [stockInicialLocales, setStockInicialLocales] = useState({})
    const [aumentosLocales, setAumentosLocales] = useState({})
    const [finalesLocales, setFinalesLocales] = useState({})
    const [totalTarjetasLocal, setTotalTarjetasLocal] = useState(0)
    const [totalRecargasLocal, setTotalRecargasLocal] = useState(0)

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

    const { catalogo, loading: loadingCat } = useCatalogo(caja?.id)
    const esDia1 = fecha.endsWith('-01')

    const {
        catalogo: catStock,
        stock: stockInicial,
        stockCompartido,
        cargadoPorCaja,
        ultimaActualizacion: ultStock,
        recargar: recargarStock,
    } = useStockInicial(caja?.id)

    const {
        tarjetas,
        recargas,
        totalTarjetas,
        totalRecargas,
        totalGeneral,
        loading: loadingCerrar,
        recargar: recargarCerrar,
    } = useCerrarCaja(caja?.id, fecha)

    useEffect(() => {
        setStockInicialLocales({ ...stockInicial })
    }, [stockInicial])

    useEffect(() => {
        const aum = {}
        const fin = {}
        tarjetas.forEach(t => {
            aum[t.codigo] = t.aumento ?? 0
            fin[t.codigo] = t.stockFinal ?? 0
        })
        recargas.forEach(r => {
            aum[r.codigo] = r.aumento ?? 0
            fin[r.codigo] = r.stockFinal ?? 0
        })
        setAumentosLocales(aum)
        setFinalesLocales(fin)
    }, [tarjetas, recargas])

    const onStockInicialGuardado = useCallback((codigo, cantidad) => {
        setStockInicialLocales(prev => ({ ...prev, [codigo]: cantidad }))
    }, [])

    const onFilaGuardada = useCallback((codigo, campo, cantidad) => {
        if (campo === 'aumento') {
            setAumentosLocales(prev => ({ ...prev, [codigo]: cantidad }))
        } else {
            setFinalesLocales(prev => ({ ...prev, [codigo]: cantidad }))
        }
    }, [])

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

    const totalDia = totalTarjetasLocal + totalRecargasLocal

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
                />
            </AnimatePresence>
            <main className="p-3">
                <AnimatePresence mode="wait">
                    {loadingCerrar || loadingCat ? (
                        <TablaSkeleton key="skeleton" />
                    ) : (
                        <div key="contenido">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                                <div className="lg:col-span-2">
                                    <TablaMenor
                                        filas={tarjetas}
                                        caja={caja}
                                        fecha={fecha}
                                        supabase={supabase}
                                        onFilaGuardada={onFilaGuardada}
                                        onTotalChange={setTotalTarjetasLocal}
                                    />
                                </div>
                                <div className="flex flex-col gap-3">
                                    <TablaRecargas
                                        filas={recargas}
                                        caja={caja}
                                        fecha={fecha}
                                        supabase={supabase}
                                        onFilaGuardada={onFilaGuardada}
                                        onTotalChange={setTotalRecargasLocal}
                                    />
                                    <TablaResumen
                                        totalTarjetas={totalTarjetasLocal}
                                        totalRecargas={totalRecargasLocal}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </AnimatePresence>
            </main>

            <ModalStockInicial
                open={modalStock}
                onClose={() => setModalStock(false)}
                caja={caja}
                catalogo={catStock}
                stock={stockInicialLocales}
                stockCompartido={stockCompartido}
                cargadoPorCaja={cargadoPorCaja}
                supabase={supabase}
                onStockInicialGuardado={onStockInicialGuardado}
                recargar={recargarStock}
                ultimaActualizacion={ultStock}
            />
        </div>
    )
}