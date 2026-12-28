'use client'

import { motion } from 'framer-motion'

const FILAS = 8

export default function TablaSkeleton() {
    return (
        <div className="bg-white border-2 border-slate-300 rounded-lg shadow-md overflow-hidden">
            <div className="overflow-auto max-h-[calc(100vh-140px)]">
                <table className="w-full text-sm border-collapse">
                    <thead className="sticky top-0 z-30">
                        <tr className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white h-[41px]">
                            <th rowSpan={2} className="px-2 py-2 text-center w-20 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                <Shimmer className="h-4 w-12 mx-auto rounded" />
                            </th>
                            <th rowSpan={2} className="px-2 py-2 text-center w-24 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                <Shimmer className="h-4 w-16 mx-auto rounded" />
                            </th>
                            <th colSpan={4} className="px-2 py-1.5 text-center font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                <Shimmer className="h-4 w-24 mx-auto rounded" />
                            </th>
                            <th colSpan={4} className="px-2 py-1.5 text-center font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                <Shimmer className="h-4 w-24 mx-auto rounded" />
                            </th>
                            <th rowSpan={2} className="px-2 py-2 text-center w-24 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                <Shimmer className="h-4 w-16 mx-auto rounded" />
                            </th>
                            <th rowSpan={2} className="px-2 py-2 text-center w-24 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                <Shimmer className="h-4 w-16 mx-auto rounded" />
                            </th>
                            <th rowSpan={2} className="px-2 py-2 text-center w-24 font-bold text-xs border-r border-blue-600 sticky top-0 z-30 bg-blue-800 h-[41px]">
                                <Shimmer className="h-4 w-12 mx-auto rounded" />
                            </th>
                            <th rowSpan={2} className="px-2 py-2 text-center w-16 font-bold text-xs sticky top-0 z-30 bg-blue-800 h-[41px]">
                                <Shimmer className="h-4 w-10 mx-auto rounded" />
                            </th>
                        </tr>
                        <tr className="bg-blue-800 text-white">
                            {[1, 2, 3, 4].map(c => (
                                <th key={`caja-${c}`} className="px-2 py-1.5 text-center w-20 font-bold text-[11px] border-r border-blue-600 sticky top-[41px] z-30 bg-blue-800 h-[32px]">
                                    <Shimmer className="h-3 w-12 mx-auto rounded" />
                                </th>
                            ))}
                            {['Tilata', 'Dist 1', 'Dist 2', 'sb'].map(col => (
                                <th key={`tr-${col}`} className="px-2 py-1.5 text-center w-20 font-bold text-[11px] border-r border-blue-600 sticky top-[41px] z-30 bg-blue-800 h-[32px]">
                                    <Shimmer className="h-3 w-14 mx-auto rounded" />
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {Array.from({ length: FILAS }).map((_, idx) => (
                            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                {/* CORTE */}
                                <td className="px-2 py-1.5 border-r border-slate-200">
                                    <Shimmer className="h-5 w-12 mx-auto rounded" />
                                </td>
                                {/* CANT. SISTEMA */}
                                <td className="px-2 py-1.5 border-r border-slate-200">
                                    <Shimmer className="h-5 w-16 mx-auto rounded" />
                                </td>
                                {/* Caja 1-4 */}
                                {[1, 2, 3, 4].map(c => (
                                    <td key={`caja-${c}`} className="px-2 py-1.5 border-r border-slate-200">
                                        <Shimmer className="h-5 w-12 mx-auto rounded" />
                                    </td>
                                ))}
                                {/* Tránsito: Tilata, Dist 1, Dist 2, sb */}
                                {['Tilata', 'Dist 1', 'Dist 2', 'sb'].map(col => (
                                    <td key={`tr-${col}`} className="px-1.5 py-1 border-r border-slate-200">
                                        <Shimmer className="h-6 w-full rounded" />
                                    </td>
                                ))}
                                {/* TOTAL CUADERNOS */}
                                <td className="px-2 py-1.5 border-r border-slate-200">
                                    <Shimmer className="h-5 w-14 mx-auto rounded" />
                                </td>
                                {/* TOTAL ALMACÉN */}
                                <td className="px-1.5 py-1 border-r border-slate-200">
                                    <Shimmer className="h-6 w-full rounded" />
                                </td>
                                {/* TOTAL */}
                                <td className="px-2 py-1.5 border-r border-slate-200">
                                    <Shimmer className="h-5 w-14 mx-auto rounded" />
                                </td>
                                {/* OBS */}
                                <td className="px-2 py-1.5">
                                    <Shimmer className="h-5 w-10 mx-auto rounded" />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

function Shimmer({ className = '' }) {
    return (
        <motion.div
            className={`bg-slate-200/60 relative overflow-hidden ${className}`}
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