'use client'

import { motion } from 'framer-motion'

const FILAS = 8

function Shimmer({ className = '' }) {
    return (
        <motion.div
            className={`bg-slate-200 relative overflow-hidden ${className}`}
            initial={{ opacity: 0.6 }}
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        >
            <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent"
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            />
        </motion.div>
    )
}

export default function TablaSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {/* Tarjetas (izquierda) */}
            <div className="lg:col-span-2 bg-white border-2 border-slate-300 rounded-lg shadow-md overflow-hidden">
                <div className="px-3 py-2 bg-gradient-to-r from-blue-700 to-indigo-800 text-white font-bold text-sm uppercase tracking-wide">
                    Tarjetas
                </div>
                <div className="overflow-auto">
                    <table className="w-full text-xs sm:text-sm border-collapse">
                        <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10">
                            <tr>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-12 sm:w-16 font-bold text-[10px] sm:text-xs">CORTE</th>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">AUMENTOS</th>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">INICIAL</th>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">FINAL</th>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">VENTAS</th>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-16 sm:w-24 font-bold text-[10px] sm:text-xs">IMPORTE</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Array.from({ length: FILAS }).map((_, idx) => (
                                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                    {Array.from({ length: 6 }).map((_, colIdx) => (
                                        <td key={colIdx} className="px-1 sm:px-2 py-1 sm:py-1.5">
                                            <Shimmer className="h-5 w-full rounded" />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Recargas (derecha) */}
            <div className="bg-white border-2 border-slate-300 rounded-lg shadow-md overflow-hidden">
                <div className="px-3 py-2 bg-gradient-to-r from-purple-700 to-fuchsia-800 text-white font-bold text-sm uppercase tracking-wide">
                    Recargas
                </div>
                <div className="overflow-auto">
                    <table className="w-full text-xs sm:text-sm border-collapse">
                        <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10">
                            <tr>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-10 sm:w-14 font-bold text-[10px] sm:text-xs">CÓD</th>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">AUMENTOS</th>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">INICIAL</th>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">FINAL</th>
                                <th className="px-1 sm:px-2 py-1.5 text-center w-14 sm:w-20 font-bold text-[10px] sm:text-xs">VENTAS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                    {Array.from({ length: 5 }).map((_, colIdx) => (
                                        <td key={colIdx} className="px-1 sm:px-2 py-1 sm:py-1.5">
                                            <Shimmer className="h-5 w-full rounded" />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}