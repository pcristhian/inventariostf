'use client'

import { useState, useEffect, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'

const CAJAS = [
    { id: 1, nombre: 'Caja 1', turno: 'Mañana', tipo: 'Mayor', href: '/cajas/mayor/1', color: 'from-blue-600 to-blue-700', icon: '🏦' },
    { id: 2, nombre: 'Caja 2', turno: 'Mañana', tipo: 'Menor', href: '/cajas/menor/2', color: 'from-amber-500 to-amber-600', icon: '🏪' },
    { id: 3, nombre: 'Caja 3', turno: 'Tarde', tipo: 'Mayor', href: '/cajas/mayor/3', color: 'from-indigo-600 to-indigo-700', icon: '🏦' },
    { id: 4, nombre: 'Caja 4', turno: 'Tarde', tipo: 'Menor', href: '/cajas/menor/4', color: 'from-orange-500 to-orange-600', icon: '🏪' },
]
const DISTRIBUCION = [
    { id: 1, nombre: 'Dist 1', href: '/distribucion/1', color: 'from-rose-600 to-rose-700', icon: '🚚' },
    { id: 2, nombre: 'Dist 2', href: '/distribucion/2', color: 'from-fuchsia-600 to-fuchsia-700', icon: '🚚' },
    { id: 3, nombre: 'Dist 3', href: '/distribucion/3', color: 'from-violet-600 to-violet-700', icon: '🚚' },
    { id: 4, nombre: 'Dist 4', href: '/distribucion/4', color: 'from-pink-600 to-pink-700', icon: '🚚' },
    { id: 5, nombre: 'Dist 5', href: '/distribucion/5', color: 'from-red-600 to-red-700', icon: '🚚' },
]

function CajasMenuContent() {
    const supabase = createClient()
    const router = useRouter()
    const searchParams = useSearchParams()
    const [user, setUser] = useState(null)
    const [rol, setRol] = useState(null)
    const [loading, setLoading] = useState(true)
    const [modalPass, setModalPass] = useState(false)
    const [pass, setPass] = useState('')
    const [errorPass, setErrorPass] = useState('')
    const [verificando, setVerificando] = useState(false)
    const [destinoPass, setDestinoPass] = useState(null)
    const [aviso, setAviso] = useState('')

    const esAdmin = rol === 'admin'

    useEffect(() => {
        async function init() {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) { router.push('/login'); return }
            setUser(user)

            const { data: usuario } = await supabase
                .from('usuarios_sistema')
                .select('rol')
                .eq('user_id', user.id)
                .maybeSingle()

            if (!usuario) {
                await supabase.auth.signOut()
                router.push('/login')
                return
            }

            setRol(usuario.rol)

            // Si viene rebotado del middleware
            if (searchParams.get('acceso') === 'denegado') {
                setAviso('No tenés permisos para acceder a ese módulo.')
                // Limpiar el query param
                router.replace('/cajas')
                // Auto-ocultar el aviso
                setTimeout(() => setAviso(''), 4000)
            }

            setLoading(false)
        }
        init()
    }, [])

    const abrirInventario = (href) => {
        if (!esAdmin) {
            setAviso('Acceso restringido: solo administradores.')
            setTimeout(() => setAviso(''), 3000)
            return
        }
        setDestinoPass(href)
        setPass('')
        setErrorPass('')
        setModalPass(true)
    }

    const confirmarPassword = async () => {
        if (!pass) { setErrorPass('Ingresá la contraseña'); return }
        setVerificando(true)
        setErrorPass('')

        const { error } = await supabase.auth.signInWithPassword({
            email: user.email,
            password: pass,
        })

        setVerificando(false)

        if (error) {
            setErrorPass('Contraseña incorrecta')
            return
        }

        setModalPass(false)
        router.push(destinoPass || '/inventario/tarjetas')
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') confirmarPassword()
    }

    if (loading || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-gray-500">Cargando...</p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
            {/* Header (igual que antes) */}
            <div className="bg-white border-b-2 border-blue-200 shadow-sm">
                <div className="px-6 py-4 flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Sistema de Cajas</h1>
                        <p className="text-sm text-slate-500">
                            Bienvenido, {user.email}
                            {rol && (
                                <span className="ml-2 inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 uppercase">
                                    {rol}
                                </span>
                            )}
                        </p>
                    </div>
                    <button
                        onClick={() => supabase.auth.signOut().then(() => router.push('/login'))}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-red-600 hover:text-white font-semibold text-sm transition-all duration-150 shadow-sm"
                    >
                        Cerrar sesión
                    </button>
                </div>
            </div>

            <main className="p-6 max-w-6xl mx-auto">

                {/* Aviso flotante */}
                <AnimatePresence>
                    {aviso && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="fixed top-4 right-4 z-50 bg-red-600 text-white px-4 py-3 rounded-lg shadow-lg font-semibold text-sm"
                        >
                            {aviso}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Cajas - todos */}
                <div className="mb-8">
                    <h2 className="text-lg font-bold text-slate-700 mb-3 flex items-center gap-2">
                        <span className="w-1 h-6 bg-blue-600 rounded" />
                        Cajas
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {CAJAS.map((c, idx) => (
                            <motion.div
                                key={c.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                            >
                                <Link
                                    href={c.href}
                                    className={`block bg-gradient-to-br ${c.color} rounded-xl p-5 shadow-md hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 text-white`}
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <span className="text-4xl">{c.icon}</span>
                                        <span className="text-xs font-bold bg-white/20 rounded-full px-2 py-0.5">{c.turno}</span>
                                    </div>
                                    <h3 className="text-xl font-bold">{c.nombre}</h3>
                                    <p className="text-sm text-white/80">Caja {c.tipo}</p>
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Inventarios - visibles para todos, clic valida rol */}
                <div className="mb-8">
                    <h2 className="text-lg font-bold text-slate-700 mb-3 flex items-center gap-2">
                        <span className="w-1 h-6 bg-emerald-600 rounded" />
                        Inventarios
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <motion.button
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            onClick={() => abrirInventario('/inventario/tarjetas')}
                            className={`block bg-gradient-to-br from-emerald-600 to-teal-700 rounded-xl p-5 shadow-md hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 text-white text-left ${!esAdmin ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                            <div className="flex items-start justify-between mb-4">
                                <span className="text-4xl">📊</span>
                                <span className="text-xs font-bold bg-white/20 rounded-full px-2 py-0.5 flex items-center gap-1">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                    {esAdmin ? 'Protegido' : 'Solo admin'}
                                </span>
                            </div>
                            <h3 className="text-xl font-bold">Inventario de Tarjetas</h3>
                            <p className="text-sm text-white/80">
                                {esAdmin ? 'Requiere contraseña' : 'Acceso restringido'}
                            </p>
                        </motion.button>
                    </div>
                </div>

                {/* Distribución - visibles para todos, clic valida rol */}
                <div>
                    <h2 className="text-lg font-bold text-slate-700 mb-3 flex items-center gap-2">
                        <span className="w-1 h-6 bg-rose-600 rounded" />
                        Distribución
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        {DISTRIBUCION.map((d, idx) => (
                            <motion.button
                                key={d.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 + idx * 0.05 }}
                                onClick={() => abrirInventario(d.href)}
                                className={`block bg-gradient-to-br ${d.color} rounded-xl p-5 shadow-md hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 text-white text-left ${!esAdmin ? 'opacity-60 cursor-not-allowed' : ''}`}
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <span className="text-4xl">{d.icon}</span>
                                    <span className="text-xs font-bold bg-white/20 rounded-full px-2 py-0.5 flex items-center gap-1">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                        </svg>
                                        {esAdmin ? 'Protegido' : 'Solo admin'}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold">{d.nombre}</h3>
                                <p className="text-sm text-white/80">
                                    {esAdmin ? 'Requiere contraseña' : 'Acceso restringido'}
                                </p>
                            </motion.button>
                        ))}
                    </div>
                </div>
            </main>

            {/* Modal de contraseña (solo se abre si esAdmin) */}
            <AnimatePresence>
                {modalPass && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                        onClick={() => setModalPass(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                            className="bg-white rounded-lg shadow-2xl w-full max-w-sm p-6"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">Acceso protegido</h3>
                                    <p className="text-xs text-slate-500">Ingresá tu contraseña para continuar</p>
                                </div>
                            </div>

                            <input
                                type="password"
                                value={pass}
                                onChange={e => setPass(e.target.value)}
                                onKeyDown={handleKeyDown}
                                autoFocus
                                placeholder="Contraseña"
                                className="w-full border-2 border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200 mb-2"
                            />

                            {errorPass && (
                                <p className="text-xs text-red-600 font-semibold mb-2">{errorPass}</p>
                            )}

                            <div className="flex justify-end gap-2 mt-2">
                                <button
                                    onClick={() => setModalPass(false)}
                                    className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold text-sm transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={confirmarPassword}
                                    disabled={verificando}
                                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 font-semibold text-sm shadow-sm transition-colors disabled:opacity-50"
                                >
                                    {verificando ? 'Verificando...' : 'Ingresar'}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

export default function CajasMenuPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-gray-500">Cargando...</p>
            </div>
        }>
            <CajasMenuContent />
        </Suspense>
    )
}