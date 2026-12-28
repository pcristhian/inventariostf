'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()
    const supabase = createClient()

    async function handleLogin(e) {
        e.preventDefault()
        setError('')
        setLoading(true)

        const { data: { user }, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        })

        if (error) {
            setLoading(false)
            setError(error.message)
            return
        }

        const { data: usuario } = await supabase
            .from('usuarios_sistema')
            .select('rol')
            .eq('user_id', user.id)
            .maybeSingle()

        if (!usuario) {
            await supabase.auth.signOut()
            setLoading(false)
            setError('Tu usuario no tiene acceso al sistema.')
            return
        }

        setLoading(false)
        router.push('/cajas')
        router.refresh()
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
            <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="w-full max-w-md"
            >
                <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-8">
                    {/* Logo / título */}
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-center mb-6"
                    >
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 shadow-lg mb-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18m-9-4v8m-7-8h14a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2z" />
                            </svg>
                        </div>
                        <h1 className="text-2xl font-bold text-slate-900">Sistema de Cajas</h1>
                        <p className="text-sm text-slate-500 mt-1">Iniciá sesión para continuar</p>
                    </motion.div>

                    <form onSubmit={handleLogin} className="space-y-4">
                        {/* Email */}
                        <motion.div
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.15 }}
                        >
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                                Correo electrónico
                            </label>
                            <input
                                type="email"
                                placeholder="tu@email.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-3 py-2.5 border-2 border-slate-300 rounded-lg text-sm font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition-shadow"
                                required
                            />
                        </motion.div>

                        {/* Password */}
                        <motion.div
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 }}
                        >
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1">
                                Contraseña
                            </label>
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-3 py-2.5 border-2 border-slate-300 rounded-lg text-sm font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 transition-shadow"
                                required
                            />
                        </motion.div>

                        {/* Error */}
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-red-50 border border-red-300 text-red-700 px-3 py-2 rounded-lg text-sm font-semibold"
                            >
                                {error}
                            </motion.div>
                        )}

                        {/* Botón */}
                        <motion.button
                            type="submit"
                            disabled={loading}
                            whileHover={{ scale: loading ? 1 : 1.02 }}
                            whileTap={{ scale: loading ? 1 : 0.98 }}
                            className="w-full bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-2.5 rounded-lg font-bold text-sm shadow-md hover:shadow-lg transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Ingresando...' : 'Entrar'}
                        </motion.button>
                    </form>
                </div>
            </motion.div>
        </div>
    )
}