'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'

const CAJAS = [
    { id: 1, nombre: 'Caja 1', tipo: 'mayor', turno: 'Mañana', icono: '🏦' },
    { id: 2, nombre: 'Caja 2', tipo: 'menor', turno: 'Mañana', icono: '🏪' },
    { id: 3, nombre: 'Caja 3', tipo: 'mayor', turno: 'Tarde', icono: '🏦' },
    { id: 4, nombre: 'Caja 4', tipo: 'menor', turno: 'Tarde', icono: '🏪' },
]

const DISTRIBUCIONES = [
    { id: 1, icono: '🚚' },
    { id: 2, icono: '🚚' },
    { id: 3, icono: '🚚' },
    { id: 4, icono: '🚚' },
    { id: 5, icono: '🚚' },
]

const ESTILO_CAJA = {
    mayor: {
        card: 'bg-blue-50 border-blue-200 hover:border-blue-500 hover:shadow-blue-200/50',
        badge: 'bg-blue-200 text-blue-800',
        titulo: 'text-blue-900 group-hover:text-blue-600',
        decorativo: 'bg-blue-200',
        subtitulo: 'text-blue-600',
    },
    menor: {
        card: 'bg-orange-50 border-orange-200 hover:border-orange-500 hover:shadow-orange-200/50',
        badge: 'bg-orange-200 text-orange-800',
        titulo: 'text-orange-900 group-hover:text-orange-600',
        decorativo: 'bg-orange-200',
        subtitulo: 'text-orange-600',
    },
}

const container = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: { staggerChildren: 0.06, delayChildren: 0.1 },
    },
}

const item = {
    hidden: { opacity: 0, y: 16, scale: 0.96 },
    show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.3, ease: 'easeOut' } },
}

export default function MenuPage() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-6">
            <div className="max-w-5xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="mb-10"
                >
                    <h1 className="text-4xl font-black text-slate-800 tracking-tight">
                        Menú principal
                    </h1>
                    <p className="text-slate-500 font-semibold mt-1">
                        Elegí una sección para empezar
                    </p>
                </motion.div>

                {/* Cajas */}
                <section className="mb-10">
                    <motion.h2
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: 0.1 }}
                        className="text-sm font-black text-slate-700 mb-3 uppercase tracking-widest flex items-center gap-2"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                        Cajas
                    </motion.h2>
                    <motion.div
                        variants={container}
                        initial="hidden"
                        animate="show"
                        className="grid grid-cols-2 sm:grid-cols-4 gap-4"
                    >
                        {CAJAS.map(c => {
                            const e = ESTILO_CAJA[c.tipo]
                            return (
                                <motion.div key={c.id} variants={item}>
                                    <Link
                                        href={`/cajas/${c.tipo}/${c.id}`}
                                        className={`group relative block border-2 rounded-2xl p-5 hover:shadow-2xl hover:-translate-y-1 transition-all duration-200 overflow-hidden ${e.card}`}
                                    >
                                        <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-50 group-hover:scale-125 transition-transform duration-500 ${e.decorativo}`} />
                                        <div className="relative">
                                            <div className="flex items-start justify-between mb-3">
                                                <span className="text-4xl group-hover:scale-110 transition-transform duration-200">
                                                    {c.icono}
                                                </span>
                                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${e.badge}`}>
                                                    {c.tipo.toUpperCase()}
                                                </span>
                                            </div>
                                            <div className={`text-lg font-black transition-colors ${e.titulo}`}>
                                                {c.nombre}
                                            </div>
                                            <p className={`text-sm font-semibold ${e.subtitulo}`}>{c.turno}</p>
                                        </div>
                                    </Link>
                                </motion.div>
                            )
                        })}
                    </motion.div>
                </section>

                {/* Inventarios */}
                <section className="mb-10">
                    <motion.h2
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: 0.2 }}
                        className="text-sm font-black text-emerald-700 mb-3 uppercase tracking-widest flex items-center gap-2"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                        Inventarios
                    </motion.h2>
                    <motion.div
                        variants={container}
                        initial="hidden"
                        animate="show"
                        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                    >
                        <motion.div variants={item}>
                            <Link
                                href="/inventario/tarjetas"
                                className="group relative block bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-5 hover:border-emerald-500 hover:shadow-2xl hover:shadow-emerald-200/50 hover:-translate-y-1 transition-all duration-200 overflow-hidden"
                            >
                                <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-emerald-200 opacity-50 group-hover:scale-125 transition-transform duration-500" />
                                <div className="relative flex items-center gap-4">
                                    <span className="text-4xl group-hover:scale-110 transition-transform duration-200">
                                        📊
                                    </span>
                                    <div>
                                        <div className="text-lg font-black text-emerald-900 group-hover:text-emerald-600 transition-colors">
                                            Mi cuadre
                                        </div>
                                        <p className="text-sm text-emerald-600 font-semibold">
                                            Inventario de tarjetas
                                        </p>
                                    </div>
                                </div>
                            </Link>
                        </motion.div>
                    </motion.div>
                </section>

                {/* Distribución */}
                <section>
                    <motion.h2
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: 0.3 }}
                        className="text-sm font-black text-purple-700 mb-3 uppercase tracking-widest flex items-center gap-2"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-600" />
                        Distribución
                    </motion.h2>
                    <motion.div
                        variants={container}
                        initial="hidden"
                        animate="show"
                        className="grid grid-cols-2 sm:grid-cols-5 gap-4"
                    >
                        {DISTRIBUCIONES.map(d => (
                            <motion.div key={d.id} variants={item}>
                                <Link
                                    href={`/distribucion/${d.id}`}
                                    className="group relative block bg-purple-50 border-2 border-purple-200 rounded-2xl p-4 hover:border-purple-500 hover:shadow-2xl hover:shadow-purple-200/50 hover:-translate-y-1 transition-all duration-200 overflow-hidden text-center"
                                >
                                    <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full bg-purple-200 opacity-50 group-hover:scale-125 transition-transform duration-500" />
                                    <div className="relative">
                                        <span className="text-3xl block mb-2 group-hover:scale-110 transition-transform duration-200">
                                            {d.icono}
                                        </span>
                                        <div className="text-base font-black text-purple-900 group-hover:text-purple-600 transition-colors">
                                            Dist. {d.id}
                                        </div>
                                    </div>
                                </Link>
                            </motion.div>
                        ))}
                    </motion.div>
                </section>
            </div>
        </div>
    )
}