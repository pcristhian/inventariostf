'use client'

import { motion } from 'framer-motion'

export default function TablaResumen({ totalTarjetas, totalRecargas }) {
    const total = totalTarjetas + totalRecargas

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="bg-white border-2 border-amber-400 rounded-lg shadow-md overflow-hidden"
        >
            <div className="px-3 py-2 bg-gradient-to-r from-amber-600 to-orange-700 text-white font-bold text-sm uppercase tracking-wide">
                Cierre de Caja
            </div>
            <div className="p-3 space-y-2">
                <div className="flex justify-between items-center gap-4 text-sm sm:text-base">
                    <span className="text-slate-700 font-semibold">TARJETAS:</span>
                    <span className="font-bold text-blue-700 whitespace-nowrap">
                        Bs. {totalTarjetas.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                    </span>
                </div>
                <div className="flex justify-between items-center gap-4 text-sm sm:text-base">
                    <span className="text-slate-700 font-semibold">RECARGAS:</span>
                    <span className="font-bold text-purple-700 whitespace-nowrap">
                        Bs. {totalRecargas.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                    </span>
                </div>
                <div className="border-t-2 border-slate-300 pt-2 flex justify-between items-center gap-4">
                    <span className="text-slate-900 font-bold text-base">TOTAL</span>
                    <span className="font-bold text-amber-700 text-lg sm:text-xl whitespace-nowrap">
                        Bs. {total.toLocaleString('es-BO', { minimumFractionDigits: 2 })}
                    </span>
                </div>
            </div>
        </motion.div>
    )
}