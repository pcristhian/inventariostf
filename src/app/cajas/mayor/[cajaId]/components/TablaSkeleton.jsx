'use client'

import { motion } from 'framer-motion'

const FILAS_SKELETON = 8

export default function TablaSkeleton() {
    return (
        <div className="bg-white border-2 border-slate-300 rounded-lg shadow-md overflow-hidden">
            <div className="overflow-auto max-h-[calc(100vh-140px)]">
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
                        {Array.from({ length: FILAS_SKELETON }).map((_, idx) => {
                            const bgColor = idx % 2 === 0 ? 'bg-white' : 'bg-violet-200'
                            const borderLeft = idx % 2 === 0
                                ? 'border-l-4 border-l-blue-600'
                                : 'border-l-4 border-l-orange-500'
                            return (
                                <tr key={idx} className={`${bgColor} ${borderLeft} border-b border-slate-300`}>
                                    {/* # */}
                                    <td className="px-2 py-1 text-center align-middle">
                                        <div className="flex justify-center">
                                            <Shimmer className="h-6 w-6 rounded" />
                                        </div>
                                    </td>
                                    {/* COD */}
                                    <td className="px-2 py-1">
                                        <Shimmer className="h-7 w-full rounded" />
                                    </td>
                                    {/* UNID */}
                                    <td className="px-2 py-1">
                                        <Shimmer className="h-7 w-full rounded" />
                                    </td>
                                    {/* P. U. */}
                                    <td className="px-2 py-1">
                                        <div className="flex justify-center">
                                            <Shimmer className="h-4 w-12 rounded" />
                                        </div>
                                    </td>
                                    {/* SUBTOTAL */}
                                    <td className="px-2 py-1">
                                        <div className="flex justify-center">
                                            <Shimmer className="h-4 w-16 rounded" />
                                        </div>
                                    </td>
                                    {/* TARJETA */}
                                    <td className="px-2 py-1">
                                        <div className="flex justify-center">
                                            <Shimmer className="h-4 w-20 rounded" />
                                        </div>
                                    </td>
                                    {/* TOTAL */}
                                    <td className="px-2 py-1">
                                        <div className="flex justify-center">
                                            <Shimmer className="h-8 w-24 rounded" />
                                        </div>
                                    </td>
                                    {/* PAGADO */}
                                    <td className="px-2 py-1">
                                        <Shimmer className="h-[4.5rem] w-full rounded" />
                                    </td>
                                    {/* CAMBIO */}
                                    <td className="px-2 py-1">
                                        <div className="flex justify-center">
                                            <Shimmer className="h-6 w-16 rounded" />
                                        </div>
                                    </td>
                                    {/* VENDIDO A */}
                                    <td className="px-2 py-1">
                                        <Shimmer className="h-[4.5rem] w-full rounded" />
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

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